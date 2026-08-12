import { join } from 'node:path';
import { z } from 'zod';

const EnvSchema = z.object({
  MQTT_URL: z.string().default('mqtt://mosquitto:1883'),
  MQTT_USERNAME: z.string().default('device-simulator'),
  MQTT_PASSWORD: z.string().min(1, 'MQTT_PASSWORD is required'),
  SITE_ID: z.string().default('ciirc-showroom'),
  ENVIRONMENT: z.enum(['development', 'staging', 'production']).default('development'),
  INVENTORY_DIR: z.string().default('/app/inventory'),
  RUNTIME_DIR: z.string().default('/data'),
  HTTP_HOST: z.string().default('0.0.0.0'),
  HTTP_PORT: z.coerce.number().int().positive().default(3001),
  SIMULATOR_TOKEN: z.string().min(1, 'SIMULATOR_TOKEN is required'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),
  /** Artificial command/publish latency in ms (simulates real device delay). */
  SIMULATED_LATENCY_MS: z.coerce.number().int().min(0).default(0),
});

export interface SimulatorConfig {
  mqttUrl: string;
  mqttUsername: string;
  mqttPassword: string;
  siteId: string;
  environment: 'development' | 'staging' | 'production';
  siteFile: string;
  profilesDir: string;
  environmentFile: string;
  scenariosDir: string;
  stateFile: string;
  httpHost: string;
  httpPort: number;
  token: string;
  logLevel: string;
  latencyMs: number;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): SimulatorConfig {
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
    stateFile: join(parsed.RUNTIME_DIR, 'simulator-state.json'),
    httpHost: parsed.HTTP_HOST,
    httpPort: parsed.HTTP_PORT,
    token: parsed.SIMULATOR_TOKEN,
    logLevel: parsed.LOG_LEVEL,
    latencyMs: parsed.SIMULATED_LATENCY_MS,
  };
}
