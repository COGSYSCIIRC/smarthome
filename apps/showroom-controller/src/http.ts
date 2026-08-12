import Fastify, { type FastifyInstance, type FastifyReply, type FastifyRequest } from 'fastify';
import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import type { Logger } from './logger.js';
import type { Controller } from './controller.js';

export interface HttpDeps {
  controller: Controller;
  token: string;
  simulatorUrl: string;
  simulatorToken: string;
  scenarioIds: string[];
  log: Logger;
  platformVersion: string;
}

export async function buildHttpServer(deps: HttpDeps): Promise<FastifyInstance> {
  const app = Fastify({ logger: false });

  await app.register(swagger, {
    openapi: {
      openapi: '3.1.0',
      info: {
        title: 'CIIRC Showroom Controller API',
        description: 'Canonical control & status API for the CIIRC Smart Home Showroom.',
        version: deps.platformVersion,
      },
      components: {
        securitySchemes: {
          bearerAuth: { type: 'http', scheme: 'bearer' },
        },
      },
    },
  });
  await app.register(swaggerUi, { routePrefix: '/api/v1/docs' });

  const requireAuth = (req: FastifyRequest, reply: FastifyReply): boolean => {
    if (req.headers.authorization !== `Bearer ${deps.token}`) {
      reply.code(401).send({ error: 'unauthorized' });
      return false;
    }
    return true;
  };

  // ---- health / readiness --------------------------------------------------
  app.get('/healthz', { schema: { tags: ['system'] } }, async () => ({ status: 'ok' }));
  app.get('/readyz', { schema: { tags: ['system'] } }, async (_req, reply) => {
    const status = deps.controller.getStatus();
    if (status.mqtt !== 'connected')
      return reply.code(503).send({ status: 'not-ready', ...status });
    return { status: 'ready' };
  });

  // ---- read-only -----------------------------------------------------------
  app.get('/api/v1/status', { schema: { tags: ['status'] } }, async () =>
    deps.controller.getStatus(),
  );
  app.get('/api/v1/release', { schema: { tags: ['status'] } }, async () =>
    deps.controller.getRelease(),
  );
  app.get('/api/v1/devices', { schema: { tags: ['devices'] } }, async () => ({
    devices: deps.controller.getDevices(),
  }));
  app.get('/api/v1/devices/:role', { schema: { tags: ['devices'] } }, async (req, reply) => {
    const { role } = req.params as { role: string };
    const device = deps.controller.getDevice(role);
    if (!device) return reply.code(404).send({ error: 'unknown role' });
    return device;
  });
  app.get('/api/v1/drift', { schema: { tags: ['status'] } }, async () =>
    deps.controller.getDrift(),
  );
  app.get('/api/v1/acceptance', { schema: { tags: ['acceptance'] } }, async () =>
    deps.controller.getAcceptance(),
  );
  app.get('/api/v1/openapi.json', { schema: { tags: ['system'] } }, async () => app.swagger());

  // ---- mutating (bearer) ---------------------------------------------------
  app.post(
    '/api/v1/scenarios/:scenario/run',
    { schema: { tags: ['scenarios'], security: [{ bearerAuth: [] }] } },
    async (req, reply) => {
      if (!requireAuth(req, reply)) return;
      const { scenario } = req.params as { scenario: string };
      if (!deps.scenarioIds.includes(scenario))
        return reply.code(404).send({ error: 'unknown scenario' });
      try {
        const res = await fetch(`${deps.simulatorUrl}/api/v1/scenarios/${scenario}/run`, {
          method: 'POST',
          headers: { authorization: `Bearer ${deps.simulatorToken}` },
        });
        const body = await res.json();
        return reply.code(res.status).send(body);
      } catch (err) {
        deps.log.error({ err }, 'scenario proxy failed');
        return reply.code(502).send({ error: 'simulator unreachable' });
      }
    },
  );

  app.post(
    '/api/v1/provision/reconcile',
    { schema: { tags: ['provisioning'], security: [{ bearerAuth: [] }] } },
    async (req, reply) => {
      if (!requireAuth(req, reply)) return;
      return deps.controller.reconcile();
    },
  );

  app.post(
    '/api/v1/provision/permit-join',
    { schema: { tags: ['provisioning'], security: [{ bearerAuth: [] }] } },
    async (req, reply) => {
      if (!requireAuth(req, reply)) return;
      const body = (req.body ?? {}) as { seconds?: number };
      const seconds = Math.max(1, Math.min(254, Number(body.seconds ?? 120)));
      deps.controller.permitJoin(seconds);
      return { permit_join: true, seconds };
    },
  );

  app.post(
    '/api/v1/acceptance/run',
    { schema: { tags: ['acceptance'], security: [{ bearerAuth: [] }] } },
    async (req, reply) => {
      if (!requireAuth(req, reply)) return;
      return deps.controller.runAcceptance();
    },
  );

  app.post(
    '/api/v1/devices/:role/command',
    { schema: { tags: ['devices'], security: [{ bearerAuth: [] }] } },
    async (req, reply) => {
      if (!requireAuth(req, reply)) return;
      const { role } = req.params as { role: string };
      if (!deps.controller.hasRole(role)) return reply.code(404).send({ error: 'unknown role' });
      try {
        deps.controller.sendCommand(role, (req.body ?? {}) as Record<string, unknown>);
        return { role, accepted: true };
      } catch (err) {
        return reply.code(400).send({ error: (err as Error).message });
      }
    },
  );

  return app;
}
