import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import {
  EnvironmentSchema,
  loadDeviceProfiles,
  loadEnvironment,
  loadScenarios,
  loadSiteInventory,
  resolveDevices,
  type Environment,
  type ResolvedDevice,
  type SiteInventory,
} from '@ciirc/contracts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
export const inv = join(root, 'inventory');

export const site: SiteInventory = loadSiteInventory(join(inv, 'sites', 'ciirc-showroom.yaml'));
export const profiles = loadDeviceProfiles(join(inv, 'device-profiles'));
export const scenarios = loadScenarios(join(inv, 'scenarios'));

export function devDevices(): ResolvedDevice[] {
  const env = loadEnvironment(join(inv, 'environments', 'development.yaml'));
  return resolveDevices(site, profiles, env);
}

/** A synthetic fully-commissioned zigbee environment for driver tests. */
export function zigbeeDevices(): ResolvedDevice[] {
  const base = loadEnvironment(join(inv, 'environments', 'production.yaml'));
  const commissioned: Environment = EnvironmentSchema.parse({
    ...base,
    commissioned: true,
    bindings: Object.fromEntries(
      Object.entries(base.bindings).map(([role, b], i) => [
        role,
        b.driver === 'zigbee2mqtt'
          ? { ...b, ieee_address: `0x00124b00${(2000000 + i).toString(16).padStart(8, '0')}` }
          : b,
      ]),
    ),
  });
  // Driver tests exercise the zigbee2mqtt provisioning path only; the production
  // inventory now also carries WiFi/Homematic roles bound via the mqtt driver,
  // which this helper intentionally excludes.
  return resolveDevices(site, profiles, commissioned).filter(
    (d) => d.binding.driver === 'zigbee2mqtt',
  );
}

export interface Published {
  topic: string;
  payload: string;
  retain: boolean;
}

export class FakeBus {
  public published: Published[] = [];
  public subs: { filter: string; handler: (t: string, p: Buffer) => void }[] = [];
  public connected = true;

  publish(topic: string, payload: string, retain = false): void {
    this.published.push({ topic, payload, retain });
  }
  subscribe(filter: string, handler: (t: string, p: Buffer) => void): void {
    this.subs.push({ filter, handler });
  }
  emit(topic: string, payload: string): void {
    for (const s of this.subs)
      if (topicMatches(s.filter, topic)) s.handler(topic, Buffer.from(payload));
  }
  last(topic: string): string | undefined {
    return [...this.published].reverse().find((p) => p.topic === topic)?.payload;
  }
  topics(): string[] {
    return this.published.map((p) => p.topic);
  }
}

export function topicMatches(filter: string, topic: string): boolean {
  const f = filter.split('/');
  const t = topic.split('/');
  for (let i = 0; i < f.length; i++) {
    if (f[i] === '#') return true;
    if (f[i] === '+') {
      if (t[i] === undefined) return false;
      continue;
    }
    if (f[i] !== t[i]) return false;
  }
  return f.length === t.length;
}
