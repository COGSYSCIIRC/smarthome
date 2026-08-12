export * from './device-profile.js';
export * from './environment.js';
export * from './inventory.js';
export * from './scenario.js';
export * from './mqtt.js';
export * from './discovery.js';
export * from './entity-id.js';
export * from './duration.js';
export * from './redaction.js';
export * from './json-schema.js';
export * from './loader.js';
export * from './resolve.js';
export * from './production-gate.js';

/** Platform-wide constants. */
export const PLATFORM = {
  name: 'CIIRC Smart Home Showroom Platform',
  controllerOriginName: 'CIIRC Showroom Controller',
  supportUrl: 'https://ciirc.cvut.cz',
} as const;
