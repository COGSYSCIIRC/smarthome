import { AVAILABLE, simulatorTopic, type ResolvedDevice } from '@ciirc/contracts';
import { tryParseJson, type Command, type DeviceDriver, type DeviceState } from './driver.js';

/** Driver for the built-in device simulator (ciirc/simulator/v1 namespace). */
export class SimulatorDriver implements DeviceDriver {
  constructor(public readonly device: ResolvedDevice) {}

  private get role(): string {
    return this.device.role.id;
  }

  stateTopics(): string[] {
    return [simulatorTopic(this.role, 'state')];
  }
  availabilityTopics(): string[] {
    return [simulatorTopic(this.role, 'availability')];
  }
  isStateTopic(topic: string): boolean {
    return topic === simulatorTopic(this.role, 'state');
  }
  isAvailabilityTopic(topic: string): boolean {
    return topic === simulatorTopic(this.role, 'availability');
  }

  normalizeState(payload: Buffer): DeviceState {
    const parsed = tryParseJson(payload);
    return typeof parsed === 'object' && parsed !== null ? (parsed as DeviceState) : {};
  }

  parseAvailability(payload: Buffer): boolean {
    return payload.toString().trim() === AVAILABLE;
  }

  commandTopic(): string | null {
    return simulatorTopic(this.role, 'set');
  }

  encodeCommand(command: Command): string {
    return JSON.stringify(command);
  }
}
