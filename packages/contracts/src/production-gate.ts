import type { Environment } from './environment.js';
import type { SiteInventory } from './inventory.js';

export interface GateResult {
  ok: boolean;
  violations: string[];
}

/** IEEE addresses that are considered placeholders / fake and must be rejected. */
const PLACEHOLDER_IEEE = /^0x0{16}$/i;
const FORBIDDEN_TOKENS = /(dead|beef|test|1234567890|abcdef)/i;

/**
 * Production deployment safety gate. Refuses production deployment while the
 * inventory is not fully commissioned with real hardware bindings. This is an
 * intentional safety barrier against deploying a fabricated hardware state.
 */
export function productionSafetyGate(site: SiteInventory, environment: Environment): GateResult {
  const violations: string[] = [];

  if (environment.environment !== 'production') {
    violations.push(`expected production environment, got "${environment.environment}"`);
  }

  if (!environment.commissioned) {
    violations.push('inventory is not commissioned (commissioned: false)');
  }

  for (const role of site.roles) {
    if (!role.required) continue;
    const binding = environment.bindings[role.id];
    if (!binding) {
      violations.push(`required role "${role.id}" has no binding`);
      continue;
    }
    if (binding.driver === 'simulator') {
      violations.push(`required role "${role.id}" still uses the simulator driver in production`);
      continue;
    }
    if (binding.driver === 'zigbee2mqtt') {
      if (PLACEHOLDER_IEEE.test(binding.ieee_address)) {
        violations.push(
          `required role "${role.id}" uses a placeholder IEEE address (${binding.ieee_address})`,
        );
      } else if (FORBIDDEN_TOKENS.test(binding.ieee_address)) {
        violations.push(
          `required role "${role.id}" uses a fictional IEEE address (${binding.ieee_address})`,
        );
      }
    }
  }

  return { ok: violations.length === 0, violations };
}
