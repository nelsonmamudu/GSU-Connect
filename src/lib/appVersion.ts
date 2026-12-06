// The version students see in Settings → Help.
//
// `android/version.properties` is the only place a release number is written
// (build.gradle reads the same file), so the footer cannot drift from the build
// that was uploaded. vite.config.ts bakes VERSION_NAME in as __APP_VERSION__;
// the literal below is only the fallback for a web-only checkout.
declare const __APP_VERSION__: string | undefined;

export const APP_VERSION =
  typeof __APP_VERSION__ === 'string' && __APP_VERSION__ ? __APP_VERSION__ : '1.0.4';
