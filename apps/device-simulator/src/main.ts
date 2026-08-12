import {
  loadDeviceProfiles,
  loadEnvironment,
  loadScenarios,
  loadSiteInventory,
  resolveDevices,
} from '@ciirc/contracts';
import { loadConfig } from './config.js';
import { createLogger } from './logger.js';
import { MqttBus } from './mqtt-bus.js';
import { Simulator } from './simulator.js';
import { StateStore } from './state-store.js';
import { buildHttpServer } from './http.js';

async function main(): Promise<void> {
  const config = loadConfig();
  const log = createLogger(config.logLevel, 'device-simulator');

  const site = loadSiteInventory(config.siteFile);
  const profiles = loadDeviceProfiles(config.profilesDir);
  const environment = loadEnvironment(config.environmentFile);
  const resolved = resolveDevices(site, profiles, environment);
  const scenarios = loadScenarios(config.scenariosDir);

  const bus = new MqttBus(
    {
      url: config.mqttUrl,
      username: config.mqttUsername,
      password: config.mqttPassword,
      clientId: `ciirc-device-simulator-${config.siteId}`,
    },
    log,
  );
  await bus.connect();

  const store = new StateStore(config.stateFile, log);
  const simulator = new Simulator(bus, resolved, store, log, config.latencyMs);
  simulator.init();
  simulator.start();

  const app = buildHttpServer({ simulator, scenarios, token: config.token, log });
  await app.listen({ host: config.httpHost, port: config.httpPort });
  log.info({ port: config.httpPort }, 'device-simulator HTTP listening');

  const shutdown = async (signal: string): Promise<void> => {
    log.info({ signal }, 'shutting down');
    try {
      await app.close();
      await bus.end();
    } finally {
      process.exit(0);
    }
  };
  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

main().catch((err) => {
  console.error('device-simulator failed to start:', err);
  process.exit(1);
});
