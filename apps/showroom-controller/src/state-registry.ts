import type { ResolvedDevice } from '@ciirc/contracts';
import type { DeviceState } from './drivers/driver.js';

export interface RoleStatus {
  role: string;
  area: string;
  driver: string;
  required: boolean;
  online: boolean;
  state: DeviceState;
  lastStateAt: number | null;
  lastChangedAt: number | null;
  /** Non-secret physical identifier for the service dashboard. */
  source: string;
}

export interface DriftReport {
  /** Required roles that are offline or have never reported. */
  drift: { role: string; reason: string }[];
  /** Devices seen on the bus that are not part of the inventory. */
  unknown: string[];
}

/** In-memory registry of canonical device state, availability and drift. */
export class StateRegistry {
  private readonly status = new Map<string, RoleStatus>();
  private readonly unknownDevices = new Set<string>();

  constructor(devices: ResolvedDevice[]) {
    for (const d of devices) {
      this.status.set(d.role.id, {
        role: d.role.id,
        area: d.role.area,
        driver: d.binding.driver,
        required: d.role.required,
        online: false,
        state: {},
        lastStateAt: null,
        lastChangedAt: null,
        source: describeSource(d),
      });
    }
  }

  updateState(role: string, state: DeviceState, now: number = Date.now()): void {
    const s = this.status.get(role);
    if (!s) return;
    s.state = state;
    s.lastStateAt = now;
    s.lastChangedAt = now;
  }

  updateAvailability(role: string, online: boolean, now: number = Date.now()): void {
    const s = this.status.get(role);
    if (!s) return;
    if (s.online !== online) s.lastChangedAt = now;
    s.online = online;
  }

  markUnknownDevice(id: string): void {
    this.unknownDevices.add(id);
  }

  clearUnknownDevices(): void {
    this.unknownDevices.clear();
  }

  get(role: string): RoleStatus | undefined {
    return this.status.get(role);
  }

  list(): RoleStatus[] {
    return [...this.status.values()];
  }

  onlineCount(now: number = Date.now()): number {
    return this.list().filter((s) => this.effectiveOnline(s, now)).length;
  }

  /**
   * A role is effectively online if its availability (from the retained
   * availability topic) is online AND it has reported state at least once.
   * Availability — not state freshness — is authoritative: passive sensors may
   * legitimately not change for long periods.
   */
  effectiveOnline(s: RoleStatus, _now: number = Date.now()): boolean {
    return s.online && s.lastStateAt !== null;
  }

  drift(_now: number = Date.now()): DriftReport {
    const drift: { role: string; reason: string }[] = [];
    for (const s of this.status.values()) {
      if (!s.required) continue;
      if (s.lastStateAt === null) {
        drift.push({ role: s.role, reason: 'no state received' });
      } else if (!s.online) {
        drift.push({ role: s.role, reason: 'offline' });
      }
    }
    return { drift, unknown: [...this.unknownDevices] };
  }

  acceptance(now: number = Date.now()): {
    result: 'PASS' | 'FAIL';
    checks: { role: string; ok: boolean; detail: string }[];
  } {
    const checks = this.list()
      .filter((s) => s.required)
      .map((s) => {
        const online = this.effectiveOnline(s, now);
        const hasState = s.lastStateAt !== null;
        const ok = online && hasState;
        return {
          role: s.role,
          ok,
          detail: ok ? 'online with state' : !hasState ? 'no state' : 'offline/stale',
        };
      });
    const result = checks.every((c) => c.ok) ? 'PASS' : 'FAIL';
    return { result, checks };
  }
}

function describeSource(d: ResolvedDevice): string {
  switch (d.binding.driver) {
    case 'simulator':
      return 'simulator';
    case 'zigbee2mqtt':
      return `zigbee2mqtt:${d.binding.friendly_name}`;
    case 'mqtt':
      return `mqtt:${d.binding.state_topic}`;
  }
}
