import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Clock, Info, LockKeyhole } from 'lucide-react';
import { useToast } from './system/Toast';
import '../styles/doorInline';
import { haptic } from '../lib/haptics';
import {
  APP_LOCK_EVENT,
  APP_LOCK_HIDE_PREVIEW_CLASS,
  APP_LOCK_LOCK_EVENT,
  biometricName,
  delayMs,
  enrollBiometric,
  platformBiometricsAvailable,
  readAppLockState,
  updateAppLockState,
  verifyBiometric,
  type AppLockDelay,
  type AppLockState,
} from '../lib/appLock';

/** Our own Face ID mark: corner brackets, dot eyes and a smile. */
export function FaceMark({ size = 24, strokeWidth = 2, className = '' }: { size?: number; strokeWidth?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 72 72"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <path d="M6 24V14a8 8 0 0 1 8-8h10" />
      <path d="M48 6h10a8 8 0 0 1 8 8v10" />
      <path d="M66 48v10a8 8 0 0 1-8 8H48" />
      <path d="M24 66H14a8 8 0 0 1-8-8V48" />
      <circle cx="26" cy="31" r="2.4" fill="currentColor" stroke="none" />
      <circle cx="46" cy="31" r="2.4" fill="currentColor" stroke="none" />
      <path d="M24 45c3.5 5 7.4 7.5 12 7.5s8.5-2.5 12-7.5" />
    </svg>
  );
}

/** Our own sign-in mark: an arrow entering a door frame. */
function SignInMark({ size = 22 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4" />
      <path d="M3 12h12M11 8l4 4-4 4" />
    </svg>
  );
}

export function useAppLockState(): AppLockState {
  const [state, setState] = useState<AppLockState>(() => readAppLockState());
  useEffect(() => {
    const sync = () => setState(readAppLockState());
    window.addEventListener(APP_LOCK_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(APP_LOCK_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);
  return state;
}

function LockToggle({
  on,
  label,
  onChange,
  disabled,
}: {
  on: boolean;
  label: string;
  onChange: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      disabled={disabled}
      onClick={() => {
        haptic('light');
        onChange();
      }}
      className="door-toggle hit-44"
    >
      <span aria-hidden="true" className={`door-toggle-track ${on ? 'on' : ''}`}>
        <span className="door-toggle-knob" />
      </span>
    </button>
  );
}

const DELAY_OPTIONS: { value: AppLockDelay; label: string }[] = [
  { value: 'immediately', label: 'Immediately' },
  { value: '1m', label: 'After 1 minute' },
  { value: '5m', label: 'After 5 minutes' },
  { value: '1h', label: 'After 1 hour' },
];

/** Settings › App Lock (Face ID / fingerprint). */
export const SettingsAppLockPage: React.FC<{ onNavigate: (tab: 'settings/privacy' | 'settings/applock-why') => void }> = ({
  onNavigate,
}) => {
  const state = useAppLockState();
  const face = biometricName();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [available, setAvailable] = useState<boolean | null>(null);

  useEffect(() => {
    let alive = true;
    void platformBiometricsAvailable().then((ok) => {
      if (alive) setAvailable(ok);
    });
    return () => {
      alive = false;
    };
  }, []);

  const toggleEnabled = useCallback(async () => {
    if (busy) return;
    setError(null);
    if (state.enabled) {
      updateAppLockState({ enabled: false, credentialId: null });
      return;
    }
    setBusy(true);
    try {
      const credentialId = await enrollBiometric();
      updateAppLockState({ enabled: true, credentialId });
      haptic('success');
    } catch (err) {
      const reason = err instanceof Error ? err.message : '';
      setError(
        reason === 'no-biometrics'
          ? `${face} is not set up on this phone. You can use your phone passcode instead.`
          : `${face} was not set up. Try again.`,
      );
    } finally {
      setBusy(false);
    }
  }, [busy, face, state.enabled]);

  const setDelay = (delay: AppLockDelay) => {
    haptic('light');
    updateAppLockState({ delay });
  };
  const patch = (p: Partial<AppLockState>) => updateAppLockState(p);

  return (
    <div className="door door-page">
      <div className="door-group" style={{ marginTop: 12 }}>
        <div className="door-group-card">
          <div className="door-row hit-44">
            <span className="door-tile" style={{ background: 'var(--d-acc)' }} aria-hidden="true">
              <FaceMark size={20} strokeWidth={2.4} />
            </span>
            <span className="door-row-title">Use {face}</span>
            <LockToggle
              on={state.enabled}
              label={`Use ${face} for App Lock`}
              onChange={() => void toggleEnabled()}
              disabled={busy}
            />
          </div>
        </div>
        <p className="door-gfoot">
          You stay signed in. App Lock only protects this phone. If {face} fails three times you can use
          your phone&rsquo;s passcode.
        </p>
        {error && (
          <p role="alert" className="door-error" style={{ marginInline: 16 }}>
            {error}
          </p>
        )}
        {available === false && !state.enabled && !error && (
          <p className="door-hint" style={{ marginInline: 16 }}>
            This phone has no {face.toLowerCase()} or passcode check set up. Use your phone passcode
            instead.
          </p>
        )}
      </div>

      <div className="door-group" role="radiogroup" aria-label={`Require ${face}`}>
        <div className="door-ghdr">Require {face}</div>
        <div className="door-group-card">
          {DELAY_OPTIONS.map((option) => {
            const on = state.delay === option.value;
            return (
              <button
                key={option.value}
                type="button"
                role="radio"
                aria-checked={on}
                className="door-row hit-44"
                onClick={() => setDelay(option.value)}
              >
                <span className="door-row-title">{option.label}</span>
                <span className={`door-radio ${on ? 'on' : ''}`} aria-hidden="true">
                  <svg width="13" height="13" viewBox="0 0 16 16" fill="none">
                    <path d="M3 8.4 6.4 11.8 13 5.2" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="door-group">
        <div className="door-ghdr">Also ask before</div>
        <div className="door-group-card">
          <div className="door-row hit-44">
            <span className="door-row-title">Changing my password</span>
            <LockToggle
              on={state.askPassword}
              label="Ask before changing my password"
              onChange={() => patch({ askPassword: !state.askPassword })}
            />
          </div>
          <div className="door-row hit-44">
            <span className="door-row-title">Deleting my account</span>
            <LockToggle
              on={state.askDelete}
              label="Ask before deleting my account"
              onChange={() => patch({ askDelete: !state.askDelete })}
            />
          </div>
          <div className="door-row hit-44">
            <span className="door-row-title">Opening Blocked &amp; Muted lists</span>
            <LockToggle
              on={state.askLists}
              label="Ask before opening Blocked and Muted lists"
              onChange={() => patch({ askLists: !state.askLists })}
            />
          </div>
        </div>
      </div>

      <div className="door-group">
        <div className="door-group-card">
          <div className="door-row hit-44">
            <span className="door-row-title">Hide preview in app switcher</span>
            <LockToggle
              on={state.hidePreview}
              label="Hide preview in app switcher"
              onChange={() => patch({ hidePreview: !state.hidePreview })}
            />
          </div>
          <button
            type="button"
            className="door-row hit-44"
            onClick={() => {
              haptic('light');
              if (typeof window !== 'undefined') window.dispatchEvent(new Event(APP_LOCK_LOCK_EVENT));
            }}
          >
            <span className="door-row-title">Preview the lock screen</span>
            <span className="door-row-right" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" className="door-row-chev">
                <path d="M9 5l7 7-7 7" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
          </button>
        </div>
      </div>

      <button type="button" className="door-why-link hit-44" onClick={() => onNavigate('settings/applock-why')}>
        Why {face}?
      </button>
    </div>
  );
};

/** Why Face ID? — plain explanation opened from Settings › App Lock. */
export const AppLockWhyPage: React.FC<{
  onNavigate: (tab: 'settings/privacy' | 'settings/applock' | 'settings/security') => void;
}> = ({ onNavigate }) => {
  const face = biometricName();
  const state = useAppLockState();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const turnOn = async () => {
    if (busy) return;
    if (state.enabled) {
      onNavigate('settings/applock');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const credentialId = await enrollBiometric();
      updateAppLockState({ enabled: true, credentialId });
      haptic('success');
      toast.show(`${face} is on for App Lock`);
      onNavigate('settings/applock');
    } catch (err) {
      const reason = err instanceof Error ? err.message : '';
      setError(
        reason === 'no-biometrics'
          ? `${face} is not set up on this phone. You can use your phone passcode instead.`
          : `${face} was not turned on. Try again.`,
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="door door-page">
      <div className="door-screen">
        <div className="door-body">
          <div className="door-head">
            <h1>Why {face}?</h1>
            <p>You only sign in once. After that the app stays open, so {face} is not for logging in.</p>
          </div>
          <div className="door-steps">
            <div className="door-step">
              <span className="door-step-icon" style={{ background: '#007aff' }} aria-hidden="true">
                <SignInMark size={22} />
              </span>
              <div>
                <div className="door-step-title">
                  <span>1</span>You sign in once
                </div>
                <div className="door-step-desc">
                  With your matric number and password. The app then stays signed in on this phone.
                </div>
              </div>
            </div>
            <div className="door-step">
              <span className="door-step-icon" style={{ background: '#00875a' }} aria-hidden="true">
                <FaceMark size={24} strokeWidth={2.4} />
              </span>
              <div>
                <div className="door-step-title">
                  <span>2</span>{face} locks the app
                </div>
                <div className="door-step-desc">
                  It is App Lock. If someone borrows your phone, your chats and anonymous posts stay
                  private.
                </div>
              </div>
            </div>
            <div className="door-step">
              <span className="door-step-icon" style={{ background: '#ff9500' }} aria-hidden="true">
                <Clock size={22} />
              </span>
              <div>
                <div className="door-step-title">
                  <span>3</span>You choose when
                </div>
                <div className="door-step-desc">
                  Right away, after 1 minute, or after 15. Notifications can hide message text while
                  locked.
                </div>
              </div>
            </div>
          </div>
          <div className="door-note">
            <Info aria-hidden="true" />
            <div>
              {face} only appears on the sign-in screen if App Lock is on and your session has ended.
              Without it, you never see it.
            </div>
          </div>
          {error && (
            <p role="alert" className="door-error">
              {error}
            </p>
          )}
        </div>
        <div className="door-foot">
          <button type="button" className="door-btn hit-44 primary" onClick={() => void turnOn()} disabled={busy}>
            <FaceMark size={22} strokeWidth={2.2} />
            Turn on {face}
          </button>
          <button type="button" className="door-btn hit-44 plain" onClick={() => onNavigate('settings/privacy')}>
            Not now
          </button>
        </div>
      </div>
    </div>
  );
};

/**
 * Full-screen lock shown over the signed-in app. Mounted only while signed in.
 * Face ID / fingerprint runs as soon as the screen appears; the buttons are the
 * fallback. The phone passcode is the platform authenticator's own fallback.
 */
export const AppLockGate: React.FC = () => {
  const face = biometricName();
  const [locked, setLocked] = useState<boolean>(() => readAppLockState().enabled);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const hiddenAtRef = useRef<number | null>(null);
  const lockedRef = useRef(locked);
  lockedRef.current = locked;

  const attempt = useCallback(
    async (automatic: boolean) => {
      const state = readAppLockState();
      if (!state.credentialId) {
        setError(`${face} not recognised · or no biometrics`);
        return;
      }
      setBusy(true);
      setError(null);
      try {
        const ok = await verifyBiometric(state.credentialId);
        if (ok) {
          haptic('success');
          setLocked(false);
        } else if (!automatic) {
          setError(`${face} not recognised · or no biometrics`);
        }
      } catch {
        setError(`${face} not recognised · or no biometrics`);
        haptic('warning');
      } finally {
        setBusy(false);
      }
    },
    [face],
  );

  // Auto-ask as soon as the lock screen shows.
  useEffect(() => {
    if (!locked) return;
    void attempt(true);
    // Run once each time the lock appears.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locked]);

  // Hide the app-switcher preview and lock after the chosen time away.
  useEffect(() => {
    const root = document.documentElement;
    const onVisibility = () => {
      const state = readAppLockState();
      if (document.hidden) {
        if (state.enabled && state.hidePreview) root.classList.add(APP_LOCK_HIDE_PREVIEW_CLASS);
        if (state.enabled && hiddenAtRef.current === null) hiddenAtRef.current = Date.now();
        return;
      }
      root.classList.remove(APP_LOCK_HIDE_PREVIEW_CLASS);
      const hiddenAt = hiddenAtRef.current;
      hiddenAtRef.current = null;
      if (!state.enabled || hiddenAt === null) return;
      if (Date.now() - hiddenAt >= delayMs(state.delay)) {
        setLocked(true);
        setError(null);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      root.classList.remove(APP_LOCK_HIDE_PREVIEW_CLASS);
    };
  }, []);

  // Settings → Preview the lock screen.
  useEffect(() => {
    const onLockNow = () => {
      if (!readAppLockState().enabled) return;
      setError(null);
      setLocked(true);
    };
    window.addEventListener(APP_LOCK_LOCK_EVENT, onLockNow);
    return () => window.removeEventListener(APP_LOCK_LOCK_EVENT, onLockNow);
  }, []);

  if (!locked) return null;

  return (
    <div className="door door-locked" role="dialog" aria-modal="true" aria-label="GSU Connect is locked">
      <div className="door-locked-tile" aria-hidden="true">
        <LockKeyhole size={44} strokeWidth={2} />
      </div>
      <h1>GSU Connect is locked</h1>
      <p className="door-locked-sub">Look at your phone to unlock</p>
      <div className="door-locked-face" aria-hidden="true">
        <FaceMark size={72} strokeWidth={2.2} />
      </div>
      <div className="door-locked-actions">
        {error && (
          <p role="alert" className="door-locked-error">
            {error}
          </p>
        )}
        <button type="button" className="door-btn hit-44 white" disabled={busy} onClick={() => void attempt(false)}>
          {busy ? 'Checking…' : `Try ${face} again`}
        </button>
        <button type="button" className="door-btn hit-44 plain" disabled={busy} onClick={() => void attempt(false)}>
          Use passcode
        </button>
      </div>
    </div>
  );
};

