import type { Capability, DeviceProfile } from './device-profile.js';
import { getCapability } from './device-profile.js';
import { roleEntitySlug, type Role, type SiteInventory } from './inventory.js';
import { entityId, objectId, uniqueId, VENDOR } from './entity-id.js';
import { AVAILABLE, canonicalTopic, discoveryTopic, UNAVAILABLE } from './mqtt.js';

export interface DiscoveryOrigin {
  name: string;
  sw_version: string;
  support_url: string;
}

export interface DiscoveryResult {
  component: string;
  object_id: string;
  unique_id: string;
  /** homeassistant/<component>/<object_id>/config */
  topic: string;
  /** Default entity id this discovery produces (documentation / assertions). */
  default_entity_id: string;
  config: Record<string, unknown>;
}

/**
 * Build the Home Assistant MQTT discovery payload for one capability of a role.
 * The controller publishes these (retained) — Zigbee2MQTT discovery is disabled
 * so the normalization layer always owns entity identity.
 */
export function buildDiscovery(
  site: SiteInventory,
  role: Role,
  profile: DeviceProfile,
  capabilityKey: string,
  origin: DiscoveryOrigin,
): DiscoveryResult {
  const capability = getCapability(profile, capabilityKey);
  const isPrimary = capabilityKey === role.capability;
  const entitySlug = roleEntitySlug(role);
  const suffix = isPrimary ? null : capabilityKey;

  const uid = uniqueId(site.id, role.id, capabilityKey);
  const oid = objectId(entitySlug, suffix);
  const stateTopic = canonicalTopic(site.id, role.id, 'state');
  const commandTopic = canonicalTopic(site.id, role.id, 'set');
  const availabilityTopic = canonicalTopic(site.id, role.id, 'availability');

  // Home Assistant derives entity_id from slug(device.name [+ entity.name]) and
  // ignores `object_id` in MQTT discovery. We name the device so it slugifies to
  // `ciirc_<entity_slug>`, omit the primary entity name (it inherits the device
  // name) and name secondaries by capability. This yields the mandated stable
  // entity ids (e.g. binary_sensor.ciirc_entrance_presence). `suggested_area` is
  // intentionally NOT set, as it would prefix the entity_id with the area.
  const deviceName = `${VENDOR.toUpperCase()} ${humanize(entitySlug)}`;
  const base: Record<string, unknown> = {
    unique_id: uid,
    object_id: oid,
    availability_topic: availabilityTopic,
    payload_available: AVAILABLE,
    payload_not_available: UNAVAILABLE,
    device: {
      identifiers: [`${VENDOR}_${site.id.replace(/-/g, '_')}_${role.id}`],
      name: deviceName,
      manufacturer: 'CIIRC',
      model: profile.name,
      via_device: `${VENDOR}_showroom_controller`,
    },
    origin: {
      name: origin.name,
      sw: origin.sw_version,
      url: origin.support_url,
    },
  };
  // Explicit `name: null` marks the primary as the device's main entity, so its
  // entity_id is exactly slug(device.name) with no device_class suffix appended.
  // Secondaries get a capability name (-> device.name + capability suffix).
  base.name = isPrimary ? null : humanize(capabilityKey);

  const config = withComponentConfig(base, capability, {
    stateTopic,
    commandTopic,
  });

  return {
    component: capability.component,
    object_id: oid,
    unique_id: uid,
    topic: discoveryTopic(capability.component, oid),
    default_entity_id: entityId(capability.component, entitySlug, suffix),
    config,
  };
}

/** "entrance_presence" -> "Entrance Presence" (drives HA entity_id slug). */
function humanize(slug: string): string {
  return slug
    .split(/[_-]/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

interface Topics {
  stateTopic: string;
  commandTopic: string;
}

function withComponentConfig(
  base: Record<string, unknown>,
  capability: Capability,
  topics: Topics,
): Record<string, unknown> {
  const prop = capability.source_property;
  const config = { ...base };

  switch (capability.component) {
    case 'binary_sensor':
      config.state_topic = topics.stateTopic;
      config.value_template = `{{ 'ON' if value_json.${prop} else 'OFF' }}`;
      config.payload_on = 'ON';
      config.payload_off = 'OFF';
      if (capability.device_class) config.device_class = capability.device_class;
      break;

    case 'sensor':
      config.state_topic = topics.stateTopic;
      config.value_template = `{{ value_json.${prop} }}`;
      if (capability.device_class) config.device_class = capability.device_class;
      if (capability.unit) config.unit_of_measurement = capability.unit;
      config.state_class =
        capability.device_class === 'energy' ? 'total_increasing' : 'measurement';
      break;

    case 'switch':
      config.state_topic = topics.stateTopic;
      config.value_template = `{{ value_json.${prop} }}`;
      config.command_topic = topics.commandTopic;
      config.payload_on = JSON.stringify({ [prop]: 'ON' });
      config.payload_off = JSON.stringify({ [prop]: 'OFF' });
      config.state_on = 'ON';
      config.state_off = 'OFF';
      if (capability.device_class) config.device_class = capability.device_class;
      break;

    case 'light':
      // JSON schema: canonical state doubles as the HA json light document.
      config.schema = 'json';
      config.state_topic = topics.stateTopic;
      config.command_topic = topics.commandTopic;
      config.brightness = capability.brightness ?? true;
      config.supported_color_modes = capability.color ? ['rgb'] : ['brightness'];
      break;

    case 'cover':
      config.state_topic = topics.stateTopic;
      config.value_template = `{{ value_json.state }}`;
      config.state_open = 'open';
      config.state_closed = 'closed';
      config.state_opening = 'opening';
      config.state_closing = 'closing';
      config.position_topic = topics.stateTopic;
      config.position_template = `{{ value_json.${prop} }}`;
      config.set_position_topic = topics.commandTopic;
      config.set_position_template = `{"${prop}": {{ position }} }`;
      config.command_topic = topics.commandTopic;
      config.payload_open = JSON.stringify({ [prop]: 100 });
      config.payload_close = JSON.stringify({ [prop]: 0 });
      config.payload_stop = JSON.stringify({ stop: true });
      if (capability.device_class) config.device_class = capability.device_class;
      break;
  }

  return config;
}
