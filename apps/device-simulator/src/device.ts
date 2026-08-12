import type { ResolvedDevice } from '@ciirc/contracts';
import { defaultStateFor, type DeviceState } from './defaults.js';

/** A single simulated device: holds canonical state + availability. */
export class SimDevice {
  private currentState: DeviceState;
  private available = true;
  private lastChangedMs: number;

  constructor(
    public readonly resolved: ResolvedDevice,
    initial?: DeviceState,
    now: number = Date.now(),
  ) {
    this.currentState = initial ?? defaultStateFor(resolved);
    this.lastChangedMs = now;
  }

  get roleId(): string {
    return this.resolved.role.id;
  }

  get state(): DeviceState {
    return this.currentState;
  }

  get online(): boolean {
    return this.available;
  }

  get lastChanged(): number {
    return this.lastChangedMs;
  }

  setOnline(online: boolean, now: number = Date.now()): void {
    if (this.available !== online) {
      this.available = online;
      this.lastChangedMs = now;
    }
  }

  /**
   * Merge new values into the canonical state. Applies component-specific
   * derivations (cover position -> state; light normalization). Permissive on
   * purpose so scenarios can inject invalid values for testing.
   */
  applyValues(values: DeviceState, now: number = Date.now()): DeviceState {
    const next: DeviceState = { ...this.currentState, ...values };

    if (this.resolved.primary.capability.component === 'cover' && 'position' in values) {
      const pos = Number(values.position);
      if (Number.isFinite(pos)) {
        next.state = pos <= 0 ? 'closed' : 'open';
      }
    }

    if (this.resolved.primary.capability.component === 'light') {
      // Normalize brightness bounds and ensure state consistency.
      if (typeof next.brightness === 'number') {
        next.brightness = Math.max(0, Math.min(255, Math.round(next.brightness)));
      }
      if (values.state === 'OFF') next.brightness = 0;
    }

    this.currentState = next;
    this.lastChangedMs = now;
    return next;
  }

  reset(now: number = Date.now()): void {
    this.currentState = defaultStateFor(this.resolved);
    this.available = true;
    this.lastChangedMs = now;
  }

  snapshot(): { role: string; state: DeviceState; online: boolean } {
    return { role: this.roleId, state: this.currentState, online: this.available };
  }
}
