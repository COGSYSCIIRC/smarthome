import mqtt, { type IClientOptions, type MqttClient } from 'mqtt';
import type { Logger } from './logger.js';

export interface MqttBusOptions {
  url: string;
  username: string;
  password: string;
  clientId: string;
  /** MQTT protocol version (5 for Mosquitto; 4 for brokers without MQTT5). */
  protocolVersion?: 4 | 5;
  /** LWT topic/payload published if the process dies unexpectedly. */
  will?: { topic: string; payload: string };
}

type MessageHandler = (topic: string, payload: Buffer) => void;

/**
 * Thin, typed wrapper around mqtt.js with topic-pattern routing and a
 * promise-based connect. Handles reconnection via the underlying client.
 */
export class MqttBus {
  private client: MqttClient | null = null;
  private readonly handlers: { filter: string; handler: MessageHandler }[] = [];

  constructor(
    private readonly options: MqttBusOptions,
    private readonly log: Logger,
  ) {}

  async connect(): Promise<void> {
    const opts: IClientOptions = {
      username: this.options.username,
      password: this.options.password,
      clientId: this.options.clientId,
      protocolVersion: this.options.protocolVersion ?? 5,
      reconnectPeriod: 2000,
      connectTimeout: 10_000,
      clean: true,
    };
    if (this.options.will) {
      opts.will = {
        topic: this.options.will.topic,
        payload: Buffer.from(this.options.will.payload),
        qos: 1,
        retain: true,
      };
    }

    this.client = mqtt.connect(this.options.url, opts);

    this.client.on('message', (topic, payload) => {
      for (const { filter, handler } of this.handlers) {
        if (topicMatches(filter, topic)) {
          try {
            handler(topic, payload);
          } catch (err) {
            this.log.error({ err, topic }, 'mqtt handler failed');
          }
        }
      }
    });

    this.client.on('error', (err) => this.log.error({ err }, 'mqtt error'));
    this.client.on('reconnect', () => this.log.warn('mqtt reconnecting'));

    await new Promise<void>((resolve, reject) => {
      const client = this.client!;
      const onConnect = (): void => {
        client.removeListener('error', onError);
        this.log.info({ url: this.options.url }, 'mqtt connected');
        resolve();
      };
      const onError = (err: Error): void => {
        client.removeListener('connect', onConnect);
        reject(err);
      };
      client.once('connect', onConnect);
      client.once('error', onError);
    });
  }

  subscribe(filter: string, handler: MessageHandler): void {
    if (!this.client) throw new Error('MqttBus not connected');
    this.handlers.push({ filter, handler });
    this.client.subscribe(filter, { qos: 1 }, (err) => {
      if (err) this.log.error({ err, filter }, 'subscribe failed');
    });
  }

  publish(topic: string, payload: string, retain = false): void {
    if (!this.client) throw new Error('MqttBus not connected');
    this.client.publish(topic, payload, { qos: 1, retain });
  }

  async end(): Promise<void> {
    if (!this.client) return;
    await new Promise<void>((resolve) => this.client!.end(false, {}, () => resolve()));
    this.client = null;
  }

  get connected(): boolean {
    return this.client?.connected ?? false;
  }
}

/** MQTT topic filter matching supporting `+` and `#` wildcards. */
export function topicMatches(filter: string, topic: string): boolean {
  const f = filter.split('/');
  const t = topic.split('/');
  for (let i = 0; i < f.length; i++) {
    const seg = f[i];
    if (seg === '#') return true;
    if (seg === '+') {
      if (t[i] === undefined) return false;
      continue;
    }
    if (seg !== t[i]) return false;
  }
  return f.length === t.length;
}
