import type { ResolvedDevice } from '@ciirc/contracts';
import type { DeviceDriver } from './driver.js';
import { SimulatorDriver } from './simulator-driver.js';
import { Zigbee2MqttDriver } from './zigbee2mqtt-driver.js';
import { GenericMqttDriver } from './mqtt-driver.js';

export * from './driver.js';
export { SimulatorDriver } from './simulator-driver.js';
export { Zigbee2MqttDriver } from './zigbee2mqtt-driver.js';
export { GenericMqttDriver } from './mqtt-driver.js';

export function createDriver(device: ResolvedDevice, z2mBaseTopic: string): DeviceDriver {
  switch (device.binding.driver) {
    case 'simulator':
      return new SimulatorDriver(device);
    case 'zigbee2mqtt':
      return new Zigbee2MqttDriver(device, z2mBaseTopic);
    case 'mqtt':
      return new GenericMqttDriver(device);
  }
}
