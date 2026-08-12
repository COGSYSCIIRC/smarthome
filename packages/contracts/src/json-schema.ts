import { zodToJsonSchema } from 'zod-to-json-schema';
import { DeviceProfileSchema } from './device-profile.js';
import { SiteInventorySchema } from './inventory.js';
import { EnvironmentSchema } from './environment.js';
import { ScenarioSchema } from './scenario.js';

/** Generate JSON Schema documents for the inventory contracts (docs + tooling). */
export function inventoryJsonSchemas(): Record<string, unknown> {
  return {
    'device-profile': zodToJsonSchema(DeviceProfileSchema, 'DeviceProfile'),
    'site-inventory': zodToJsonSchema(SiteInventorySchema, 'SiteInventory'),
    environment: zodToJsonSchema(EnvironmentSchema, 'Environment'),
    scenario: zodToJsonSchema(ScenarioSchema, 'Scenario'),
  };
}
