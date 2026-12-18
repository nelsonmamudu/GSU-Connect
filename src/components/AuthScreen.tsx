import {useTurnstile} from './Turnstile';
import {ClientCooldownError} from '../utils/cooldownError';
import {formatAuthError} from '../utils/entryErrors';
import {minPasswordLength, passwordError, passwordRuleState} from '../utils/entryRules';
import {StaffPathPicker,type StaffPath} from './StaffVerification';
import {studentProof,staffProof,proofTypes} from '../utils/proof';
import {
  getGraduationClassYear,
  graduationLevelLabel,
} from '../utils/graduationClass';
import { ProofDropzone } from './ProofDropzone';
import { PasswordStrengthMeter } from './PasswordStrengthMeter';
import { Alert } from './ui/Alert';
import { Button } from './ui/Button';
import { Field } from './ui/Field';
import { Input } from './ui/Input';
import { errorTextClass, focusRing } from './ui/styles';
import { IconTile } from './ui/IconTile';
import { BrandCap } from './ui/BrandCap';
import { haptic } from '../lib/haptics';
import { isReturningUser } from '../lib/returningUser';
import { useDisplayPrefs } from '../lib/displayPrefs';
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  BadgeCheck,
  Briefcase,
  Check,
  ChevronLeft,
  Eye,
  EyeOff,
  FileText,
  IdCard as IdCardIcon,
  Clock,
  Lock,
  Mail,
  Megaphone,
  MessageCircle,
  Phone,
  ShieldCheck,
  WifiOff,
} from 'lucide-react';
import {
  fetchSessionEndYear,
  requestPasswordReset,
  signInUser,
  signUpUser,
} from '../services/supabaseService';
import { supabase } from '../lib/supabase';
import {
  AcademicLevel,
  AccountType,
  DepartmentItem,
  levelsForDuration,
} from '../types';
import { DepartmentPicker } from './DepartmentPicker';
import { trackFunnel } from '../services/funnel';
import { CONSENT_REQUIRED_MESSAGE, SIGNUP_POLICY_FALLBACK_VERSION } from '../services/authService';
import { SUPPORT_EMAIL, SUPPORT_MAILTO } from '../lib/constants';
import { authBackDestination, useAndroidBack } from '../lib/backButton';
import { withTimeout } from '../utils/timeout';
import { prepareReviewProof } from '../utils/prepareReviewProof';
import { isNativeShell } from '../lib/platform';
import {
  clearSignupDraft,
  prefillResetIdentifier,
  readSignupDraft,
  rememberResetIdentifier,
  writeSignupDraft,
} from '../utils/signupDraft';

type AuthMode = 'welcome' | 'login' | 'signup' | 'forgot';
type LevelSelection = AcademicLevel | 'graduate' | '';
type SignupStep = 1 | 2 | 3;
type FieldName =
  | 'fullName'
  | 'idNumber'
  | 'department'
  | 'level'
  | 'email'
  | 'phone'
  | 'password'
  | 'confirmPassword'
  | 'forgotIdentifier';
type FieldErrors = Partial<Record<FieldName, string>>;

const SIGNUP_STEPS: { value: SignupStep; label: string }[] = [
  { value: 1, label: 'Details' },
  { value: 2, label: 'Account' },
  { value: 3, label: 'Proof' },
];

const STUDENT_DOCUMENTS = ['Registration form', 'Acknowledgement slip', 'Portal screenshot'];
const STAFF_DOCUMENTS = ['Appointment letter', 'Staff ID photo', 'GSU staff email'];

const FIELD_ELEMENT_ID: Record<FieldName, string> = {
  fullName: 'fullName',
  idNumber: 'idNumber',
  department: 'department-picker',
  level: 'student-level-group',
  email: 'email',
  phone: 'phone',
  password: 'password',
  confirmPassword: 'confirmPassword',
  forgotIdentifier: 'forgotIdentifier',
};

const AUTH_TITLES: Record<AuthMode, string> = {
  welcome: 'GSU Connect',
  login: 'Sign in — GSU Connect',
  signup: 'Create account — GSU Connect',
  forgot: 'Reset password — GSU Connect',
};

const AUTH_STEP_PARAM: Record<AuthMode, string> = {
  welcome: '',
  login: 'signin',
  signup: 'signup',
  forgot: 'forgot',
};

/** The screen a shareable ?step= URL asks for, or null for the plain root URL. */
function readAuthMode(): AuthMode | null {
  const step = new URLSearchParams(location.search).get('step');
  if (step === 'signin' || step === 'login') return 'login';
  if (step === 'signup') return 'signup';
  if (step === 'forgot') return 'forgot';
  return null;
}

/** URL for one auth screen, keeping other query params such as invite tokens. */
function authModeUrl(mode: AuthMode): string {
  const params = new URLSearchParams(location.search);
  if (mode === 'welcome') params.delete('step');
  else params.set('step', AUTH_STEP_PARAM[mode]);
  const query = params.toString();
  return `${location.pathname}${query ? `?${query}` : ''}${location.hash}`;
}

/** Leaving auth for the app drops only ?step, keeping params such as ?keep=1. */
function clearAuthStepUrl() {
  try {
    const params = new URLSearchParams(location.search);
    if (!params.has('step')) return;
    params.delete('step');
    const query = params.toString();
    history.replaceState(
      { ...(history.state || {}), gsuAuthStep: undefined, gsuCanBack: false },
      '',
      `${location.pathname}${query ? `?${query}` : ''}${location.hash}`,
    );
  } catch { /* history unavailable */ }
}

/** mailto link plus an honest copy action for people with no mail client. */
function SupportContact() {
  const [copied, setCopied] = useState(false);
  const copyAddress = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(SUPPORT_EMAIL);
      } else {
        const input = document.createElement('textarea');
        input.value = SUPPORT_EMAIL;
        input.setAttribute('readonly', '');
        input.style.position = 'fixed';
        input.style.opacity = '0';
        document.body.appendChild(input);
        input.select();
        document.execCommand('copy');
        input.remove();
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* Clipboard can be blocked; the mailto link is still there. */
    }
  };
  return (
    <span className="inline-flex min-h-[44px] flex-wrap items-center justify-center gap-x-1">
      <a
        href={SUPPORT_MAILTO}
        className={`inline-flex min-h-[44px] items-center px-1.5 font-medium text-brand underline-offset-2 hover:underline ${focusRing}`}
      >
        Contact support
      </a>
      <span aria-hidden="true" className="text-ink-3">
        ·
      </span>
      <button
        type="button"
        onClick={() => void copyAddress()}
        className={`inline-flex min-h-[44px] items-center px-1.5 font-medium text-brand underline-offset-2 hover:underline cursor-pointer ${focusRing}`}
      >
        {copied ? 'Address copied' : 'Copy address'}
      </button>
      <span role="status" aria-live="polite" className="sr-only">
        {copied ? `${SUPPORT_EMAIL} copied` : ''}
      </span>
    </span>
  );
}

// Mixed login/reset fields also accept email. Keep ambiguous text verbatim until blur.
/**
 * Forgiving ID/email entry: pasted or typed whitespace (including the trailing
 * space from a copy) is dropped, and ID-like input is capitalised. Validation
 * rules are unchanged — this only tidies what is displayed.
 */
function entryIdentifier(value: string, idOnly = false, finished = false) {
  const tidy = value.replace(/\s+/g, '');
  return idOnly || (!tidy.includes('@') && (tidy.includes('/') || finished))
    ? tidy.toUpperCase() : tidy;
}

interface AuthScreenProps {
  departments: DepartmentItem[];
  /** Copy shown on the sign-in screen, e.g. after a password change. */
  notice?: string;
  /** Open straight on Forgot password (used by the expired-link screen). */
  startInForgot?: boolean;
  /** Hold an immediate Supabase session until the completion card is acknowledged. */
  onSignupSessionState?: (state: 'submitting' | 'complete' | 'idle') => void;
}

/**
 * Final §7.17 3-step bar: three 4px segments fill as you advance; the subtitle
 * announces "Step N of 3" in words so nothing depends on reading a number badge.
 */
function StepProgress({ step }: { step: SignupStep }) {
  const total = SIGNUP_STEPS.length;
  return (
    <div
      role="progressbar"
      aria-valuemin={1}
      aria-valuemax={total}
      aria-valuenow={step}
      aria-valuetext={`Step ${step} of ${total}: ${SIGNUP_STEPS.find((s) => s.value === step)?.label}`}
      aria-label="Sign-up progress"
      className="gx-step-bar"
    >
      {SIGNUP_STEPS.map((s) => (
        <span key={s.value} data-on={s.value <= step} />
      ))}
    </div>
  );
}

/**
 * Welcome hero: the brand mark and the four things the app really does. No
 * sample names, counts or timestamps: a new student reads only facts that stay
 * true before anyone signs in.
 */
const WELCOME_FEATURES = [
  { icon: MessageCircle, label: 'Class chats' },
  { icon: Megaphone, label: 'Campus notices' },
  { icon: FileText, label: 'Course materials' },
  { icon: Clock, label: 'Timetable' },
] as const;

function WelcomeStack() {
  return (
    <div
      aria-hidden="true"
      className="gx-welcome-stack mx-auto flex w-full max-w-[352px] select-none flex-col items-center lg:max-w-[420px]"
    >
      <div className="flex items-center gap-3">
        <div className="gx-logo-mark">
          <BrandCap className="h-8 w-8 lg:h-10 lg:w-10" />
        </div>
        <span className="font-display text-[1.35rem] font-bold tracking-[-0.03em] text-ink lg:text-[1.5rem]">
          GSU Connect
        </span>
      </div>

      <div className="gx-welcome-features mt-3 grid w-full grid-cols-2 gap-2 sm:gap-3 lg:mt-6">
        {WELCOME_FEATURES.map(({ icon: Icon, label }) => (
          <div
            key={label}
            className="flex min-h-[48px] items-center gap-2.5 rounded-[18px] border border-line bg-surface px-3 py-2 shadow-sm lg:min-h-[64px] lg:px-3.5"
          >
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-[10px] bg-tint-bg text-brand lg:h-9 lg:w-9">
              <Icon className="h-4 w-4 lg:h-[18px] lg:w-[18px]" />
            </span>
            <span className="min-w-0 text-[13px] font-semibold leading-tight text-ink lg:text-[14px]">
              {label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export const AuthScreen: React.FC<AuthScreenProps> = ({
  departments,
  notice,
  startInForgot,
  onSignupSessionState,
}) => {
  useDisplayPrefs();
  const [mode, setMode] = useState<AuthMode>(() => {
    // A shared or reloaded ?step= URL always wins over local history.
    const fromUrl = readAuthMode();
    if (fromUrl) return fromUrl;
    if (new URLSearchParams(location.search).has('invite')) return 'signup';
    // A returning student should land on sign-in, not the Welcome screen.
    return isReturningUser() ? 'login' : 'welcome';
  });
  const [step, setStep] = useState<SignupStep>(1);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator === 'undefined' ? true : navigator.onLine,
  );
  // Focus targets, one per screen: a mode switch moves focus here instead of
  // leaving it on a button that has just unmounted.
  const scrollContainerRef = useRef<HTMLFormElement | HTMLDivElement | null>(null);
  const welcomeHeadingRef = useRef<HTMLHeadingElement>(null);
  const loginHeadingRef = useRef<HTMLHeadingElement>(null);
  const signupHeadingRef = useRef<HTMLHeadingElement>(null);
  const forgotHeadingRef = useRef<HTMLHeadingElement>(null);
  const forgotSentRef = useRef<HTMLDivElement>(null);
  const signupCompleteRef = useRef<HTMLDivElement>(null);
  const focusDuplicateIdRef = useRef(false);
  const ageConsentRef = useRef<HTMLInputElement>(null);
  const termsConsentRef = useRef<HTMLInputElement>(null);
  const focusedModeRef = useRef<AuthMode | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [touched, setTouched] = useState<Partial<Record<FieldName, boolean>>>({});
  const submittingRef = useRef(false);
  const challenge = useTurnstile(mode);
  const [staffPath,setStaffPath]=useState<StaffPath>('email');
  const [accountType, setAccountType] = useState<AccountType>('student');
  const [fullName, setFullName] = useState('');
  const [idNumber, setIdNumber] = useState('');
  const [department, setDepartment] = useState('');
  const [level, setLevel] = useState<LevelSelection>('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [idCardFile, setIdCardFile] = useState<File | null>(null);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitStage, setSubmitStage] = useState<'checking' | 'sending' | 'signing' | null>(null);
  const [loginCooldown, setLoginCooldown] = useState(0);
  const [loginLocked, setLoginLocked] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shake, setShake] = useState(false);
  const [duplicateIdError, setDuplicateIdError] = useState('');
  const [signupNotice, setSignupNotice] = useState('');
  const [signupComplete, setSignupComplete] = useState<{ hasProof: boolean } | null>(null);
  const [inviteToken] = useState(() => new URLSearchParams(location.search).get('invite') || '');
  const [inviteDept, setInviteDept] = useState('');
  const [ocrHint, setOcrHint] = useState('');
  const scan = useRef<AbortController | null>(null);
  useEffect(() => {
    scan.current?.abort();
    setOcrHint('');
    setIdCardFile(null);
    return () => scan.current?.abort();
  }, [accountType, mode]);

  // The keyboard squeezing the visible area must never strand the caret below
  // the fold: whenever the visual viewport changes shape, re-scroll the focused
  // field just enough to keep it in view. `nearest` keeps the adjustment small
  // so an opening keyboard never causes a layout jump.
  useEffect(() => {
    const viewport = window.visualViewport;
    const fieldFocused = () => {
      const el = document.activeElement;
      return el instanceof HTMLElement && el.matches('input, textarea, select, [contenteditable="true"]')
        ? el
        : null;
    };
    const revealNow = () => {
      const el = fieldFocused();
      if (!el) return;
      el.scrollIntoView({ block: 'nearest' });
      const rect = el.getBoundingClientRect();
      const visibleHeight = window.visualViewport?.height ?? window.innerHeight;
      if (rect.bottom > visibleHeight || rect.top < 0) {
        el.scrollIntoView({ block: 'center' });
      }
    };
    // Wait a frame so the shrunken layout is measured, then reveal the caret;
    // a short follow-up covers a resize that lands before the scroll box settles.
    let retry = 0;
    const reveal = () => {
      if (!fieldFocused()) return;
      window.requestAnimationFrame(revealNow);
      window.clearTimeout(retry);
      retry = window.setTimeout(revealNow, 80);
    };
    const resizeObserver = typeof ResizeObserver === 'undefined'
      ? null
      : new ResizeObserver(reveal);
    if (scrollContainerRef.current) resizeObserver?.observe(scrollContainerRef.current);
    viewport?.addEventListener('resize', reveal);
    window.addEventListener('resize', reveal);
    return () => {
      window.clearTimeout(retry);
      resizeObserver?.disconnect();
      viewport?.removeEventListener('resize', reveal);
      window.removeEventListener('resize', reveal);
    };
  }, [mode, step]);

  // A quiet status line, not a blocking dialog: it appears when the device is
  // offline and dismisses itself the moment connectivity returns.
  useEffect(() => {
    const goOnline = () => setIsOnline(true);
    const goOffline = () => setIsOnline(false);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  // A typed password belongs to the screen it was typed on. Unmounting is the
  // last chance to forget it, so nothing carries into the next mount.
  useEffect(
    () => () => {
      setPassword('');
      setShowPassword(false);
    },
    [],
  );

  // Entry point decided by the shell: a completed password change lands on
  // sign-in with a notice; an expired reset link lands on Forgot password.
  useEffect(() => {
    if (startInForgot) {
      setMode('forgot');
      setForgotIdentifier(prefillResetIdentifier());
      try {
        history.replaceState({ gsuAuthStep: 'forgot', gsuCanBack: false }, '', authModeUrl('forgot'));
      } catch { /* history unavailable */ }
    } else if (notice) {
      setMode('login');
      setSignupNotice(notice);
      try {
        history.replaceState({ gsuAuthStep: 'login', gsuCanBack: false }, '', authModeUrl('login'));
      } catch { /* history unavailable */ }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Each auth screen keeps its own URL, history entry and tab title.
  useEffect(() => {
    const state = (history.state || {}) as { gsuAuthStep?: AuthMode; gsuCanBack?: boolean };
    try {
      if (!state.gsuAuthStep) {
        history.replaceState(
          { ...state, gsuAuthStep: mode, gsuCanBack: false },
          '',
          authModeUrl(mode),
        );
      }
    } catch { /* history unavailable */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const onPop = () => {
      applyMode(readAuthMode() ?? 'welcome');
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(
    () => () => {
      document.title = 'GSU Connect';
      clearAuthStepUrl();
    },
    [],
  );

  // Focus follows the screen, once per change: the incoming heading is the
  // predictable landing point for a keyboard, switch or screen-reader user.
  // Layout timing keeps it from firing after someone has already tapped a field.
  useLayoutEffect(() => {
    if (focusedModeRef.current === mode) return;
    focusedModeRef.current = mode;
    const target =
      mode === 'welcome'
        ? welcomeHeadingRef.current
        : mode === 'login'
          ? loginHeadingRef.current
          : mode === 'forgot'
            ? forgotHeadingRef.current
            : signupHeadingRef.current;
    target?.focus({ preventScroll: true });
    document.title = AUTH_TITLES[mode];
    // On a mouse or trackpad, put the caret in the first field too. Phones keep
    // the calm, keyboard-down start (no unsolicited keyboard pop).
    if (window.matchMedia?.('(hover: hover) and (pointer: fine)').matches) {
      const firstField =
        mode === 'login'
          ? 'idNumber'
          : mode === 'forgot'
            ? 'forgotIdentifier'
            : mode === 'signup' && step === 1 && !signupComplete
              ? 'fullName'
              : null;
      // Focus the field in the same commit, never on a later frame that could
      // pull the caret back after the person has already tapped another field.
      if (firstField) document.getElementById(firstField)?.focus({ preventScroll: true });
    }
  }, [mode]);

  // Moving between steps is a new step, not a new screen: the incoming step
  // heading takes focus so the change is announced with its new copy.
  useLayoutEffect(() => {
    if (mode === 'signup' && !signupComplete) signupHeadingRef.current?.focus({ preventScroll: true });
  }, [mode, step, signupComplete]);

  useLayoutEffect(() => {
    if (signupComplete) signupCompleteRef.current?.focus({ preventScroll: true });
  }, [signupComplete]);

  // A duplicate can be discovered only after submitting step 3. Wait until
  // React has mounted step 1 again, then put the person directly on the invalid
  // ID field rather than leaving focus on a button that disappeared.
  useLayoutEffect(() => {
    if (!focusDuplicateIdRef.current || mode !== 'signup' || step !== 1) return;
    focusDuplicateIdRef.current = false;
    const idField = document.getElementById('idNumber');
    idField?.focus();
    idField?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [mode, step]);

  // The toggle may mount after DOMContentLoaded, so ask the v2 FX helper to
  // measure its active segment whenever the signup identity step appears.
  useEffect(() => {
    if (mode !== 'signup' || step !== 1 || signupComplete) return;
    const frame = window.requestAnimationFrame(() => {
      const fx = (globalThis as typeof globalThis & {
        LGFX?: { seg?: (root?: ParentNode) => void };
      }).LGFX;
      fx?.seg?.(document);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [mode, step, accountType, signupComplete]);

  useEffect(() => {
    trackFunnel('auth_view', { mode });
  }, [mode]);
  useEffect(() => {
    if (mode === 'signup') trackFunnel('signup_step_reached', { step });
  }, [mode, step]);

  // Change 6: restore steps 1-2 after a reload. Password, confirmation and the
  // ID photo are never written to storage, so a draft cannot leak credentials.
  useEffect(() => {
    // An explicit entry intent wins over a restored draft: a leftover signup
    // must never hijack the reset-password flow or the post-reset sign-in notice.
    if (startInForgot || notice) return;
    const urlMode = readAuthMode();
    if (urlMode && urlMode !== 'signup') return;
    const draft = readSignupDraft();
    if (!draft) return;
    if (draft.fullName) setFullName(draft.fullName);
    if (draft.idNumber) setIdNumber(draft.idNumber);
    if (draft.department) setDepartment(draft.department);
    if (draft.level) setLevel(draft.level as LevelSelection);
    if (draft.email) setEmail(draft.email);
    if (draft.phone) setPhone(draft.phone);
    if (draft.accountType === 'staff') setAccountType('staff');
    setStep(draft.step === 2 ? 2 : 1);
    setMode('signup');
    try {
      history.replaceState(
        { ...(history.state || {}), gsuAuthStep: 'signup' },
        '',
        authModeUrl('signup'),
      );
    } catch { /* history unavailable */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (mode !== 'signup') return;
    if (!fullName && !idNumber && !department && !email && !phone) return;
    writeSignupDraft({
      step: step === 3 ? 2 : step,
      fullName,
      idNumber,
      department,
      level: level as string,
      email,
      phone,
      accountType,
    });
  }, [mode, step, fullName, idNumber, department, level, email, phone, accountType]);

  // The policy version the person is accepting, from the single server setting.
  useEffect(() => {
    let active = true;
    void supabase
      .from('app_settings')
      .select('value')
      .eq('key', 'policy_version')
      .maybeSingle()
      .then(({ data }) => {
        const value = (data as { value?: unknown } | null)?.value;
        if (active && typeof value === 'string' && value.trim()) setPolicyVersion(value.trim());
      });
    return () => {
      active = false;
    };
  }, []);
  // A new screen is a new job: put the eye at the top, not halfway down the last one.
  // Layout timing keeps this reset ahead of any keyboard/viewport reveal that follows.
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [mode, step]);
  useEffect(() => {
    let active = true;
    if (/^[a-f0-9-]{36}$/i.test(inviteToken)) {
      void supabase.rpc('entry_invite_department', { token: inviteToken }).then(({ data }) => {
        if (active && typeof data === 'string') {
          setInviteDept(data);
          setDepartment((prev) => prev || data);
        }
      });
    }
    return () => {
      active = false;
    };
  }, [inviteToken]);
  const [sessionLabel, setSessionLabel] = useState('');
  const [forgotIdentifier, setForgotIdentifier] = useState('');
  const [forgotSent, setForgotSent] = useState(false);
  // Every mode or step is a fresh screen: never inherit the previous screen's
  // scroll offset (e.g. Step 3 scrolled down -> Sign in / Status opening mid-page).
  useLayoutEffect(() => {
    scrollContainerRef.current?.scrollTo({ top: 0, left: 0 });
    window.scrollTo(0, 0);
  }, [mode, step, signupComplete, forgotSent]);

  const [resendSeconds, setResendSeconds] = useState(60);
  const [resending, setResending] = useState(false);
  // The confirmation replaces the form, so it takes focus and announces itself
  // instead of leaving the person on a button that no longer exists.
  useLayoutEffect(() => {
    if (forgotSent) forgotSentRef.current?.focus({ preventScroll: true });
  }, [forgotSent]);

  useEffect(() => {
    if (!forgotSent || resendSeconds <= 0) return;
    const timer = window.setTimeout(() => setResendSeconds((seconds) => Math.max(0, seconds - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [forgotSent, resendSeconds]);

  useEffect(() => {
    if (loginCooldown <= 0) return;
    const timer = window.setTimeout(() => {
      setLoginCooldown((seconds) => {
        const next = Math.max(0, seconds - 1);
        if (next === 0) {
          setError((current) => current?.startsWith('Please wait about ') ? null : current);
        }
        return next;
      });
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [loginCooldown]);

  // Change 2: both are required before Create account. No date of birth is asked.
  const [ageConfirmed, setAgeConfirmed] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [consentError, setConsentError] = useState('');
  const [policyVersion, setPolicyVersion] = useState(SIGNUP_POLICY_FALLBACK_VERSION);

  // The session label is a display hint from the public `session_end_year`
  // RPC. `entry_config` is authenticated-only, so these signed-out screens never
  // call it: the graduate class year keeps its bundled default until App.tsx
  // loads the real value once a session exists.
  useEffect(() => {
    let active = true;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;

    const loadConfig = async (allowRetry: boolean) => {
      const endYear = await fetchSessionEndYear();
      if (!active) return;
      if (endYear) {
        setSessionLabel(`${endYear - 1}/${endYear}`);
        return;
      }
      if (allowRetry) {
        retryTimer = setTimeout(() => {
          void loadConfig(false);
        }, 1500);
      }
    };

    void loadConfig(true);

    return () => {
      active = false;
      if (retryTimer !== null) {
        clearTimeout(retryTimer);
      }
    };
  }, []);

  // Levels available for the selected department (driven by course length).
  const selectedDuration =
    departments.find((d) => d.name.toLowerCase() === department.trim().toLowerCase())
      ?.durationYears ?? 4;
  const availableLevels = levelsForDuration(selectedDuration);

  // If the current numeric level is not valid for the newly selected department, reset to empty.
  // "graduate" is valid for every department and is preserved when changing department.
  useEffect(() => {
    if (
      accountType === 'student' &&
      level &&
      level !== 'graduate' &&
      !availableLevels.includes(level)
    ) {
      setLevel('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [department, accountType]);

  const setFieldError = (name: FieldName, message?: string) =>
    setFieldErrors((prev) => {
      if (message) {
        if (prev[name] === message) return prev;
        return { ...prev, [name]: message };
      }
      if (!prev[name]) return prev;
      const next = { ...prev };
      delete next[name];
      return next;
    });

  const touchField = (name: FieldName) =>
    setTouched((prev) => (prev[name] ? prev : { ...prev, [name]: true }));

  const applyErrors = (next: FieldErrors) => {
    setFieldErrors(next);
    setTouched((prev) => {
      const merged = { ...prev };
      (Object.keys(next) as FieldName[]).forEach((name) => {
        merged[name] = true;
      });
      return merged;
    });
    const first = Object.keys(next)[0] as FieldName | undefined;
    if (!first) return;
    setShake(true);
    const el = document.getElementById(FIELD_ELEMENT_ID[first]);
    if (el) {
      el.focus();
      el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
  };

  /**
   * One validator per field. Fields are judged on blur, then re-judged live
   * while the user fixes them — never on every keystroke from the first one.
   */
  const FIELD_VALIDATORS: Record<FieldName, () => string | undefined> = {
    fullName: () =>
      fullName.trim().length < 2 ? 'Please enter your full name.' : undefined,
    idNumber: () => {
      if (duplicateIdError && mode === 'signup') return duplicateIdError;
      if (idNumber.trim().length >= 3) return undefined;
      if (mode === 'login') return 'Enter your Matric Number (e.g. UG25/QAT/9101), Staff ID or email.';
      if (mode === 'forgot') {
        return 'Enter your Matric Number (e.g. UG25/QAT/9101), Staff ID or email.';
      }
      return accountType === 'staff'
        ? 'Enter your Staff ID (e.g. GSU/STF/1042).'
        : 'Enter your Matric Number (e.g. UG25/QAT/9101).';
    },
    department: () =>
      department.trim().length < 2
        ? accountType === 'staff'
          ? 'Please select your department or office.'
          : 'Please select your department.'
        : undefined,
    level: () =>
      accountType === 'student' && !level ? 'Please select your level.' : undefined,
    email: () =>
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim().toLowerCase())
        ? undefined
        : 'Please enter a valid recovery email.',
    phone: () => {
      if (!phone.trim()) return undefined;
      const digits = phone.replace(/\D/g, '');
      return digits.length < 10 || digits.length > 15
        ? 'Please enter a valid phone number (e.g. 0803 123 4567).'
        : undefined;
    },
    password: () => {
      if (mode !== 'signup') return password ? undefined : 'Enter your password.';
      // One rule set, shared with the strength meter and the service layer.
      return passwordError(password, { name: fullName, idNumber, email, phone }) || undefined;
    },
    confirmPassword: () =>
      password !== confirmPassword ? 'Passwords do not match.' : undefined,
    forgotIdentifier: () =>
      forgotIdentifier.trim().length < 3
        ? 'Enter your Matric Number (e.g. UG25/QAT/9101), Staff ID or email.'
        : undefined,
  };

  const collectErrors = (names: FieldName[]): FieldErrors => {
    const next: FieldErrors = {};
    names.forEach((name) => {
      const message = FIELD_VALIDATORS[name]?.();
      if (message) next[name] = message;
    });
    return next;
  };

  const validateIdentity = (): FieldErrors =>
    collectErrors(['fullName', 'idNumber', 'department', 'level']);
  const validateAccount = (): FieldErrors =>
    collectErrors(['email', 'phone', 'password', 'confirmPassword']);
  const validateLogin = (): FieldErrors => collectErrors(['idNumber', 'password']);
  const validateForgot = (): FieldErrors => collectErrors(['forgotIdentifier']);

  // Live re-validation, but only for fields the user has already left (or that
  // already carry a message). Untouched fields stay quiet until blur or submit.
  useEffect(() => {
    const live = (Object.keys(FIELD_VALIDATORS) as FieldName[]).filter(
      (name) => touched[name] || fieldErrors[name],
    );
    if (live.length === 0) return;
    const next = collectErrors(live);
    setFieldErrors((prev) => {
      const keys = new Set<FieldName>([
        ...(Object.keys(prev) as FieldName[]),
        ...(Object.keys(next) as FieldName[]),
      ]);
      let changed = false;
      keys.forEach((key) => {
        if (prev[key] !== next[key]) changed = true;
      });
      return changed ? next : prev;
    });
  }, [
    fullName,
    idNumber,
    department,
    level,
    email,
    phone,
    password,
    confirmPassword,
    idCardFile,
    accountType,
    staffPath,
    mode,
    touched,
    fieldErrors,
    duplicateIdError,
  ]);

  const handleProofFile = async (original: File) => {
    setError(null);
    // Phone cameras produce 4-8 MB photos. Resize them exactly the way the
    // post-signin proof upload does, instead of rejecting them at the door.
    let file: File;
    try {
      file = await prepareReviewProof(original);
    } catch (err) {
      // A browser that cannot decode raw HEIC/HEIF leaves the file untouched,
      // and the generic "choose a JPEG…" line would not explain that.
      if (/heic|heif/i.test(original.type) || !original.type) {
        setError('Unsupported image format. Please choose a JPEG, PNG, WebP, or PDF.');
        return;
      }
      setError(err instanceof Error ? err.message : 'Choose a JPEG, PNG, WebP or PDF.');
      return;
    }
    if (accountType==='staff' && staffPath==='id' && !file.type.startsWith('image/')) {setError('Choose a staff ID photo, not a PDF.');return;}
    setIdCardFile(file);
    trackFunnel('signup_proof_selected', {
      bytes: file.size,
      type: file.type,
      accountType,
      staffPath,
    });
    scan.current?.abort();
    const controller = new AbortController();
    scan.current = controller;
    setOcrHint('Reading proof on this device. You can type the fields yourself.');
    const timeout = window.setTimeout(() => {
      if (!controller.signal.aborted) {
        controller.abort();
        setOcrHint('Reading took too long. Enter the details manually.');
      }
    }, 45000);
    try {
      const fields = await (
        await import('../utils/proofOcr')
      ).readProof(
        file,
        departments.map((d) => d.name),
        controller.signal,
      );
      if (controller.signal.aborted) return;
      if (fields.name) setFullName((v) => v || fields.name!);
      if (accountType === 'student' && fields.matric) setIdNumber((v) => v || fields.matric!.toUpperCase());
      if (fields.department) setDepartment((v) => v || fields.department!);
      setOcrHint('Check your details and enter any missing fields.');
    } catch {
      if (!controller.signal.aborted)
        setOcrHint(
          'Could not read this file. Enter your details manually; the file is still attached.',
        );
    } finally {
      window.clearTimeout(timeout);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    // Double-submit guard: the button also goes busy, but a second Enter or a
    // double tap can still re-enter before the first request resolves.
    if (submittingRef.current) return;
    setError(null);

    // Steps 1 and 2 advance the wizard, so Enter and Continue do the same thing.
    if (mode === 'signup' && step < 3) {
      handleContinue();
      return;
    }
    if (mode === 'signup' && (!ageConfirmed || !termsAccepted)) {
      setConsentError(CONSENT_REQUIRED_MESSAGE);
      // Land the person on the first box they still have to tick.
      (ageConfirmed ? termsConsentRef : ageConsentRef).current?.focus();
      return;
    }
    setConsentError('');

    const next =
      mode === 'login'
        ? validateLogin()
        : mode === 'forgot'
          ? validateForgot()
          : { ...validateIdentity(), ...validateAccount() };
    if (Object.keys(next).length > 0) {
      applyErrors(next);
      return;
    }

    if (mode === 'login' && (loginCooldown > 0 || loginLocked)) return;
    submittingRef.current = true;
    setSubmitting(true);
    setSubmitStage(mode === 'signup' ? null : 'checking');

    try {
      if (mode === 'login') {
        const captchaToken = await challenge.consume();
        setSubmitStage('signing');
        await signInUser(idNumber, password, captchaToken);
        setLoginCooldown(0);
        setLoginLocked(false);
      } else if (mode === 'forgot') {
        rememberResetIdentifier(forgotIdentifier);
        const captchaToken = await challenge.consume();
        setSubmitStage('sending');
        await requestPasswordReset(forgotIdentifier, captchaToken);
        setResendSeconds(60);
        setForgotSent(true);
      } else {
        if (!department.trim()) {
          throw new Error(
            accountType === 'staff'
              ? 'Please select your department or office'
              : 'Please select your department'
          );
        }
        if (department.trim().length < 2) {
          throw new Error(
            accountType === 'staff'
              ? 'Please select or enter your department or office (at least 2 characters).'
              : 'Please select or enter your department (at least 2 characters).'
          );
        }
        if (accountType === 'student' && !level) {
          throw new Error('Please select your level');
        }
        const isGraduateSelected = accountType === 'student' && level === 'graduate';
        const submittedLevel: AcademicLevel =
          accountType === 'staff'
            ? 'Staff'
            : isGraduateSelected
              ? graduationLevelLabel()
              : (level as AcademicLevel);

        // Supabase may create a live session before signUpUser resolves. Ask the
        // app shell to defer that route so the Account created card cannot be
        // replaced by the pending-account gate before anyone sees it.
        onSignupSessionState?.('submitting');
        const createdAccount = await signUpUser({
          captchaToken: await challenge.consume(),
          fullName,
          idNumber,
          accountType,
          department,
          level: submittedLevel,
          password,
          recoveryEmail: email,
          phone,
          ageConfirmed,
          termsAccepted,
          policyVersion,
          idCardFile,
          staffPath: accountType==='staff'?staffPath:undefined,
          inviteToken: accountType==='student' && department===inviteDept ? inviteToken : undefined,
          ...(isGraduateSelected
            ? {
                isGraduate: true,
                graduationClassYear: getGraduationClassYear(),
              }
            : {}),
        });
        clearSignupDraft();
        trackFunnel('signup_submitted', {
          accountType,
          staffPath,
          level: submittedLevel,
          hasProof: Boolean(idCardFile),
          recoveryEmail: Boolean(email.trim()),
          phone: Boolean(phone.trim()),
        });
        try { sessionStorage.setItem('gsu_signup_recovery', email.trim().toLowerCase()); } catch { /* ignore */ }
        setPassword('');
        setConfirmPassword('');
        setFieldErrors({});
        setTouched({});
        setSignupComplete({ hasProof: Boolean(createdAccount.idCardPath) });
        onSignupSessionState?.('complete');
      }
    } catch (err) {
      if (mode === 'signup') onSignupSessionState?.('idle');
      if (mode === 'login') setShake(true);
      const message = formatAuthError(err);
      trackFunnel('auth_error', { mode, message });
      setError(message);
      if (
        mode === 'signup' &&
        message === 'An account with this Matric Number / Staff ID already exists. Try signing in instead.'
      ) {
        focusDuplicateIdRef.current = true;
        setDuplicateIdError(message);
        setFieldErrors((current) => ({ ...current, idNumber: message }));
        setTouched((current) => ({ ...current, idNumber: true }));
        setStep(1);
      }
      if (mode === 'login') {
        if (err instanceof ClientCooldownError) setLoginCooldown(err.seconds);
        if (message === 'Too many attempts. Try again in a few minutes.') setLoginLocked(true);
      }
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
      setSubmitStage(null);
      // Tokens are single-use: every outcome gets a freshly rendered widget.
      try { challenge.reset(); } catch { /* widget not mounted */ }
    }
  };

  const handleResendReset = async () => {
    if (resendSeconds > 0 || resending || submittingRef.current) return;
    submittingRef.current = true;
    setResending(true);
    setError(null);
    setSubmitStage('checking');
    try {
      const captchaToken = await challenge.consume();
      setSubmitStage('sending');
      await requestPasswordReset(forgotIdentifier, captchaToken);
      setResendSeconds(60);
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      submittingRef.current = false;
      setResending(false);
      setSubmitStage(null);
      try { challenge.reset(); } catch { /* widget not mounted */ }
    }
  };

  const applyMode = (next: AuthMode) => {
    setShake(false);
    if (next === 'signup') setIdNumber(v => v.toUpperCase());
    // Credential hygiene: leaving a password and its revealed state in memory is
    // how returning to Sign in used to show a password the person had typed on
    // another screen. Both are dropped on every transition.
    setPassword('');
    setShowPassword(false);
    setMode(next);
    setError(null);
    setDuplicateIdError('');
    setSignupNotice('');
    setSignupComplete(null);
    setForgotSent(false);
    setResendSeconds(60);
    setResending(false);
    setSubmitStage(null);
    setStep(1);
    setFieldErrors({});
    setTouched({});
  };

  const switchMode = (next: AuthMode) => {
    applyMode(next);
    // One history entry per screen so browser and Android Back walk the flow
    // instead of leaving the site. `gsuCanBack` marks entries we pushed.
    try {
      history.pushState(
        { gsuAuthStep: next, gsuCanBack: true },
        '',
        authModeUrl(next),
      );
    } catch { /* history unavailable in a sandboxed frame */ }
  };

  const handleContinue = () => {
    const next = step === 1 ? validateIdentity() : validateAccount();
    if (Object.keys(next).length > 0) {
      applyErrors(next);
      return;
    }
    trackFunnel('signup_step_completed', { step });
    setStep((prev) => (prev === 1 ? 2 : 3));
  };

  const goBack = () => {
    if (signupComplete) {
      onSignupSessionState?.('idle');
      switchMode('login');
      return;
    }
    const destination = authBackDestination(mode, step);
    if (destination.mode === 'signup') {
      setStep(destination.signupStep as SignupStep);
      setError(null);
      return;
    }
    // The on-screen arrow and the browser/Android Back button take the same
    // path: step back through our own history entry when one exists.
    const state = history.state as { gsuCanBack?: boolean } | null;
    if (state?.gsuCanBack && !isNativeShell()) {
      history.back();
      return;
    }
    applyMode(destination.mode);
    try {
      history.replaceState(
        { gsuAuthStep: destination.mode, gsuCanBack: false },
        '',
        authModeUrl(destination.mode),
      );
    } catch { /* history unavailable */ }
  };

  // Capacitor has no browser-history entry for these React states. Claim Back
  // everywhere below the welcome screen and run the same transition as the
  // visible chevron; only the welcome screen is allowed to fall through to
  // Android's app-exit behavior.
  useAndroidBack(mode !== 'welcome', () => {
    goBack();
    return true;
  });

  const isStaff = accountType === 'staff';
  const stepHeading =
    step === 1
      ? {
          title: 'Your details',
          line: 'Step 1 of 3 · Use your legal name as on your record.',
        }
      : step === 2
        ? {
            title: 'Secure it',
            line: 'Step 2 of 3 · Recovery email and password.',
          }
        : {
            title: 'Verify you',
            line: 'Step 3 of 3 · Add proof now, or finish it from your status screen.',
          };

  /**
   * Account type decides every label below it, so it is asked first. Switching
   * drops answers that only made sense for the other type: a level is a student
   * answer, and the chosen staff route, attached file and any OCR pass belong to
   * the account being left behind.
   */
  const changeAccountType = (type: AccountType) => {
    if (type === accountType) return;
    scan.current?.abort();
    setIdCardFile(null);
    setOcrHint('');
    setStaffPath('email');
    setError(null);
    setDuplicateIdError('');
    if (type === 'staff') setLevel('');
    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next.level;
      delete next.idNumber;
      return next;
    });
    setAccountType(type);
  };

  const renderAccountTypePicker = () => (
    <div>
      <span className="sr-only" id="account-type-label">Account type</span>
      <div role="group" aria-labelledby="account-type-label" className="gx-role-seg">
        {([
          { type: 'student' as const, label: 'Student' },
          { type: 'staff' as const, label: 'Lecturer or Staff' },
        ]).map(({ type, label }) => {
          const selected = accountType === type;
          return (
            <button
              key={type}
              type="button"
              aria-pressed={selected}
              onClick={() => {
                haptic('light');
                changeAccountType(type);
              }}
              className={`gx-press inline-flex min-h-[44px] items-center justify-center rounded-full px-3 text-[14px] transition-colors cursor-pointer ${focusRing} ${
                selected ? 'font-semibold' : 'font-medium text-ink-2 hover:text-ink'
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>
    </div>
  );

  const consentGroup = (
    <fieldset
      aria-describedby={consentError ? 'consent-error' : undefined}
      className="gx-inset-group"
    >
      <legend className="sr-only">Age and policy confirmation</legend>
      <label className="gx-inset-row cursor-pointer py-3">
        <IconTile icon={ShieldCheck} tone="green" size="sm" />
        <span className="min-w-0 flex-1 text-[15px] font-medium leading-snug text-ink">
          I am 18 or older
        </span>
        <input
          ref={ageConsentRef}
          type="checkbox"
          checked={ageConfirmed}
          onChange={(e) => {
            haptic('light');
            setAgeConfirmed(e.target.checked);
            if (e.target.checked) setConsentError('');
          }}
          className="peer absolute right-3 top-1/2 z-10 h-11 w-11 -translate-y-1/2 cursor-pointer opacity-0"
        />
        <span
          aria-hidden="true"
          className={`pointer-events-none grid h-6 w-6 shrink-0 place-items-center rounded-full transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-focus peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-surface ${
            ageConfirmed ? 'bg-brand-fill text-white' : 'text-transparent shadow-[inset_0_0_0_2px_var(--ink-3)]'
          }`}
        >
          <Check className="h-3.5 w-3.5" strokeWidth={3} />
        </span>
      </label>
      <label className="gx-inset-row cursor-pointer py-3.5">
        <IconTile icon={FileText} tone="green" size="sm" />
        <span className="min-w-0 flex-1 text-[15px] font-medium leading-[1.45] text-ink">
          <span className="flex flex-wrap items-center">
            <span>I agree to the&nbsp;</span>
            <a
              href="#sheet-terms"
              data-sheet="terms"
              onClick={(e) => e.preventDefault()}
              className={`gx-policy-link inline-flex min-h-[44px] items-center font-semibold text-brand underline underline-offset-2 ${focusRing}`}
            >
              Terms of Use
            </a>
            <span>&nbsp;and&nbsp;</span>
            <a
              href="#sheet-privacy"
              data-sheet="privacy"
              onClick={(e) => e.preventDefault()}
              className={`gx-policy-link inline-flex min-h-[44px] items-center font-semibold text-brand underline underline-offset-2 ${focusRing}`}
            >
              Privacy Policy
            </a>
          </span>
          <span className="block text-[13px] font-normal leading-snug text-ink-2">
            Reviewed by a person before you can join
          </span>
        </span>
        <input
          ref={termsConsentRef}
          type="checkbox"
          checked={termsAccepted}
          onChange={(e) => {
            haptic('light');
            setTermsAccepted(e.target.checked);
            if (e.target.checked) setConsentError('');
          }}
          className="peer absolute right-3 top-1/2 z-10 h-11 w-11 -translate-y-1/2 cursor-pointer opacity-0"
        />
        <span
          aria-hidden="true"
          className={`pointer-events-none grid h-6 w-6 shrink-0 place-items-center rounded-full transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-focus peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-surface ${
            termsAccepted ? 'bg-brand-fill text-white' : 'text-transparent shadow-[inset_0_0_0_2px_var(--ink-3)]'
          }`}
        >
          <Check className="h-3.5 w-3.5" strokeWidth={3} />
        </span>
      </label>
      {consentError && (
        <p id="consent-error" role="alert" className="gx-err-text">
          {consentError}
        </p>
      )}
    </fieldset>
  );

  const renderProofSection = () => (
    <div className="space-y-5">
      {accountType === 'student' && inviteToken && (
        <Alert variant="success" className="!bg-success-bg">
          {inviteDept
            ? `Class rep invitation: ${inviteDept}. Review is still required.`
            : 'Unconfirmed invitation. You can register normally.'}
        </Alert>
      )}

      {accountType === 'staff' ? (
        <StaffPathPicker
          value={staffPath}
          onChange={(v) => {
            setStaffPath(v);
            setIdCardFile(null);
            scan.current?.abort();
            setOcrHint('');
          }}
        />
      ) : (
        <div>
          <p className="mb-2 px-1 text-[13px] font-medium uppercase tracking-[0.05em] text-ink-2">
            Accepted documents
          </p>
          <div className="gx-inset-group">
            {STUDENT_DOCUMENTS.map((label, i) => {
              const DocIcon = i === 0 ? FileText : i === 1 ? BadgeCheck : IdCardIcon;
              return (
                <div key={label} className="gx-inset-row">
                  <IconTile icon={DocIcon} tone="green" size="sm" />
                  <span className="min-w-0 flex-1 text-[15px] font-medium text-ink">{label}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {accountType === 'staff' && (staffPath === 'id' || staffPath === 'document') && (
        <p className="px-1 text-[13px] leading-relaxed text-ink-2">
          Optional now — required before admin approval.
        </p>
      )}

      {accountType === 'student' || staffPath === 'id' || staffPath === 'document' ? (
        <>
          <ProofDropzone
            variant="hero"
            file={idCardFile}
            onFile={(file) => {
              if (!file) {
                scan.current?.abort();
                setOcrHint('');
                setIdCardFile(null);
                return;
              }
              void handleProofFile(file);
            }}
            accept={
              accountType === 'staff' && staffPath === 'id'
                ? proofTypes.filter((t) => t.startsWith('image/'))
                : proofTypes
            }
            title={accountType === 'staff' ? staffProof : studentProof}
            note={ocrHint}
          />
          <p className="px-2 text-[13px] leading-relaxed text-ink-2">
            Private verification file. Scheduled for deletion within 48 hours of a decision.
          </p>
        </>
      ) : (
        <div className="gx-inset-group">
          <div className="gx-inset-row items-start py-3.5">
            <IconTile icon={ShieldCheck} tone="soft" size="sm" className="mt-0.5" />
            <div className="min-w-0 flex-1">
              <p className="text-[15px] font-semibold text-ink">Verify after sign-in</p>
              <p className="mt-0.5 text-[13px] leading-relaxed text-ink-2">
                {staffPath === 'email'
                  ? 'We’ll email a confirmation link to your @gsu.edu.ng inbox after you create your account.'
                  : 'After sign-in, ask an approved staff member in your department to confirm your affiliation.'}
              </p>
            </div>
          </div>
        </div>
      )}

      {consentGroup}
    </div>
  );

  const renderDetailsSection = () => (
    <div className="space-y-5">
      {renderAccountTypePicker()}

      <div
        className={`gx-inset-group ${shake ? 'gx-shake' : ''}`}
        onAnimationEnd={() => setShake(false)}
      >
        <Field
          label="Full Name"
          insetLabel="Full name"
          htmlFor="fullName"
          error={fieldErrors.fullName}
        >
          <Input
            inset
            id="fullName"
            type="text"
            minLength={2}
            maxLength={100}
            value={fullName}
            autoComplete="name"
            autoCapitalize="words"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="next"
            onChange={(e) => setFullName(e.target.value)}
            onBlur={() => touchField('fullName')}
            placeholder="Amina Bello Musa"
          />
        </Field>

        <Field
          label={isStaff ? 'Staff ID' : 'Matric Number'}
          insetLabel={isStaff ? 'Staff ID' : 'Matric Number'}
          htmlFor="idNumber"
          error={fieldErrors.idNumber}
          hint="Spaces and lowercase are fine — keep the slashes as printed."
        >
          <Input
            inset
            id="idNumber"
            type="text"
            minLength={3}
            maxLength={120}
            value={idNumber}
            autoCapitalize="characters"
            autoCorrect="off"
            spellCheck={false}
            autoComplete="username"
            inputMode="text"
            enterKeyHint="next"
            
            onChange={(e) => {
              setDuplicateIdError('');
              setError((current) => (current === duplicateIdError ? null : current));
              setIdNumber(entryIdentifier(e.target.value, true));
            }}
            onBlur={(e) => {
              setIdNumber(entryIdentifier(e.target.value, true, true));
              touchField('idNumber');
            }}
            placeholder={isStaff ? 'GSU/STF/1042' : 'UG25/QAT/9101'}
          />
        </Field>

        <Field
          label={isStaff ? 'Department or Office' : 'Department'}
          insetLabel={isStaff ? 'Office' : 'Department'}
          htmlFor="department-picker"
          error={fieldErrors.department}
        >
          <DepartmentPicker
            variant="inset"
            id="department-picker"
            departments={departments}
            solid
            value={department}
            onChange={(v) => {
              setDepartment(v);
              touchField('department');
            }}
            customOptionLabel={
              isStaff
                ? 'Other (Type department or office)'
                : 'Other (Type your department)'
            }
            customPlaceholder={
              isStaff
                ? 'e.g. Registry, Bursary, ICT Directorate'
                : 'Enter your department name (e.g. Environmental Management)'
            }
          />
        </Field>
      </div>

      {isStaff && (
        <p className="px-2 text-[13px] leading-relaxed text-ink-2">
          An administrator reviews every staff account before you can join.
        </p>
      )}

      {accountType === 'student' && (
        <div>
          <fieldset
            id="student-level-group"
            tabIndex={-1}
            aria-invalid={Boolean(fieldErrors.level)}
            aria-describedby={fieldErrors.level ? 'level-error' : undefined}
            className="outline-none"
          >
            <legend className="mb-2 px-1 text-[13px] font-medium uppercase tracking-[0.05em] text-ink-2">
              Level{sessionLabel ? ` · ${sessionLabel}` : ''}
            </legend>
            <div className="grid grid-cols-3 gap-2.5">
              {[...availableLevels, 'graduate' as const].map((value, index, all) => {
                const selected = level === value;
                const spansTwo = all.length % 3 === 2 && index === all.length - 1;
                return (
                  <label
                    key={value}
                    className={`gx-press relative flex min-h-[48px] cursor-pointer items-center justify-center gap-1 rounded-full px-3 text-center text-[14px] font-semibold transition-colors ${spansTwo ? 'col-span-2' : ''}`}
                  >
                    {/* The radio fills the whole pill: the hit box is the visible
                        target (>= 48px) and the ring lands on the pill itself. */}
                    <input
                      type="radio"
                      name="student-level"
                      value={value}
                      checked={selected}
                      onChange={() => {
                        haptic('selection');
                        setLevel(value);
                        touchField('level');
                      }}
                      className="peer absolute inset-0 h-full w-full cursor-pointer opacity-0"
                    />
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none absolute inset-0 flex items-center justify-center rounded-full text-center transition-colors peer-checked:bg-brand-fill peer-checked:text-white peer-checked:shadow-[inset_0_1px_0_rgba(255,255,255,0.25)] peer-focus-visible:ring-2 peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-surface peer-focus-visible:ring-focus ${
                        selected
                          ? 'bg-brand-fill text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.25)]'
                          : 'bg-surface text-ink shadow-[0_0_0_0.5px_var(--gx-hairline)] hover:bg-sunken'
                      }`}
                    />
                    {value === 'graduate' ? (
                      <span className="relative flex flex-wrap items-baseline justify-center gap-x-1.5 leading-tight">
                        <span>Graduate</span>
                        <span className={`text-[12px] font-medium ${selected ? 'text-white/85' : 'text-ink-2'}`}>
                          · {graduationLevelLabel()}
                        </span>
                      </span>
                    ) : (
                      <span className="relative tabular-nums">{value}L</span>
                    )}
                  </label>
                );
              })}
            </div>
          </fieldset>
          {fieldErrors.level && (
            <p id="level-error" className={errorTextClass}>
              {fieldErrors.level}
            </p>
          )}
          <p className="mt-2 px-1 text-[13px] leading-snug text-ink-2">
            Your level decides which notices and materials you see. Choose your current level, not the one on an older document.
          </p>
        </div>
      )}
    </div>
  );

  // The sign-up rules checklist: the meter says how strong, this names which
  // rule is still unmet, so nobody is left guessing.
  const signupRules = passwordRuleState(password);
  const signupRuleItems = [
    ['At least 8 characters', signupRules.longEnough],
    ['A letter', signupRules.hasLetter],
    ['A number', signupRules.hasNumber],
    ['Not a common password', signupRules.notCommon],
  ] as const;

  const renderAccountSection = () => (
    <div className="space-y-4">
      <div
        className={`gx-inset-group ${shake ? 'gx-shake' : ''}`}
        onAnimationEnd={() => setShake(false)}
      >
        <Field
          label="Recovery email"
          insetLabel="Email"
          htmlFor="email"
          error={fieldErrors.email}
        >
          <Input
            inset
            id="email"
            type="email"
            maxLength={120}
            value={email}
            autoComplete="email"
            inputMode="email"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="next"
            onChange={(e) => setEmail(e.target.value)}
            onBlur={() => touchField('email')}
            placeholder="you@gmail.com"
          />
        </Field>

        <Field
          label="Phone Number (optional)"
          insetLabel="Phone"
          htmlFor="phone"
          error={fieldErrors.phone}
        >
          <Input
            inset
            id="phone"
            type="tel"
            maxLength={20}
            value={phone}
            autoComplete="tel"
            inputMode="tel"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="next"
            onChange={(e) => setPhone(e.target.value)}
            onBlur={() => touchField('phone')}
            placeholder="0803 123 4567"
          />
        </Field>

        <Field
          label="Password"
          insetLabel="Password"
          htmlFor="password"
          error={fieldErrors.password}
          extraDescribedBy="password-strength signup-password-rules"
        >
          <Input
            inset
            id="password"
            type={showPassword ? 'text' : 'password'}
            minLength={minPasswordLength}
            value={password}
            autoComplete="new-password"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="next"
            onChange={(e) => setPassword(e.target.value)}
            onBlur={() => touchField('password')}
            trailing={
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
                className={`grid h-11 w-11 place-items-center rounded-full text-ink-3 hover:text-ink cursor-pointer ${focusRing}`}
              >
                {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
              </button>
            }
          />
        </Field>

        <Field
          label="Confirm Password"
          insetLabel="Confirm"
          htmlFor="confirmPassword"
          error={fieldErrors.confirmPassword}
        >
          <Input
            inset
            id="confirmPassword"
            type={showPassword ? 'text' : 'password'}
            minLength={minPasswordLength}
            value={confirmPassword}
            autoComplete="new-password"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="go"
            onChange={(e) => setConfirmPassword(e.target.value)}
            onBlur={() => touchField('confirmPassword')}
            placeholder="Repeat password"
          />
        </Field>
      </div>

      <div className="px-1">
        <PasswordStrengthMeter value={password} labelId="password-strength" showWhenEmpty />
        <ul
          id="signup-password-rules"
          aria-label="Password requirements"
          className="mt-3 grid grid-cols-1 gap-2 rounded-[16px] bg-surface p-3 shadow-[0_0_0_0.5px_var(--gx-hairline)] sm:grid-cols-2"
        >
          {signupRuleItems.map(([label, met]) => (
            <li
              key={label}
              data-rule-met={met ? 'true' : 'false'}
              className={`flex items-center gap-2 text-[0.8125rem] font-medium ${met ? 'text-brand' : 'text-ink-2'}`}
            >
              <span
                aria-hidden="true"
                className={`grid h-5 w-5 shrink-0 place-items-center rounded-full ${
                  met ? 'bg-brand-fill text-white' : 'bg-fill text-transparent shadow-[inset_0_0_0_1px_var(--gx-hairline)]'
                }`}
              >
                <Check className="h-3 w-3" strokeWidth={3} />
              </span>
              {label}
            </li>
          ))}
        </ul>
        <p className="mt-2 text-[13px] leading-relaxed text-ink-2">
          Use 8+ characters with at least one letter and one number. Reset links go to your recovery inbox; you sign in with your {isStaff ? 'Staff ID' : 'Matric Number'}.
        </p>
      </div>
    </div>
  );

  const backLabel = signupComplete
    ? 'Back to sign in'
    : mode === 'signup' && step > 1
      ? 'Back a step'
      : mode === 'forgot'
        ? 'Back to sign in'
        : 'Back to welcome';

  const header =
    mode === 'welcome' ? null : (
      <header className="flex min-h-[60px] shrink-0 items-center justify-between pt-safe">
        {mode === 'forgot' && forgotSent ? (
          <span aria-hidden="true" />
        ) : (
          <button
            type="button"
            onClick={goBack}
            aria-label={backLabel}
            className={`gx-press -ml-2 grid h-11 w-11 shrink-0 place-items-center rounded-full ${focusRing}`}
          >
            <span className="glass grid h-[42px] w-[42px] place-items-center rounded-full text-brand">
              <ChevronLeft className="h-[22px] w-[22px]" aria-hidden="true" />
            </span>
          </button>
        )}
      </header>
    );

  // Only claim what is actually running: the widget exists on web builds with a
  // site key, and nowhere else (the installed app and keyless builds send no
  // challenge at all, so they get the statement that is true for them).
  const footerNote = (
    <p className="flex items-center justify-center gap-1.5 text-[12px] text-ink-muted">
      <ShieldCheck className="h-3.5 w-3.5 text-brand" />
      {challenge.required ? 'Protected silently by Cloudflare' : 'Rate-limited and encrypted connection'}
    </p>
  );

  // One status pill for every signed-out screen that needs the network before
  // the person can do anything: welcome, sign in and forgot password.
  const offlinePill = !isOnline ? (
    <p
      role="status"
      aria-live="polite"
      className="mx-auto mb-4 flex w-full max-w-[352px] shrink-0 items-center justify-center gap-2 rounded-full border border-line bg-surface px-4 py-2 text-center text-[12.5px] font-semibold leading-snug text-ink-body shadow-sm"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0 text-brand" />
      You&apos;re offline — connect to sign in or create an account
    </p>
  ) : null;

  // Safe-area padding for the scrolling column, shared by every mode.
  const safeAreaX = {
    paddingLeft: 'env(safe-area-inset-left, 0px)',
    paddingRight: 'env(safe-area-inset-right, 0px)',
  } as const;
  // The auth form carries a 7px inner gutter for the error shake and pulls
  // that gutter back with a negative margin, so content stays put and the
  // shake never crosses the form's edge (no sideways scroll on Android).
  const formSafeAreaX = {
    paddingLeft: 'calc(env(safe-area-inset-left, 0px) + 7px)',
    paddingRight: 'calc(env(safe-area-inset-right, 0px) + 7px)',
  } as const;

  const errorAlert = error ? (
    <Alert variant="error" className="!bg-danger-bg shadow-sm">{error}</Alert>
  ) : null;

  return (
    <div className="app-shell relative min-h-[100dvh] overflow-x-clip bg-transparent">
      <div
        className={`mx-auto flex w-full flex-col bg-transparent px-5 sm:px-6 ${
          mode === 'welcome'
            ? 'min-h-[100dvh] max-w-[460px] lg:max-w-[1080px] lg:px-10'
            : 'h-[100dvh] max-w-[480px]'
        }`}
      >
        {header}

        {mode === 'welcome' ? (
          <div
            ref={scrollContainerRef as React.RefObject<HTMLDivElement>}
            className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain pb-[max(0.75rem,env(safe-area-inset-bottom,0px))] pt-safe-3 lg:overflow-visible lg:pb-10 lg:pt-6"
            style={safeAreaX}
          >
            {offlinePill}
            <main className="shrink-0 lg:my-auto lg:grid lg:grid-cols-[1fr_1fr] lg:items-center lg:gap-12">
              <div className="auth-rise lg:order-1">
                <h1
                  ref={welcomeHeadingRef}
                  tabIndex={-1}
                  className="break-words font-display text-[2rem] font-bold leading-[1.06] tracking-[-0.035em] text-ink outline-none lg:text-[3rem]"
                >
                  For GSU students and staff.
                </h1>
                <p className="mt-2 max-w-[38ch] text-[1rem] leading-[1.4] text-ink-2 lg:text-[1.125rem]">
                  Chat with classmates, follow campus notices and keep your timetable.
                </p>
                <p className="mt-1 max-w-[38ch] text-[0.9375rem] leading-[1.45] text-ink-2">
                  Share course materials and past questions with your class.
                </p>
              </div>
              <div className="mt-4 lg:order-2 lg:mt-0">
                <WelcomeStack />
              </div>
            </main>

            <div className="mt-[clamp(0.75rem,4vh,2.5rem)] w-full shrink-0 lg:mx-0 lg:mt-8 lg:max-w-[420px]">
              <div className="flex flex-col gap-2.5">
                <Button
                  type="button"
                  variant="primary"
                  size="lg"
                  full
                  onClick={() => switchMode('login')}
                  className="min-h-[56px] text-[17px]"
                >
                  Continue with matric number
                </Button>
                <Button
                  type="button"
                  variant="gray"
                  size="lg"
                  full
                  onClick={() => switchMode('login')}
                  className="min-h-[48px] text-[15px]"
                >
                  Staff or lecturer sign in
                </Button>
              </div>

              <p className="mt-2 text-center text-[0.8125rem] leading-snug text-ink-2">
                Free, no ads. A person reviews every new account before you can join.
              </p>

              <p className="mt-1 flex min-h-[44px] flex-wrap items-center justify-center gap-x-4 text-center text-[0.875rem] text-ink-2">
                <button
                  type="button"
                  onClick={() => switchMode('signup')}
                  className={`inline-flex min-h-[44px] items-center px-1.5 font-semibold text-brand hover:underline cursor-pointer ${focusRing}`}
                >
                  Create account
                </button>
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className={`inline-flex min-h-[44px] items-center px-1.5 font-semibold text-brand hover:underline cursor-pointer ${focusRing}`}
                >
                  Sign in with email
                </button>
              </p>

              <nav
                aria-label="Policies and support before signup"
                className="mt-1 text-center text-[0.8125rem] leading-relaxed text-ink-2"
              >
                <p className="flex flex-wrap items-center justify-center leading-[1.7]">
                  <span>By continuing you agree to the&nbsp;</span>
                  <a
                    href="#sheet-terms" data-sheet="terms"
                    className={`gx-policy-link inline-flex min-h-[44px] items-center font-medium text-brand underline-offset-2 hover:underline ${focusRing}`}
                  >
                    Terms of Use
                  </a>
                  <span>&nbsp;and&nbsp;</span>
                  <a
                    href="#sheet-privacy" data-sheet="privacy"
                    className={`gx-policy-link inline-flex min-h-[44px] items-center font-medium text-brand underline-offset-2 hover:underline ${focusRing}`}
                  >
                    Privacy Policy
                  </a>.
                </p>
                <p className="flex min-h-[44px] items-center justify-center">
                  <SupportContact />
                </p>
              </nav>

              <p className="text-center text-[12px] leading-snug text-ink-3">
                Independent and student-built. Not affiliated with or endorsed by Gombe State University.
              </p>
            </div>
          </div>
        ) : signupComplete ? (
          <main className="flex min-h-0 flex-1 flex-col overflow-y-auto py-8" style={safeAreaX}>
            <div
              ref={signupCompleteRef}
              role="status"
              aria-live="polite"
              tabIndex={-1}
              className="auth-rise m-auto w-full max-w-[370px] text-center outline-none"
            >
              <span className="mx-auto grid h-24 w-24 place-items-center rounded-[32px] bg-tint-bg text-brand">
                <BadgeCheck className="h-11 w-11" aria-hidden="true" />
              </span>
              <p className="mt-6 text-[12px] font-bold uppercase tracking-[0.08em] text-brand">
                Sign-up complete
              </p>
              <h1 className="mt-2 font-display text-[2.125rem] font-bold leading-[1.08] tracking-[-0.03em] text-ink">
                Account created
              </h1>
              <p className="mt-3 text-[0.9375rem] leading-relaxed text-ink-2">
                {signupComplete.hasProof
                  ? 'Your proof is attached and your account is ready for review. Sign in to track progress from the status screen.'
                  : 'You created your account without uploaded proof. Sign in to complete verification from your status screen before a reviewer can approve you.'}
              </p>
              <div className="mt-7 space-y-3">
                <Button
                  type="button"
                  variant="primary"
                  size="lg"
                  full
                  onClick={() => {
                    onSignupSessionState?.('idle');
                    switchMode('login');
                  }}
                  className="min-h-[54px]"
                >
                  Sign in to continue
                </Button>
                <p className="flex min-h-[44px] flex-wrap items-center justify-center text-center text-[0.8125rem] leading-relaxed text-ink-2">
                  <span>Need help?</span>
                  <SupportContact />
                </p>
              </div>
            </div>
          </main>
        ) : (
          <form
            ref={scrollContainerRef as React.RefObject<HTMLFormElement>}
            onSubmit={handleSubmit}
            noValidate
            className="gx-auth-scroll flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto overscroll-contain pb-[max(24px,env(safe-area-inset-bottom,0px))]"
            style={formSafeAreaX}
          >
            <main className="flex min-w-0 shrink-0 flex-col pb-2 pt-1">
              {mode === 'login' && (
                <div className="auth-rise space-y-5">
                  {offlinePill}
                  <div>
                    <h1
                      ref={loginHeadingRef}
                      tabIndex={-1}
                      className="font-display text-[2.125rem] font-bold leading-[1.08] tracking-[-0.03em] text-ink outline-none"
                    >
                      Sign in
                    </h1>
                    <p className="mt-1.5 text-[0.9375rem] leading-snug text-ink-2">
                      Sign in with your Matric Number, Staff ID or email.
                    </p>
                  </div>

                  {signupNotice && (
                    <Alert variant="success" className="!bg-success-bg">
                      {signupNotice}
                    </Alert>
                  )}

                  <div>
                    <div
                      className={`gx-inset-group ${shake ? 'gx-shake' : ''}`}
                      onAnimationEnd={() => setShake(false)}
                    >
                      <Field
                        label="Matric Number, Staff ID or email"
                        insetLabel="Matric no. or email"
                        htmlFor="idNumber"
                        error={fieldErrors.idNumber}
                      >
                        <Input
                          inset
                          id="idNumber"
                          type="text"
                          minLength={3}
                          maxLength={120}
                          value={idNumber}
                          autoCapitalize="none"
                          autoCorrect="off"
                          spellCheck={false}
                          autoComplete="username"
                          inputMode="text"
                          enterKeyHint="next"
                          
                          onChange={(e) => setIdNumber(entryIdentifier(e.target.value, false))}
                          onBlur={(e) => {
                            setIdNumber(entryIdentifier(e.target.value, false, true));
                            touchField('idNumber');
                          }}
                          placeholder="UG25/QAT/9101 or email"
                        />
                      </Field>

                      <Field
                        label="Password"
                        insetLabel="Password"
                        htmlFor="password"
                        error={fieldErrors.password}
                      >
                        <Input
                          inset
                          id="password"
                          type={showPassword ? 'text' : 'password'}
                          required
                          value={password}
                          autoComplete="current-password"
                          autoCapitalize="none"
                          autoCorrect="off"
                          spellCheck={false}
                          enterKeyHint="go"
                          onChange={(e) => setPassword(e.target.value)}
                          onBlur={() => touchField('password')}
                          trailing={
                            <button
                              type="button"
                              onClick={() => setShowPassword((prev) => !prev)}
                              aria-label={showPassword ? 'Hide password' : 'Show password'}
                              aria-pressed={showPassword}
                              className={`grid h-11 w-11 place-items-center rounded-full text-ink-3 hover:text-ink cursor-pointer ${focusRing}`}
                            >
                              {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                            </button>
                          }
                        />
                      </Field>
                    </div>

                    <div className="mt-1 flex min-h-11 items-center justify-end">
                      <button
                        type="button"
                        onClick={() => switchMode('forgot')}
                        className={`inline-flex min-h-[44px] items-center px-1 text-[0.9375rem] font-medium text-brand hover:underline cursor-pointer ${focusRing}`}
                      >
                        Forgot your password?
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {mode === 'forgot' &&
                (forgotSent ? (
                  <div
                    ref={forgotSentRef}
                    role="status"
                    aria-live="polite"
                    tabIndex={-1}
                    className="auth-rise mx-auto my-auto max-w-[360px] py-8 text-center outline-none"
                  >
                    <span className="mx-auto grid h-24 w-24 place-items-center rounded-[32px] bg-tint-bg text-brand">
                      <Mail className="h-11 w-11" aria-hidden="true" />
                    </span>
                    <h1 className="mt-6 font-display text-[2rem] font-bold leading-[1.1] tracking-[-0.03em] text-ink">
                      Check your inbox
                    </h1>
                    <p className="mt-3 text-[0.9375rem] leading-relaxed text-ink-2">
                      If a recovery inbox is on file for what you entered, a reset link is on its way. It expires in 1 hour — check spam if you don’t see it. If nothing arrives in ten minutes, no link could be sent; contact support and we will reset it for you.
                    </p>
                    <p className="flex min-h-[44px] flex-wrap items-center justify-center text-center mt-5 text-[0.8125rem] text-ink-2">
                      <span>Can’t reach that email?</span>
                      <SupportContact />
                    </p>
                  </div>
                ) : (
                  <div className="auth-rise space-y-5">
                    {offlinePill}
                    <div>
                      <h1
                        ref={forgotHeadingRef}
                        tabIndex={-1}
                        className="font-display text-[2.125rem] font-bold leading-[1.08] tracking-[-0.03em] text-ink outline-none"
                      >
                        Reset password
                      </h1>
                      <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-ink-2">
                        Enter your Matric Number (e.g. UG25/QAT/9101), Staff ID or email. We’ll send a link to the recovery email on your account.
                      </p>
                    </div>

                    <div
                      className={`gx-inset-group ${shake ? 'gx-shake' : ''}`}
                      onAnimationEnd={() => setShake(false)}
                    >
                      <Field
                        label="Matric Number, Staff ID or email"
                        insetLabel="Matric no. or email"
                        htmlFor="forgotIdentifier"
                        error={fieldErrors.forgotIdentifier}
                      >
                        <Input
                          inset
                          id="forgotIdentifier"
                          type="text"
                          minLength={3}
                          maxLength={120}
                          value={forgotIdentifier}
                          autoCapitalize="none"
                          autoCorrect="off"
                          spellCheck={false}
                          autoComplete="username"
                          inputMode="text"
                          enterKeyHint="go"
                          
                          onChange={(e) => setForgotIdentifier(entryIdentifier(e.target.value))}
                          onBlur={(e) => {
                            setForgotIdentifier(entryIdentifier(e.target.value, false, true));
                            touchField('forgotIdentifier');
                          }}
                          placeholder="UG25/QAT/9101 or email"
                        />
                      </Field>
                    </div>
                  </div>
                ))}

              {mode === 'signup' && (
                <div className="auth-rise space-y-5">
                  <StepProgress step={step} />
                  <div>
                    <h2
                      ref={signupHeadingRef}
                      tabIndex={-1}
                      className="font-display text-[2.125rem] font-bold leading-[1.08] tracking-[-0.03em] text-ink outline-none"
                    >
                      {stepHeading.title}
                    </h2>
                    <p className="mt-1.5 text-[0.9375rem] leading-snug text-ink-2">
                      {stepHeading.line}
                    </p>
                  </div>

                  {step === 1 && renderDetailsSection()}
                  {step === 2 && renderAccountSection()}
                  {step === 3 && renderProofSection()}
                </div>
              )}
            </main>

            <div className="mt-4 shrink-0 space-y-2.5 pt-1">
              {errorAlert}

              {mode === 'login' && (
                <>
                  <div className="w-full min-w-0 max-w-full empty:hidden">{challenge.widget}</div>
                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    full
                    loading={submitting}
                    loadingLabel={submitStage === 'checking' ? 'Checking…' : 'Signing in…'}
                    disabled={loginCooldown > 0 || loginLocked}
                    className="min-h-[54px]"
                  >
                    {loginLocked
                      ? 'Try again later'
                      : loginCooldown > 0
                        ? `Try again in 0:${String(loginCooldown).padStart(2, '0')}`
                        : 'Sign in'}
                  </Button>
                  <p className="flex min-h-[44px] flex-wrap items-center justify-center text-center text-[0.875rem] text-ink-2">
                    <span>New here?</span>
                    <button
                      type="button"
                      onClick={() => switchMode('signup')}
                      className={`inline-flex min-h-[44px] items-center px-1.5 font-semibold text-brand hover:underline cursor-pointer ${focusRing}`}
                    >
                      Create account
                    </button>
                  </p>
                  {footerNote}
                </>
              )}

              {mode === 'forgot' && !forgotSent && (
                <>
                  <div className="empty:hidden">{challenge.widget}</div>
                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    full
                    loading={submitting}
                    loadingLabel={submitStage === 'checking' ? 'Checking…' : 'Sending…'}
                    className="min-h-[54px]"
                  >
                    Send reset link
                  </Button>
                  {footerNote}
                </>
              )}

              {mode === 'forgot' && forgotSent && (
                <>
                  <div className="empty:hidden">{challenge.widget}</div>
                  {isNativeShell() && (
                    <Button
                      type="button"
                      variant="primary"
                      size="lg"
                      full
                      onClick={() => {
                        window.location.href = 'mailto:';
                      }}
                      className="min-h-[54px]"
                    >
                      Open email app
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="primary"
                    size="lg"
                    full
                    onClick={() => switchMode('login')}
                    className="min-h-[54px]"
                  >
                    Back to sign in
                  </Button>
                  <Button
                    type="button"
                    variant="gray"
                    size="lg"
                    full
                    loading={resending}
                    loadingLabel={submitStage === 'checking' ? 'Checking…' : 'Sending…'}
                    disabled={resendSeconds > 0}
                    onClick={() => void handleResendReset()}
                    className="min-h-[50px]"
                  >
                    {resendSeconds > 0
                      ? `Resend link in 0:${String(resendSeconds).padStart(2, '0')}`
                      : 'Resend link'}
                  </Button>
                </>
              )}

              {mode === 'signup' && (
                <>
                  {step === 3 ? (
                    <>
                      <div className="w-full min-w-0 max-w-full empty:hidden">{challenge.widget}</div>
                      <Button
                        type="submit"
                        variant="primary"
                        size="lg"
                        full
                        loading={submitting}
                        loadingLabel="Creating account…"
                        className="min-h-[54px]"
                      >
                        Create account
                      </Button>
                      {!idCardFile && (
                        <p className="px-3 text-center text-[12.5px] leading-snug text-ink-2">
                          No file yet? You can add proof from your status screen after creating your account.
                        </p>
                      )}
                    </>
                  ) : (
                    <Button
                      type="submit"
                      variant="primary"
                      size="lg"
                      full
                      className="min-h-[54px]"
                    >
                      Continue
                    </Button>
                  )}
                  {step === 1 && (
                    <p className="flex min-h-[44px] flex-wrap items-center justify-center text-center text-[0.875rem] text-ink-2">
                      <span>Already have an account?</span>
                      <button
                        type="button"
                        onClick={() => switchMode('login')}
                        className={`inline-flex min-h-[44px] items-center px-1.5 font-semibold text-brand hover:underline cursor-pointer ${focusRing}`}
                      >
                        Sign in
                      </button>
                    </p>
                  )}
                </>
              )}
            </div>
          </form>
        )}
      </div>
    </div>
  );
};


/**
 * Set-new-password screen shown after the user clicks a password reset link.
 * Rendered by App.tsx when Supabase fires the PASSWORD_RECOVERY auth event.
 */
export const SetPasswordScreen: React.FC<{ onComplete: () => void }> = ({ onComplete }) => {
  useDisplayPrefs();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submittingRef = useRef(false);
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<'password' | 'confirmPassword', string>>
  >({});
  const [touched, setTouched] = useState<
    Partial<Record<'password' | 'confirmPassword', boolean>>
  >({});
  const headingRef = useRef<HTMLHeadingElement>(null);

  // Focus follows the screen: the heading is the predictable landing point for
  // a keyboard, switch or screen-reader user arriving from an email link.
  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
  }, []);

  const touch = (name: 'password' | 'confirmPassword') =>
    setTouched((prev) => (prev[name] ? prev : { ...prev, [name]: true }));

  const resetValidators: Record<
    'password' | 'confirmPassword',
    () => string | undefined
  > = {
    password: () => passwordError(password) || undefined,
    confirmPassword: () =>
      password !== confirmPassword ? 'Passwords do not match.' : undefined,
  };

  // Blur first, then live — so the strength rules are not read as nagging while
  // the password is still being typed.
  useEffect(() => {
    const live = (Object.keys(resetValidators) as ('password' | 'confirmPassword')[]).filter(
      (name) => touched[name] || fieldErrors[name],
    );
    if (live.length === 0) return;
    const next: Partial<Record<'password' | 'confirmPassword', string>> = {};
    live.forEach((name) => {
      const message = resetValidators[name]();
      if (message) next[name] = message;
    });
    setFieldErrors((prev) => {
      const keys = new Set<'password' | 'confirmPassword'>([
        ...(Object.keys(prev) as ('password' | 'confirmPassword')[]),
        ...(Object.keys(next) as ('password' | 'confirmPassword')[]),
      ]);
      let changed = false;
      keys.forEach((key) => {
        if (prev[key] !== next[key]) changed = true;
      });
      return changed ? next : prev;
    });
  }, [password, confirmPassword, touched, fieldErrors]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const next: Partial<Record<'password' | 'confirmPassword', string>> = {};
    const weakPassword = passwordError(password);
    if (weakPassword) next.password = weakPassword;
    if (password !== confirmPassword) next.confirmPassword = 'Passwords do not match.';
    if (Object.keys(next).length > 0) {
      setFieldErrors(next);
      setTouched({ password: true, confirmPassword: true });
      const firstId = next.password ? 'newPassword' : 'confirmPassword';
      const firstInvalid = document.getElementById(firstId);
      firstInvalid?.focus();
      firstInvalid?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      return;
    }
    if (submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    try {
      const { error: updateError } = await withTimeout(
        supabase.auth.updateUser({ password }),
      );
      if (updateError) throw new Error(updateError.message);
      onComplete();
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  const passwordRules = passwordRuleState(password);
  const ruleItems = [
    ['At least 8 characters', passwordRules.longEnough],
    ['A letter', passwordRules.hasLetter],
    ['A number', passwordRules.hasNumber],
    ['Not a common password', passwordRules.notCommon],
  ] as const;

  return (
    <div className="app-shell relative min-h-[100dvh] overflow-x-clip bg-transparent">
      <form
        onSubmit={handleSubmit}
        noValidate
        className="mx-auto flex min-h-[100dvh] w-full max-w-[480px] flex-col bg-transparent px-5 pt-safe sm:px-6"
      >
        <main
          className="flex min-h-0 flex-1 flex-col overflow-y-auto py-6"
          style={{
            paddingLeft: 'env(safe-area-inset-left, 0px)',
            paddingRight: 'env(safe-area-inset-right, 0px)',
          }}
        >
          <div className="auth-rise my-auto space-y-5">
            <div>
              <h1
                ref={headingRef}
                tabIndex={-1}
                className="font-display text-[2.125rem] font-bold leading-[1.08] tracking-[-0.03em] text-ink outline-none"
              >
                Set a new password
              </h1>
              <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-ink-2">
                Choose something only you would know.
              </p>
            </div>

            <div className="gx-inset-group">
              <Field
                label="New Password"
                insetLabel="Password"
                htmlFor="newPassword"
                error={fieldErrors.password}
                extraDescribedBy="new-password-strength new-password-rules"
              >
                <Input
                  inset
                  id="newPassword"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={minPasswordLength}
                  value={password}
                  autoComplete="new-password"
                  onChange={(e) => setPassword(e.target.value)}
                  onBlur={() => touch('password')}
                  placeholder="8+ chars"
                  trailing={
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className={`grid h-11 w-11 place-items-center rounded-full text-ink-3 hover:text-ink cursor-pointer ${focusRing}`}
                    >
                      {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                    </button>
                  }
                />
              </Field>

              <Field
                label="Confirm New Password"
                insetLabel="Confirm"
                htmlFor="confirmPassword"
                error={fieldErrors.confirmPassword}
              >
                <Input
                  inset
                  id="confirmPassword"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={minPasswordLength}
                  value={confirmPassword}
                  autoComplete="new-password"
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  onBlur={() => touch('confirmPassword')}
                  placeholder="Repeat password"
                />
              </Field>
            </div>

            <div className="px-1">
              <PasswordStrengthMeter
                value={password}
                labelId="new-password-strength"
                showWhenEmpty
              />
            </div>

            <ul
              id="new-password-rules"
              aria-label="Password requirements"
              className="grid grid-cols-1 gap-2.5 rounded-[22px] bg-surface p-4 shadow-[0_0_0_0.5px_var(--gx-hairline)] sm:grid-cols-2"
            >
              {ruleItems.map(([label, met]) => (
                <li
                  key={label}
                  data-rule-met={met ? 'true' : 'false'}
                  className={`flex items-center gap-2 text-[0.8125rem] font-medium ${met ? 'text-brand' : 'text-ink-2'}`}
                >
                  <span
                    aria-hidden="true"
                    className={`grid h-5 w-5 place-items-center rounded-full ${
                      met ? 'bg-brand-fill text-white' : 'bg-fill text-transparent shadow-[inset_0_0_0_1px_var(--gx-hairline)]'
                    }`}
                  >
                    <Check className="h-3 w-3" strokeWidth={3} />
                  </span>
                  {label}
                </li>
              ))}
            </ul>
            <p className="-mt-2 px-1 text-[0.8125rem] leading-relaxed text-ink-2">
              We also block passwords that match your ID, phone, email or name.
            </p>
          </div>
        </main>

        <div className="mt-4 shrink-0 space-y-2.5 pt-1">
          {error && (
            <Alert variant="error" className="!bg-danger-bg shadow-sm">{error}</Alert>
          )}
          <Button
            type="submit"
            variant="primary"
            size="lg"
            full
            loading={submitting}
            loadingLabel="Updating…"
            className="min-h-[54px]"
          >
            Update Password
          </Button>
        </div>
      </form>
    </div>
  );
};
