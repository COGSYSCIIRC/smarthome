import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { pino } from 'pino';
import type { FastifyInstance } from 'fastify';
import { Controller } from '../src/controller.js';
import { buildHttpServer } from '../src/http.js';
import { devDevices, FakeBus, scenarios, site } from './helpers.js';

const log = pino({ level: 'silent' });
const TOKEN = 'test-token';

describe('Controller HTTP API', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    const bus = new FakeBus();
    const controller = new Controller({
      bus,
      site,
      devices: devDevices(),
      release: { platform_version: '1.0.0', git_commit: 'x', build_date: 'y' },
      z2mBaseTopic: 'zigbee2mqtt',
      offlineTimeoutMs: 300_000,
      log,
    });
    controller.start();
    app = await buildHttpServer({
      controller,
      token: TOKEN,
      simulatorUrl: 'http://localhost:0',
      simulatorToken: 't',
      scenarioIds: [...scenarios.keys()],
      log,
      platformVersion: '1.0.0',
    });
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });

  it('serves health', async () => {
    const res = await app.inject({ method: 'GET', url: '/healthz' });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ status: 'ok' });
  });

  it('serves status and release', async () => {
    expect((await app.inject({ method: 'GET', url: '/api/v1/status' })).statusCode).toBe(200);
    const release = await app.inject({ method: 'GET', url: '/api/v1/release' });
    expect(release.json()).toMatchObject({ platform_version: '1.0.0' });
  });

  it('exposes generated OpenAPI', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/v1/openapi.json' });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toHaveProperty('openapi');
    expect(res.json().paths).toHaveProperty('/api/v1/devices/{role}');
  });

  it('rejects mutating endpoints without a bearer token', async () => {
    const res = await app.inject({ method: 'POST', url: '/api/v1/acceptance/run' });
    expect(res.statusCode).toBe(401);
  });

  it('accepts mutating endpoints with the bearer token', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/v1/acceptance/run',
      headers: { authorization: `Bearer ${TOKEN}` },
    });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toHaveProperty('result');
  });

  it('returns 404 for an unknown role command', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/v1/devices/nope/command',
      headers: { authorization: `Bearer ${TOKEN}` },
      payload: {},
    });
    expect(res.statusCode).toBe(404);
  });
});
