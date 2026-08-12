import type { Logger } from './logger.js';
import type { BootstrapConfig } from './config.js';
import type { HaApi } from './ha-api.js';
import {
  generatePassword,
  readCredentials,
  writeCredentials,
  type Credentials,
} from './secrets.js';

export interface BootstrapSummary {
  onboarding: 'created' | 'already-complete' | 'already-complete-no-creds';
  mqtt: 'created' | 'exists' | 'skipped';
  kiosk: 'created' | 'exists' | 'skipped';
  verified: { apiOk: boolean; mqttOk: boolean } | null;
  credentialsFile: string;
}

/** Simple injectable credential persistence (eases testing). */
export interface CredentialStore {
  read(): Credentials | null;
  write(creds: Credentials): void;
}

export function fileCredentialStore(file: string): CredentialStore {
  return {
    read: () => readCredentials(file),
    write: (creds) => writeCredentials(file, creds),
  };
}

/** Idempotent Home Assistant first-run automation. Safe to run repeatedly. */
export class Bootstrap {
  constructor(
    private readonly api: HaApi,
    private readonly config: BootstrapConfig,
    private readonly creds: CredentialStore,
    private readonly log: Logger,
    private readonly now: () => string = () => new Date().toISOString(),
  ) {}

  async run(): Promise<BootstrapSummary> {
    await this.api.waitUntilReady(this.config.waitTimeoutMs);

    const complete = await this.api.isOnboardingComplete();
    const existing = this.creds.read();

    let token: string;
    let ownerPassword: string;
    let kioskPassword: string;
    let onboarding: BootstrapSummary['onboarding'];

    if (!complete) {
      ownerPassword = generatePassword();
      kioskPassword = generatePassword();
      this.log.info({ user: this.config.OWNER_USERNAME }, 'creating owner account');
      token = await this.api.createOwner(
        this.config.OWNER_USERNAME,
        ownerPassword,
        this.config.OWNER_NAME,
        this.config.LANGUAGE,
      );
      await this.api.applyCoreConfig(token, {
        location_name: this.config.LOCATION_NAME,
        latitude: this.config.LATITUDE,
        longitude: this.config.LONGITUDE,
        elevation: this.config.ELEVATION,
        time_zone: this.config.TIME_ZONE,
        currency: this.config.CURRENCY,
        country: this.config.COUNTRY,
        unit_system: this.config.UNIT_SYSTEM,
        language: this.config.LANGUAGE,
      });
      await this.api.finishOnboarding(token);
      onboarding = 'created';
      // Persist credentials immediately so a later failure never loses them.
      this.writeCreds(ownerPassword, kioskPassword);
    } else if (existing) {
      this.log.info('onboarding already complete, re-authenticating owner');
      ownerPassword = existing.ownerPassword;
      kioskPassword = existing.kioskPassword;
      token = await this.api.authenticateWithPassword(this.config.OWNER_USERNAME, ownerPassword);
      onboarding = 'already-complete';
    } else {
      this.log.warn('onboarding complete but no stored credentials; skipping auth-required steps');
      return {
        onboarding: 'already-complete-no-creds',
        mqtt: 'skipped',
        kiosk: 'skipped',
        verified: null,
        credentialsFile: this.config.credentialsFile,
      };
    }

    // Ensure MQTT integration (idempotent).
    let mqtt: BootstrapSummary['mqtt'] = 'exists';
    if (!(await this.api.hasMqttIntegration(token))) {
      this.log.info('creating MQTT integration');
      await this.api.createMqttIntegration(token, {
        host: this.config.MQTT_HOST,
        port: this.config.MQTT_PORT,
        username: this.config.MQTT_USERNAME,
        password: this.config.MQTT_PASSWORD,
        discovery: true,
        discovery_prefix: this.config.MQTT_DISCOVERY_PREFIX,
      });
      mqtt = 'created';
    }

    // Ensure kiosk (non-admin) user (idempotent).
    let kiosk: BootstrapSummary['kiosk'] = 'exists';
    if (!(await this.api.hasUser(token, this.config.KIOSK_USERNAME))) {
      this.log.info({ user: this.config.KIOSK_USERNAME }, 'creating kiosk user');
      await this.api.createUser(
        token,
        this.config.KIOSK_USERNAME,
        kioskPassword,
        this.config.KIOSK_NAME,
      );
      kiosk = 'created';
    }

    // Persist / refresh credentials.
    this.writeCreds(ownerPassword, kioskPassword);

    const verified = await this.api.verify(token);
    this.log.info({ onboarding, mqtt, kiosk, verified }, 'bootstrap complete');

    return { onboarding, mqtt, kiosk, verified, credentialsFile: this.config.credentialsFile };
  }

  private writeCreds(ownerPassword: string, kioskPassword: string): void {
    this.creds.write({
      baseUrl: this.config.HA_BASE_URL,
      ownerUsername: this.config.OWNER_USERNAME,
      ownerPassword,
      kioskUsername: this.config.KIOSK_USERNAME,
      kioskPassword,
      generatedAt: this.now(),
    });
  }
}
