import {
  buildDiscovery,
  canonicalTopic,
  discoveryTopic,
  type DiscoveryOrigin,
  type ResolvedDevice,
  type SiteInventory,
} from '@ciirc/contracts';
import type { Logger } from './logger.js';

export interface Publisher {
  publish(topic: string, payload: string, retain?: boolean): void;
}

/**
 * Publishes retained Home Assistant MQTT discovery for every capability of every
 * role. Zigbee2MQTT discovery is disabled, so the controller is the sole owner
 * of entity identity — keeping logical entities stable across driver changes.
 */
export class DiscoveryPublisher {
  private readonly topics: string[] = [];

  constructor(
    private readonly bus: Publisher,
    private readonly site: SiteInventory,
    private readonly devices: ResolvedDevice[],
    private readonly origin: DiscoveryOrigin,
    private readonly log: Logger,
  ) {}

  /** (Re)publish all discovery configs. Idempotent — safe on every HA birth. */
  publishAll(): void {
    let count = 0;
    for (const device of this.devices) {
      for (const cap of device.capabilities) {
        const result = buildDiscovery(this.site, device.role, device.profile, cap.key, this.origin);
        this.bus.publish(result.topic, JSON.stringify(result.config), true);
        if (!this.topics.includes(result.topic)) this.topics.push(result.topic);
        count++;
      }
    }
    this.log.info({ count }, 'published Home Assistant discovery');
  }

  /** Publish canonical metadata documents (non-secret) for the service dashboard. */
  publishMetadata(): void {
    for (const device of this.devices) {
      const meta = {
        role: device.role.id,
        display_name: device.role.display_name,
        area: device.role.area,
        profile: device.profile.id,
        driver: device.binding.driver,
        required: device.role.required,
        entities: device.capabilities.map((cap) => {
          const d = buildDiscovery(this.site, device.role, device.profile, cap.key, this.origin);
          return { capability: cap.key, entity_id: d.default_entity_id, unique_id: d.unique_id };
        }),
      };
      this.bus.publish(
        canonicalTopic(this.site.id, device.role.id, 'metadata'),
        JSON.stringify(meta),
        true,
      );
    }
  }

  /** Remove all retained discovery configs (used on clean teardown if desired). */
  clearAll(): void {
    for (const topic of this.topics) {
      this.bus.publish(topic, '', true);
    }
  }

  /** Expose the discovery config topic for a component/object (testing helper). */
  static topicFor(component: string, objectId: string): string {
    return discoveryTopic(component, objectId);
  }
}
