import { describe, expect, it } from 'vitest';
import { statSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { generatePassword, readCredentials, writeCredentials } from '../src/secrets.js';

describe('secrets', () => {
  it('generates strong unique passwords', () => {
    const a = generatePassword();
    const b = generatePassword();
    expect(a).not.toBe(b);
    expect(a.length).toBeGreaterThanOrEqual(20);
    expect(a).toMatch(/[A-Z]/);
    expect(a).toMatch(/[a-z]/);
    expect(a).toMatch(/[0-9]/);
  });

  it('writes credentials with 0600 permissions and reads them back', () => {
    const dir = mkdtempSync(join(tmpdir(), 'ciirc-creds-'));
    const file = join(dir, 'bootstrap-credentials.txt');
    const creds = {
      baseUrl: 'http://localhost:8080/',
      ownerUsername: 'ciirc-admin',
      ownerPassword: 'Aa1!ownerpass',
      kioskUsername: 'showroom',
      kioskPassword: 'Aa1!kioskpass',
      generatedAt: '2026-07-16T00:00:00Z',
    };
    writeCredentials(file, creds);

    const mode = statSync(file).mode & 0o777;
    expect(mode).toBe(0o600);

    const read = readCredentials(file);
    expect(read?.ownerUsername).toBe('ciirc-admin');
    expect(read?.ownerPassword).toBe('Aa1!ownerpass');
    expect(read?.kioskUsername).toBe('showroom');
    expect(read?.kioskPassword).toBe('Aa1!kioskpass');
  });

  it('returns null when the credentials file is missing', () => {
    expect(readCredentials('/nonexistent/creds.txt')).toBeNull();
  });
});
