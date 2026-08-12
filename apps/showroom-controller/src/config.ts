import { join } from 'node:path';
import { z } from 'zod';

const EnvSchema = z.object({
  MQTT_URL: z.string().default('mqtt://mosquitto:1883'),
  MQTT_USERNAME: z.string().default('showroom-controller'),
  MQTT_PASSWORD: z.string().min(1, 'MQTT_PASSWORD is required'),
  SITE_ID: z.string().default('ciirc-showroom'),
  ENVIRONMENT: z.enum(['development', 'staging', 'production']).default('development'),
  INVENTORY_DIR: z.string().default('/app/inventory'),
  RELEASE_MANIFEST: z.string().default('/app/release-manifest.json'),
  ZIGBEE2MQTT_BASE_TOPIC: z.string().default('zigbee2mqtt'),
  HTTP_HOST: z.string().default('0.0.0.0'),
  HTTP_PORT: z.coerce.number().int().positive().default(3000),
  CONTROLLER_TOKEN: z.string().min(1, 'CONTROLLER_TOKEN is required'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),
  /** Seconds after which a role with no state/availability is considered offline. */
  OFFLINE_TIMEOUT_S: z.coerce.number().int().positive().default(300),
  /** Device simulator API (used to proxy scenario runs in dev/staging). */
  SIMULATOR_URL: z.string().default('http://device-simulator:3001'),
  SIMULATOR_TOKEN: z.string().default(''),
});

export interface ControllerConfig {
  mqttUrl: string;
  mqttUsername: string;
  mqttPassword: string;
  siteId: string;
  environment: 'development' | 'staging' | 'production';
  siteFile: string;
  profilesDir: string;
  environmentFile: string;
  scenariosDir: string;
  releaseManifest: string;
  z2mBaseTopic: string;
  httpHost: string;
  httpPort: number;
  token: string;
  logLevel: string;
  offlineTimeoutMs: number;
  simulatorUrl: string;
  simulatorToken: string;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): ControllerConfig {
  const parsed = EnvSchema.parse(env);
  return {
    mqttUrl: parsed.MQTT_URL,
    mqttUsername: parsed.MQTT_USERNAME,
    mqttPassword: parsed.MQTT_PASSWORD,
    siteId: parsed.SITE_ID,
    environment: parsed.ENVIRONMENT,
    siteFile: join(parsed.INVENTORY_DIR, 'sites', `${parsed.SITE_ID}.yaml`),
    profilesDir: join(parsed.INVENTORY_DIR, 'device-profiles'),
    environmentFile: join(parsed.INVENTORY_DIR, 'environments', `${parsed.ENVIRONMENT}.yaml`),
    scenariosDir: join(parsed.INVENTORY_DIR, 'scenarios'),
    releaseManifest: parsed.RELEASE_MANIFEST,
    z2mBaseTopic: parsed.ZIGBEE2MQTT_BASE_TOPIC,
    httpHost: parsed.HTTP_HOST,
    httpPort: parsed.HTTP_PORT,
    token: parsed.CONTROLLER_TOKEN,
    logLevel: parsed.LOG_LEVEL,
    offlineTimeoutMs: parsed.OFFLINE_TIMEOUT_S * 1000,
    simulatorUrl: parsed.SIMULATOR_URL,
    simulatorToken: parsed.SIMULATOR_TOKEN,
  };
}
