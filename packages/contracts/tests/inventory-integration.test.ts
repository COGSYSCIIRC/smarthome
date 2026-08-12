import { describe, expect, it } from 'vitest';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import {
  loadDeviceProfiles,
  loadEnvironment,
  loadScenarios,
  loadSiteInventory,
} from '../src/loader.js';
import { resolveDevices } from '../src/resolve.js';
import { productionSafetyGate } from '../src/production-gate.js';
import { buildDiscovery } from '../src/discovery.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const inv = join(root, 'inventory');

const origin = {
  name: 'CIIRC Showroom Controller',
  sw_version: '1.0.0',
  support_url: 'https://ciirc.cvut.cz',
};

describe('real repository inventory', () => {
  const site = loadSiteInventory(join(inv, 'sites', 'ciirc-showroom.yaml'));
  const profiles = loadDeviceProfiles(join(inv, 'device-profiles'));

  it('keeps the 11 mandated roles present (later hardware may add more)', () => {
    const ids = site.roles.map((r) => r.id);
    expect(ids).toEqual(
      expect.arrayContaining([
        'demo_blinds',
        'energy_consumption',
        'energy_power',
        'entrance_door',
        'entrance_illuminance',
        'entrance_presence',
        'living_ambient_light',
        'living_humidity',
        'living_main_light',
        'living_temperature',
        'media_power',
      ]),
    );
    expect(site.roles.length).toBeGreaterThanOrEqual(11);
  });

  it('keeps at least the 8 base device profiles', () => {
    expect([...profiles.keys()]).toEqual(
      expect.arrayContaining([
        'presence-sensor',
        'temperature-humidity-sensor',
        'door-contact',
        'dimmable-light',
        'color-light',
        'cover',
        'smart-plug',
        'power-meter',
      ]),
    );
    expect(profiles.size).toBeGreaterThanOrEqual(8);
  });

  it('resolves the development environment (all simulator)', () => {
    const env = loadEnvironment(join(inv, 'environments', 'development.yaml'));
    const devices = resolveDevices(site, profiles, env);
    expect(devices.length).toBeGreaterThanOrEqual(11);
    expect(devices.every((d) => d.binding.driver === 'simulator')).toBe(true);
  });

  it('produces the mandated stable entity ids via discovery', () => {
    const env = loadEnvironment(join(inv, 'environments', 'development.yaml'));
    const devices = resolveDevices(site, profiles, env);
    const entities = new Map<string, string>();
    for (const d of devices) {
      for (const cap of d.capabilities) {
        const disc = buildDiscovery(site, d.role, d.profile, cap.key, origin);
        entities.set(`${d.role.id}:${cap.key}`, disc.default_entity_id);
      }
    }
    expect(entities.get('entrance_presence:occupancy')).toBe(
      'binary_sensor.ciirc_entrance_presence',
    );
    expect(entities.get('entrance_door:contact')).toBe('binary_sensor.ciirc_entrance_door');
    expect(entities.get('living_temperature:temperature')).toBe('sensor.ciirc_living_temperature');
    expect(entities.get('living_humidity:humidity')).toBe('sensor.ciirc_living_humidity');
    expect(entities.get('living_main_light:light')).toBe('light.ciirc_living_main');
    expect(entities.get('living_ambient_light:light')).toBe('light.ciirc_living_ambient');
    expect(entities.get('demo_blinds:position')).toBe('cover.ciirc_demo_blinds');
    expect(entities.get('media_power:power_state')).toBe('switch.ciirc_media_power');
    expect(entities.get('energy_power:power')).toBe('sensor.ciirc_energy_power');
  });

  it('loads all 6 scenarios', () => {
    const scenarios = loadScenarios(join(inv, 'scenarios'));
    expect([...scenarios.keys()].sort()).toEqual(
      [
        'device-offline',
        'low-battery',
        'recovery-after-outage',
        'showroom-closing',
        'showroom-demo',
        'visitor-enters',
      ].sort(),
    );
  });

  it('production gate REJECTS the shipped (uncommissioned) production inventory', () => {
    const prod = loadEnvironment(join(inv, 'environments', 'production.yaml'));
    const result = productionSafetyGate(site, prod);
    expect(result.ok).toBe(false);
    expect(result.violations.some((v) => v.includes('not commissioned'))).toBe(true);
    expect(result.violations.some((v) => v.includes('placeholder IEEE'))).toBe(true);
  });

  it('production gate ACCEPTS a fully commissioned inventory', () => {
    const prod = loadEnvironment(join(inv, 'environments', 'production.yaml'));
    const commissioned = {
      ...prod,
      commissioned: true,
      bindings: Object.fromEntries(
        Object.entries(prod.bindings).map(([role, b], i) => [
          role,
          b.driver === 'zigbee2mqtt'
            ? { ...b, ieee_address: `0x00124b00${(1000000 + i).toString(16).padStart(8, '0')}` }
            : b,
        ]),
      ),
    };
    const result = productionSafetyGate(site, commissioned as typeof prod);
    expect(result.ok).toBe(true);
    expect(result.violations).toEqual([]);
  });
});
