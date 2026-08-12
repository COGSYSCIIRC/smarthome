import { describe, expect, it } from 'vitest';
import { pino } from 'pino';
import { Provisioning } from '../src/provisioning.js';
import { FakeBus, zigbeeDevices } from './helpers.js';

const log = pino({ level: 'silent' });

describe('Provisioning', () => {
  it('opens a time-limited permit-join', () => {
    const bus = new FakeBus();
    const prov = new Provisioning(bus, 'zigbee2mqtt', zigbeeDevices(), log);
    prov.permitJoin(120);
    const payload = bus.last('zigbee2mqtt/bridge/request/permit_join');
    expect(JSON.parse(payload!)).toEqual({ value: true, time: 120 });
  });

  it('reconcile renames every zigbee device to its friendly name', () => {
    const bus = new FakeBus();
    const devices = zigbeeDevices();
    const prov = new Provisioning(bus, 'zigbee2mqtt', devices, log);
    const count = prov.reconcileAll();
    expect(count).toBe(devices.length);
    const renames = bus.published.filter(
      (p) => p.topic === 'zigbee2mqtt/bridge/request/device/rename',
    );
    expect(renames.length).toBe(devices.length);
    expect(JSON.parse(renames[0]!.payload)).toHaveProperty('to');
  });

  it('flags unknown devices not present in the inventory', () => {
    const bus = new FakeBus();
    const prov = new Provisioning(bus, 'zigbee2mqtt', zigbeeDevices(), log);
    const unknown = prov.updateDeviceList([
      { ieee_address: '0xdeadbeef00000000', friendly_name: 'rogue', type: 'EndDevice' },
      { ieee_address: '0x0000000000000000', type: 'Coordinator' },
    ]);
    expect(unknown).toContain('rogue');
  });

  it('commissioning completes when the expected device interviews', async () => {
    const bus = new FakeBus();
    const devices = zigbeeDevices();
    const prov = new Provisioning(bus, 'zigbee2mqtt', devices, log);
    const target = devices.find((d) => d.role.id === 'entrance_presence')!;
    const ieee = (target.binding as { ieee_address: string }).ieee_address;

    const promise = prov.commission('entrance_presence', 1000);
    // Simulate the bridge reporting a completed interview for the expected device.
    prov.onBridgeEvent({
      type: 'device_interview',
      data: { ieee_address: ieee, definition: { model: 'TS0202' } },
    });
    const result = await promise;
    expect(result.result).toBe('PASS');
    expect(result.steps.map((s) => s.step)).toContain('reconcile');
  });

  it('commissioning FAILs on interview timeout', async () => {
    const bus = new FakeBus();
    const prov = new Provisioning(bus, 'zigbee2mqtt', zigbeeDevices(), log);
    const result = await prov.commission('entrance_door', 50);
    expect(result.result).toBe('FAIL');
    expect(result.steps.some((s) => s.step === 'wait_join' && !s.ok)).toBe(true);
  });
});
