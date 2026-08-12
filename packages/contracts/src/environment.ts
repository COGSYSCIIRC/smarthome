import { z } from 'zod';

/** The three implemented drivers. No others are supported. */
export const DriverSchema = z.enum(['simulator', 'zigbee2mqtt', 'mqtt']);
export type Driver = z.infer<typeof DriverSchema>;

export const EnvironmentNameSchema = z.enum(['development', 'staging', 'production']);
export type EnvironmentName = z.infer<typeof EnvironmentNameSchema>;

/** A binding to the built-in device simulator. */
export const SimulatorBindingSchema = z
  .object({
    driver: z.literal('simulator'),
  })
  .strict();

/** A binding to a real Zigbee device exposed through Zigbee2MQTT. */
export const Zigbee2MqttBindingSchema = z
  .object({
    driver: z.literal('zigbee2mqtt'),
    ieee_address: z
      .string()
      .regex(/^0x[0-9a-fA-F]{16}$/, 'ieee_address must be 0x + 16 hex digits'),
    friendly_name: z.string().min(1),
    expected_model: z.string().min(1).optional(),
    options: z.record(z.unknown()).default({}),
    groups: z.array(z.string()).default([]),
    bindings: z.array(z.string()).default([]),
  })
  .strict();

/** A binding to a generic MQTT device (ESP32, BLE/USB gateways, ...). */
export const GenericMqttBindingSchema = z
  .object({
    driver: z.literal('mqtt'),
    state_topic: z.string().min(1),
    command_topic: z.string().min(1).optional(),
    availability_topic: z.string().min(1).optional(),
  })
  .strict();

export const BindingSchema = z.discriminatedUnion('driver', [
  SimulatorBindingSchema,
  Zigbee2MqttBindingSchema,
  GenericMqttBindingSchema,
]);
export type Binding = z.infer<typeof BindingSchema>;
export type SimulatorBinding = z.infer<typeof SimulatorBindingSchema>;
export type Zigbee2MqttBinding = z.infer<typeof Zigbee2MqttBindingSchema>;
export type GenericMqttBinding = z.infer<typeof GenericMqttBindingSchema>;

/**
 * Environment bindings map every logical role to a concrete driver. The
 * `production` environment additionally carries a `commissioned` safety flag.
 */
export const EnvironmentSchema = z
  .object({
    environment: EnvironmentNameSchema,
    site: z.string().min(1),
    /**
     * Production safety gate. Must be `true` before a production deploy is
     * allowed. Development/staging default to false and are not gated.
     */
    commissioned: z.boolean().default(false),
    bindings: z.record(z.string().regex(/^[a-z0-9_]+$/), BindingSchema),
  })
  .strict();
export type Environment = z.infer<typeof EnvironmentSchema>;
