import type { ResolvedDevice } from '@ciirc/contracts';

export type DeviceState = Record<string, unknown>;
export type Command = Record<string, unknown>;

/**
 * A driver bridges one logical role's physical/simulated source onto the
 * canonical model. Implementations translate source-specific MQTT topics and
 * payloads to/from the normalized canonical state.
 */
export interface DeviceDriver {
  readonly device: ResolvedDevice;
  /** Source topics carrying device state. */
  stateTopics(): string[];
  /** Source topics carrying availability (may be empty). */
  availabilityTopics(): string[];
  isStateTopic(topic: string): boolean;
  isAvailabilityTopic(topic: string): boolean;
  /** Convert a raw source payload into a canonical state document. */
  normalizeState(payload: Buffer): DeviceState;
  /** Interpret an availability payload as online/offline. */
  parseAvailability(payload: Buffer): boolean;
  /** Topic to publish device commands on (null if the role is read-only). */
  commandTopic(): string | null;
  /** Encode a canonical command into the driver's payload format. */
  encodeCommand(command: Command): string;
}

export function tryParseJson(payload: Buffer): unknown {
  try {
    return JSON.parse(payload.toString());
  } catch {
    return payload.toString();
  }
}
