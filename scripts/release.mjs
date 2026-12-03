// One release identifier, used twice: baked into the bundle by vite.config.ts and
// published as dist/version.json by write-version.mjs. If these ever disagreed,
// every client would think an update was waiting.
import { execSync } from 'node:child_process';

export function resolveRelease() {
  const fromVercel = (process.env.VERCEL_GIT_COMMIT_SHA || '').trim();
  if (fromVercel) return fromVercel.slice(0, 12);
  try {
    const sha = execSync('git rev-parse --short HEAD', {
      stdio: ['ignore', 'pipe', 'ignore'],
    })
      .toString()
      .trim();
    if (sha) return sha;
  } catch {
    // No git in the build sandbox: fall through to a timestamp.
  }
  return String(Date.now());
}
