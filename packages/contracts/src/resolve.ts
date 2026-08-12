import type { Capability, DeviceProfile } from './device-profile.js';
import { getCapability } from './device-profile.js';
import type { Role, SiteInventory } from './inventory.js';
import { roleEntitySlug } from './inventory.js';
import type { Binding, Environment } from './environment.js';

/** A capability of a role resolved to its concrete profile definition. */
export interface ResolvedCapability {
  key: string;
  capability: Capability;
  isPrimary: boolean;
}

/**
 * A fully resolved logical device: role + profile + capabilities + the driver
 * binding for a given environment. This is the shared runtime model used by the
 * controller (discovery/normalization) and the simulator.
 */
export interface ResolvedDevice {
  role: Role;
  profile: DeviceProfile;
  entitySlug: string;
  primary: ResolvedCapability;
  capabilities: ResolvedCapability[];
  binding: Binding;
}

/**
 * Cross-validate the inventory and produce the resolved device list. Throws an
 * aggregated error if anything is inconsistent (missing profile / capability /
 * binding, or environment/site mismatch).
 */
export function resolveDevices(
  site: SiteInventory,
  profiles: Map<string, DeviceProfile>,
  environment: Environment,
): ResolvedDevice[] {
  const errors: string[] = [];

  if (environment.site !== site.id) {
    errors.push(`environment.site "${environment.site}" does not match site id "${site.id}"`);
  }

  const devices: ResolvedDevice[] = [];

  for (const role of site.roles) {
    const profile = profiles.get(role.profile);
    if (!profile) {
      errors.push(`role "${role.id}" references unknown profile "${role.profile}"`);
      continue;
    }

    let primary: ResolvedCapability | undefined;
    const capabilities: ResolvedCapability[] = [];
    try {
      const cap = getCapability(profile, role.capability);
      primary = { key: role.capability, capability: cap, isPrimary: true };
      capabilities.push(primary);
    } catch (err) {
      errors.push(`role "${role.id}": ${(err as Error).message}`);
    }

    for (const extraKey of role.extra_capabilities) {
      try {
        const cap = getCapability(profile, extraKey);
        capabilities.push({ key: extraKey, capability: cap, isPrimary: false });
      } catch (err) {
        errors.push(`role "${role.id}": ${(err as Error).message}`);
      }
    }

    const binding = environment.bindings[role.id];
    if (!binding) {
      errors.push(`role "${role.id}" has no binding in environment "${environment.environment}"`);
    }

    if (primary && binding) {
      devices.push({
        role,
        profile,
        entitySlug: roleEntitySlug(role),
        primary,
        capabilities,
        binding,
      });
    }
  }

  // Bindings that reference unknown roles are drift, but a hard config error here.
  const roleIds = new Set(site.roles.map((r) => r.id));
  for (const boundRole of Object.keys(environment.bindings)) {
    if (!roleIds.has(boundRole)) {
      errors.push(`environment binding references unknown role "${boundRole}"`);
    }
  }

  if (errors.length > 0) {
    throw new Error(`Inventory resolution failed:\n${errors.map((e) => `  - ${e}`).join('\n')}`);
  }

  return devices;
}
