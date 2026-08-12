import { describe, expect, it } from 'vitest';
import { pino } from 'pino';
import { Bootstrap, type CredentialStore } from '../src/bootstrap.js';
import { loadConfig } from '../src/config.js';
import type { CoreConfigParams, HaApi, MqttParams } from '../src/ha-api.js';
import type { Credentials } from '../src/secrets.js';

const log = pino({ level: 'silent' });

const baseEnv = {
  MQTT_PASSWORD: 'mqtt-secret',
  SECRETS_DIR: '/tmp/ciirc-test-secrets',
};

class FakeHa implements HaApi {
  onboardingComplete = false;
  mqttExists = false;
  users = new Set<string>();
  calls: string[] = [];

  async waitUntilReady(): Promise<void> {
    this.calls.push('waitUntilReady');
  }
  async isOnboardingComplete(): Promise<boolean> {
    return this.onboardingComplete;
  }
  async createOwner(): Promise<string> {
    this.calls.push('createOwner');
    this.onboardingComplete = true;
    return 'token-new';
  }
  async authenticateWithPassword(): Promise<string> {
    this.calls.push('authenticateWithPassword');
    return 'token-existing';
  }
  async applyCoreConfig(_t: string, _p: CoreConfigParams): Promise<void> {
    this.calls.push('applyCoreConfig');
  }
  async finishOnboarding(): Promise<void> {
    this.calls.push('finishOnboarding');
  }
  async hasMqttIntegration(): Promise<boolean> {
    return this.mqttExists;
  }
  async createMqttIntegration(_t: string, _p: MqttParams): Promise<void> {
    this.calls.push('createMqttIntegration');
    this.mqttExists = true;
  }
  async hasUser(_t: string, username: string): Promise<boolean> {
    return this.users.has(username);
  }
  async createUser(_t: string, username: string): Promise<void> {
    this.calls.push('createUser');
    this.users.add(username);
  }
  async verify(): Promise<{ apiOk: boolean; mqttOk: boolean }> {
    return { apiOk: true, mqttOk: this.mqttExists };
  }
}

function memoryStore(): CredentialStore & { value: Credentials | null } {
  const store = {
    value: null as Credentials | null,
    read: () => store.value,
    write: (c: Credentials) => {
      store.value = c;
    },
  };
  return store;
}

describe('Bootstrap', () => {
  it('performs full onboarding on a fresh Home Assistant', async () => {
    const api = new FakeHa();
    const store = memoryStore();
    const summary = await new Bootstrap(api, loadConfig(baseEnv as never), store, log).run();

    expect(summary.onboarding).toBe('created');
    expect(summary.mqtt).toBe('created');
    expect(summary.kiosk).toBe('created');
    expect(summary.verified).toEqual({ apiOk: true, mqttOk: true });
    expect(api.calls).toContain('createOwner');
    expect(api.calls).toContain('applyCoreConfig');
    expect(store.value?.ownerUsername).toBe('ciirc-admin');
    expect(store.value?.kioskUsername).toBe('showroom');
  });

  it('is idempotent on a second run (re-auth, nothing recreated)', async () => {
    const api = new FakeHa();
    const store = memoryStore();
    const config = loadConfig(baseEnv as never);

    await new Bootstrap(api, config, store, log).run();
    api.calls = [];

    const summary = await new Bootstrap(api, config, store, log).run();
    expect(summary.onboarding).toBe('already-complete');
    expect(summary.mqtt).toBe('exists');
    expect(summary.kiosk).toBe('exists');
    expect(api.calls).toContain('authenticateWithPassword');
    expect(api.calls).not.toContain('createOwner');
    expect(api.calls).not.toContain('createMqttIntegration');
    expect(api.calls).not.toContain('createUser');
  });

  it('skips auth-required steps when onboarding is complete but no credentials stored', async () => {
    const api = new FakeHa();
    api.onboardingComplete = true;
    const summary = await new Bootstrap(
      api,
      loadConfig(baseEnv as never),
      memoryStore(),
      log,
    ).run();
    expect(summary.onboarding).toBe('already-complete-no-creds');
    expect(summary.mqtt).toBe('skipped');
  });
});
