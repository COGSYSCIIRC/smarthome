import type { HaComponent } from './device-profile.js';

/**
 * Deterministic identity generation for Home Assistant entities and MQTT
 * discovery. These functions are the single source of truth for stable ids —
 * both the controller (discovery) and tests depend on them.
 */

/** Vendor prefix used across all canonical identifiers. */
export const VENDOR = 'ciirc';

/**
 * Stable `unique_id` for a discovery object.
 * Example: (`ciirc-showroom`, `entrance_presence`, `occupancy`)
 *   -> `ciirc_showroom_entrance_presence_occupancy`
 */
export function uniqueId(siteId: string, roleId: string, capabilityKey: string): string {
  return `${slug(siteId)}_${roleId}_${capabilityKey}`;
}

/**
 * Default Home Assistant `entity_id`.
 * The primary capability of a role produces `<component>.ciirc_<entity_slug>`;
 * extra capabilities append the capability key.
 * Example: (`binary_sensor`, `entrance_presence`, primary)
 *   -> `binary_sensor.ciirc_entrance_presence`
 */
export function entityId(
  component: HaComponent,
  entitySlug: string,
  capabilityKey: string | null,
): string {
  const object = capabilityKey
    ? `${VENDOR}_${entitySlug}_${capabilityKey}`
    : `${VENDOR}_${entitySlug}`;
  return `${component}.${object}`;
}

/**
 * Object id (the part after the component) — used as discovery `object_id`.
 */
export function objectId(entitySlug: string, capabilityKey: string | null): string {
  return capabilityKey ? `${VENDOR}_${entitySlug}_${capabilityKey}` : `${VENDOR}_${entitySlug}`;
}

/** Convert a kebab-case id to snake_case for use inside identifiers. */
function slug(value: string): string {
  return value.replace(/-/g, '_');
}
