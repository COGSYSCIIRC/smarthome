import { describe, expect, it } from 'vitest';
import { parseDuration } from '../src/duration.js';

describe('parseDuration', () => {
  it('parses milliseconds', () => {
    expect(parseDuration('500ms')).toBe(500);
    expect(parseDuration('0ms')).toBe(0);
  });

  it('parses seconds', () => {
    expect(parseDuration('3s')).toBe(3000);
    expect(parseDuration('1.5s')).toBe(1500);
  });

  it('parses minutes', () => {
    expect(parseDuration('1min')).toBe(60_000);
    expect(parseDuration('0.5min')).toBe(30_000);
  });

  it('treats bare numbers as milliseconds', () => {
    expect(parseDuration(250)).toBe(250);
    expect(parseDuration('250')).toBe(250);
  });

  it('rejects invalid input', () => {
    expect(() => parseDuration('5 hours')).toThrow();
    expect(() => parseDuration('abc')).toThrow();
    expect(() => parseDuration(-1)).toThrow();
    expect(() => parseDuration('')).toThrow();
  });
});
