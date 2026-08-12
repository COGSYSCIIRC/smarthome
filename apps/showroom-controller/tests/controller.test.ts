import { beforeEach, describe, expect, it } from 'vitest';
import { canonicalTopic, simulatorTopic, systemTopic } from '@ciirc/contracts';
import { pino } from 'pino';
import { Controller } from '../src/controller.js';
import { devDevices, FakeBus, site } from './helpers.js';

const log = pino({ level: 'silent' });
const release = { platform_version: '1.0.0', git_commit: 'abc', build_date: '2026-07-16' };

function build(): { controller: Controller; bus: FakeBus } {
  const bus = new FakeBus();
  const controller = new Controller({
    bus,
    site,
    devices: devDevices(),
    release,
    z2mBaseTopic: 'zigbee2mqtt',
    offlineTimeoutMs: 300_000,
    log,
  });
  controller.start();
  return { controller, bus };
}

describe('Controller', () => {
  let controller: Controller;
  let bus: FakeBus;
  beforeEach(() => {
    ({ controller, bus } = build());
  });

  it('publishes retained discovery for every capability on start', () => {
    const discoveryTopics = bus.topics().filter((t) => t.startsWith('homeassistant/'));
    // >= 11 mandated roles, several with extra capabilities => >= 11 configs.
    expect(discoveryTopics.length).toBeGreaterThanOrEqual(11);
    expect(bus.topics()).toContain('homeassistant/binary_sensor/ciirc_entrance_presence/config');
  });

  it('normalizes source state onto the canonical topic', () => {
    bus.emit(
      simulatorTopic('living_temperature', 'state'),
      JSON.stringify({ temperature: 21.5, battery: 88 }),
    );
    const canonical = bus.last(canonicalTopic(site.id, 'living_temperature', 'state'));
    expect(JSON.parse(canonical!)).toEqual({ temperature: 21.5, battery: 88 });
    expect(bus.last(canonicalTopic(site.id, 'living_temperature', 'availability'))).toBe('online');
  });

  it('forwards a canonical command to the driver command topic', () => {
    bus.emit(
      canonicalTopic(site.id, 'living_main_light', 'set'),
      JSON.stringify({ state: 'ON', brightness: 200 }),
    );
    const forwarded = bus.last(simulatorTopic('living_main_light', 'set'));
    expect(JSON.parse(forwarded!)).toEqual({ state: 'ON', brightness: 200 });
  });

  it('republishes discovery on Home Assistant birth', () => {
    const before = bus.published.filter((p) => p.topic.startsWith('homeassistant/')).length;
    bus.emit('homeassistant/status', 'online');
    const after = bus.published.filter((p) => p.topic.startsWith('homeassistant/')).length;
    expect(after).toBeGreaterThan(before);
  });

  it('acceptance FAILs before any state and PASSes once all required roles report', () => {
    expect(controller.runAcceptance().result).toBe('FAIL');
    for (const d of devDevices()) {
      bus.emit(simulatorTopic(d.role.id, 'availability'), 'online');
      bus.emit(simulatorTopic(d.role.id, 'state'), JSON.stringify({ ok: 1 }));
    }
    expect(controller.runAcceptance().result).toBe('PASS');
  });

  it('reports drift for offline required roles', () => {
    bus.emit(simulatorTopic('entrance_presence', 'state'), JSON.stringify({ occupancy: false }));
    bus.emit(simulatorTopic('entrance_presence', 'availability'), 'offline');
    const drift = controller.getDrift() as { drift: { role: string }[] };
    expect(drift.drift.some((d) => d.role === 'entrance_presence')).toBe(true);
  });

  it('publishes a retained system status document', () => {
    const status = bus.last(systemTopic(site.id, 'status'));
    expect(JSON.parse(status!)).toMatchObject({ controller: 'online', mqtt: 'connected' });
  });
});
