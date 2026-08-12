import {
  AVAILABLE,
  UNAVAILABLE,
  isAvailabilityStep,
  isSetStep,
  isWaitStep,
  parseDuration,
  simulatorTopic,
  type ResolvedDevice,
  type Scenario,
} from '@ciirc/contracts';
import type { Logger } from './logger.js';
import { SimDevice } from './device.js';
import type { DeviceState } from './defaults.js';
import type { StateStore } from './state-store.js';

const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

/** Minimal MQTT surface the simulator engine depends on (eases testing). */
export interface PublishSubscribe {
  publish(topic: string, payload: string, retain?: boolean): void;
  subscribe(filter: string, handler: (topic: string, payload: Buffer) => void): void;
}

export interface ScenarioRunResult {
  scenario: string;
  steps: number;
  applied: { role: string; values?: DeviceState; online?: boolean }[];
}

/** Simulator engine — owns devices and bridges them onto the simulator MQTT namespace. */
export class Simulator {
  private readonly devices = new Map<string, SimDevice>();

  constructor(
    private readonly bus: PublishSubscribe,
    private readonly resolved: ResolvedDevice[],
    private readonly store: Pick<StateStore, 'load' | 'save'>,
    private readonly log: Logger,
    private readonly latencyMs: number,
  ) {}

  init(): void {
    const persisted = this.store.load();
    for (const device of this.resolved) {
      // Only simulate roles actually bound to the simulator driver.
      if (device.binding.driver !== 'simulator') continue;
      const saved = persisted[device.role.id];
      const sim = new SimDevice(device, saved?.state as DeviceState | undefined);
      if (saved && saved.online === false) sim.setOnline(false);
      this.devices.set(device.role.id, sim);
    }
    this.log.info({ count: this.devices.size }, 'simulator devices initialized');
  }

  /** Subscribe to command topics and publish the initial retained state. */
  start(): void {
    this.bus.subscribe(simulatorTopic('+', 'set'), (topic, payload) => {
      // ciirc/simulator/v1/<role>/set -> role is segment index 3
      const role = topic.split('/')[3];
      if (!role) return;
      this.onCommand(role, payload);
    });
    for (const role of this.devices.keys()) {
      this.publish(role);
    }
  }

  private onCommand(role: string, payload: Buffer): void {
    const device = this.devices.get(role);
    if (!device) {
      this.log.warn({ role }, 'command for unknown simulated role');
      return;
    }
    let values: DeviceState;
    try {
      values = JSON.parse(payload.toString());
    } catch {
      this.log.warn({ role }, 'invalid command payload (not JSON)');
      return;
    }
    const apply = (): void => {
      device.applyValues(values);
      this.log.info({ role, values }, 'command applied');
      this.publish(role);
      this.persist();
    };
    if (this.latencyMs > 0) setTimeout(apply, this.latencyMs);
    else apply();
  }

  setState(role: string, values: DeviceState): DeviceState {
    const device = this.require(role);
    const next = device.applyValues(values);
    this.publish(role);
    this.persist();
    return next;
  }

  setOnline(role: string, online: boolean): void {
    const device = this.require(role);
    device.setOnline(online);
    // Only publish availability — republishing retained state on an offline
    // transition would make the controller treat the device as online again.
    this.publishAvailability(role);
    this.persist();
  }

  reset(): void {
    for (const device of this.devices.values()) {
      device.reset();
    }
    for (const role of this.devices.keys()) this.publish(role);
    this.persist();
    this.log.info('simulator reset to defaults');
  }

  async runScenario(scenario: Scenario): Promise<ScenarioRunResult> {
    const applied: ScenarioRunResult['applied'] = [];
    for (const step of scenario.steps) {
      if (isWaitStep(step)) {
        await sleep(parseDuration(step.wait));
      } else if (isSetStep(step)) {
        this.setState(step.set.role, step.set.values);
        applied.push({ role: step.set.role, values: step.set.values });
      } else if (isAvailabilityStep(step)) {
        this.setOnline(step.availability.role, step.availability.online);
        applied.push({ role: step.availability.role, online: step.availability.online });
      }
    }
    this.log.info({ scenario: scenario.id }, 'scenario complete');
    return { scenario: scenario.id, steps: scenario.steps.length, applied };
  }

  list(): { role: string; state: DeviceState; online: boolean }[] {
    return [...this.devices.values()].map((d) => d.snapshot());
  }

  get(role: string): { role: string; state: DeviceState; online: boolean } | undefined {
    return this.devices.get(role)?.snapshot();
  }

  has(role: string): boolean {
    return this.devices.has(role);
  }

  /** Re-publish all retained state (used on reconnect / birth). */
  republish(): void {
    for (const role of this.devices.keys()) this.publish(role);
  }

  /** Publish both availability and state (initial sync, state change, reset). */
  private publish(role: string): void {
    this.publishAvailability(role);
    this.publishState(role);
  }

  private publishAvailability(role: string): void {
    const device = this.devices.get(role);
    if (!device) return;
    this.bus.publish(
      simulatorTopic(role, 'availability'),
      device.online ? AVAILABLE : UNAVAILABLE,
      true,
    );
  }

  private publishState(role: string): void {
    const device = this.devices.get(role);
    if (!device) return;
    this.bus.publish(simulatorTopic(role, 'state'), JSON.stringify(device.state), true);
  }

  private persist(): void {
    const snapshot: Record<string, { state: DeviceState; online: boolean }> = {};
    for (const [role, device] of this.devices) {
      snapshot[role] = { state: device.state, online: device.online };
    }
    this.store.save(snapshot);
  }

  private require(role: string): SimDevice {
    const device = this.devices.get(role);
    if (!device) throw new Error(`Unknown simulated role: ${role}`);
    return device;
  }
}
