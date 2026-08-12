import { describe, expect, it } from 'vitest';
import { entityId, objectId, uniqueId } from '../src/entity-id.js';

describe('identity generation', () => {
  it('builds stable unique ids from site + role + capability', () => {
    expect(uniqueId('ciirc-showroom', 'entrance_presence', 'occupancy')).toBe(
      'ciirc_showroom_entrance_presence_occupancy',
    );
  });

  it('builds primary entity ids without a capability suffix', () => {
    expect(entityId('binary_sensor', 'entrance_presence', null)).toBe(
      'binary_sensor.ciirc_entrance_presence',
    );
    expect(entityId('light', 'living_main', null)).toBe('light.ciirc_living_main');
    expect(entityId('sensor', 'living_temperature', null)).toBe('sensor.ciirc_living_temperature');
  });

  it('appends the capability key for extra capabilities', () => {
    expect(entityId('sensor', 'entrance_presence', 'battery')).toBe(
      'sensor.ciirc_entrance_presence_battery',
    );
    expect(objectId('entrance_presence', 'battery')).toBe('ciirc_entrance_presence_battery');
  });
});
