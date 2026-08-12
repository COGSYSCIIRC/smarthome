import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { randomBytes } from 'node:crypto';

/**
 * Cryptographically secure password. Uses URL-safe base64 with guaranteed
 * character-class coverage so it satisfies typical strength policies.
 */
export function generatePassword(bytes = 24): string {
  const base = randomBytes(bytes).toString('base64url');
  // Guarantee at least one upper, lower, digit and symbol.
  return `Aa1!${base}`.slice(0, Math.max(20, base.length));
}

export interface Credentials {
  baseUrl: string;
  ownerUsername: string;
  ownerPassword: string;
  kioskUsername: string;
  kioskPassword: string;
  generatedAt: string;
}

/** Persist generated credentials with strict 0600 permissions. */
export function writeCredentials(file: string, creds: Credentials): void {
  mkdirSync(dirname(file), { recursive: true, mode: 0o700 });
  const body = [
    '# CIIRC Smart Home Showroom — Home Assistant credentials',
    '# Generated automatically by ha-bootstrap. Keep this file secret.',
    `# Generated: ${creds.generatedAt}`,
    '',
    `Home Assistant: ${creds.baseUrl}`,
    '',
    '[owner / admin]',
    `username: ${creds.ownerUsername}`,
    `password: ${creds.ownerPassword}`,
    '',
    '[kiosk / showroom]',
    `username: ${creds.kioskUsername}`,
    `password: ${creds.kioskPassword}`,
    '',
  ].join('\n');
  writeFileSync(file, body, { mode: 0o600 });
}

/** Read previously generated credentials back (for idempotent repeat runs). */
export function readCredentials(file: string): Credentials | null {
  if (!existsSync(file)) return null;
  const text = readFileSync(file, 'utf8');
  const section: Record<string, Record<string, string>> = {};
  let current = '';
  for (const line of text.split('\n')) {
    const trimmed = line.trim();
    const sec = /^\[(.+)\]$/.exec(trimmed);
    if (sec?.[1]) {
      current = sec[1];
      section[current] = {};
      continue;
    }
    const kv = /^(username|password):\s*(.+)$/.exec(trimmed);
    const bucket = section[current];
    if (kv && bucket && kv[1] && kv[2]) bucket[kv[1]] = kv[2];
  }
  const owner = section['owner / admin'];
  const kiosk = section['kiosk / showroom'];
  if (!owner?.username || !owner?.password || !kiosk?.username || !kiosk?.password) return null;
  return {
    baseUrl: '',
    ownerUsername: owner.username,
    ownerPassword: owner.password,
    kioskUsername: kiosk.username,
    kioskPassword: kiosk.password,
    generatedAt: '',
  };
}
