import { pino, type Logger } from 'pino';

export function createLogger(level: string, name: string): Logger {
  return pino({
    name,
    level,
    // Redact common secret-bearing fields from structured logs.
    redact: {
      paths: ['password', '*.password', 'token', '*.token', 'mqttPassword', '*.mqttPassword'],
      censor: '***REDACTED***',
    },
  });
}

export type { Logger };
