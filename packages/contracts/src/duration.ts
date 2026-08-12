/**
 * Safe duration parser supporting `ms`, `s` and `min` suffixes.
 * Accepts integers and decimals: "500ms", "3s", "1.5min", or a bare number
 * (interpreted as milliseconds).
 */
const DURATION_RE = /^\s*(\d+(?:\.\d+)?)\s*(ms|s|min)?\s*$/;

const UNIT_MS: Record<string, number> = {
  ms: 1,
  s: 1000,
  min: 60_000,
};

export function parseDuration(input: string | number): number {
  if (typeof input === 'number') {
    if (!Number.isFinite(input) || input < 0) {
      throw new Error(`Invalid duration: ${input}`);
    }
    return Math.round(input);
  }
  const match = DURATION_RE.exec(input);
  if (!match) {
    throw new Error(`Invalid duration format: "${input}" (expected e.g. 500ms, 3s, 1.5min)`);
  }
  const value = Number(match[1]);
  const unit = match[2] ?? 'ms';
  const factor = UNIT_MS[unit];
  if (factor === undefined) {
    throw new Error(`Unsupported duration unit: "${unit}"`);
  }
  return Math.round(value * factor);
}
