import { join } from 'node:path';
import { z } from 'zod';

const EnvSchema = z.object({
  HA_BASE_URL: z.string().default('http://homeassistant:8123'),
  // client_id must be a URL Home Assistant will accept for the auth flow.
  HA_CLIENT_ID: z.string().default('http://localhost:8080/'),
  OWNER_USERNAME: z.string().default('ciirc-admin'),
  KIOSK_USERNAME: z.string().default('showroom'),
  OWNER_NAME: z.string().default('CIIRC Admin'),
  KIOSK_NAME: z.string().default('Showroom Kiosk'),
  LANGUAGE: z.string().default('cs'),

  // Core config / location (CIIRC defaults).
  LOCATION_NAME: z.string().default('CIIRC Smart Home Showroom'),
  LATITUDE: z.coerce.number().default(50.1037711),
  LONGITUDE: z.coerce.number().default(14.3945119),
  ELEVATION: z.coerce.number().default(235),
  TIME_ZONE: z.string().default('Europe/Prague'),
  CURRENCY: z.string().default('CZK'),
  COUNTRY: z.string().default('CZ'),
  UNIT_SYSTEM: z.enum(['metric', 'us_customary']).default('metric'),

  // MQTT integration config entry.
  MQTT_HOST: z.string().default('mosquitto'),
  MQTT_PORT: z.coerce.number().int().positive().default(1883),
  MQTT_USERNAME: z.string().default('homeassistant'),
  MQTT_PASSWORD: z.string().min(1, 'MQTT_PASSWORD is required'),
  MQTT_DISCOVERY_PREFIX: z.string().default('homeassistant'),

  SECRETS_DIR: z.string().default('/run/secrets'),
  WAIT_TIMEOUT_S: z.coerce.number().int().positive().default(180),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),
});

export type RawEnv = z.infer<typeof EnvSchema>;

export interface BootstrapConfig extends RawEnv {
  credentialsFile: string;
  waitTimeoutMs: number;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): BootstrapConfig {
  const parsed = EnvSchema.parse(env);
  return {
    ...parsed,
    credentialsFile: join(parsed.SECRETS_DIR, 'bootstrap-credentials.txt'),
    waitTimeoutMs: parsed.WAIT_TIMEOUT_S * 1000,
  };
}
