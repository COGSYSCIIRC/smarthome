import { describe, expect, it, beforeEach } from 'vitest';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import {
  loadDeviceProfiles,
  loadEnvironment,
  loadScenarios,
  loadSiteInventory,
  resolveDevices,
  simulatorTopic,
} from '@ciirc/contracts';
import { pino } from 'pino';
import { Simulator, type PublishSubscribe } from '../src/simulator.js';
import { SimDevice } from '../src/device.js';
import { defaultStateFor } from '../src/defaults.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const inv = join(root, 'inventory');
const log = pino({ level: 'silent' });

const site = loadSiteInventory(join(inv, 'sites', 'ciirc-showroom.yaml'));
const profiles = loadDeviceProfiles(join(inv, 'device-profiles'));
const env = loadEnvironment(join(inv, 'environments', 'development.yaml'));
const resolved = resolveDevices(site, profiles, env);
const scenarios = loadScenarios(join(inv, 'scenarios'));

class FakeBus implements PublishSubscribe {
  public published: { topic: string; payload: string; retain: boolean }[] = [];
  public subs: { filter: string; handler: (t: string, p: Buffer) => void }[] = [];
  publish(topic: string, payload: string, retain = false): void {
    this.published.push({ topic, payload, retain });
  }
  subscribe(filter: string, handler: (t: string, p: Buffer) => void): void {
    this.subs.push({ filter, handler });
  }
  emit(topic: string, payload: string): void {
    for (const s of this.subs) s.handler(topic, Buffer.from(payload));
  }
  last(topic: string): string | undefined {
    return [...this.published].reverse().find((p) => p.topic === topic)?.payload;
  }
}

const memoryStore = { load: () => ({}), save: () => {} };

function newSim(): { sim: Simulator; bus: FakeBus } {
  const bus = new FakeBus();
  const sim = new Simulator(bus, resolved, memoryStore, log, 0);
  sim.init();
  sim.start();
  return { sim, bus };
}

describe('SimDevice', () => {
  it('derives cover state from position', () => {
    const blinds = resolved.find((d) => d.role.id === 'demo_blinds')!;
    const dev = new SimDevice(blinds);
    expect(dev.state.position).toBe(100);
    dev.applyValues({ position: 0 });
    expect(dev.state.state).toBe('closed');
    dev.applyValues({ position: 50 });
    expect(dev.state.state).toBe('open');
  });

  it('clamps light brightness and forces 0 when off', () => {
    const light = resolved.find((d) => d.role.id === 'living_main_light')!;
    const dev = new SimDevice(light);
    dev.applyValues({ state: 'ON', brightness: 999 });
    expect(dev.state.brightness).toBe(255);
    dev.applyValues({ state: 'OFF', brightness: 200 });
    expect(dev.state.brightness).toBe(0);
  });

  it('uses the mandated default values', () => {
    const temp = resolved.find((d) => d.role.id === 'living_temperature')!;
    expect(defaultStateFor(temp)).toEqual({ temperature: 22.0, battery: 100 });
  });
});

describe('Simulator', () => {
  let sim: Simulator;
  let bus: FakeBus;
  beforeEach(() => {
    ({ sim, bus } = newSim());
  });

  it('initializes every simulated role (>= 11 mandated) and publishes retained state', () => {
    expect(sim.list().length).toBeGreaterThanOrEqual(11);
    const stateTopic = simulatorTopic('entrance_presence', 'state');
    expect(bus.published.some((p) => p.topic === stateTopic && p.retain)).toBe(true);
  });

  it('applies a command received over MQTT and republishes state', () => {
    bus.emit(
      simulatorTopic('living_main_light', 'set'),
      JSON.stringify({ state: 'ON', brightness: 128 }),
    );
    const payload = bus.last(simulatorTopic('living_main_light', 'state'));
    expect(JSON.parse(payload!)).toMatchObject({ state: 'ON', brightness: 128 });
  });

  it('toggles availability', () => {
    sim.setOnline('entrance_presence', false);
    expect(bus.last(simulatorTopic('entrance_presence', 'availability'))).toBe('offline');
    sim.setOnline('entrance_presence', true);
    expect(bus.last(simulatorTopic('entrance_presence', 'availability'))).toBe('online');
  });

  it('runs the visitor-enters scenario end to end', async () => {
    const result = await sim.runScenario(scenarios.get('visitor-enters')!);
    expect(result.steps).toBe(5);
    expect(sim.get('entrance_presence')!.state.occupancy).toBe(true);
  });

  it('resets to defaults', () => {
    sim.setState('energy_power', { power: 500 });
    expect(sim.get('energy_power')!.state.power).toBe(500);
    sim.reset();
    expect(sim.get('energy_power')!.state.power).toBe(0);
  });
});
