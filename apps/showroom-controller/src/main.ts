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
import { Controller } from './controller.js';
import { loadReleaseManifest } from './release.js';
import { buildHttpServer } from './http.js';
import { systemTopic } from '@ciirc/contracts';

async function main(): Promise<void> {
  const config = loadConfig();
  const log = createLogger(config.logLevel, 'showroom-controller');

  const site = loadSiteInventory(config.siteFile);
  const profiles = loadDeviceProfiles(config.profilesDir);
  const environment = loadEnvironment(config.environmentFile);
  const devices = resolveDevices(site, profiles, environment);
  const scenarios = loadScenarios(config.scenariosDir);
  const release = loadReleaseManifest(config.releaseManifest, log);

  const bus = new MqttBus(
    {
      url: config.mqttUrl,
      username: config.mqttUsername,
      password: config.mqttPassword,
      clientId: `ciirc-showroom-controller-${config.siteId}`,
      will: {
        topic: systemTopic(config.siteId, 'status'),
        payload: JSON.stringify({ controller: 'offline' }),
      },
    },
    log,
  );
  await bus.connect();

  const controller = new Controller({
    bus,
    site,
    devices,
    release,
    z2mBaseTopic: config.z2mBaseTopic,
    offlineTimeoutMs: config.offlineTimeoutMs,
    log,
  });
  controller.start();

  const app = await buildHttpServer({
    controller,
    token: config.token,
    simulatorUrl: config.simulatorUrl,
    simulatorToken: config.simulatorToken,
    scenarioIds: [...scenarios.keys()],
    log,
    platformVersion: release.platform_version,
  });
  await app.listen({ host: config.httpHost, port: config.httpPort });
  log.info({ port: config.httpPort }, 'showroom-controller HTTP listening');

  const shutdown = async (signal: string): Promise<void> => {
    log.info({ signal }, 'shutting down');
    controller.stop();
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
  console.error('showroom-controller failed to start:', err);
  process.exit(1);
});
