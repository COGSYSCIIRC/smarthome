import { loadConfig } from './config.js';
import { createLogger } from './logger.js';
import { HaClient } from './ha-client.js';
import { Bootstrap, fileCredentialStore } from './bootstrap.js';

async function main(): Promise<void> {
  const config = loadConfig();
  const log = createLogger(config.LOG_LEVEL, 'ha-bootstrap');

  const client = new HaClient(config.HA_BASE_URL, config.HA_CLIENT_ID, log);
  const bootstrap = new Bootstrap(client, config, fileCredentialStore(config.credentialsFile), log);

  const summary = await bootstrap.run();
  log.info({ summary }, 'ha-bootstrap finished');
  // ha-bootstrap is a run-once job; exit cleanly so Compose does not restart it.
  process.exit(0);
}

main().catch((err) => {
  console.error('ha-bootstrap failed:', err);
  process.exit(1);
});
