import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { parse as parseYaml } from 'yaml';
import { z, type ZodTypeAny } from 'zod';
import { DeviceProfileSchema, type DeviceProfile } from './device-profile.js';
import { SiteInventorySchema, type SiteInventory } from './inventory.js';
import { EnvironmentSchema, type Environment } from './environment.js';
import { ScenarioSchema, type Scenario } from './scenario.js';

function readYaml<S extends ZodTypeAny>(schema: S, path: string): z.infer<S> {
  let raw: unknown;
  try {
    raw = parseYaml(readFileSync(path, 'utf8'));
  } catch (err) {
    throw new Error(`Failed to read/parse YAML at ${path}: ${(err as Error).message}`);
  }
  const result = schema.safeParse(raw);
  if (!result.success) {
    throw new Error(`Validation failed for ${path}:\n${formatIssues(result.error)}`);
  }
  return result.data;
}

function formatIssues(error: { issues: { path: (string | number)[]; message: string }[] }): string {
  return error.issues.map((i) => `  - ${i.path.join('.') || '(root)'}: ${i.message}`).join('\n');
}

function yamlFiles(dir: string): string[] {
  return readdirSync(dir)
    .filter((f) => f.endsWith('.yaml') || f.endsWith('.yml'))
    .sort()
    .map((f) => join(dir, f));
}

export function loadSiteInventory(path: string): SiteInventory {
  return readYaml(SiteInventorySchema, path);
}

export function loadEnvironment(path: string): Environment {
  return readYaml(EnvironmentSchema, path);
}

export function loadDeviceProfiles(dir: string): Map<string, DeviceProfile> {
  const map = new Map<string, DeviceProfile>();
  for (const file of yamlFiles(dir)) {
    const profile = readYaml(DeviceProfileSchema, file);
    if (map.has(profile.id)) {
      throw new Error(`Duplicate device profile id "${profile.id}" (${file})`);
    }
    map.set(profile.id, profile);
  }
  return map;
}

export function loadScenarios(dir: string): Map<string, Scenario> {
  const map = new Map<string, Scenario>();
  for (const file of yamlFiles(dir)) {
    const scenario = readYaml(ScenarioSchema, file);
    if (map.has(scenario.id)) {
      throw new Error(`Duplicate scenario id "${scenario.id}" (${file})`);
    }
    map.set(scenario.id, scenario);
  }
  return map;
}

export function loadScenario(path: string): Scenario {
  return readYaml(ScenarioSchema, path);
}
