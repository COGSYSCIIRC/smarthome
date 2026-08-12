import { describe, expect, it } from 'vitest';
import { redact, redactSecretString, REDACTED } from '../src/redaction.js';

describe('redact', () => {
  it('redacts sensitive keys at any depth', () => {
    const input = {
      user: 'ciirc-admin',
      password: 'super-secret',
      nested: { api_token: 'abc', network_key: '0x1234' },
      list: [{ bearer: 'x' }],
    };
    const out = redact(input);
    expect(out.user).toBe('ciirc-admin');
    expect(out.password).toBe(REDACTED);
    expect(out.nested.api_token).toBe(REDACTED);
    expect(out.nested.network_key).toBe(REDACTED);
    expect(out.list[0]!.bearer).toBe(REDACTED);
  });

  it('leaves non-sensitive data intact', () => {
    expect(redact({ count: 3, ok: true })).toEqual({ count: 3, ok: true });
  });

  it('shortens secret strings with a hint', () => {
    expect(redactSecretString('abcd1234efgh')).toContain(REDACTED);
    expect(redactSecretString('xx')).toBe(REDACTED);
  });
});
