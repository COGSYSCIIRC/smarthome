#!/usr/bin/env node
/**
 * Inventory validation CLI (used by `npm run inventory:validate`, validate.sh and CI).
 *
 * Validates the site inventory, device profiles and every environment against
 * the schemas, and cross-resolves devices. Prints the production safety-gate
 * result. With `--production-gate` it exits non-zero if the gate is not satisfied
 * (used by the production deploy path).
 */
import { join } from 'node:path';
import {
  loadDeviceProfiles,
  loadEnvironment,
  loadScenarios,
  loadSiteInventory,
  productionSafetyGate,
  resolveDevices,
} from '@ciirc/contracts';

const inventoryDir = process.env.INVENTORY_DIR ?? 'inventory';
const siteId = process.env.SITE_ID ?? 'ciirc-showroom';
const productionGate = process.argv.includes('--production-gate');

function fail(message: string): never {
  console.error(`✗ ${message}`);
  process.exit(1);
}

try {
  const site = loadSiteInventory(join(inventoryDir, 'sites', `${siteId}.yaml`));
  console.log(`✓ site inventory "${site.id}" (${site.roles.length} roles)`);

  const profiles = loadDeviceProfiles(join(inventoryDir, 'device-profiles'));
  console.log(`✓ device profiles (${profiles.size})`);

  const scenarios = loadScenarios(join(inventoryDir, 'scenarios'));
  console.log(`✓ scenarios (${scenarios.size})`);

  for (const env of ['development', 'staging', 'production'] as const) {
    const environment = loadEnvironment(join(inventoryDir, 'environments', `${env}.yaml`));
    const devices = resolveDevices(site, profiles, environment);
    console.log(`✓ environment "${env}" resolves ${devices.length} devices`);

    if (env === 'production') {
      const gate = productionSafetyGate(site, environment);
      if (gate.ok) {
        console.log('✓ production safety gate: PASS (commissioned)');
      } else {
        console.log('• production safety gate: BLOCKED (expected until commissioned):');
        for (const v of gate.violations) console.log(`    - ${v}`);
        if (productionGate) {
          fail('production safety gate not satisfied — refusing production deploy');
        }
      }
    }
  }

  console.log('✓ inventory validation passed');
} catch (err) {
  fail((err as Error).message);
}
