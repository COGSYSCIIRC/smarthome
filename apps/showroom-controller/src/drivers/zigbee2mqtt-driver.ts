import type { ResolvedDevice, Zigbee2MqttBinding } from '@ciirc/contracts';
import { tryParseJson, type Command, type DeviceDriver, type DeviceState } from './driver.js';

/**
 * Driver for real Zigbee devices exposed by Zigbee2MQTT. Maps Zigbee2MQTT expose
 * names onto the canonical `source_property` for each capability. Handles the
 * well-known door-contact inversion (z2m `contact:true` == closed).
 */
export class Zigbee2MqttDriver implements DeviceDriver {
  private readonly friendly: string;

  constructor(
    public readonly device: ResolvedDevice,
    private readonly baseTopic: string,
  ) {
    this.friendly = (device.binding as Zigbee2MqttBinding).friendly_name;
  }

  private get base(): string {
    return `${this.baseTopic}/${this.friendly}`;
  }

  stateTopics(): string[] {
    return [this.base];
  }
  availabilityTopics(): string[] {
    return [`${this.base}/availability`];
  }
  isStateTopic(topic: string): boolean {
    return topic === this.base;
  }
  isAvailabilityTopic(topic: string): boolean {
    return topic === `${this.base}/availability`;
  }

  normalizeState(payload: Buffer): DeviceState {
    const raw = tryParseJson(payload);
    if (typeof raw !== 'object' || raw === null) return {};
    const src = raw as Record<string, unknown>;
    const out: DeviceState = {};

    for (const cap of this.device.capabilities) {
      const prop = cap.capability.source_property;
      if (cap.capability.component === 'light') {
        if ('state' in src) out.state = src.state;
        if ('brightness' in src) out.brightness = src.brightness;
        if ('color' in src) out.color = src.color;
        continue;
      }
      if (prop === 'open') {
        // z2m reports `contact:true` when the door is CLOSED.
        if ('contact' in src) out.open = !src.contact;
        else if ('open' in src) out.open = src.open;
        continue;
      }
      if (prop in src) out[prop] = src[prop];
    }
    return out;
  }

  parseAvailability(payload: Buffer): boolean {
    const raw = tryParseJson(payload);
    if (typeof raw === 'object' && raw !== null && 'state' in raw) {
      return (raw as { state: unknown }).state === 'online';
    }
    return payload.toString().trim() === 'online';
  }

  commandTopic(): string | null {
    if (!this.device.primary.capability.commandable) return null;
    return `${this.base}/set`;
  }

  encodeCommand(command: Command): string {
    // Canonical light/switch/cover commands map directly onto z2m `/set` payloads.
    return JSON.stringify(command);
  }
}
