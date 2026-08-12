import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

// Absolute path to the repository-level inventory/ directory.
// This file lives at docs/.vitepress/data/, so the repo root is three levels up.
const here = path.dirname(fileURLToPath(import.meta.url));
export const INVENTORY_DIR = path.resolve(here, '../../../inventory');

export interface Capability {
  key: string;
  component: string;
  device_class?: string;
  unit?: string;
  source_property: string;
  value_type: string;
  commandable?: boolean;
  brightness?: boolean;
  color?: boolean;
  min?: number;
  max?: number;
  values?: string[];
}

export interface DeviceProfile {
  id: string;
  name: string;
  category: string;
  expected_models: string[];
  capabilities: Capability[];
}

export interface SiteArea {
  id: string;
  name: string;
}

export interface SiteRole {
  id: string;
  display_name: string;
  area: string;
  profile: string;
  capability: string;
  extra_capabilities: string[];
  entity_slug?: string;
  required: boolean;
}

export type Point2D = [number, number];

export interface ConstructionLayer {
  id: string;
  order: number;
  name: string;
  element: string;
  profile: string;
  spacing_mm?: number;
  sketch?: string;
  note?: string;
}

export interface FloorRoom {
  id: string;
  name: string;
  areas: string[];
  polygon: Point2D[];
  height_mm?: number;
  area_m2?: number;
  outdoor?: boolean;
}

export interface FloorObstacle {
  id: string;
  name: string;
  kind?: 'column' | 'shaft' | 'fixture';
  polygon: Point2D[];
  height_mm?: number;
}

export interface FloorOpening {
  id: string;
  kind: 'door' | 'window' | 'pass';
  from: Point2D;
  to: Point2D;
  sill_mm?: number;
  height_mm: number;
  note?: string;
}

export interface FloorPlan {
  units: 'mm';
  footprint: {
    length_mm: number;
    width_mm: number;
    wall_height_mm: number;
    wall_thickness_mm: number;
  };
  grid?: { module_mm: number };
  construction: ConstructionLayer[];
  rooms: FloorRoom[];
  obstacles?: FloorObstacle[];
  openings?: FloorOpening[];
}

export interface Site {
  schema_version: number;
  id: string;
  name: string;
  institution: string;
  location: {
    address: string;
    latitude: number;
    longitude: number;
    timezone: string;
    currency: string;
  };
  areas: SiteArea[];
  roles: SiteRole[];
  floor_plan?: FloorPlan;
}

export interface EnvBinding {
  role: string;
  driver: string;
  ieee_address?: string;
  friendly_name?: string;
  expected_model?: string;
}

export interface Environment {
  environment: string;
  site: string;
  commissioned: boolean;
  bindings: EnvBinding[];
}

export interface ScenarioStep {
  raw: string;
}

export interface Scenario {
  id: string;
  name: string;
  description: string;
  steps: ScenarioStep[];
}

export interface Inventory {
  profiles: DeviceProfile[];
  site: Site;
  environments: Environment[];
  scenarios: Scenario[];
}

function readYaml<T>(file: string): T {
  return parse(fs.readFileSync(file, 'utf-8')) as T;
}

function listYaml(dir: string): string[] {
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.yaml') || f.endsWith('.yml'))
    .sort()
    .map((f) => path.join(dir, f));
}

export function readProfiles(): DeviceProfile[] {
  return listYaml(path.join(INVENTORY_DIR, 'device-profiles')).map((file) => {
    const raw = readYaml<any>(file);
    const capabilities: Capability[] = Object.entries(raw.capabilities || {}).map(
      ([key, value]: [string, any]) => ({ key, ...value }),
    );
    return {
      id: raw.id,
      name: raw.name,
      category: raw.category,
      expected_models: raw.expected_models || [],
      capabilities,
    };
  });
}

export function readSite(): Site {
  return readYaml<Site>(path.join(INVENTORY_DIR, 'sites', 'ciirc-showroom.yaml'));
}

export function readEnvironments(): Environment[] {
  return listYaml(path.join(INVENTORY_DIR, 'environments')).map((file) => {
    const raw = readYaml<any>(file);
    const bindings: EnvBinding[] = Object.entries(raw.bindings || {}).map(
      ([role, value]: [string, any]) => ({ role, ...value }),
    );
    return {
      environment: raw.environment,
      site: raw.site,
      commissioned: raw.commissioned,
      bindings,
    };
  });
}

function describeStep(step: any): string {
  if (step.wait !== undefined) {
    return `wait ${step.wait}`;
  }
  if (step.availability) {
    const a = step.availability;
    return `availability ${a.role} → ${a.online ? 'online' : 'offline'}`;
  }
  if (step.set) {
    const s = step.set;
    const values = Object.entries(s.values || {})
      .map(([k, v]) => `${k}=${v}`)
      .join(', ');
    return `set ${s.role} → ${values}`;
  }
  return JSON.stringify(step);
}

export function readScenarios(): Scenario[] {
  return listYaml(path.join(INVENTORY_DIR, 'scenarios')).map((file) => {
    const raw = readYaml<any>(file);
    return {
      id: raw.id,
      name: raw.name,
      description: raw.description,
      steps: (raw.steps || []).map((s: any) => ({ raw: describeStep(s) })),
    };
  });
}

export function readInventory(): Inventory {
  return {
    profiles: readProfiles(),
    site: readSite(),
    environments: readEnvironments(),
    scenarios: readScenarios(),
  };
}

// Glob patterns for VitePress data-loader watch (relative to project root = docs/).
export const INVENTORY_WATCH = [
  path.join(INVENTORY_DIR, 'device-profiles', '*.yaml'),
  path.join(INVENTORY_DIR, 'sites', '*.yaml'),
  path.join(INVENTORY_DIR, 'environments', '*.yaml'),
  path.join(INVENTORY_DIR, 'scenarios', '*.yaml'),
];
