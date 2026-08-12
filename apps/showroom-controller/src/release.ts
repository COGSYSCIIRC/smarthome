import { existsSync, readFileSync } from 'node:fs';
import type { Logger } from './logger.js';

export interface ReleaseManifest {
  platform_version: string;
  git_commit: string;
  build_date: string;
  [key: string]: unknown;
}

/** Load the release manifest, falling back to a minimal one if not present. */
export function loadReleaseManifest(path: string, log: Logger): ReleaseManifest {
  if (existsSync(path)) {
    try {
      const parsed = JSON.parse(readFileSync(path, 'utf8')) as ReleaseManifest;
      if (typeof parsed.platform_version === 'string') return parsed;
      log.warn({ path }, 'release manifest missing platform_version');
    } catch (err) {
      log.warn({ err, path }, 'failed to read release manifest');
    }
  }
  return {
    platform_version: process.env.PLATFORM_VERSION ?? '0.0.0-dev',
    git_commit: process.env.GIT_COMMIT ?? 'unknown',
    build_date: process.env.BUILD_DATE ?? 'unknown',
  };
}
