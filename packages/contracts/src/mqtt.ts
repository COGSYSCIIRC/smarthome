import { z } from 'zod';

/**
 * Canonical MQTT topic namespace. The controller normalizes every driver onto
 * these topics so Home Assistant only ever sees stable logical roles.
 */
export const CANONICAL_NS = 'ciirc/showroom/v1';
export const SIMULATOR_NS = 'ciirc/simulator/v1';
export const DISCOVERY_PREFIX = 'homeassistant';

export type CanonicalLeaf = 'state' | 'set' | 'availability' | 'metadata';
export type SystemLeaf = 'status' | 'release' | 'drift' | 'acceptance';
export type SimulatorLeaf = 'state' | 'set' | 'availability';

/** ciirc/showroom/v1/<site>/<role>/<leaf> */
export function canonicalTopic(siteId: string, roleId: string, leaf: CanonicalLeaf): string {
  return `${CANONICAL_NS}/${siteId}/${roleId}/${leaf}`;
}

/** ciirc/showroom/v1/<site>/system/<leaf> */
export function systemTopic(siteId: string, leaf: SystemLeaf): string {
  return `${CANONICAL_NS}/${siteId}/system/${leaf}`;
}

/** ciirc/simulator/v1/<role>/<leaf> */
export function simulatorTopic(roleId: string, leaf: SimulatorLeaf): string {
  return `${SIMULATOR_NS}/${roleId}/${leaf}`;
}

/** homeassistant/<component>/<object_id>/config */
export function discoveryTopic(component: string, objectId: string): string {
  return `${DISCOVERY_PREFIX}/${component}/${objectId}/config`;
}

/** Standard availability payload values. */
export const AVAILABLE = 'online';
export const UNAVAILABLE = 'offline';

/** A command payload as received on a `/set` topic. */
export const CommandPayloadSchema = z.record(z.unknown());
export type CommandPayload = z.infer<typeof CommandPayloadSchema>;

/**
 * Canonical device state document published on `/state`. Free-form record of
 * `source_property -> value`, validated against the profile at runtime.
 */
export const StatePayloadSchema = z.record(
  z.union([z.string(), z.number(), z.boolean(), z.null(), z.record(z.number())]),
);
export type StatePayload = z.infer<typeof StatePayloadSchema>;
