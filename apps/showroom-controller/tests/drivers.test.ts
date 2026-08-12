import { describe, expect, it } from 'vitest';
import { simulatorTopic } from '@ciirc/contracts';
import { createDriver } from '../src/drivers/index.js';
import { devDevices, zigbeeDevices } from './helpers.js';

describe('SimulatorDriver', () => {
  const device = devDevices().find((d) => d.role.id === 'entrance_presence')!;
  const driver = createDriver(device, 'zigbee2mqtt');

  it('subscribes to simulator topics', () => {
    expect(driver.stateTopics()).toEqual([simulatorTopic('entrance_presence', 'state')]);
    expect(driver.commandTopic()).toBe(simulatorTopic('entrance_presence', 'set'));
  });

  it('passes canonical state through unchanged', () => {
    const state = driver.normalizeState(
      Buffer.from(JSON.stringify({ occupancy: true, battery: 90 })),
    );
    expect(state).toEqual({ occupancy: true, battery: 90 });
  });

  it('parses availability', () => {
    expect(driver.parseAvailability(Buffer.from('online'))).toBe(true);
    expect(driver.parseAvailability(Buffer.from('offline'))).toBe(false);
  });
});

describe('Zigbee2MqttDriver', () => {
  const door = zigbeeDevices().find((d) => d.role.id === 'entrance_door')!;
  const driver = createDriver(door, 'zigbee2mqtt');

  it('subscribes to the friendly-name topic', () => {
    expect(driver.stateTopics()).toEqual(['zigbee2mqtt/ciirc_entrance_door']);
  });

  it('inverts z2m contact semantics (contact:true == closed)', () => {
    expect(
      driver.normalizeState(Buffer.from(JSON.stringify({ contact: true, battery: 80 }))),
    ).toEqual({
      open: false,
      battery: 80,
    });
    expect(driver.normalizeState(Buffer.from(JSON.stringify({ contact: false })))).toEqual({
      open: true,
    });
  });

  it('parses z2m JSON availability', () => {
    expect(driver.parseAvailability(Buffer.from(JSON.stringify({ state: 'online' })))).toBe(true);
    expect(driver.parseAvailability(Buffer.from(JSON.stringify({ state: 'offline' })))).toBe(false);
  });
});

describe('driver command topics honor commandability', () => {
  it('read-only sensor has no command topic', () => {
    const temp = zigbeeDevices().find((d) => d.role.id === 'living_temperature')!;
    expect(createDriver(temp, 'zigbee2mqtt').commandTopic()).toBeNull();
  });
  it('light exposes a /set command topic', () => {
    const light = zigbeeDevices().find((d) => d.role.id === 'living_main_light')!;
    expect(createDriver(light, 'zigbee2mqtt').commandTopic()).toBe(
      'zigbee2mqtt/ciirc_living_main_light/set',
    );
  });
});
