import { z } from 'zod';

/**
 * Home Assistant MQTT component types that a capability can map onto.
 * These are the only components the platform normalizes to.
 */
export const HaComponentSchema = z.enum(['binary_sensor', 'sensor', 'light', 'cover', 'switch']);
export type HaComponent = z.infer<typeof HaComponentSchema>;

/**
 * Runtime value type of a capability's source property. Used by the simulator
 * and controller for validation / normalization.
 */
export const CapabilityValueTypeSchema = z.enum(['boolean', 'number', 'string', 'enum']);
export type CapabilityValueType = z.infer<typeof CapabilityValueTypeSchema>;

/**
 * A single capability exposed by a device profile. A capability maps a
 * `source_property` on the canonical device state to a Home Assistant entity
 * (component + device_class + unit).
 */
export const CapabilitySchema = z
  .object({
    component: HaComponentSchema,
    device_class: z.string().min(1).optional(),
    unit: z.string().min(1).optional(),
    /** Property name inside the canonical device state document. */
    source_property: z.string().min(1),
    value_type: CapabilityValueTypeSchema.default('number'),
    /** Whether Home Assistant may send commands for this capability. */
    commandable: z.boolean().default(false),
    /** Allowed values for enum capabilities (e.g. cover state). */
    values: z.array(z.string().min(1)).optional(),
    /** Optional numeric bounds used for validation and simulation. */
    min: z.number().optional(),
    max: z.number().optional(),
    /** For lights: whether brightness / rgb color are supported. */
    brightness: z.boolean().optional(),
    color: z.boolean().optional(),
  })
  .strict();
export type Capability = z.infer<typeof CapabilitySchema>;

export const DeviceCategorySchema = z.enum([
  'sensor',
  'binary_sensor',
  'light',
  'cover',
  'switch',
  'meter',
]);
export type DeviceCategory = z.infer<typeof DeviceCategorySchema>;

/**
 * A reusable device profile — the shape of a class of physical/simulated device.
 * Roles in the site inventory reference a profile and pick capabilities from it.
 */
export const DeviceProfileSchema = z
  .object({
    id: z.string().regex(/^[a-z0-9-]+$/, 'profile id must be kebab-case'),
    name: z.string().min(1),
    category: DeviceCategorySchema,
    /** Manufacturer model hints used for Zigbee model verification. */
    expected_models: z.array(z.string().min(1)).default([]),
    capabilities: z.record(z.string().regex(/^[a-z0-9_]+$/), CapabilitySchema),
  })
  .strict()
  .refine((p) => Object.keys(p.capabilities).length > 0, {
    message: 'profile must declare at least one capability',
    path: ['capabilities'],
  });
export type DeviceProfile = z.infer<typeof DeviceProfileSchema>;

/** Look up a capability on a profile, throwing a precise error if absent. */
export function getCapability(profile: DeviceProfile, key: string): Capability {
  const capability = profile.capabilities[key];
  if (!capability) {
    throw new Error(
      `Capability "${key}" not found on profile "${profile.id}" (available: ${Object.keys(
        profile.capabilities,
      ).join(', ')})`,
    );
  }
  return capability;
}
