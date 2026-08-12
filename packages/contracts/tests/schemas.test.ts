import { describe, expect, it } from 'vitest';
import { EnvironmentSchema } from '../src/environment.js';
import { DeviceProfileSchema } from '../src/device-profile.js';
import { ScenarioSchema } from '../src/scenario.js';
import { SiteInventorySchema } from '../src/inventory.js';
import { inventoryJsonSchemas } from '../src/json-schema.js';

const baseSite = {
  schema_version: 1 as const,
  id: 'ciirc-showroom',
  name: 'Test',
  institution: 'CIIRC',
  location: {
    address: 'a',
    latitude: 0,
    longitude: 0,
    timezone: 'Europe/Prague',
    currency: 'CZK',
  },
  areas: [{ id: 'living', name: 'Obývací prostor' }],
  roles: [
    {
      id: 'living_main_light',
      display_name: 'Světlo',
      area: 'living',
      profile: 'dimmable-light',
      capability: 'light',
    },
  ],
};

const validFloorPlan = {
  footprint: { length_mm: 4000, width_mm: 3000, wall_height_mm: 2500, wall_thickness_mm: 120 },
  construction: [{ id: 'sole', order: 1, name: 'Sole', element: 'Plate', profile: 'KVH 40×80' }],
  rooms: [
    {
      id: 'living',
      name: 'Obývací prostor',
      areas: ['living'],
      polygon: [
        [0, 0],
        [4000, 0],
        [4000, 3000],
        [0, 3000],
      ],
    },
  ],
};

describe('EnvironmentSchema', () => {
  it('accepts a valid simulator binding and defaults commissioned to false', () => {
    const env = EnvironmentSchema.parse({
      environment: 'development',
      site: 'ciirc-showroom',
      bindings: { entrance_presence: { driver: 'simulator' } },
    });
    expect(env.commissioned).toBe(false);
    expect(env.bindings.entrance_presence!.driver).toBe('simulator');
  });

  it('validates zigbee2mqtt ieee_address format', () => {
    expect(() =>
      EnvironmentSchema.parse({
        environment: 'production',
        site: 'ciirc-showroom',
        commissioned: true,
        bindings: {
          entrance_presence: {
            driver: 'zigbee2mqtt',
            ieee_address: 'not-hex',
            friendly_name: 'ciirc_entrance_presence',
          },
        },
      }),
    ).toThrow();
  });

  it('accepts a well-formed zigbee2mqtt binding', () => {
    const env = EnvironmentSchema.parse({
      environment: 'production',
      site: 'ciirc-showroom',
      commissioned: true,
      bindings: {
        entrance_presence: {
          driver: 'zigbee2mqtt',
          ieee_address: '0x00124b0025a1b2c3',
          friendly_name: 'ciirc_entrance_presence',
        },
      },
    });
    const binding = env.bindings.entrance_presence!;
    expect(binding.driver).toBe('zigbee2mqtt');
  });
});

describe('DeviceProfileSchema', () => {
  it('rejects profiles with no capabilities', () => {
    expect(() =>
      DeviceProfileSchema.parse({
        id: 'empty',
        name: 'Empty',
        category: 'sensor',
        capabilities: {},
      }),
    ).toThrow();
  });
});

describe('ScenarioSchema', () => {
  it('parses set and wait steps', () => {
    const scenario = ScenarioSchema.parse({
      id: 'visitor-enters',
      name: 'Návštěvník vstupuje',
      steps: [
        { set: { role: 'entrance_door', values: { open: true } } },
        { wait: '500ms' },
        { set: { role: 'entrance_presence', values: { occupancy: true } } },
      ],
    });
    expect(scenario.steps).toHaveLength(3);
  });
});

describe('SiteInventorySchema floor_plan', () => {
  it('accepts a site without a floor plan (backward compatible)', () => {
    const site = SiteInventorySchema.parse(baseSite);
    expect(site.floor_plan).toBeUndefined();
  });

  it('accepts a valid floor plan and applies defaults', () => {
    const site = SiteInventorySchema.parse({ ...baseSite, floor_plan: validFloorPlan });
    expect(site.floor_plan?.units).toBe('mm');
    expect(site.floor_plan?.obstacles).toEqual([]);
    expect(site.floor_plan?.openings).toEqual([]);
    expect(site.floor_plan?.rooms[0]!.areas).toEqual(['living']);
  });

  it('rejects a room referencing an unknown area', () => {
    const result = SiteInventorySchema.safeParse({
      ...baseSite,
      floor_plan: {
        ...validFloorPlan,
        rooms: [{ ...validFloorPlan.rooms[0], areas: ['nope'] }],
      },
    });
    expect(result.success).toBe(false);
    expect(result.error?.issues.some((i) => i.message.includes('unknown area'))).toBe(true);
  });

  it('rejects duplicate construction order', () => {
    const result = SiteInventorySchema.safeParse({
      ...baseSite,
      floor_plan: {
        ...validFloorPlan,
        construction: [
          { id: 'a', order: 1, name: 'A', element: 'E', profile: 'P' },
          { id: 'b', order: 1, name: 'B', element: 'E', profile: 'P' },
        ],
      },
    });
    expect(result.success).toBe(false);
    expect(
      result.error?.issues.some((i) => i.message.includes('duplicate construction order')),
    ).toBe(true);
  });
});

describe('inventoryJsonSchemas', () => {
  it('exports JSON schema documents', () => {
    const schemas = inventoryJsonSchemas();
    expect(Object.keys(schemas)).toEqual([
      'device-profile',
      'site-inventory',
      'environment',
      'scenario',
    ]);
  });
});
