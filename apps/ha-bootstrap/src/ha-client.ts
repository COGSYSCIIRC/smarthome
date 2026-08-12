import type { Logger } from './logger.js';
import type { CoreConfigParams, HaApi, MqttParams } from './ha-api.js';
import { WsClient } from './ws-client.js';

const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

/**
 * Home Assistant client for the pinned 2026.7.x API. Uses the onboarding, auth
 * and config-entries REST endpoints plus the WebSocket admin API. Endpoint
 * shapes were verified against Home Assistant 2026.7.2; if a future version
 * changes them, adjust here (a version adapter boundary).
 */
export class HaClient implements HaApi {
  constructor(
    private readonly baseUrl: string,
    private readonly clientId: string,
    private readonly log: Logger,
  ) {}

  private url(path: string): string {
    return `${this.baseUrl.replace(/\/$/, '')}${path}`;
  }

  private async json<T>(path: string, init?: RequestInit): Promise<T> {
    const res = await fetch(this.url(path), init);
    if (!res.ok) {
      const text = await res.text().catch(() => '');
      throw new Error(
        `HA ${init?.method ?? 'GET'} ${path} -> ${res.status}: ${text.slice(0, 200)}`,
      );
    }
    return (await res.json()) as T;
  }

  private authHeaders(token: string): Record<string, string> {
    return { authorization: `Bearer ${token}`, 'content-type': 'application/json' };
  }

  async waitUntilReady(timeoutMs: number): Promise<void> {
    const deadline = Date.now() + timeoutMs;
    let lastErr: unknown;
    while (Date.now() < deadline) {
      try {
        const res = await fetch(this.url('/api/onboarding'));
        if (res.ok || res.status === 404) {
          this.log.info('Home Assistant is reachable');
          return;
        }
      } catch (err) {
        lastErr = err;
      }
      await sleep(2000);
    }
    throw new Error(`Home Assistant not ready within timeout: ${String(lastErr)}`);
  }

  async isOnboardingComplete(): Promise<boolean> {
    const res = await fetch(this.url('/api/onboarding'));
    if (res.status === 404) return true;
    const steps = (await res.json()) as { step: string; done: boolean }[];
    return steps.every((s) => s.done);
  }

  private async exchangeCode(code: string): Promise<string> {
    const body = new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      client_id: this.clientId,
    });
    const token = await this.json<{ access_token: string }>('/auth/token', {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body,
    });
    return token.access_token;
  }

  async createOwner(
    username: string,
    password: string,
    name: string,
    language: string,
  ): Promise<string> {
    const { auth_code } = await this.json<{ auth_code: string }>('/api/onboarding/users', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ client_id: this.clientId, name, username, password, language }),
    });
    return this.exchangeCode(auth_code);
  }

  async authenticateWithPassword(username: string, password: string): Promise<string> {
    const flow = await this.json<{ flow_id: string }>('/auth/login_flow', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        client_id: this.clientId,
        handler: ['homeassistant', null],
        redirect_uri: this.clientId,
      }),
    });
    const result = await this.json<{ result?: string; type: string; errors?: unknown }>(
      `/auth/login_flow/${flow.flow_id}`,
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ client_id: this.clientId, username, password }),
      },
    );
    if (!result.result) throw new Error('login failed: no authorization code returned');
    return this.exchangeCode(result.result);
  }

  async applyCoreConfig(token: string, params: CoreConfigParams): Promise<void> {
    // Mark the onboarding core_config step done (best-effort).
    await fetch(this.url('/api/onboarding/core_config'), {
      method: 'POST',
      headers: this.authHeaders(token),
    }).catch(() => undefined);

    // Apply the actual configuration over the WebSocket API.
    const ws = await this.ws(token);
    try {
      await ws.command({
        type: 'config/core/update',
        location_name: params.location_name,
        latitude: params.latitude,
        longitude: params.longitude,
        elevation: params.elevation,
        time_zone: params.time_zone,
        currency: params.currency,
        country: params.country,
        unit_system: params.unit_system,
        language: params.language,
      });
    } finally {
      ws.close();
    }
  }

  async finishOnboarding(token: string): Promise<void> {
    await this.json('/api/onboarding/integration', {
      method: 'POST',
      headers: this.authHeaders(token),
      body: JSON.stringify({ client_id: this.clientId, redirect_uri: this.clientId }),
    }).catch((err) =>
      this.log.warn({ err }, 'integration onboarding step failed (may be already done)'),
    );
    await fetch(this.url('/api/onboarding/analytics'), {
      method: 'POST',
      headers: this.authHeaders(token),
    }).catch(() => undefined);
  }

  async hasMqttIntegration(token: string): Promise<boolean> {
    const entries = await this.json<{ domain: string }[]>('/api/config/config_entries/entry', {
      headers: this.authHeaders(token),
    });
    return entries.some((e) => e.domain === 'mqtt');
  }

  async createMqttIntegration(token: string, params: MqttParams): Promise<void> {
    const flow = await this.json<{ flow_id: string; type: string }>(
      '/api/config/config_entries/flow',
      {
        method: 'POST',
        headers: this.authHeaders(token),
        body: JSON.stringify({ handler: 'mqtt', show_advanced_options: true }),
      },
    );
    // The broker step accepts only connection fields. MQTT discovery is enabled
    // by default with the `homeassistant` prefix (params kept for documentation).
    void params.discovery;
    void params.discovery_prefix;
    await this.json(`/api/config/config_entries/flow/${flow.flow_id}`, {
      method: 'POST',
      headers: this.authHeaders(token),
      body: JSON.stringify({
        broker: params.host,
        port: params.port,
        username: params.username,
        password: params.password,
      }),
    });
  }

  async hasUser(token: string, username: string): Promise<boolean> {
    const ws = await this.ws(token);
    try {
      const users = await ws.command<{ name: string; username?: string }[]>({
        type: 'config/auth/list',
      });
      return users.some((u) => u.username === username || u.name === username);
    } finally {
      ws.close();
    }
  }

  async createUser(token: string, username: string, password: string, name: string): Promise<void> {
    const ws = await this.ws(token);
    try {
      const created = await ws.command<{ user: { id: string } }>({
        type: 'config/auth/create',
        name,
        group_ids: ['system-users'],
      });
      await ws.command({
        type: 'config/auth_provider/homeassistant/create',
        user_id: created.user.id,
        username,
        password,
      });
    } finally {
      ws.close();
    }
  }

  async verify(token: string): Promise<{ apiOk: boolean; mqttOk: boolean }> {
    let apiOk = false;
    try {
      const res = await this.json<{ message: string }>('/api/', {
        headers: this.authHeaders(token),
      });
      apiOk = res.message === 'API running.';
    } catch (err) {
      this.log.warn({ err }, 'API verification failed');
    }
    const mqttOk = await this.hasMqttIntegration(token).catch(() => false);
    return { apiOk, mqttOk };
  }

  private async ws(token: string): Promise<WsClient> {
    const wsUrl = `${this.baseUrl.replace(/^http/, 'ws').replace(/\/$/, '')}/api/websocket`;
    const client = new WsClient(wsUrl, token);
    await client.connect();
    return client;
  }
}
