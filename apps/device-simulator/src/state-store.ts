import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { z } from 'zod';
import type { Logger } from './logger.js';
import type { DeviceState } from './defaults.js';

const PersistedSchema = z.record(
  z.object({
    state: z.record(z.unknown()),
    online: z.boolean(),
  }),
);
export type PersistedState = z.infer<typeof PersistedSchema>;

/** Durable JSON persistence of simulator device state across restarts. */
export class StateStore {
  constructor(
    private readonly file: string,
    private readonly log: Logger,
  ) {}

  load(): PersistedState {
    if (!existsSync(this.file)) return {};
    try {
      const parsed = PersistedSchema.safeParse(JSON.parse(readFileSync(this.file, 'utf8')));
      if (!parsed.success) {
        this.log.warn({ file: this.file }, 'persisted state invalid, ignoring');
        return {};
      }
      return parsed.data;
    } catch (err) {
      this.log.warn({ err, file: this.file }, 'failed to read persisted state');
      return {};
    }
  }

  save(snapshot: Record<string, { state: DeviceState; online: boolean }>): void {
    try {
      mkdirSync(dirname(this.file), { recursive: true });
      const tmp = `${this.file}.tmp`;
      writeFileSync(tmp, JSON.stringify(snapshot, null, 2), { mode: 0o600 });
      renameSync(tmp, this.file);
    } catch (err) {
      this.log.error({ err, file: this.file }, 'failed to persist state');
    }
  }
}
