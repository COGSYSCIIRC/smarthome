import Fastify, { type FastifyInstance, type FastifyReply, type FastifyRequest } from 'fastify';
import type { Scenario } from '@ciirc/contracts';
import type { Logger } from './logger.js';
import type { Simulator } from './simulator.js';

export interface HttpDeps {
  simulator: Simulator;
  scenarios: Map<string, Scenario>;
  token: string;
  log: Logger;
}

export function buildHttpServer(deps: HttpDeps): FastifyInstance {
  const app = Fastify({ logger: false });

  const requireAuth = (req: FastifyRequest, reply: FastifyReply): boolean => {
    const header = req.headers.authorization ?? '';
    const expected = `Bearer ${deps.token}`;
    if (header !== expected) {
      reply.code(401).send({ error: 'unauthorized' });
      return false;
    }
    return true;
  };

  app.get('/healthz', async () => ({ status: 'ok' }));

  app.get('/api/v1/devices', async () => ({ devices: deps.simulator.list() }));

  app.get('/api/v1/devices/:role', async (req, reply) => {
    const { role } = req.params as { role: string };
    const device = deps.simulator.get(role);
    if (!device) return reply.code(404).send({ error: 'unknown role' });
    return device;
  });

  app.put('/api/v1/devices/:role/state', async (req, reply) => {
    if (!requireAuth(req, reply)) return;
    const { role } = req.params as { role: string };
    if (!deps.simulator.has(role)) return reply.code(404).send({ error: 'unknown role' });
    const body = (req.body ?? {}) as Record<string, unknown>;
    const state = deps.simulator.setState(role, body);
    return { role, state };
  });

  app.post('/api/v1/devices/:role/online', async (req, reply) => {
    if (!requireAuth(req, reply)) return;
    const { role } = req.params as { role: string };
    if (!deps.simulator.has(role)) return reply.code(404).send({ error: 'unknown role' });
    deps.simulator.setOnline(role, true);
    return { role, online: true };
  });

  app.post('/api/v1/devices/:role/offline', async (req, reply) => {
    if (!requireAuth(req, reply)) return;
    const { role } = req.params as { role: string };
    if (!deps.simulator.has(role)) return reply.code(404).send({ error: 'unknown role' });
    deps.simulator.setOnline(role, false);
    return { role, online: false };
  });

  app.post('/api/v1/scenarios/:scenario/run', async (req, reply) => {
    if (!requireAuth(req, reply)) return;
    const { scenario } = req.params as { scenario: string };
    const def = deps.scenarios.get(scenario);
    if (!def) return reply.code(404).send({ error: 'unknown scenario' });
    const result = await deps.simulator.runScenario(def);
    return result;
  });

  app.post('/api/v1/reset', async (req, reply) => {
    if (!requireAuth(req, reply)) return;
    deps.simulator.reset();
    return { status: 'reset' };
  });

  return app;
}
