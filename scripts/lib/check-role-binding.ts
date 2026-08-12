#!/usr/bin/env node
/** Exit 0 if the given role has a real (non-placeholder) zigbee2mqtt binding. */
import { join } from 'node:path';
import { loadEnvironment } from '@ciirc/contracts';

const role = process.argv[2];
if (!role) {
  console.error('usage: check-role-binding <role>');
  process.exit(2);
}

const dir = process.env.INVENTORY_DIR ?? 'inventory';
const env = loadEnvironment(join(dir, 'environments', 'production.yaml'));
const binding = env.bindings[role];

if (!binding) {
  console.error(`role "${role}" has no binding in production.yaml`);
  process.exit(1);
}
if (binding.driver !== 'zigbee2mqtt') {
  console.error(`role "${role}" is not a zigbee2mqtt device (driver: ${binding.driver})`);
  process.exit(1);
}
if (/^0x0{16}$/i.test(binding.ieee_address)) {
  console.error(`role "${role}" still uses a placeholder IEEE address`);
  process.exit(1);
}
process.exit(0);
