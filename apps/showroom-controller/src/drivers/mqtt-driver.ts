import type { GenericMqttBinding, ResolvedDevice } from '@ciirc/contracts';
import { tryParseJson, type Command, type DeviceDriver, type DeviceState } from './driver.js';

/** Driver for generic MQTT devices (ESP32, USB/BLE gateways, ...). */
export class GenericMqttDriver implements DeviceDriver {
  private readonly binding: GenericMqttBinding;

  constructor(public readonly device: ResolvedDevice) {
    this.binding = device.binding as GenericMqttBinding;
  }

  stateTopics(): string[] {
    return [this.binding.state_topic];
  }
  availabilityTopics(): string[] {
    return this.binding.availability_topic ? [this.binding.availability_topic] : [];
  }
  isStateTopic(topic: string): boolean {
    return topic === this.binding.state_topic;
  }
  isAvailabilityTopic(topic: string): boolean {
    return this.binding.availability_topic === topic;
  }

  normalizeState(payload: Buffer): DeviceState {
    const parsed = tryParseJson(payload);
    if (typeof parsed === 'object' && parsed !== null) return parsed as DeviceState;
    // Scalar payload -> map onto the primary capability's source property.
    return { [this.device.primary.capability.source_property]: coerce(parsed) };
  }

  parseAvailability(payload: Buffer): boolean {
    const value = payload.toString().trim();
    return value === 'online' || value === 'ON' || value === '1' || value === 'true';
  }

  commandTopic(): string | null {
    return this.binding.command_topic ?? null;
  }

  encodeCommand(command: Command): string {
    return JSON.stringify(command);
  }
}

function coerce(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  if (value === 'true') return true;
  if (value === 'false') return false;
  const n = Number(value);
  return Number.isFinite(n) && value.trim() !== '' ? n : value;
}
