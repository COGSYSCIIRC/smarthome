import { describe, expect, it, beforeAll } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

/**
 * End-to-end test against the RUNNING Docker stack (via the Caddy entrypoint).
 * Opt-in: `make up && make test-e2e`. Skips cleanly if the stack is not up.
 *
 * Verifies the full canonical flow:
 *   scenario -> simulator -> MQTT -> controller -> HA discovery/state
 *   -> command -> controller -> simulator.
 */
const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const PORT = process.env.CADDY_HTTP_PORT ?? readEnv('CADDY_HTTP_PORT') ?? '8080';
const BASE = `http://localhost:${PORT}`;
const API = `${BASE}/showroom-api/api/v1`;
const TOKEN = process.env.CONTROLLER_TOKEN ?? readEnv('CONTROLLER_TOKEN') ?? '';

function readEnv(key: string): string | undefined {
  const file = join(root, '.env');
  if (!existsSync(file)) return undefined;
  const line = readFileSync(file, 'utf8')
    .split('\n')
    .find((l) => l.startsWith(`${key}=`));
  return line?.slice(key.length + 1).trim();
}

const wait = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

async function reachable(): Promise<boolean> {
  try {
    const res = await fetch(`${API}/status`, { signal: AbortSignal.timeout(2000) });
    return res.ok;
  } catch {
    return false;
  }
}

async function poll(fn: () => Promise<boolean>, timeoutMs = 20_000): Promise<boolean> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (await fn()) return true;
    await wait(500);
  }
  return false;
}

const auth = { authorization: `Bearer ${TOKEN}` };

let up = false;

describe('E2E full stack', () => {
  beforeAll(async () => {
    up = await reachable();
    if (!up) console.warn('E2E: stack not reachable at ' + BASE + ' — skipping (run `make up`)');
  });

  it.runIf(true)('controller, release, docs and HA entrypoints answer', async () => {
    if (!up) return;
    expect((await fetch(`${API}/status`)).ok).toBe(true);
    expect((await fetch(`${API}/release`)).ok).toBe(true);
    expect((await fetch(`${BASE}/docs/`)).ok).toBe(true);
    expect((await fetch(`${BASE}/manifest.json`)).ok).toBe(true);
  });

  it('visitor-enters scenario sets presence through the full path', async () => {
    if (!up) return;
    const run = await fetch(`${API}/scenarios/visitor-enters/run`, {
      method: 'POST',
      headers: auth,
    });
    expect(run.ok).toBe(true);
    const ok = await poll(async () => {
      const res = await fetch(`${API}/devices/entrance_presence`);
      const body = await res.json();
      return body?.state?.occupancy === true;
    });
    expect(ok).toBe(true);
  });

  it('a controller light command reflects back in canonical state', async () => {
    if (!up) return;
    await fetch(`${API}/devices/living_main_light/command`, {
      method: 'POST',
      headers: { ...auth, 'content-type': 'application/json' },
      body: JSON.stringify({ state: 'ON', brightness: 180 }),
    });
    const ok = await poll(async () => {
      const res = await fetch(`${API}/devices/living_main_light`);
      const body = await res.json();
      return body?.state?.state === 'ON' && body?.state?.brightness === 180;
    });
    expect(ok).toBe(true);
  });

  it('offline scenario raises drift and recovery clears it', async () => {
    if (!up) return;
    await fetch(`${API}/scenarios/device-offline/run`, { method: 'POST', headers: auth });
    const drifted = await poll(async () => {
      const res = await fetch(`${API}/drift`);
      const body = await res.json();
      return (body?.drift ?? []).some((d: { role: string }) => d.role === 'entrance_presence');
    });
    expect(drifted).toBe(true);

    await fetch(`${API}/scenarios/recovery-after-outage/run`, { method: 'POST', headers: auth });
    const recovered = await poll(async () => {
      const res = await fetch(`${API}/devices/entrance_presence`);
      const body = await res.json();
      return body?.online === true;
    });
    expect(recovered).toBe(true);
  });

  it('acceptance reports PASS', async () => {
    if (!up) return;
    const res = await fetch(`${API}/acceptance/run`, { method: 'POST', headers: auth });
    const body = await res.json();
    expect(body.result).toBe('PASS');
  });
});
