import type { ResolvedDevice, Zigbee2MqttBinding } from '@ciirc/contracts';
import type { Logger } from './logger.js';

export interface Publisher {
  publish(topic: string, payload: string, retain?: boolean): void;
}

export interface CommissionResult {
  role: string;
  result: 'PASS' | 'FAIL';
  steps: { step: string; ok: boolean; detail: string }[];
}

interface PendingJoin {
  ieee: string;
  resolve: (model: string | null) => void;
  timer: NodeJS.Timeout;
}

/**
 * Zigbee provisioning through the Zigbee2MQTT bridge MQTT API. Handles
 * time-limited permit-join, reconciliation (rename/options/groups/bindings) and
 * a guided commissioning flow. Never auto-deletes unknown devices — they are
 * reported as drift instead.
 */
export class Provisioning {
  private pending: PendingJoin | null = null;
  private readonly seenDevices = new Set<string>();

  constructor(
    private readonly bus: Publisher,
    private readonly baseTopic: string,
    private readonly devices: ResolvedDevice[],
    private readonly log: Logger,
  ) {}

  /** Open the Zigbee network for joining for a limited time (seconds). */
  permitJoin(seconds: number): void {
    const time = Math.max(1, Math.min(254, Math.floor(seconds)));
    this.bus.publish(
      `${this.baseTopic}/bridge/request/permit_join`,
      JSON.stringify({ value: true, time }),
    );
    this.log.info({ seconds: time }, 'permit_join opened');
  }

  closePermitJoin(): void {
    this.bus.publish(
      `${this.baseTopic}/bridge/request/permit_join`,
      JSON.stringify({ value: false }),
    );
  }

  /** Feed bridge events (zigbee2mqtt/bridge/event) so join waits can resolve. */
  onBridgeEvent(payload: unknown): void {
    if (typeof payload !== 'object' || payload === null) return;
    const evt = payload as {
      type?: string;
      data?: { ieee_address?: string; definition?: { model?: string } };
    };
    if (evt.type === 'device_interview' && evt.data?.ieee_address) {
      const ieee = evt.data.ieee_address;
      if (this.pending && this.pending.ieee.toLowerCase() === ieee.toLowerCase()) {
        clearTimeout(this.pending.timer);
        const model = evt.data.definition?.model ?? null;
        this.pending.resolve(model);
        this.pending = null;
      }
    }
  }

  /** Track the bridge device list; return unknown (non-inventory) friendly names. */
  updateDeviceList(payload: unknown): string[] {
    if (!Array.isArray(payload)) return [];
    const known = new Set(
      this.devices
        .filter((d) => d.binding.driver === 'zigbee2mqtt')
        .map((d) => (d.binding as Zigbee2MqttBinding).ieee_address.toLowerCase()),
    );
    const unknown: string[] = [];
    for (const entry of payload as {
      ieee_address?: string;
      friendly_name?: string;
      type?: string;
    }[]) {
      if (!entry.ieee_address || entry.type === 'Coordinator') continue;
      this.seenDevices.add(entry.ieee_address.toLowerCase());
      if (!known.has(entry.ieee_address.toLowerCase())) {
        unknown.push(entry.friendly_name ?? entry.ieee_address);
      }
    }
    return unknown;
  }

  /** Reconcile a role's Zigbee device: rename, options, groups, bindings. */
  reconcileRole(device: ResolvedDevice): void {
    if (device.binding.driver !== 'zigbee2mqtt') return;
    const b = device.binding;
    // Rename from IEEE address to the stable friendly name.
    this.bus.publish(
      `${this.baseTopic}/bridge/request/device/rename`,
      JSON.stringify({ from: b.ieee_address, to: b.friendly_name, homeassistant_rename: false }),
    );
    if (Object.keys(b.options).length > 0) {
      this.bus.publish(
        `${this.baseTopic}/bridge/request/device/options`,
        JSON.stringify({ id: b.friendly_name, options: b.options }),
      );
    }
    for (const group of b.groups) {
      this.bus.publish(
        `${this.baseTopic}/bridge/request/group/members/add`,
        JSON.stringify({ group, device: b.friendly_name }),
      );
    }
    for (const target of b.bindings) {
      this.bus.publish(
        `${this.baseTopic}/bridge/request/device/bind`,
        JSON.stringify({ from: b.friendly_name, to: target }),
      );
    }
    this.log.info({ role: device.role.id }, 'reconciled zigbee device');
  }

  reconcileAll(): number {
    let count = 0;
    for (const device of this.devices) {
      if (device.binding.driver === 'zigbee2mqtt') {
        this.reconcileRole(device);
        count++;
      }
    }
    return count;
  }

  /** Full commissioning flow for one role. Resolves PASS/FAIL. */
  async commission(roleId: string, timeoutMs = 120_000): Promise<CommissionResult> {
    const steps: CommissionResult['steps'] = [];
    const device = this.devices.find((d) => d.role.id === roleId);
    const fail = (step: string, detail: string): CommissionResult => {
      steps.push({ step, ok: false, detail });
      return { role: roleId, result: 'FAIL', steps };
    };

    if (!device) return fail('lookup', `unknown role ${roleId}`);
    if (device.binding.driver !== 'zigbee2mqtt') {
      return fail('binding', `role ${roleId} is not a zigbee2mqtt device`);
    }
    const binding = device.binding;
    steps.push({ step: 'lookup', ok: true, detail: `role ${roleId} found` });

    this.permitJoin(Math.ceil(timeoutMs / 1000));
    steps.push({
      step: 'permit_join',
      ok: true,
      detail: `opened for ${Math.ceil(timeoutMs / 1000)}s`,
    });

    const model = await this.waitForJoin(binding.ieee_address, timeoutMs);
    this.closePermitJoin();
    if (model === undefined) {
      return fail(
        'wait_join',
        'timed out waiting for device interview (wake a sleepy battery device)',
      );
    }
    steps.push({
      step: 'wait_join',
      ok: true,
      detail: `interview complete (model ${model ?? 'unknown'})`,
    });

    if (binding.expected_model && model && binding.expected_model !== model) {
      return fail('verify_model', `expected ${binding.expected_model}, got ${model}`);
    }
    steps.push({ step: 'verify_model', ok: true, detail: 'model verified' });

    this.reconcileRole(device);
    steps.push({ step: 'reconcile', ok: true, detail: 'renamed/options/groups applied' });

    return { role: roleId, result: 'PASS', steps };
  }

  private waitForJoin(ieee: string, timeoutMs: number): Promise<string | null | undefined> {
    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        this.pending = null;
        resolve(undefined);
      }, timeoutMs);
      this.pending = { ieee, resolve: (model) => resolve(model), timer };
    });
  }
}
