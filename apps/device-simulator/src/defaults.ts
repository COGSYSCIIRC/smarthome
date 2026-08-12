import type { ResolvedDevice } from '@ciirc/contracts';

export type DeviceState = Record<string, unknown>;

/**
 * Explicit default simulated values for the showroom roles, matching the
 * platform specification. Roles not listed fall back to generic defaults
 * derived from their profile capabilities.
 */
const EXPLICIT_DEFAULTS: Record<string, DeviceState> = {
  entrance_presence: { occupancy: false, battery: 100 },
  entrance_illuminance: { illuminance: 180 },
  entrance_door: { open: false, battery: 100 },
  living_temperature: { temperature: 22.0, battery: 100 },
  living_humidity: { humidity: 45 },
  living_main_light: { state: 'OFF', brightness: 0 },
  living_ambient_light: { state: 'OFF', brightness: 0, color: { r: 255, g: 255, b: 255 } },
  demo_blinds: { position: 100, state: 'open' },
  media_power: { state: 'OFF' },
  energy_power: { power: 0 },
  energy_consumption: { energy: 0 },
};

/** Generic default value for a capability when no explicit default exists. */
function genericDefault(device: ResolvedDevice): DeviceState {
  const state: DeviceState = {};
  for (const cap of device.capabilities) {
    const c = cap.capability;
    switch (c.value_type) {
      case 'boolean':
        state[c.source_property] = false;
        break;
      case 'number':
        state[c.source_property] = c.min ?? 0;
        break;
      case 'enum':
        state[c.source_property] = c.values?.[0] ?? 'OFF';
        break;
      default:
        state[c.source_property] = c.component === 'light' ? 'OFF' : '';
    }
  }
  if (device.primary.capability.component === 'cover') state.state = 'open';
  return state;
}

export function defaultStateFor(device: ResolvedDevice): DeviceState {
  const explicit = EXPLICIT_DEFAULTS[device.role.id];
  return explicit ? structuredClone(explicit) : genericDefault(device);
}
