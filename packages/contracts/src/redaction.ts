/**
 * Redaction of secrets for logs and API responses. Keys whose name matches a
 * sensitive pattern are replaced with a fixed marker regardless of nesting.
 */
export const REDACTED = '***REDACTED***';

const SENSITIVE_KEY_RE =
  /(pass(word)?|secret|token|api[_-]?key|network[_-]?key|pan[_-]?id|credential|bearer|auth)/i;

export function redact<T>(value: T): T {
  return redactInternal(value, new WeakSet()) as T;
}

function redactInternal(value: unknown, seen: WeakSet<object>): unknown {
  if (value === null || typeof value !== 'object') {
    return value;
  }
  if (seen.has(value as object)) {
    return '[Circular]';
  }
  seen.add(value as object);

  if (Array.isArray(value)) {
    return value.map((item) => redactInternal(item, seen));
  }

  const out: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
    out[key] = SENSITIVE_KEY_RE.test(key) ? REDACTED : redactInternal(val, seen);
  }
  return out;
}

/** Redact a bearer token / secret string for display, keeping a short hint. */
export function redactSecretString(secret: string): string {
  if (secret.length <= 4) return REDACTED;
  return `${secret.slice(0, 2)}${REDACTED}${secret.slice(-2)}`;
}
