import { describe, expect, it } from 'vitest';
import { buildDiscovery } from '../src/discovery.js';
import { DeviceProfileSchema } from '../src/device-profile.js';
import { SiteInventorySchema } from '../src/inventory.js';

const origin = {
  name: 'CIIRC Showroom Controller',
  sw_version: '1.0.0',
  support_url: 'https://ciirc.cvut.cz',
};

const site = SiteInventorySchema.parse({
  schema_version: 1,
  id: 'ciirc-showroom',
  name: 'CIIRC Smart Home Showroom',
  institution: 'CIIRC ČVUT',
  location: {
    address: 'Jugoslávských partyzánů 1580/3, Praha 6',
    latitude: 50.1037711,
    longitude: 14.3945119,
    timezone: 'Europe/Prague',
    currency: 'CZK',
  },
  areas: [
    { id: 'entrance', name: 'Vstup' },
    { id: 'living', name: 'Obývací prostor' },
  ],
  roles: [
    {
      id: 'entrance_presence',
      display_name: 'Přítomnost u vstupu',
      area: 'entrance',
      profile: 'presence-sensor',
      capability: 'occupancy',
      extra_capabilities: ['battery'],
      required: true,
    },
    {
      id: 'living_main_light',
      display_name: 'Hlavní světlo',
      area: 'living',
      profile: 'dimmable-light',
      capability: 'light',
      entity_slug: 'living_main',
      required: true,
    },
  ],
});

const presence = DeviceProfileSchema.parse({
  id: 'presence-sensor',
  name: 'Senzor přítomnosti',
  category: 'binary_sensor',
  capabilities: {
    occupancy: {
      component: 'binary_sensor',
      device_class: 'occupancy',
      source_property: 'occupancy',
      value_type: 'boolean',
    },
    battery: {
      component: 'sensor',
      device_class: 'battery',
      unit: '%',
      source_property: 'battery',
    },
  },
});

const light = DeviceProfileSchema.parse({
  id: 'dimmable-light',
  name: 'Stmívatelné světlo',
  category: 'light',
  capabilities: {
    light: {
      component: 'light',
      source_property: 'state',
      value_type: 'string',
      commandable: true,
      brightness: true,
    },
  },
});

describe('buildDiscovery', () => {
  it('produces a binary_sensor discovery for the primary capability', () => {
    const role = site.roles[0]!;
    const result = buildDiscovery(site, role, presence, 'occupancy', origin);
    expect(result.component).toBe('binary_sensor');
    expect(result.unique_id).toBe('ciirc_showroom_entrance_presence_occupancy');
    expect(result.default_entity_id).toBe('binary_sensor.ciirc_entrance_presence');
    expect(result.topic).toBe('homeassistant/binary_sensor/ciirc_entrance_presence/config');
    expect(result.config.state_topic).toBe(
      'ciirc/showroom/v1/ciirc-showroom/entrance_presence/state',
    );
    expect(result.config.availability_topic).toBe(
      'ciirc/showroom/v1/ciirc-showroom/entrance_presence/availability',
    );
    expect(result.config.device_class).toBe('occupancy');
  });

  it('produces a suffixed sensor discovery for extra capabilities', () => {
    const role = site.roles[0]!;
    const result = buildDiscovery(site, role, presence, 'battery', origin);
    expect(result.default_entity_id).toBe('sensor.ciirc_entrance_presence_battery');
    expect(result.config.unit_of_measurement).toBe('%');
    expect(result.config.device_class).toBe('battery');
  });

  it('produces a json-schema light discovery honoring entity_slug', () => {
    const role = site.roles[1]!;
    const result = buildDiscovery(site, role, light, 'light', origin);
    expect(result.component).toBe('light');
    expect(result.default_entity_id).toBe('light.ciirc_living_main');
    expect(result.config.schema).toBe('json');
    expect(result.config.command_topic).toBe(
      'ciirc/showroom/v1/ciirc-showroom/living_main_light/set',
    );
    expect(result.config.brightness).toBe(true);
  });
});
