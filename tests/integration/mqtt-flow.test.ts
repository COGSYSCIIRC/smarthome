import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createServer, type Server } from 'node:net';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import Aedes from 'aedes';
import mqtt, { type MqttClient } from 'mqtt';
import { pino } from 'pino';
import {
  canonicalTopic,
  loadDeviceProfiles,
  loadEnvironment,
  loadSiteInventory,
  resolveDevices,
} from '@ciirc/contracts';
import { MqttBus } from '../../apps/device-simulator/src/mqtt-bus.js';
import { Simulator } from '../../apps/device-simulator/src/simulator.js';
import { Controller } from '../../apps/showroom-controller/src/controller.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const inv = join(root, 'inventory');
const log = pino({ level: 'silent' });

const site = loadSiteInventory(join(inv, 'sites', 'ciirc-showroom.yaml'));
const profiles = loadDeviceProfiles(join(inv, 'device-profiles'));
const env = loadEnvironment(join(inv, 'environments', 'development.yaml'));

const wait = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

/** Wait until a predicate over the latest retained value on a topic holds. */
async function waitFor(check: () => boolean, timeoutMs = 5000): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (check()) return;
    await wait(50);
  }
  throw new Error('condition not met within timeout');
}

describe('MQTT integration (real broker + Simulator + Controller)', () => {
  let aedes: ReturnType<typeof Aedes>;
  let server: Server;
  let port: number;
  let url: string;
  let simBus: MqttBus;
  let ctrlBus: MqttBus;
  let controller: Controller;
  let observer: MqttClient;
  const seen = new Map<string, string>();

  beforeAll(async () => {
    aedes = Aedes();
    server = createServer(aedes.handle);
    await new Promise<void>((resolve) => server.listen(0, resolve));
    port = (server.address() as { port: number }).port;
    url = `mqtt://127.0.0.1:${port}`;

    // Raw observer that records the latest payload per topic (including retained).
    observer = mqtt.connect(url, { clientId: 'observer' });
    await new Promise<void>((resolve) => observer.once('connect', () => resolve()));
    observer.on('message', (t, p) => seen.set(t, p.toString()));
    observer.subscribe('#');

    // Simulator wired to the broker.
    simBus = new MqttBus(
      { url, username: 'u', password: 'p', clientId: 'sim', protocolVersion: 4 },
      log,
    );
    await simBus.connect();
    const resolvedSim = resolveDevices(site, profiles, env);
    const simulator = new Simulator(
      simBus,
      resolvedSim,
      { load: () => ({}), save: () => {} },
      log,
      0,
    );
    simulator.init();
    simulator.start();

    // Controller wired to the broker.
    ctrlBus = new MqttBus(
      { url, username: 'u', password: 'p', clientId: 'ctrl', protocolVersion: 4 },
      log,
    );
    await ctrlBus.connect();
    controller = new Controller({
      bus: ctrlBus,
      site,
      devices: resolveDevices(site, profiles, env),
      release: { platform_version: '1.0.0', git_commit: 'x', build_date: 'y' },
      z2mBaseTopic: 'zigbee2mqtt',
      offlineTimeoutMs: 300_000,
      log,
    });
    controller.start();
    await wait(300);
  });

  afterAll(async () => {
    observer.end(true);
    await simBus.end();
    await ctrlBus.end();
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await new Promise<void>((resolve) => aedes.close(() => resolve()));
  });

  it('publishes retained Home Assistant discovery', async () => {
    await waitFor(() => seen.has('homeassistant/binary_sensor/ciirc_entrance_presence/config'));
    const cfg = JSON.parse(seen.get('homeassistant/binary_sensor/ciirc_entrance_presence/config')!);
    expect(cfg.state_topic).toBe(canonicalTopic(site.id, 'entrance_presence', 'state'));
  });

  it('normalizes simulator state onto canonical topics', async () => {
    await waitFor(() => seen.has(canonicalTopic(site.id, 'living_temperature', 'state')));
    const state = JSON.parse(seen.get(canonicalTopic(site.id, 'living_temperature', 'state'))!);
    expect(state.temperature).toBe(22);
  });

  it('runs the visitor-enters scenario through the full MQTT path', async () => {
    // Publish a command to the simulator via the RAW simulator set topic through the sim bus.
    const sub = mqtt.connect(url, { clientId: 'runner' });
    await new Promise<void>((r) => sub.once('connect', () => r()));
    // Drive the scenario by publishing directly to the simulator namespace.
    sub.publish('ciirc/simulator/v1/entrance_presence/set', JSON.stringify({ occupancy: true }));
    await waitFor(() => {
      const s = seen.get(canonicalTopic(site.id, 'entrance_presence', 'state'));
      return s ? JSON.parse(s).occupancy === true : false;
    });
    sub.end(true);
  });

  it('routes a Home Assistant command down to the simulator and back', async () => {
    // Simulate HA publishing a canonical light command.
    observer.publish(
      canonicalTopic(site.id, 'living_main_light', 'set'),
      JSON.stringify({ state: 'ON', brightness: 200 }),
    );
    await waitFor(() => {
      const s = seen.get(canonicalTopic(site.id, 'living_main_light', 'state'));
      return s ? JSON.parse(s).state === 'ON' && JSON.parse(s).brightness === 200 : false;
    });
  });

  it('tracks availability and reports acceptance PASS once devices report', async () => {
    await waitFor(() => controller.runAcceptance().result === 'PASS', 6000);
    expect(controller.runAcceptance().result).toBe('PASS');
  });

  it('re-publishes discovery on Home Assistant birth', async () => {
    seen.delete('homeassistant/switch/ciirc_media_power/config');
    observer.publish('homeassistant/status', 'online');
    await waitFor(() => seen.has('homeassistant/switch/ciirc_media_power/config'));
  });
});
