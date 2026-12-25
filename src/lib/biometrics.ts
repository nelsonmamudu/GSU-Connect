// One feature, and the phone names it.
//
// The app is not iPhone-only, so "Face ID" is never hard-coded into a screen:
// the sign-in door and the prompt ask this file what the phone calls its own
// check. iOS says Face ID, or Touch ID on a Touch ID phone. Android says
// fingerprint, and a phone with only face unlock says face check. A browser has
// neither, so the door is never drawn there.
//
// This file does not draw a prompt. `verifyIdentity` is the native biometric
// plugin's, and the OS draws its own sheet; the phone passcode is offered by the
// same call through `allowDeviceCredential`. When the plugin is absent the app
// asks for the password instead of drawing a lookalike prompt.

export type BiometricKind = 'face' | 'touch' | 'fingerprint' | 'face-check';

type BiometricPlugin = {
  checkBiometry?: () => Promise<{ biometryType?: number | string }>;
  verifyIdentity?: (options: { reason: string; allowDeviceCredential?: boolean }) => Promise<unknown>;
};

type Bridge = {
  getPlatform?: () => string;
  Plugins?: Record<string, unknown>;
};

function bridge(): Bridge | undefined {
  return (globalThis as { Capacitor?: Bridge }).Capacitor;
}

export function biometricPlugin(): BiometricPlugin | undefined {
  const plugin = bridge()?.Plugins?.NativeBiometric as BiometricPlugin | undefined;
  return plugin?.verifyIdentity ? plugin : undefined;
}

/** True only inside an installed app that actually has a biometric check. */
export function biometricsAvailable(): boolean {
  const platform = bridge()?.getPlatform?.();
  return (platform === 'ios' || platform === 'android') && Boolean(biometricPlugin());
}

let kind: BiometricKind | null = null;

/** What this phone calls the check. Asked once, then remembered. */
export function biometricKind(): BiometricKind {
  if (kind) return kind;
  return bridge()?.getPlatform?.() === 'android' ? 'fingerprint' : 'face';
}

/** Reads the OS's own answer, when the plugin can give one. */
export async function probeBiometrics(): Promise<BiometricKind> {
  if (kind) return kind;
  const platform = bridge()?.getPlatform?.() ?? 'web';
  let name = '';
  try {
    const result = await biometricPlugin()?.checkBiometry?.();
    const raw = result?.biometryType;
    // 1 touchId · 2 faceId · 3 face · 4 fingerprint (the plugin's enum).
    name = typeof raw === 'number' ? ['', 'touchId', 'faceId', 'face', 'fingerprint'][raw] ?? '' : String(raw ?? '').toLowerCase();
  } catch {
    // No answer: fall back to what the platform is called on that phone.
  }
  if (name === 'touchid') kind = 'touch';
  else if (name === 'faceid') kind = 'face';
  else if (name === 'face') kind = platform === 'android' ? 'face-check' : 'face';
  else if (name === 'fingerprint') kind = 'fingerprint';
  else kind = platform === 'android' ? 'fingerprint' : 'face';
  return kind;
}

/** The words the button and the prompt use, so both always agree. */
export function biometricCopy(): { title: string; button: string } {
  switch (biometricKind()) {
    case 'touch':
      return { title: 'Touch ID', button: 'Sign in with Touch ID' };
    case 'fingerprint':
      return { title: 'Fingerprint', button: 'Sign in with fingerprint' };
    case 'face-check':
      return { title: 'Face check', button: 'Sign in with face check' };
    default:
      return { title: 'Face ID', button: 'Sign in with Face ID' };
  }
}

/**
 * The phone's own check. The OS offers the passcode after its own failures; the
 * third refusal in this app is where the password takes over.
 */
export async function verifyBiometrics(reason: string): Promise<boolean> {
  try {
    await biometricPlugin()?.verifyIdentity?.({ reason, allowDeviceCredential: true });
    return true;
  } catch {
    return false;
  }
}
