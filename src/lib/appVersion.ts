// The version students see in Settings → About.
//
// `android/version.properties` is the only place a release number is written
// (build.gradle reads the same file), so the footer cannot drift from the build
// that was uploaded. Two independent paths read it, so preview and production
// can never show an old version:
//
//   1. vite.config.ts bakes VERSION_NAME in as `__APP_VERSION__` at build time.
//   2. The same file is imported raw below, so even a bundle where the define
//      is missing (older tooling, a stray config, a plain `tsx` run) still
//      renders the real VERSION_NAME instead of a stale hardcoded literal.
declare const __APP_VERSION__: string | undefined;

import rawVersionProperties from '../../android/version.properties?raw';

function versionNameFromProperties(): string {
  const match = /^VERSION_NAME\s*=\s*(.+)$/m.exec(rawVersionProperties);
  return match ? match[1].trim() : '';
}

const bakedVersion =
  typeof __APP_VERSION__ === 'string' && __APP_VERSION__ ? __APP_VERSION__ : '';
const propertiesVersion = versionNameFromProperties();

export const APP_VERSION = bakedVersion || propertiesVersion || '0.0.0';
