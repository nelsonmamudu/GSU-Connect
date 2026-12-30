/**
 * App Lock on this device.
 *
 * Signing in proves who you are once. App Lock protects the phone you are
 * already signed in on: it asks the phone's own biometric check (Face ID /
 * fingerprint, or the phone passcode as fallback) after you leave the app for
 * the chosen time, before sensitive settings, and when hiding the app switcher
 * preview.
 *
 * The phone check is WebAuthn's platform authenticator, available in the
 * browser and in the Android WebView. Nothing is sent to a server: the
 * credential lives on the device and the assertion is only checked for
 * presence. When the phone has no platform authenticator the feature is honest
 * about it and stays off.
 */

export type AppLockDelay = 'immediately' | '1m' | '5m' | '1h';

export interface AppLockState {
  enabled: boolean;
  credentialId: string | null;
  delay: AppLockDelay;
  askPassword: boolean;
  askDelete: boolean;
  askLists: boolean;
  hidePreview: boolean;
}

export const APP_LOCK_STORAGE_KEY = 'gsu:app-lock-v1';
export const APP_LOCK_EVENT = 'gsu:app-lock-changed';
export const APP_LOCK_LOCK_EVENT = 'gsu:app-lock-lock-now';
export const APP_LOCK_HIDE_PREVIEW_CLASS = 'gsu-hide-preview';

export const DEFAULT_APP_LOCK: AppLockState = {
  enabled: false,
  credentialId: null,
  delay: '1m',
  askPassword: true,
  askDelete: true,
  askLists: false,
  hidePreview: true,
};

function storage(): Storage | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

export function readAppLockState(): AppLockState {
  const store = storage();
  if (!store) return { ...DEFAULT_APP_LOCK };
  try {
    const raw = store.getItem(APP_LOCK_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_APP_LOCK };
    const parsed = JSON.parse(raw) as Partial<AppLockState>;
    const delay: AppLockDelay =
      parsed.delay === 'immediately' || parsed.delay === '1m' || parsed.delay === '5m' || parsed.delay === '1h'
        ? parsed.delay
        : DEFAULT_APP_LOCK.delay;
    return {
      enabled: parsed.enabled === true && typeof parsed.credentialId === 'string' && parsed.credentialId.length > 0,
      credentialId: typeof parsed.credentialId === 'string' ? parsed.credentialId : null,
      delay,
      askPassword: parsed.askPassword !== false,
      askDelete: parsed.askDelete !== false,
      askLists: parsed.askLists === true,
      hidePreview: parsed.hidePreview !== false,
    };
  } catch {
    return { ...DEFAULT_APP_LOCK };
  }
}

export function writeAppLockState(next: AppLockState): AppLockState {
  const store = storage();
  if (store) {
    try {
      store.setItem(APP_LOCK_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Storage blocked: the setting lasts for this launch only.
    }
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(APP_LOCK_EVENT, { detail: next }));
  }
  return next;
}

export function updateAppLockState(patch: Partial<AppLockState>): AppLockState {
  return writeAppLockState({ ...readAppLockState(), ...patch });
}

export function delayMs(delay: AppLockDelay): number {
  if (delay === 'immediately') return 0;
  if (delay === '1m') return 60_000;
  if (delay === '5m') return 5 * 60_000;
  return 60 * 60_000;
}

function isAndroid(): boolean {
  if (typeof navigator === 'undefined') return false;
  const cap = (globalThis as { Capacitor?: { getPlatform?: () => string } }).Capacitor;
  if (cap?.getPlatform?.() === 'android') return true;
  return /Android/i.test(navigator.userAgent || '');
}

/** The device's own wording: Face ID on iPhone, Fingerprint on Android. */
export function biometricName(): 'Face ID' | 'Fingerprint' {
  return isAndroid() ? 'Fingerprint' : 'Face ID';
}

export function appLockRowLabel(): string {
  return `App Lock · ${biometricName()}`;
}

export async function platformBiometricsAvailable(): Promise<boolean> {
  try {
    if (typeof window === 'undefined' || !window.isSecureContext) return false;
    if (typeof window.PublicKeyCredential === 'undefined') return false;
    if (!navigator.credentials) return false;
    return await window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
  } catch {
    return false;
  }
}

function toBase64Url(bytes: ArrayBuffer): string {
  const view = new Uint8Array(bytes);
  let binary = '';
  for (let i = 0; i < view.length; i += 1) binary += String.fromCharCode(view[i]);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(value: string): Uint8Array<ArrayBuffer> {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (value.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(new ArrayBuffer(binary.length));
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function randomBytes(length: number): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(new ArrayBuffer(length));
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
  }
  return bytes;
}

/**
 * Enrol this phone's biometric / passcode check. Returns the credential id
 * stored locally. Throws when the phone refuses or has no authenticator.
 */
export async function enrollBiometric(): Promise<string> {
  if (!(await platformBiometricsAvailable())) {
    throw new Error('no-biometrics');
  }
  const credential = (await navigator.credentials.create({
    publicKey: {
      challenge: randomBytes(32),
      rp: { name: 'GSU Connect', id: location.hostname || undefined },
      user: {
        id: randomBytes(16),
        name: 'gsu-connect-app-lock',
        displayName: 'GSU Connect App Lock',
      },
      pubKeyCredParams: [
        { type: 'public-key', alg: -7 },
        { type: 'public-key', alg: -257 },
      ],
      authenticatorSelection: {
        authenticatorAttachment: 'platform',
        userVerification: 'required',
        residentKey: 'preferred',
      },
      timeout: 60_000,
      attestation: 'none',
    },
  })) as PublicKeyCredential | null;
  if (!credential) throw new Error('no-credential');
  return toBase64Url(credential.rawId);
}

/**
 * Ask the phone to confirm the person holding it. Resolves true only when the
 * platform authenticator (biometric or device passcode) approves.
 */
export async function verifyBiometric(credentialId: string | null): Promise<boolean> {
  if (!credentialId) return false;
  if (!(await platformBiometricsAvailable())) throw new Error('no-biometrics');
  const assertion = await navigator.credentials.get({
    publicKey: {
      challenge: randomBytes(32),
      allowCredentials: [{ id: fromBase64Url(credentialId), type: 'public-key', transports: ['internal'] }],
      userVerification: 'required',
      timeout: 60_000,
    },
  });
  return Boolean(assertion);
}

export type AppLockAction = 'password' | 'delete' | 'lists';

/** Guard a sensitive action with the phone check when the student asked for it. */
export async function requireAppLock(action: AppLockAction): Promise<boolean> {
  const state = readAppLockState();
  if (!state.enabled || !state.credentialId) return true;
  const needed =
    action === 'password' ? state.askPassword : action === 'delete' ? state.askDelete : state.askLists;
  if (!needed) return true;
  try {
    return await verifyBiometric(state.credentialId);
  } catch {
    return false;
  }
}

/** Ask the app to show the lock screen now (Settings → Preview the lock screen). */
export function lockAppNow(): void {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(APP_LOCK_LOCK_EVENT));
}
