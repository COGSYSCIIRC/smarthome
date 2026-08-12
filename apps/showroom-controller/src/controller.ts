import {
  canonicalTopic,
  systemTopic,
  PLATFORM,
  type ResolvedDevice,
  type SiteInventory,
} from '@ciirc/contracts';
import type { Logger } from './logger.js';
import { createDriver, type Command, type DeviceDriver } from './drivers/index.js';
import { StateRegistry } from './state-registry.js';
import { DiscoveryPublisher } from './discovery-publisher.js';
import { Provisioning, type CommissionResult } from './provisioning.js';
import type { ReleaseManifest } from './release.js';

export interface BusLike {
  publish(topic: string, payload: string, retain?: boolean): void;
  subscribe(filter: string, handler: (topic: string, payload: Buffer) => void): void;
  connected?: boolean;
}

const HA_STATUS_TOPIC = 'homeassistant/status';

export interface ControllerDeps {
  bus: BusLike;
  site: SiteInventory;
  devices: ResolvedDevice[];
  release: ReleaseManifest;
  z2mBaseTopic: string;
  offlineTimeoutMs: number;
  log: Logger;
}

export class Controller {
  readonly registry: StateRegistry;
  private readonly drivers = new Map<string, DeviceDriver>();
  private readonly discovery: DiscoveryPublisher;
  readonly provisioning: Provisioning;
  private readonly hasZigbee: boolean;
  private lastAcceptance: {
    result: 'PASS' | 'FAIL';
    ran_at: string;
    checks: unknown[];
  } | null = null;
  private systemTimer: NodeJS.Timeout | null = null;

  constructor(private readonly deps: ControllerDeps) {
    this.registry = new StateRegistry(deps.devices);
    for (const device of deps.devices) {
      this.drivers.set(device.role.id, createDriver(device, deps.z2mBaseTopic));
    }
    const origin = {
      name: PLATFORM.controllerOriginName,
      sw_version: deps.release.platform_version,
      support_url: PLATFORM.supportUrl,
    };
    this.discovery = new DiscoveryPublisher(deps.bus, deps.site, deps.devices, origin, deps.log);
    this.provisioning = new Provisioning(deps.bus, deps.z2mBaseTopic, deps.devices, deps.log);
    this.hasZigbee = deps.devices.some((d) => d.binding.driver === 'zigbee2mqtt');
  }

  start(): void {
    const { bus } = this.deps;

    // Home Assistant birth message -> republish discovery (idempotent).
    bus.subscribe(HA_STATUS_TOPIC, (_t, payload) => {
      if (payload.toString().trim() === 'online') {
        this.deps.log.info('HA birth received, republishing discovery');
        this.publishDiscoveryAndMeta();
        this.publishSystem();
      }
    });

    // Per-role source subscriptions + canonical command subscriptions.
    for (const [role, driver] of this.drivers) {
      for (const topic of driver.stateTopics()) {
        bus.subscribe(topic, (t, p) => this.onSourceState(role, driver, t, p));
      }
      for (const topic of driver.availabilityTopics()) {
        bus.subscribe(topic, (t, p) => this.onSourceAvailability(role, driver, t, p));
      }
      bus.subscribe(canonicalTopic(this.deps.site.id, role, 'set'), (_t, p) => {
        this.onCanonicalCommand(role, p);
      });
    }

    if (this.hasZigbee) {
      bus.subscribe(`${this.deps.z2mBaseTopic}/bridge/devices`, (_t, p) => this.onBridgeDevices(p));
      bus.subscribe(`${this.deps.z2mBaseTopic}/bridge/event`, (_t, p) => this.onBridgeEvent(p));
    }

    this.publishDiscoveryAndMeta();
    this.publishSystem();
    this.systemTimer = setInterval(() => this.publishSystem(), 15_000);
    if (this.systemTimer.unref) this.systemTimer.unref();
  }

  stop(): void {
    if (this.systemTimer) clearInterval(this.systemTimer);
  }

  private publishDiscoveryAndMeta(): void {
    this.discovery.publishAll();
    this.discovery.publishMetadata();
  }

  private onSourceState(role: string, driver: DeviceDriver, _topic: string, payload: Buffer): void {
    const state = driver.normalizeState(payload);
    this.registry.updateState(role, state);
    // Receiving state implies the device is reachable.
    this.registry.updateAvailability(role, true);
    this.deps.bus.publish(
      canonicalTopic(this.deps.site.id, role, 'state'),
      JSON.stringify(state),
      true,
    );
    this.deps.bus.publish(canonicalTopic(this.deps.site.id, role, 'availability'), 'online', true);
  }

  private onSourceAvailability(
    role: string,
    driver: DeviceDriver,
    _topic: string,
    payload: Buffer,
  ): void {
    const online = driver.parseAvailability(payload);
    this.registry.updateAvailability(role, online);
    this.deps.bus.publish(
      canonicalTopic(this.deps.site.id, role, 'availability'),
      online ? 'online' : 'offline',
      true,
    );
  }

  private onCanonicalCommand(role: string, payload: Buffer): void {
    let command: Command;
    try {
      command = JSON.parse(payload.toString());
    } catch {
      this.deps.log.warn({ role }, 'invalid canonical command payload');
      return;
    }
    this.sendCommand(role, command);
  }

  private onBridgeDevices(payload: Buffer): void {
    try {
      const list = JSON.parse(payload.toString());
      const unknown = this.provisioning.updateDeviceList(list);
      this.registry.clearUnknownDevices();
      for (const u of unknown) this.registry.markUnknownDevice(u);
    } catch {
      this.deps.log.warn('invalid bridge/devices payload');
    }
  }

  private onBridgeEvent(payload: Buffer): void {
    try {
      this.provisioning.onBridgeEvent(JSON.parse(payload.toString()));
    } catch {
      /* ignore malformed bridge events */
    }
  }

  /** Forward a canonical command to the role's driver command topic. */
  sendCommand(role: string, command: Command): void {
    const driver = this.drivers.get(role);
    if (!driver) throw new Error(`Unknown role: ${role}`);
    const topic = driver.commandTopic();
    if (!topic) throw new Error(`Role ${role} is read-only`);
    this.deps.bus.publish(topic, driver.encodeCommand(command));
    this.deps.log.info({ role, command }, 'command forwarded');
  }

  hasRole(role: string): boolean {
    return this.drivers.has(role);
  }

  // ---- system topic publishing --------------------------------------------

  publishSystem(): void {
    const drift = this.registry.drift();
    const status = {
      controller: 'online',
      mqtt: this.deps.bus.connected === false ? 'disconnected' : 'connected',
      devices_total: this.registry.list().length,
      devices_online: this.registry.onlineCount(),
      drift_count: drift.drift.length + drift.unknown.length,
    };
    const site = this.deps.site.id;
    this.deps.bus.publish(systemTopic(site, 'status'), JSON.stringify(status), true);
    this.deps.bus.publish(systemTopic(site, 'release'), JSON.stringify(this.deps.release), true);
    this.deps.bus.publish(systemTopic(site, 'drift'), JSON.stringify(drift), true);
    if (this.lastAcceptance) {
      this.deps.bus.publish(
        systemTopic(site, 'acceptance'),
        JSON.stringify(this.lastAcceptance),
        true,
      );
    }
  }

  // ---- API helpers ---------------------------------------------------------

  getStatus(): Record<string, unknown> {
    const drift = this.registry.drift();
    return {
      controller: 'online',
      mqtt: this.deps.bus.connected === false ? 'disconnected' : 'connected',
      site: this.deps.site.id,
      environment_devices: this.registry.list().length,
      devices_online: this.registry.onlineCount(),
      drift_count: drift.drift.length + drift.unknown.length,
      platform_version: this.deps.release.platform_version,
    };
  }

  getRelease(): ReleaseManifest {
    return this.deps.release;
  }

  getDevices(): unknown[] {
    return this.registry.list();
  }

  getDevice(role: string): unknown {
    return this.registry.get(role);
  }

  getDrift(): unknown {
    return this.registry.drift();
  }

  runAcceptance(): { result: 'PASS' | 'FAIL'; ran_at: string; checks: unknown[] } {
    const result = this.registry.acceptance();
    this.lastAcceptance = { result: result.result, ran_at: nowIso(), checks: result.checks };
    this.deps.bus.publish(
      systemTopic(this.deps.site.id, 'acceptance'),
      JSON.stringify(this.lastAcceptance),
      true,
    );
    return this.lastAcceptance;
  }

  getAcceptance(): unknown {
    return this.lastAcceptance ?? { result: 'UNKNOWN', ran_at: null, checks: [] };
  }

  reconcile(): { reconciled: number } {
    return { reconciled: this.provisioning.reconcileAll() };
  }

  permitJoin(seconds: number): void {
    this.provisioning.permitJoin(seconds);
  }

  commission(role: string, timeoutMs?: number): Promise<CommissionResult> {
    return this.provisioning.commission(role, timeoutMs);
  }
}

/** Wall-clock ISO timestamp (isolated for testability). */
function nowIso(): string {
  return new Date().toISOString();
}
