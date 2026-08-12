/**
 * Home Assistant API surface the bootstrap orchestrator depends on. Implemented
 * by HaClient (real REST/WS calls); faked in unit tests. Keeping bootstrap logic
 * behind this interface makes the idempotent flow testable without a live HA.
 */
export interface CoreConfigParams {
  location_name: string;
  latitude: number;
  longitude: number;
  elevation: number;
  time_zone: string;
  currency: string;
  country: string;
  unit_system: 'metric' | 'us_customary';
  language: string;
}

export interface MqttParams {
  host: string;
  port: number;
  username: string;
  password: string;
  discovery: boolean;
  discovery_prefix: string;
}

export interface HaApi {
  /** Poll until the HA HTTP API answers or the timeout elapses. */
  waitUntilReady(timeoutMs: number): Promise<void>;
  /** True once every onboarding step is complete. */
  isOnboardingComplete(): Promise<boolean>;
  /** Create the owner account, returning an access token. Onboarding only. */
  createOwner(username: string, password: string, name: string, language: string): Promise<string>;
  /** Authenticate an existing owner account (repeat runs), returning a token. */
  authenticateWithPassword(username: string, password: string): Promise<string>;
  /** Apply core location/unit configuration. */
  applyCoreConfig(token: string, params: CoreConfigParams): Promise<void>;
  /** Complete remaining onboarding steps (integration/analytics). */
  finishOnboarding(token: string): Promise<void>;
  /** Whether an MQTT config entry already exists. */
  hasMqttIntegration(token: string): Promise<boolean>;
  /** Create the MQTT config entry (idempotent caller guards existence). */
  createMqttIntegration(token: string, params: MqttParams): Promise<void>;
  /** Whether a user with the given username exists. */
  hasUser(token: string, username: string): Promise<boolean>;
  /** Create a non-admin user with a password. */
  createUser(token: string, username: string, password: string, name: string): Promise<void>;
  /** Verify the API answers with the token and MQTT is loaded. */
  verify(token: string): Promise<{ apiOk: boolean; mqttOk: boolean }>;
}
