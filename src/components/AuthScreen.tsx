import {useTurnstile} from './Turnstile';
import {ClientCooldownError} from '../utils/cooldownError';
import {formatAuthError} from '../utils/entryErrors';
import {minPasswordLength, passwordError, passwordRuleState} from '../utils/entryRules';
import {prepareReviewProof} from '../utils/prepareReviewProof';
import {getGraduationClassYear,graduationLevelLabel,isGraduateLevel} from '../utils/graduationClass';
import {PasswordStrengthMeter} from './PasswordStrengthMeter';
import {Alert} from './ui/Alert';
import {Button} from './ui/Button';
import {Field} from './ui/Field';
import {Input} from './ui/Input';
import {haptic} from '../lib/haptics';
import {isReturningUser} from '../lib/returningUser';
import {useDisplayPrefs} from '../lib/displayPrefs';
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  EyeOff,
  FileText,
  Hourglass,
  Info,
  Lock,
  Mail,
  Megaphone,
  UserRound,
  Users,
} from 'lucide-react';
import {
  requestPasswordReset,
  signInUser,
  signUpUser,
} from '../services/supabaseService';
import { supabase } from '../lib/supabase';
import {
  AcademicLevel,
  AccountType,
  DepartmentItem,
  idToInternalEmail,
} from '../types';
import { DepartmentPicker } from './DepartmentPicker';
import { trackFunnel } from '../services/funnel';
import {
  acceptCurrentPolicy,
  ageFromDateOfBirth,
  dateOfBirthFromParts,
  INVALID_DOB_MESSAGE,
  INVITE_CODE_FORMAT_MESSAGE,
  INVITE_CODE_INVALID_MESSAGE,
  INVITE_CODE_PATTERN,
  MIN_SIGNUP_AGE,
  SIGNUP_POLICY_FALLBACK_VERSION,
  UNDER_SIXTEEN_MESSAGE,
} from '../services/authService';
import { authBackDestination, useAndroidBack } from '../lib/backButton';
import { useFeature } from '../lib/featureFlags';
import { isNativeShell } from '../lib/platform';
import { biometricCopy, biometricKind, biometricsAvailable, probeBiometrics, verifyBiometrics } from '../lib/biometrics';
import { withTimeout } from '../utils/timeout';
import { routeMotion } from '../lib/signupMotion';
import {
  clearSignupDraft,
  persistSignupDraft,
  prefillResetIdentifier,
  readSignupDraft,
  readSurvivingSignupDraft,
  rememberResetIdentifier,
  writeSignupDraft,
  type SignupDraft,
} from '../utils/signupDraft';
import { SuFailedScreen, type SuFailReason } from './auth/SuFailedScreen';
import { TermsNewScreen, type PolicyChange } from './auth/TermsNewScreen';
import { SU, suBtn as suBtnLike, suScreen as suScreenLike, suTitle as suTitleLike } from '../lib/suChrome';
import { fetchPolicySummary } from '../lib/policySummary';

type AuthMode = 'welcome' | 'login' | 'signup' | 'forgot';
type LevelSelection = AcademicLevel | 'graduate' | '';
type SignupStep = 1 | 2 | 3;
type ProofChoice = 'id' | 'adm' | 'vouch' | null;
type FieldName =
  | 'dob'
  | 'inviteCode'
  | 'fullName'
  | 'idNumber'
  | 'department'
  | 'level'
  | 'email'
  | 'password'
  | 'forgotIdentifier';
type FieldErrors = Partial<Record<FieldName, string>>;

const SIGNUP_TITLES: Record<SignupStep, string> = {
  1: 'Your details',
  2: 'Secure your account',
  3: 'Add proof',
};

const LEVEL_CHOICES: { value: LevelSelection; label: string }[] = [
  { value: '100', label: '100L' },
  { value: '200', label: '200L' },
  { value: '300', label: '300L' },
  { value: '400', label: '400L' },
  { value: '500', label: '500L' },
  { value: 'graduate', label: 'Graduate' },
];

const FIELD_ELEMENT_ID: Record<FieldName, string> = {
  dob: 'dobDay',
  inviteCode: 'inviteCode',
  fullName: 'fullName',
  idNumber: 'idNumber',
  department: 'department-picker',
  level: 'student-level-group',
  email: 'email',
  password: 'password',
  forgotIdentifier: 'forgotIdentifier',
};

const AUTH_TITLES: Record<AuthMode, string> = {
  welcome: 'GSU Connect',
  login: 'Sign in · GSU Connect',
  signup: 'Create account · GSU Connect',
  forgot: 'Reset password · GSU Connect',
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

/**
 * Forgiving ID/email entry: pasted or typed whitespace is dropped, and
 * ID-like input is capitalised. Validation rules are unchanged.
 */
function entryIdentifier(value: string, idOnly = false, finished = false) {
  const tidy = value.replace(/\s+/g, '');
  return idOnly || (!tidy.includes('@') && (tidy.includes('/') || finished))
    ? tidy.toUpperCase() : tidy;
}

function maskIdentifier(value: string): string {
  const clean = value.trim();
  const at = clean.indexOf('@');
  if (at > 0) {
    const local = clean.slice(0, at);
    return `${local.slice(0, 1) || 'a'}•••@${clean.slice(at + 1)}`;
  }
  return `${clean.slice(0, 1) || 'a'}•••`;
}

const WELCOME_CARDS = [
  { name: 'Ibrahim', initial: 'I', bg: 'linear-gradient(145deg,#12A56C,#0B3D2E)' },
];

const WELCOME_FACES = [
  { initial: 'I', bg: 'linear-gradient(145deg,#12A56C,#0B3D2E)' },
  { initial: 'F', bg: 'linear-gradient(145deg,#F6B91A,#C98A00)' },
  { initial: 'Y', bg: 'linear-gradient(145deg,#0A84FF,#0057C2)' },
  { initial: 'Z', bg: 'linear-gradient(145deg,#AF52DE,#6B2AA5)' },
  { initial: 'H', bg: 'linear-gradient(145deg,#FF9500,#C25E00)' },
];

const PROOF_ROWS: {
  key: Exclude<ProofChoice, null>;
  title: string;
  sub: string;
  color: string;
  icon: typeof UserRound;
}[] = [
  { key: 'id', title: 'ID card', sub: 'Photo of the front', color: '#0A7A4F', icon: UserRound },
  { key: 'adm', title: 'Admission letter', sub: 'PDF or photo', color: '#0A84FF', icon: FileText },
  { key: 'vouch', title: 'Colleague vouch', sub: 'A verified classmate confirms you', color: '#AF52DE', icon: Users },
];

function passwordStrengthSteps(value: string): number {
  let score = 0;
  if (value.length >= 8) score += 1;
  if (/[A-Z]/.test(value) && /[a-z]/.test(value)) score += 1;
  if (/\d/.test(value)) score += 1;
  if (/[^A-Za-z0-9]/.test(value) && value.length >= 10) score += 1;
  return score;
}

/* ---- design 9–14: the pieces the sign-in room needed ---------------------- */

/* The design's field: a 13px label over a 54px well. The two state rings are
   inline on purpose — they read the live `--accent` token, and a stylesheet
   rule would have cost more than the batch's CSS headroom allows. */
const WELL_ON = { background: 'var(--card)', boxShadow: '0 0 0 2px var(--accent)' };
const WELL_BAD = { background: 'rgba(255,59,48,.1)', boxShadow: '0 0 0 2px var(--red)' };
type IconCmp = React.ComponentType<{ size?: number; className?: string; strokeWidth?: number; 'aria-hidden'?: 'true' }>;

const AuthField = ({
  id, label, icon: Icon, error, hint, focus, trailing, ...input
}: {
  id: string; label: string; icon: IconCmp; error?: string; hint?: string; focus?: boolean; trailing?: React.ReactNode;
} & React.InputHTMLAttributes<HTMLInputElement>) => (
  <div>
    <label htmlFor={id} className="mb-1.5 block px-1 text-[13px] font-semibold text-ink-2">{label}</label>
    <div className="flex h-[54px] items-center gap-3 rounded-[16px] bg-fill px-4 text-[17px]" style={error ? WELL_BAD : focus ? WELL_ON : undefined}>
      <Icon size={20} className="shrink-0 text-ink-3" aria-hidden="true" />
      <input id={id} className="min-w-0 flex-1 border-0 bg-transparent p-0 text-[17px] text-ink outline-none placeholder:text-ink-3" {...input} />
      {trailing}
    </div>
    {(error || hint) && (
      <p role={error ? 'alert' : undefined} className={`mt-1.5 flex items-center gap-1 px-1 text-[13px] ${error ? 'text-danger' : 'text-ink-3'}`}>
        {error && <AlertCircle size={14} className="shrink-0" aria-hidden="true" />}
        {error || hint}
      </p>
    )}
  </div>
);

/* Design 12, behind `security_captcha_enabled` (off at launch). One gesture, no
   letters to read: drag the piece into the gap. Nothing is scored on a server
   yet, which is exactly why the switch stays off. */
const HumanCheck = ({ onDone, onBack, onTrouble }: { onDone: () => void; onBack: () => void; onTrouble: () => void }) => {
  const track = useRef<HTMLDivElement | null>(null);
  const from = useRef<number | null>(null);
  const [p, setP] = useState(0);
  const [drag, setDrag] = useState(false);
  const travel = () => Math.max(1, (track.current?.clientWidth ?? 300) - 49);
  const move = (x: number) => {
    if (from.current === null) return;
    setP(Math.min(1, Math.max(0, (x - from.current) / travel())));
  };
  const end = () => {
    if (from.current === null) return;
    from.current = null;
    setDrag(false);
    if (p > 0.9) { setP(1); haptic('success'); onDone(); } else setP(0);
  };
  return (
    <div className="fixed inset-0 z-40 flex flex-col overflow-y-auto" style={{ background: 'var(--bg)' }}>
      <div className="zip-hdr">
        <button type="button" className="zip-back hit-44" aria-label="Back" onClick={onBack}>
          <ChevronLeft size={22} strokeWidth={2.4} aria-hidden="true" />
        </button>
      </div>
      <h1 className="px-6 pt-2 text-[32px] font-bold leading-[1.1] tracking-[-0.03em] text-ink">Quick check</h1>
      <p className="mt-2 px-6 text-[16px] leading-snug text-ink-2">Slide the piece into the gap to show you’re a person.</p>
      <div className="relative mx-5 mt-6 overflow-hidden rounded-[24px]" style={{ height: 172, background: 'linear-gradient(135deg,#17c98a,#00613f)' }}>
        <div className="absolute h-[52px] w-[52px] rounded-[14px]" style={{ left: '57%', top: '40%', background: 'rgba(0,0,0,.35)', boxShadow: 'inset 0 0 0 2px rgba(255,255,255,.4)' }} />
        <div
          className="absolute h-[52px] w-[52px] rounded-[14px] bg-white shadow-sm"
          style={{ left: `${10 + p * 47}%`, top: '40%', transition: drag ? 'none' : 'left .35s var(--spring)' }}
        />
      </div>
      <div
        ref={track}
        className="mx-5 mt-7 flex h-[49px] touch-none select-none items-center rounded-full bg-fill p-[3px]"
        onPointerDown={(e) => { from.current = e.clientX; setDrag(true); e.currentTarget.setPointerCapture?.(e.pointerId); }}
        onPointerMove={(e) => move(e.clientX)}
        onPointerUp={end}
        onPointerCancel={end}
        aria-label="Slide to verify"
      >
        <div className="flex h-[43px] w-[43px] shrink-0 items-center justify-center overflow-hidden rounded-full" style={{ background: 'var(--accent)', color: 'var(--on-accent)', transform: `translateX(${p * 100}%)` }}>
          <ChevronRight size={18} strokeWidth={2.6} aria-hidden="true" />
          <ChevronRight size={18} strokeWidth={2.6} className="-ml-1.5" aria-hidden="true" />
        </div>
        <div className="flex-1 text-center text-[16px] font-semibold text-ink-2">Slide to verify</div>
      </div>
      <div className="mt-auto px-5 pb-8 pt-12">
        <button type="button" className="b hit-44 w-full text-[17px] font-semibold" style={{ color: 'var(--accent)', display: 'block', textAlign: 'center' }} onClick={onTrouble}>I’m having trouble</button>
      </div>
    </div>
  );
};

/* The ID-card mark, drawn here rather than in the shared icon set: the sign-in
   chunk is lazy, so this shape costs the first load nothing. */
const IdMark = ({ size, className }: { size?: number; className?: string }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true" focusable="false">
    <rect x="3" y="5" width="18" height="14" rx="3.2" />
    <circle cx="9" cy="10.5" r="2" />
    <path d="M5.5 16.2a3.6 3.6 0 0 1 7 0M14.5 10.5h4M14.5 14h4" />
  </svg>
);

/* The biometric mark: four corner brackets and a face, drawn here so the shared
   icon set stays out of the first load. */
const FaceMark = ({ size, className }: { size: number; className?: string }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true" focusable="false">
    <path d="M3 8V6a3 3 0 0 1 3-3h2M16 3h2a3 3 0 0 1 3 3v2M21 16v2a3 3 0 0 1-3 3h-2M8 21H6a3 3 0 0 1-3-3v-2" />
    <path d="M9 10v1M15 10v1M9.5 14.5a3.5 3.5 0 0 0 5 0" />
  </svg>
);

/* Design 14: only the installed app can show this, and only when the phone
   offers a biometric prompt. The website never draws it. */
const FingerMark = ({ size, className }: { size: number; className?: string }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true" focusable="false">
    <path d="M12 2.8a7.2 7.2 0 0 0-7.2 7.2v3.4a10 10 0 0 0 .8 4" />
    <path d="M12 6.4A3.6 3.6 0 0 1 15.6 10v3.8a12 12 0 0 1-.9 4.7" />
    <path d="M8.4 10a3.6 3.6 0 0 1 1-2.4" />
    <path d="M12 10.4v3.4a8.6 8.6 0 0 1-1.5 4.9" />
    <path d="M5.6 13.2a7 7 0 0 1 1.3 4.2" />
  </svg>
);

const FaceIdCard = ({ title, kind, onPassword }: { title: string; kind: 'face' | 'touch' | 'fingerprint' | 'face-check'; onPassword: () => void }) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 px-8">
    <div className="flex w-[224px] flex-col items-center rounded-[26px] px-5 py-6 text-center" style={{ background: 'var(--surface)' }}>
      {kind === 'fingerprint' ? <FingerMark size={52} className="text-brand" /> : <FaceMark size={52} className="text-brand" />}
      <h2 className="mt-2 text-[21px] font-bold text-ink">{title}</h2>
      <p className="mt-1 text-[16px] text-ink-2">Sign in to GSU Connect</p>
      <button type="button" className="hit-44 mt-3 text-[17px] font-semibold" style={{ color: 'var(--accent)' }} onClick={onPassword}>Enter Password</button>
    </div>
  </div>
);

interface AuthScreenProps {
  departments: DepartmentItem[];
  /** Copy shown on the sign-in screen, e.g. after a password change. */
  notice?: string;
  /** Open straight on Forgot password (used by the expired-link screen). */
  startInForgot?: boolean;
  /** Chapter 01: the door the person chose on Get started. */
  startIn?: 'signin' | 'signup';
  /**
   * Round 37: the answer given on the Book's role picker, which Chapter 01 now asks before
   * this form opens. It only preselects: `lecturer` and `staff` are the app's `staff` account
   * type, `student` and `applicant` are its `student` one — `AccountType` has no applicant
   * (src/types.ts:106), so an applicant lands on the same student form it did before.
   */
  startAs?: 'student' | 'lecturer' | 'staff' | 'applicant';
  /** Hold an immediate Supabase session until the completion card is acknowledged. */
  onSignupSessionState?: (state: 'submitting' | 'complete' | 'idle') => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({
  departments,
  notice,
  startInForgot,
  startIn,
  startAs,
  onSignupSessionState,
}) => {
  /* Design 13's marker: App sets this as the notice when a session ended on its
     own, so the room knows to show the card instead of a quiet line. */
  const systemSignedOut =
    notice === 'Please sign in again' || new URLSearchParams(location.search).has('signedout');
  useDisplayPrefs();
  const [mode, setMode] = useState<AuthMode>(() => {
    const fromUrl = readAuthMode();
    if (fromUrl) return fromUrl;
    if (new URLSearchParams(location.search).has('invite')) return 'signup';
    if (startIn === 'signup') return 'signup';
    if (startIn === 'signin') return 'login';
    return isReturningUser() ? 'login' : 'welcome';
  });
  const [step, setStep] = useState<SignupStep>(1);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator === 'undefined' ? true : navigator.onLine,
  );
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const welcomeHeadingRef = useRef<HTMLHeadingElement>(null);
  const loginHeadingRef = useRef<HTMLHeadingElement>(null);
  const signupHeadingRef = useRef<HTMLHeadingElement>(null);
  const forgotHeadingRef = useRef<HTMLHeadingElement>(null);
  const forgotSentRef = useRef<HTMLDivElement>(null);
  const termsConsentRef = useRef<HTMLButtonElement>(null);
  const focusedModeRef = useRef<AuthMode | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [submittingRef] = useState(() => ({ current: false }));
  const challenge = useTurnstile(mode);
  const [accountType, setAccountType] = useState<AccountType>(
    startAs === 'lecturer' || startAs === 'staff' ? 'staff' : 'student',
  );
  const [fullName, setFullName] = useState('');
  const [idNumber, setIdNumber] = useState('');
  const [department, setDepartment] = useState('');
  const [level, setLevel] = useState<LevelSelection>('');
  // Optional class invite code (students only). Normalised to 8 upper-case characters.
  const [inviteCode, setInviteCode] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [idCardFile, setIdCardFile] = useState<File | null>(null);
  const [proof, setProof] = useState<ProofChoice>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitStage, setSubmitStage] = useState<'checking' | 'sending' | 'signing' | null>(null);
  const [loginCooldown, setLoginCooldown] = useState(0);
  const [loginLocked, setLoginLocked] = useState(false);
  const [loginWrongDetails, setLoginWrongDetails] = useState(false);
  const [loginTries, setLoginTries] = useState(0);
  const [loginFocus, setLoginFocus] = useState<'idNumber' | 'password' | null>(null);
  const [humanOpen, setHumanOpen] = useState(false);
  const [humanDone, setHumanDone] = useState(false);
  const [facePrompt, setFacePrompt] = useState(false);
  const [bioTries, setBioTries] = useState(0);
  const [, setBioVersion] = useState(0);
  const [kbInset, setKbInset] = useState(0);
  const [alertSeen, setAlertSeen] = useState(false);
  const captchaOn = useFeature('security_captcha_enabled');
  /* The installed app can ask the phone; a browser tab never can, so the biometric
     door is not drawn there. `?faceid=1` previews the card for the contact sheet. */
  const faceDoor = biometricsAvailable() || isNativeShell() || new URLSearchParams(location.search).has('faceid');
  const bio = biometricCopy();
  const [error, setError] = useState<string | null>(null);
  const [shake, setShake] = useState(false);
  const [duplicateIdError, setDuplicateIdError] = useState('');
  const [signupNotice, setSignupNotice] = useState('');
  /* Door Book p.532. A submit that the network ate is not a form error: the answers are already
     on the phone, so the screen is "we couldn't send", not a red line over the fields. `null`
     while nothing failed; otherwise why the send did not land. */
  const [sendFailed, setSendFailed] = useState<{ reason: SuFailReason; message: string } | null>(null);
  /* The proof choice the failed send was made with, so "Try again" resends the same request. */
  const lastProofSkip = useRef(false);
  /* p.532's other half: answers this phone kept through an app kill, offered on Welcome. */
  const [resumeDraft, setResumeDraft] = useState<SignupDraft | null>(null);
  const [inviteToken] = useState(() => new URLSearchParams(location.search).get('invite') || '');
  const [inviteDept, setInviteDept] = useState('');
  // Date of birth replaces the old 18+ tick-box: under 16 cannot join (#305).
  const [dobDay, setDobDay] = useState('');
  const [dobMonth, setDobMonth] = useState('');
  const [dobYear, setDobYear] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [policyVersion, setPolicyVersion] = useState(SIGNUP_POLICY_FALLBACK_VERSION);
  const [forgotIdentifier, setForgotIdentifier] = useState('');
  const [forgotMasked, setForgotMasked] = useState('');
  const [forgotSent, setForgotSent] = useState(false);
  const focusDuplicateIdRef = useRef(false);
  const focusInviteCodeRef = useRef(false);

  // The keyboard squeezing the visible area must never strand the caret below
  // the fold: whenever the visual viewport changes shape, re-scroll the focused
  // field just enough to keep it in view.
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
    let retry = 0;
    const reveal = () => {
      if (!fieldFocused()) return;
      window.requestAnimationFrame(revealNow);
      window.clearTimeout(retry);
      retry = window.setTimeout(revealNow, 80);
    };
    const resizeObserver = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(reveal);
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

  useEffect(
    () => () => {
      setPassword('');
      setShowPassword(false);
    },
    [],
  );

  /* Screens 10 and 14: the keyboard inset keeps the primary action above the
     keyboard, and the biometric card asks the phone once, then hands over to the
     password after three refusals. */
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const fit = () => setKbInset(Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop)));
    vv.addEventListener('resize', fit);
    fit();
    return () => vv.removeEventListener('resize', fit);
  }, []);

  useEffect(() => {
    if (faceDoor) void probeBiometrics().then(() => setBioVersion((n) => n + 1));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!facePrompt) return;
    const bio = (globalThis as { Capacitor?: { Plugins?: Record<string, { verifyIdentity?: (o: { reason: string }) => Promise<unknown> }> } })
      .Capacitor?.Plugins?.NativeBiometric;
    if (!bio?.verifyIdentity) return;
    bio.verifyIdentity({ reason: 'Sign in to GSU Connect' })
      .then(() => { haptic('success'); setFacePrompt(false); })
      .catch(() => setFacePrompt(false));
  }, [facePrompt]);

  useEffect(() => {
    if (systemSignedOut) {
      setMode('login');
      setIdNumber(prefillResetIdentifier());
      return;
    }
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

  useEffect(() => {
    const state = (history.state || {}) as { gsuAuthStep?: AuthMode; gsuCanBack?: boolean };
    try {
      if (!state.gsuAuthStep) {
        history.replaceState({ ...state, gsuAuthStep: mode, gsuCanBack: false }, '', authModeUrl(mode));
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

  useLayoutEffect(() => {
    if (focusedModeRef.current === mode) return;
    const moved = focusedModeRef.current !== null;
    focusedModeRef.current = mode;
    /* Row 5 (Get started) prints `flow-step` and `push`, and the door's enter is `push`: the page
       arrives at x 100 % and slides in over 340 ms on EASE.ios, and going back to the welcome runs
       the mirror. The Book's page being left is not kept mounted here, so only the arriving half
       moves; under Reduce Motion the same call plays the pattern's cross-fade twin (160 ms). */
    if (moved) routeMotion(scrollContainerRef.current, null, 'push', { dir: mode === 'welcome' ? 'back' : 'fwd' });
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
    if (window.matchMedia?.('(hover: hover) and (pointer: fine)').matches) {
      const firstField =
        mode === 'login'
          ? 'idNumber'
          : mode === 'forgot'
            ? 'forgotIdentifier'
            : mode === 'signup' && step === 1
              ? 'fullName'
              : null;
      if (firstField) document.getElementById(firstField)?.focus({ preventScroll: true });
    }
  }, [mode]);

  useLayoutEffect(() => {
    if (mode === 'signup') signupHeadingRef.current?.focus({ preventScroll: true });
  }, [mode, step]);

  useLayoutEffect(() => {
    if (mode !== 'signup' || step !== 1) return;
    if (focusDuplicateIdRef.current) {
      focusDuplicateIdRef.current = false;
      const idField = document.getElementById('idNumber');
      idField?.focus();
      idField?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    } else if (focusInviteCodeRef.current) {
      focusInviteCodeRef.current = false;
      const codeField = document.getElementById('inviteCode');
      codeField?.focus();
      codeField?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
  }, [mode, step]);

  useLayoutEffect(() => {
    scrollContainerRef.current?.scrollTo({ top: 0, left: 0 });
    window.scrollTo(0, 0);
  }, [mode, step, forgotSent]);

  useLayoutEffect(() => {
    if (forgotSent) forgotSentRef.current?.focus({ preventScroll: true });
  }, [forgotSent]);

  useEffect(() => {
    trackFunnel('auth_view', { mode });
  }, [mode]);
  useEffect(() => {
    if (mode === 'signup') trackFunnel('signup_step_reached', { step });
  }, [mode, step]);

  useEffect(() => {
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
    if (draft.accountType === 'staff') setAccountType('staff');
    setStep(draft.step === 2 ? 2 : 1);
    setMode('signup');
    try {
      history.replaceState({ ...(history.state || {}), gsuAuthStep: 'signup' }, '', authModeUrl('signup'));
    } catch { /* history unavailable */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (mode !== 'signup') return;
    if (!fullName && !idNumber && !department && !email) return;
    writeSignupDraft({
      step: step === 3 ? 2 : step,
      fullName,
      idNumber,
      department,
      level: level as string,
      email,
      phone: '',
      accountType,
    });
  }, [mode, step, fullName, idNumber, department, level, email, accountType]);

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

  const clearErrors = () => {
    setFieldErrors({});
    setError(null);
    setDuplicateIdError('');
  };

  const fail = (message: string, ids: FieldName[]) => {
    const next: FieldErrors = {};
    ids.forEach((id) => { next[id] = message; });
    setFieldErrors(next);
    setError(message);
    setShake(true);
    haptic('light');
    const first = ids[0];
    if (first) {
      const el = document.getElementById(FIELD_ELEMENT_ID[first]);
      if (el) {
        el.focus();
        el.scrollIntoView({ block: 'center', behavior: 'smooth' });
      }
    }
  };

  const validateStep1 = (): boolean => {
    const bad: FieldName[] = [];
    if (!fullName.trim() || fullName.trim().length < 2) bad.push('fullName');
    if (idNumber.trim().length < 3) bad.push('idNumber');
    if (!department.trim()) bad.push('department');
    if (!level) bad.push('level');
    if (accountType === 'student' && inviteCode && !INVITE_CODE_PATTERN.test(inviteCode)) {
      fail(INVITE_CODE_FORMAT_MESSAGE, ['inviteCode']);
      return false;
    }
    if (bad.length) {
      fail('Fill in your name, matric number, department and level.', bad);
      return false;
    }
    return true;
  };

  const readDateOfBirth = (): { iso: string; age: number } | null => {
    const iso = dateOfBirthFromParts(dobDay, dobMonth, dobYear);
    if (!iso) return null;
    const age = ageFromDateOfBirth(iso);
    if (age === null) return null;
    return { iso, age };
  };

  const validateAgeAndTerms = (): { iso: string } | null => {
    const dob = readDateOfBirth();
    if (!dob) {
      fail(INVALID_DOB_MESSAGE, ['dob']);
      return null;
    }
    if (dob.age < MIN_SIGNUP_AGE) {
      fail(UNDER_SIXTEEN_MESSAGE, ['dob']);
      return null;
    }
    if (!termsAccepted) {
      fail('Please accept the Terms and the Privacy Policy to continue.', []);
      return null;
    }
    return { iso: dob.iso };
  };

  const validateStep2 = (): boolean => {
    if (!email.trim() || !/.+@.+\..+/.test(email.trim())) {
      fail('Enter a valid email address.', ['email']);
      return false;
    }
    if (!password || password.length < 8) {
      fail('Your password needs at least 8 characters.', ['password']);
      return false;
    }
    const weak = passwordError(password, { name: fullName, idNumber, email, phone: '' });
    if (weak) {
      fail(weak, ['password']);
      return false;
    }
    return validateAgeAndTerms() !== null;
  };

  const handleContinue = () => {
    const ok = step === 1 ? validateStep1() : validateStep2();
    if (!ok) return;
    setError(null);
    setFieldErrors({});
    trackFunnel('signup_step_completed', { step });
    setStep((prev) => (prev === 1 ? 2 : 3));
  };

  const submitSignup = async (skipProof: boolean) => {
    if (submittingRef.current) return;
    const dob = validateAgeAndTerms();
    if (!dob) return;
    const isGraduateSelected = accountType === 'student' && level === 'graduate';
    const submittedLevel: AcademicLevel =
      accountType === 'staff'
        ? 'Staff'
        : isGraduateSelected
          ? graduationLevelLabel()
          : (level as AcademicLevel);
    const file = skipProof ? null : idCardFile;
    lastProofSkip.current = skipProof;
    submittingRef.current = true;
    setSubmitting(true);
    setError(null);
    onSignupSessionState?.('submitting');
    try {
      const captchaToken = await challenge.consume();
      setSubmitStage('sending');
      await signUpUser({
        captchaToken,
        fullName,
        idNumber,
        accountType,
        department,
        level: submittedLevel,
        password,
        recoveryEmail: email,
        phone: '',
        dateOfBirth: dob.iso,
        ageConfirmed: true,
        termsAccepted,
        policyVersion,
        idCardFile: file,
        staffPath: accountType === 'staff'
          ? (proof === 'id' ? 'id' : proof === 'adm' ? 'document' : proof === 'vouch' ? 'vouch' : 'email')
          : undefined,
        inviteToken: accountType === 'student' && department === inviteDept ? inviteToken : undefined,
        inviteCode: accountType === 'student' ? inviteCode || undefined : undefined,
        ...(isGraduateSelected
          ? { isGraduate: true, graduationClassYear: getGraduationClassYear() }
          : {}),
      });
      // It landed. Both copies go: p.532's promise only holds while the send is unsent.
      clearSignupDraft();
      setResumeDraft(null);
      setSendFailed(null);
      trackFunnel('signup_submitted', {
        accountType,
        level: submittedLevel,
        hasProof: Boolean(file),
        recoveryEmail: Boolean(email.trim()),
      });
      try { sessionStorage.setItem('gsu_signup_recovery', email.trim().toLowerCase()); } catch { /* ignore */ }
      setPassword('');
      setFieldErrors({});
      onSignupSessionState?.('complete');
      onSignupSessionState?.('idle');
    } catch (err) {
      onSignupSessionState?.('idle');
      const message = formatAuthError(err);
      trackFunnel('auth_error', { mode: 'signup', message });
      /* Door Book p.532: a send the network never carried, or a request that timed out, is not a
         mistake in the form. The answers go to the phone's storage first — the screen is allowed
         to say "saved on this phone" only because this line runs before it is drawn — and the
         person gets the failure screen instead of a red line over fields they filled correctly. */
      const rawMessage = String((err as Error | null)?.message ?? '');
      const offline = isOnline === false || (typeof navigator !== 'undefined' && navigator.onLine === false);
      const dropped =
        offline ||
        err instanceof TypeError ||
        /Failed to fetch|NetworkError|Network request failed|timeout|timed out|ERR_INTERNET|enotfound|econn/i.test(rawMessage);
      if (dropped) {
        persistSignupDraft({ step: 2, fullName, idNumber, department, level: level as string, email, phone: '', accountType });
        setSendFailed({ reason: offline ? 'offline' : 'server', message });
        return;
      }
      setError(message);
      setShake(true);
      if (
        message === 'An account with this Matric Number / Staff ID already exists. Try signing in instead.'
      ) {
        focusDuplicateIdRef.current = true;
        setDuplicateIdError(message);
        setFieldErrors((current) => ({ ...current, idNumber: message }));
        setStep(1);
      } else if (message === INVITE_CODE_INVALID_MESSAGE) {
        focusInviteCodeRef.current = true;
        setFieldErrors((current) => ({ ...current, inviteCode: message }));
        setStep(1);
      }
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
      setSubmitStage(null);
      try { challenge.reset(); } catch { /* widget not mounted */ }
    }
  };

  /* p.532's two doors. "Try again" re-runs the same submit with the same answers; because the
     password is never written to storage, a return after an app kill cannot resend silently — it
     lands on the step where the password is typed again and says why. "Finish later" keeps the
     draft and hands Welcome the card. */
  const retrySend = () => {
    setSendFailed(null);
    if (password) {
      void submitSignup(lastProofSkip.current);
      return;
    }
    setStep(2);
    setError('For your safety this phone never keeps your password. Type it again, then press Create account.');
    window.setTimeout(() => document.getElementById('password')?.focus(), 120);
  };

  const finishLater = () => {
    persistSignupDraft({ step: 2, fullName, idNumber, department, level: level as string, email, phone: '', accountType });
    setResumeDraft(readSurvivingSignupDraft());
    setSendFailed(null);
    setPassword('');
    setIdCardFile(null);
    switchMode('welcome');
  };

  const resumeSignup = () => {
    const draft = readSurvivingSignupDraft();
    if (!draft) {
      setResumeDraft(null);
      return;
    }
    if (draft.fullName) setFullName(draft.fullName);
    if (draft.idNumber) setIdNumber(draft.idNumber);
    if (draft.department) setDepartment(draft.department);
    if (draft.level) setLevel(draft.level as LevelSelection);
    if (draft.email) setEmail(draft.email);
    if (draft.accountType === 'staff') setAccountType('staff');
    setStep(1);
    switchMode('signup');
    setError('Your answers are still on this phone. Your password and your ID photo are not — we never store those, so both are asked for again.');
  };

  /* Welcome has to know before it paints whether this phone is holding a half-finished sign-up. */
  useEffect(() => {
    if (mode !== 'welcome') return;
    setResumeDraft(readSurvivingSignupDraft());
  }, [mode]);

  /* The same working sign-in path as before: client cooldown, captcha token,
     `signInUser`, the signup session hold release. What changed is the words it
     answers with — the field that is wrong, said plainly. */
  const submitLogin = async () => {
    if (loginCooldown > 0 || loginLocked) return;
    submittingRef.current = true;
    setSubmitting(true);
    setSubmitStage('checking');
    setError(null);
    try {
      const captchaToken = await challenge.consume();
      setSubmitStage('signing');
      await signInUser(idNumber, password, captchaToken);
      // Release any leftover signup session-hold so THIS sign-in is applied
      // immediately — a stuck hold used to swallow the session silently and
      // leave the person on the sign-in screen with no message.
      onSignupSessionState?.('idle');
      setLoginCooldown(0);
      setLoginLocked(false);
      setLoginTries(0);
      setLoginWrongDetails(false);
      rememberResetIdentifier(idNumber);
    } catch (err) {
      setShake(true);
      haptic('light');
      setHumanDone(false);
      const message = formatAuthError(err);
      trackFunnel('auth_error', { mode: 'login', message });
      const kind = (err as { loginKind?: 'id' | 'password' }).loginKind;
      if (kind) {
        const tries = loginTries + 1;
        setLoginTries(tries);
        const left = Math.max(1, 5 - tries);
        setLoginWrongDetails(true);
        setFieldErrors(
          kind === 'id'
            ? { idNumber: 'We couldn’t find an account with that ID. Check it, or create one.' }
            : { password: `That password doesn’t match. ${left} ${left === 1 ? 'try' : 'tries'} left.` },
        );
      } else {
        setLoginWrongDetails(false);
        setError(message);
      }
      if (err instanceof ClientCooldownError) setLoginCooldown(err.seconds);
      if (message === 'Too many attempts. Try again in a few minutes.') setLoginLocked(true);
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
      setSubmitStage(null);
      try { challenge.reset(); } catch { /* widget not mounted */ }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingRef.current) return;
    setError(null);
    if (mode === 'signup' && step < 3) {
      handleContinue();
      return;
    }
    if (mode === 'signup' && step === 3) {
      const valid = validateStep1() ? validateStep2() : false;
      if (!valid) {
        if (!fullName || !idNumber || !department || !level) setStep(1);
        else if (!email || !password) setStep(2);
        return;
      }
      await submitSignup(false);
      return;
    }
    if (mode === 'login') {
      let bad: FieldName | null = null;
      if (!idNumber.trim()) bad = 'idNumber';
      else if (!password) bad = 'password';
      if (bad) {
        const message = bad === 'idNumber' ? 'Enter your matric number or staff ID.' : 'Enter your password.';
        setFieldErrors({ [bad]: message });
        setShake(true);
        haptic('light');
        document.getElementById(FIELD_ELEMENT_ID[bad])?.focus();
        return;
      }
      if (loginCooldown > 0 || loginLocked) return;
      if (captchaOn && !humanDone) {
        setHumanOpen(true);
        return;
      }
      await submitLogin();
      return;
    }
    if (mode === 'forgot') {
      if (forgotIdentifier.trim().length < 3) {
        setFieldErrors({ forgotIdentifier: 'Enter your matric number or email.' });
        setError('Enter your matric number or email.');
        setShake(true);
        document.getElementById('forgotIdentifier')?.focus();
        return;
      }
      submittingRef.current = true;
      setSubmitting(true);
      setSubmitStage('checking');
      try {
        rememberResetIdentifier(forgotIdentifier);
        const captchaToken = await challenge.consume();
        setSubmitStage('sending');
        await requestPasswordReset(forgotIdentifier, captchaToken);
        setForgotMasked(maskIdentifier(forgotIdentifier));
        setForgotSent(true);
      } catch (err) {
        setError(formatAuthError(err));
        setShake(true);
      } finally {
        submittingRef.current = false;
        setSubmitting(false);
        setSubmitStage(null);
        try { challenge.reset(); } catch { /* widget not mounted */ }
      }
    }
  };

  const applyMode = (next: AuthMode) => {
    setShake(false);
    if (next === 'signup') setIdNumber((v) => v.toUpperCase());
    setPassword('');
    setShowPassword(false);
    setMode(next);
    setLoginWrongDetails(false);
    setError(null);
    setDuplicateIdError('');
    setSignupNotice('');
    setForgotSent(false);
    setForgotMasked('');
    setSubmitStage(null);
    setStep(1);
    setFieldErrors({});
  };

  const switchMode = (next: AuthMode) => {
    applyMode(next);
    try {
      history.pushState({ gsuAuthStep: next, gsuCanBack: true }, '', authModeUrl(next));
    } catch { /* history unavailable */ }
  };

  const goBack = () => {
    const destination = authBackDestination(mode, step);
    if (destination.mode === 'signup') {
      setStep(destination.signupStep as SignupStep);
      setError(null);
      setFieldErrors({});
      return;
    }
    const state = history.state as { gsuCanBack?: boolean } | null;
    if (state?.gsuCanBack) {
      history.back();
      return;
    }
    applyMode(destination.mode);
    try {
      history.replaceState({ gsuAuthStep: destination.mode, gsuCanBack: false }, '', authModeUrl(destination.mode));
    } catch { /* history unavailable */ }
  };

  useAndroidBack(mode !== 'welcome', () => {
    goBack();
    return true;
  });

  const backLabel =
    mode === 'signup' && step > 1
      ? 'Back a step'
      : mode === 'forgot'
        ? 'Back to sign in'
        : 'Back to welcome';

  const offlinePill = !isOnline ? (
    <p role="status" aria-live="polite" className="offline-pill">
      You&apos;re offline. Connect to sign in or create an account
    </p>
  ) : null;

  const strengthScore = passwordStrengthSteps(password);
  const strengthText = password
    ? ['Too weak', 'Weak. Add numbers', 'Good', 'Strong'][Math.max(0, strengthScore - 1)]
    : 'Use 8+ characters with a mix of letters, numbers and symbols.';
  const strengthColor = strengthScore > 0
    ? ['#FF3B30', '#FF9500', '#F6B91A', '#34C759'][strengthScore - 1]
    : undefined;

  const errorLine = error ? (
    <div className="err-t" role="alert">{error}</div>
  ) : null;

  const renderField = (
    id: string,
    label: string,
    opts: {
      type?: string;
      ph?: string;
      val?: string;
      eye?: boolean;
      ac?: string;
      err?: boolean;
      onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
      onBlur?: (e: React.FocusEvent<HTMLInputElement>) => void;
      inputProps?: React.InputHTMLAttributes<HTMLInputElement>;
      onEye?: () => void;
      shown?: boolean;
    } = {},
  ) => {
    const { type = 'text', ph = '', val = '', eye = false, ac = 'off', err = false, onChange, onBlur, inputProps, onEye, shown } = opts;
    return (
      <div className={`f ${err ? 'err' : ''}`} id={`f-${id}`}>
        <label htmlFor={id}>{label}</label>
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <input
            id={id}
            type={type}
            placeholder={ph}
            value={val}
            autoComplete={ac}
            onChange={onChange}
            onBlur={onBlur}
            style={{ flex: 1, minWidth: 0 }}
            {...inputProps}
          />
          {eye && (
            <button
              type="button"
              onClick={onEye}
              aria-label={shown ? 'Hide password' : 'Show password'}
              aria-pressed={Boolean(shown)}
              style={{ width: 44, height: 28, display: 'grid', placeItems: 'center', color: 'var(--label3)', marginRight: -10, flex: 'none' }}
            >
              {shown ? <EyeOff size={20} /> : <Eye size={20} />}
            </button>
          )}
        </div>
      </div>
    );
  };

  const headerBack = mode !== 'welcome' ? (
    <div className="zip-hdr">
      <button type="button" className="zip-back glass hit-44" aria-label={backLabel} onClick={goBack}>
        <ChevronLeft size={22} strokeWidth={2.4} aria-hidden="true" />
      </button>
      {/* Zip parity: Sign in / Forgot password use a 34px large title in the
          body (below this back-only bar), matching the reference, instead of a
          small centred nav title. */}
    </div>
  ) : null;

  return (
    <>
      {/* Door Book p.532 owns the whole viewport when it is up — the send failed, and there is
          nothing else to reach for until it is retried or set aside. */}
      {sendFailed ? (
        <SuFailedScreen
          email={email}
          reason={sendFailed.reason}
          onRetry={retrySend}
          onFinishLater={finishLater}
          onBack={sendFailed.reason === 'server' ? () => { setSendFailed(null); setStep(1); } : undefined}
        />
      ) : null}
    <div className={`auth-zip${mode === 'welcome' ? '' : ' flat'}`}>
      <div className="scroll canvas" ref={scrollContainerRef}>
        <div className="auth-shell">
          {mode === 'welcome' && (
            <div className="welcome-wrap">
              {offlinePill}
              {/* Door Book p.532's other half. "Finish later" leaves the answers on the phone, so
                  Welcome has to offer them again — including after the app has been killed, which
                  is the only reason this card reads from localStorage rather than the tab draft.
                  It appears when a draft exists and never otherwise, so the Book's Welcome plates
                  (rows 5–7, locked) are painted from a clean device exactly as they were. */}
              {resumeDraft ? (
                <div
                  className="glass"
                  style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px', borderRadius: 18, marginBottom: 12 }}
                >
                  <span className="itile" style={{ background: 'var(--tint)', width: 34, height: 34, borderRadius: '50%' }} aria-hidden="true">
                    <FileText size={17} />
                  </span>
                  <span style={{ minWidth: 0, flex: 1 }}>
                    <span style={{ display: 'block', fontSize: 15, fontWeight: 700, letterSpacing: '-0.011em' }}>Resume sign-up</span>
                    <span className="l2" style={{ display: 'block', fontSize: 13, lineHeight: '17px' }}>
                      {(resumeDraft.fullName || '').trim()
                        ? `${(resumeDraft.fullName || '').trim().split(/\s+/)[0]}’s answers are still on this phone. `
                        : 'Your answers are still on this phone. '}
                      We’ll ask for your password and your ID photo again.
                    </span>
                  </span>
                  <button
                    type="button"
                    className="btn hit-44 p"
                    style={{ height: 38, paddingInline: 14, fontSize: 14, flexShrink: 0 }}
                    onClick={resumeSignup}
                  >
                    Resume
                  </button>
                </div>
              ) : null}
              <div className="welcome-hero">
                <div
                  className="welcome-float glass"
                  style={{ left: 18, top: 'calc(var(--sat) + 6px)', animationDelay: '-1s', transform: 'rotate(-3deg)' }}
                >
                  <span className="itile" style={{ background: 'var(--tint)', width: 30, height: 30, borderRadius: '50%' }}>
                    <Megaphone size={16} aria-hidden="true" />
                  </span>
                  <span>
                    Registry
                    <span className="l2 t-cap">Registration closes 19 Dec</span>
                  </span>
                </div>
                <div
                  className="welcome-float glass"
                  style={{ right: 14, top: 'calc(var(--sat) + 96px)', animationDelay: '-3s', transform: 'rotate(2.5deg)' }}
                >
                  <span className="welcome-av" style={{ width: 30, height: 30, fontSize: 13, background: WELCOME_CARDS[0].bg }}>
                    {WELCOME_CARDS[0].initial}
                  </span>
                  <span>
                    Ibrahim
                    <span className="l2 t-cap">Lab report template is up</span>
                  </span>
                </div>
                <div
                  className="welcome-float glass"
                  style={{ left: 34, top: 'calc(var(--sat) + 196px)', animationDelay: '-5s', transform: 'rotate(-1.5deg)' }}
                >
                  <span className="itile" style={{ background: '#0A84FF', width: 30, height: 30, borderRadius: '50%' }}>
                    <Clock size={16} aria-hidden="true" />
                  </span>
                  <span>
                    CSC 205
                    <span className="l2 t-cap">Lecture Hall B · 19 min</span>
                  </span>
                </div>
                <img src="/icon.png" alt="" width={96} height={96} className="welcome-icon" />
              </div>

              <div style={{ marginTop: 'auto' }}>
                <div className="welcome-face-row" aria-hidden="true">
                  {WELCOME_FACES.map((face) => (
                    <span
                      key={face.initial}
                      className="welcome-face"
                      style={{ width: 34, height: 34, fontSize: 13, background: face.bg, color: '#fff', fontWeight: 700 }}
                    >
                      {face.initial}
                    </span>
                  ))}
                  <span className="t-foot b l2">Your classmates are already here</span>
                </div>
                <h1 ref={welcomeHeadingRef} tabIndex={-1} className="welcome-title" style={{ outline: 'none' }}>
                  GSU Connect
                </h1>
                <p className="t-body l2" style={{ margin: '8px 0 22px', maxWidth: 330 }}>
                  Notices, classmates and study materials for Gombe State University students, in one calm place.
                </p>
                <button type="button" className="btn hit-44 p" style={{ height: 56 }} onClick={() => switchMode('signup')}>
                  Create account
                </button>
                <button
                  type="button"
                  className="btn hit-44 glassb glass live"
                  style={{ height: 56, marginTop: 10 }}
                  onClick={() => switchMode('login')}
                >
                  Sign in
                </button>
                {/* target-allow: inline legal link in a sentence */}
                <p className="t-cap l2 welcome-legal">
                  Independent, student-built. Not affiliated with, endorsed by or operated by Gombe State University.
                  <br />
                  By continuing you accept the{' '}
                  {/* target-allow: inline legal link in a sentence */}
                  <button type="button" className="inline-link" data-sheet="terms">Terms</button>
                  {' '}and{' '}
                  {/* target-allow: inline legal link in a sentence */}
                  <button type="button" className="inline-link" data-sheet="privacy">Privacy Policy</button>
                  {' '}and{' '}
                  {/* target-allow: inline legal link in a sentence */}
                  <button type="button" className="inline-link" data-sheet="community-guidelines">Community Guidelines</button>.
                </p>
              </div>
            </div>
          )}

          {mode !== 'welcome' && !(mode === 'forgot' && forgotSent) && headerBack}

          {mode === 'login' && (
            <form
              onSubmit={handleSubmit}
              noValidate
              className="auth-form"
              style={kbInset ? { minHeight: `calc(100dvh - ${kbInset}px)` } : undefined}
            >
              <div className="px-5">
                {offlinePill}
                <h1
                  ref={loginHeadingRef}
                  tabIndex={-1}
                  className="px-1 pt-2 text-[32px] font-bold leading-[1.1] tracking-[-0.03em] text-ink"
                  style={{ outline: 'none' }}
                >
                  Welcome back
                </h1>
                <p className="mt-2 px-1 text-[16px] leading-snug text-ink-2">Sign in with your matric number or staff ID.</p>
                {signupNotice && (
                  <p role="status" className="t-sub tinted mt-3 px-1">
                    {signupNotice}
                  </p>
                )}
              </div>
              <div
                className={`mt-6 space-y-4 px-5 ${shake ? 'shake' : ''}`}
                onAnimationEnd={() => setShake(false)}
              >
                <AuthField
                  id="idNumber"
                  label="Matric / Staff ID"
                  icon={IdMark}
                  focus={loginFocus === 'idNumber'}
                  error={fieldErrors.idNumber}
                  hint={
                    loginFocus === 'idNumber' && idNumber && !/^GSU\//i.test(idNumber) && !idNumber.includes('@')
                      ? 'Matric numbers look like GSU/21/CSC/1042.'
                      : undefined
                  }
                  value={idNumber}
                  placeholder="e.g. GSU/21/CSC/1042"
                  autoComplete="username"
                  minLength={3}
                  maxLength={120}
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  inputMode="text"
                  enterKeyHint="next"
                  onFocus={() => setLoginFocus('idNumber')}
                  onBlur={(e) => {
                    setLoginFocus(null);
                    setIdNumber(entryIdentifier(e.target.value, false, true));
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      document.getElementById('password')?.focus();
                    }
                  }}
                  onChange={(e) => {
                    setLoginWrongDetails(false);
                    setLoginTries(0);
                    setFieldErrors({});
                    setError(null);
                    setIdNumber(entryIdentifier(e.target.value, false));
                  }}
                />
                <AuthField
                  id="password"
                  label="Password"
                  icon={Lock}
                  type={showPassword ? 'text' : 'password'}
                  focus={loginFocus === 'password'}
                  error={fieldErrors.password}
                  value={password}
                  placeholder="Password"
                  autoComplete="current-password"
                  required
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  enterKeyHint="go"
                  onFocus={() => setLoginFocus('password')}
                  onBlur={() => setLoginFocus(null)}
                  onChange={(e) => {
                    setLoginWrongDetails(false);
                    setFieldErrors({});
                    setError(null);
                    setPassword(e.target.value);
                  }}
                  trailing={
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      aria-pressed={Boolean(showPassword)}
                      className="hit-44 -mr-3 grid shrink-0 place-items-center text-ink-3"
                    >
                      {showPassword ? <EyeOff size={20} aria-hidden="true" /> : <Eye size={20} aria-hidden="true" />}
                    </button>
                  }
                />
                <div className="flex justify-end">
                  <button
                    type="button"
                    className="hit-44 text-[15px]" style={{ color: 'var(--accent)' }}
                    onClick={() => switchMode('forgot')}
                  >
                    Forgot password?
                  </button>
                </div>
              </div>
              <div className="w-full min-w-0 max-w-full px-5 empty:hidden">{challenge.widget}</div>
              {errorLine}
              <div className="mt-auto flex flex-col px-5 pt-6" style={{ gap: 10, paddingBottom: 34 }}>
                <button
                  type="submit"
                  className="btn hit-44 p"
                  disabled={loginCooldown > 0 || loginLocked || submitting}
                >
                  {submitting ? (
                    <>
                      <svg className="spin" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true">
                        <path d="M12 3a9 9 0 1 0 9 9" opacity=".95" />
                      </svg>
                      {submitStage === 'checking' ? 'Checking…' : 'Signing in'}
                    </>
                  ) : loginLocked ? (
                    'Try again later'
                  ) : loginCooldown > 0 ? (
                    `Try again in 0:${String(loginCooldown).padStart(2, '0')}`
                  ) : loginWrongDetails ? (
                    'Try again'
                  ) : (
                    'Sign in'
                  )}
                </button>
                {loginWrongDetails && (
                  <button type="button" className="btn hit-44 t" onClick={() => switchMode('forgot')}>
                    Reset password by email
                  </button>
                )}
                {faceDoor && !loginWrongDetails && (
                  <button type="button" className="btn hit-44 g" onClick={() => setFacePrompt(true)}>
                    {bio.title === 'Fingerprint' || bio.title === 'Face check' ? <FingerMark size={20} /> : <FaceMark size={20} />}
                    {bio.button}
                  </button>
                )}
                {!loginWrongDetails && (
                  <p className="pt-2 text-center text-[15px] text-ink-2">
                    New here?{' '}
                    <button type="button" className="hit-44" style={{ color: 'var(--accent)' }} onClick={() => switchMode('signup')}>
                      Create account
                    </button>
                  </p>
                )}
              </div>
            </form>
          )}

          {mode === 'forgot' && (
            <form onSubmit={handleSubmit} noValidate className="auth-form">
              {forgotSent ? (
                <div className="pad" id="fg">
                  <div
                    ref={forgotSentRef}
                    role="status"
                    aria-live="polite"
                    tabIndex={-1}
                    className="gate-hero card"
                    style={{ margin: '20px 0 0', outline: 'none' }}
                  >
                    <span className="seal" style={{ background: 'var(--tint2)' }}>
                      <Mail size={30} strokeWidth={2.2} aria-hidden="true" />
                    </span>
                    <h1 className="t-t2">Check your inbox</h1>
                    <div className="l2 t-sub">
                      If an account matches, we’ve sent a reset link to <b>{forgotMasked}</b>. The link works once and expires in 30 minutes.
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn hit-44 p"
                    style={{ marginTop: 16 }}
                    onClick={() => { window.location.href = 'mailto:'; }}
                  >
                    Open Mail
                  </button>
                  <button
                    type="button"
                    className="btn hit-44 g"
                    style={{ marginTop: 10 }}
                    onClick={goBack}
                  >
                    Back to sign in
                  </button>
                </div>
              ) : (
                <div className="pad" id="fg">
                  {offlinePill}
                  {/* Zip parity: 34px large title below the back bar. */}
                  <h1
                    ref={forgotHeadingRef}
                    tabIndex={-1}
                    className="t-title"
                    style={{ outline: 'none', margin: '2px 4px 6px' }}
                  >
                    Forgot password
                  </h1>
                  <p className="t-body l2" style={{ margin: '-4px 2px 18px' }}>
                    Enter your matric number or email. We’ll send a reset link to the verified recovery email on your account.
                  </p>
                  <div
                    className={`inset ${shake ? 'shake' : ''}`}
                    onAnimationEnd={() => setShake(false)}
                  >
                    {renderField('forgotIdentifier', 'Matric number or email', {
                      ph: 'GSU/20/ENV/0142',
                      val: forgotIdentifier,
                      ac: 'username',
                      err: Boolean(fieldErrors.forgotIdentifier),
                      onChange: (e) => setForgotIdentifier(entryIdentifier(e.target.value)),
                      onBlur: (e) => setForgotIdentifier(entryIdentifier(e.target.value, false, true)),
                      inputProps: {
                        minLength: 3,
                        maxLength: 120,
                        autoCapitalize: 'none',
                        autoCorrect: 'off',
                        spellCheck: false,
                        inputMode: 'text',
                        enterKeyHint: 'go',
                      },
                    })}
                  </div>
                  {errorLine}
                  <div className="w-full min-w-0 max-w-full empty:hidden" style={{ marginTop: 12 }}>{challenge.widget}</div>
                  <button
                    type="submit"
                    className="btn hit-44 p"
                    style={{ marginTop: 18, height: 54 }}
                    disabled={submitting && submitStage !== 'checking'}
                    aria-busy={submitting}
                  >
                    {submitting ? (submitStage === 'checking' ? 'Checking…' : 'Sending…') : 'Send reset link'}
                  </button>
                </div>
              )}
            </form>
          )}

          {mode === 'signup' && (
            <form onSubmit={handleSubmit} noValidate className="auth-form">
              <div className="step step-anim" key={step}>
                <h1 ref={signupHeadingRef} tabIndex={-1} className="t-title signup-title" style={{ outline: 'none' }}>
                  {SIGNUP_TITLES[step]}
                </h1>
                <div className="t-cap l2 b" style={{ padding: '0 20px 8px' }}>STEP {step} OF 3</div>
                <div style={{ display: 'flex', gap: 6, margin: '0 20px 20px' }}>
                  {[1, 2, 3].map((i) => (
                    <i
                      key={i}
                      style={{
                        flex: 1,
                        height: 4,
                        borderRadius: 2,
                        background: i <= step ? 'var(--tint2)' : 'var(--fill2)',
                        /* flow-step: the progress bar tweens over 320 ms on EASE.standard */
                        transition: 'background 320ms cubic-bezier(0.2, 0, 0, 1)',
                      }}
                    />
                  ))}
                </div>

                {step === 1 && (
                  <div className="pad">
                    <div className="seg" style={{ marginBottom: 16 }}>
                      <span
                        className="th"
                        style={{ width: 'calc((100% - 6px)/2)', transform: `translateX(${accountType === 'staff' ? 100 : 0}%)` }}
                      />
                      <button type="button" aria-selected={accountType !== 'staff'} onClick={() => { haptic('light'); setAccountType('student'); }}>
                        Student
                      </button>
                      <button type="button" aria-selected={accountType === 'staff'} onClick={() => { haptic('light'); setAccountType('staff'); }}>
                        Staff
                      </button>
                    </div>
                    <div className={`inset ${shake ? 'shake' : ''}`} onAnimationEnd={() => setShake(false)}>
                      {renderField('fullName', 'Full name', {
                        ph: 'As on your ID card',
                        val: fullName,
                        ac: 'name',
                        err: Boolean(fieldErrors.fullName),
                        onChange: (e) => setFullName(e.target.value),
                        inputProps: {
                          minLength: 2,
                          maxLength: 100,
                          autoCapitalize: 'words',
                          autoCorrect: 'off',
                          spellCheck: false,
                          enterKeyHint: 'next',
                        },
                      })}
                      {renderField('idNumber', 'Matric number', {
                        ph: 'GSU/20/ENV/0142',
                        val: idNumber,
                        ac: 'off',
                        err: Boolean(fieldErrors.idNumber),
                        onChange: (e) => {
                          setDuplicateIdError('');
                          setIdNumber(entryIdentifier(e.target.value, true));
                        },
                        onBlur: (e) => setIdNumber(entryIdentifier(e.target.value, true, true)),
                        inputProps: {
                          minLength: 3,
                          maxLength: 120,
                          autoCapitalize: 'characters',
                          autoCorrect: 'off',
                          spellCheck: false,
                          inputMode: 'text',
                          enterKeyHint: 'next',
                        },
                      })}
                      <div className="f" style={{ paddingTop: 6, paddingBottom: 6 }}>
                        <label htmlFor="department-picker">Department</label>
                        <DepartmentPicker
                          variant="inset"
                          id="department-picker"
                          departments={departments}
                          solid
                          value={department}
                          onChange={(v) => setDepartment(v)}
                          customOptionLabel="Other (Type your department)"
                          customPlaceholder="Enter your department name (e.g. Environmental Management)"
                        />
                      </div>
                    </div>
                    <div className="sect" style={{ paddingLeft: 14 }}>Level</div>
                    <div id="student-level-group" tabIndex={-1} className="strip" style={{ paddingLeft: 0, paddingRight: 0 }}>
                      {LEVEL_CHOICES.map((choice) => (
                        <button
                          key={choice.value}
                          type="button"
                          className="chip hit-44"
                          aria-pressed={level === choice.value}
                          onClick={() => { haptic('selection'); setLevel(choice.value); setFieldErrors((p) => ({ ...p, level: undefined })); }}
                        >
                          {choice.label}
                        </button>
                      ))}
                    </div>
                    {accountType === 'student' && (
                      <div style={{ marginTop: 12 }}>
                        {renderField('inviteCode', 'Invite code (optional)', {
                          ph: '8 characters, e.g. K7M2PQ9X',
                          val: inviteCode,
                          ac: 'off',
                          err: Boolean(fieldErrors.inviteCode),
                          onChange: (e) => {
                            setInviteCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8));
                            setFieldErrors((p) => ({ ...p, inviteCode: undefined }));
                            setError((current) =>
                              current === INVITE_CODE_FORMAT_MESSAGE || current === INVITE_CODE_INVALID_MESSAGE
                                ? null
                                : current,
                            );
                          },
                          inputProps: {
                            minLength: 8,
                            maxLength: 8,
                            autoCapitalize: 'characters',
                            autoCorrect: 'off',
                            spellCheck: false,
                            inputMode: 'text',
                            enterKeyHint: 'next',
                          },
                        })}
                      </div>
                    )}
                    <div id="su-err">{errorLine}</div>
                  </div>
                )}

                {step === 2 && (
                  <div className="pad">
                    <div className={`inset ${shake ? 'shake' : ''}`} onAnimationEnd={() => setShake(false)}>
                      {renderField('email', 'Recovery email', {
                        type: 'email',
                        ph: 'you@gmail.com',
                        val: email,
                        ac: 'email',
                        err: Boolean(fieldErrors.email),
                        onChange: (e) => setEmail(e.target.value),
                        inputProps: {
                          maxLength: 120,
                          autoCapitalize: 'none',
                          autoCorrect: 'off',
                          spellCheck: false,
                          inputMode: 'email',
                          enterKeyHint: 'next',
                        },
                      })}
                      {renderField('password', 'Password', {
                        type: showPassword ? 'text' : 'password',
                        ph: 'At least 8 characters',
                        val: password,
                        ac: 'new-password',
                        eye: true,
                        shown: showPassword,
                        err: Boolean(fieldErrors.password),
                        onEye: () => setShowPassword((prev) => !prev),
                        onChange: (e) => setPassword(e.target.value),
                        inputProps: {
                          minLength: minPasswordLength,
                          autoCapitalize: 'none',
                          autoCorrect: 'off',
                          spellCheck: false,
                          enterKeyHint: 'next',
                        },
                      })}
                    </div>
                    <div className="bars4" id="bars" aria-hidden="true">
                      {[0, 1, 2, 3].map((i) => (
                        <i
                          key={i}
                          className={i < strengthScore ? 'on' : ''}
                          style={{ background: i < strengthScore ? strengthColor : undefined }}
                        />
                      ))}
                    </div>
                    <div className="l2 t-foot" id="strength" style={{ padding: '6px 6px 0' }} aria-live="polite">
                      {strengthText}
                    </div>
                    <div className="grp flush" style={{ marginTop: 18 }}>
                      <div className="f" style={{ margin: '0 0 12px' }} id="f-dob" role="group" aria-labelledby="dob-label">
                        <label id="dob-label" htmlFor="dobDay" className="t-sub" style={{ display: 'block', marginBottom: 6 }}>Date of birth</label>
                        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                          <input id="dobDay" aria-label="Day of birth" inputMode="numeric" placeholder="DD" maxLength={2} autoComplete="bday-day"
                            value={dobDay} aria-invalid={Boolean(fieldErrors.dob)}
                            onChange={(e) => { setDobDay(e.target.value.replace(/\D/g, '')); clearErrors(); }}
                            style={{ flex: '0 0 56px', width: 56 }} />
                          <input id="dobMonth" aria-label="Month of birth" inputMode="numeric" placeholder="MM" maxLength={2} autoComplete="bday-month"
                            value={dobMonth} aria-invalid={Boolean(fieldErrors.dob)}
                            onChange={(e) => { setDobMonth(e.target.value.replace(/\D/g, '')); clearErrors(); }}
                            style={{ flex: '0 0 56px', width: 56 }} />
                          <input id="dobYear" aria-label="Year of birth" inputMode="numeric" placeholder="YYYY" maxLength={4} autoComplete="bday-year"
                            value={dobYear} aria-invalid={Boolean(fieldErrors.dob)}
                            onChange={(e) => { setDobYear(e.target.value.replace(/\D/g, '')); clearErrors(); }}
                            style={{ flex: '0 0 84px', width: 84 }} />
                        </div>
                      </div>
                      <button
                        ref={termsConsentRef}
                        type="button"
                        role="checkbox"
                        aria-checked={termsAccepted}
                        className="row hit-44"
                        style={{ alignItems: 'flex-start', textAlign: 'left' }}
                        onClick={() => { haptic('light'); setTermsAccepted((v) => !v); clearErrors(); }}
                      >
                        <span
                          className="rcheck"
                          style={termsAccepted
                            ? { width: 24, height: 24, borderRadius: '50%', flex: 'none', display: 'grid', placeItems: 'center', marginTop: 1, background: 'var(--tint2)', color: '#fff' }
                            : { width: 24, height: 24, borderRadius: '50%', flex: 'none', display: 'grid', placeItems: 'center', marginTop: 1, boxShadow: 'inset 0 0 0 1.8px var(--label3)' }}
                        >
                          {termsAccepted && <Check size={14} strokeWidth={3.4} aria-hidden="true" />}
                        </span>
                        <span className="t-sub" style={{ flex: 1 }}>
                          I accept the Terms and the Privacy Policy.
                        </span>
                      </button>
                    </div>
                    <div id="su-err">{errorLine}</div>
                  </div>
                )}

                {step === 3 && (
                  <div className="pad">
                    <p className="t-body l2" style={{ margin: '-4px 2px 14px' }}>
                      A reviewer approves every new account. Adding proof now makes it faster. You can skip this and add it later.
                    </p>
                    <div className="grp flush">
                      {PROOF_ROWS.map((row) => {
                        const Icon = row.icon;
                        const selected = proof === row.key;
                        return (
                          <button
                            key={row.key}
                            type="button"
                            className="row hit-44"
                            aria-pressed={selected}
                            onClick={() => {
                              haptic('selection');
                              setProof(row.key);
                              if (row.key !== 'vouch') document.getElementById('proof-file')?.click();
                            }}
                          >
                            <span className="itile" style={{ background: row.color }}>
                              <Icon size={18} aria-hidden="true" />
                            </span>
                            <span className="grow">
                              <b className="t-head" style={{ display: 'block' }}>{row.title}</b>
                              <span className="l2 t-foot" style={{ display: 'block' }}>{row.sub}</span>
                            </span>
                            <span
                              className="rcheck"
                              style={selected
                                ? { width: 24, height: 24, borderRadius: '50%', display: 'grid', placeItems: 'center', background: 'var(--tint2)', color: '#fff', flex: 'none' }
                                : { width: 24, height: 24, borderRadius: '50%', display: 'grid', placeItems: 'center', boxShadow: 'inset 0 0 0 1.8px var(--label3)', flex: 'none' }}
                            >
                              {selected && <Check size={14} strokeWidth={3.4} aria-hidden="true" />}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    <input
                      id="proof-file"
                      type="file"
                      accept="image/*,application/pdf"
                      aria-label="Proof file"
                      style={{ position: 'absolute', width: 1, height: 1, opacity: 0, pointerEvents: 'none' }}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        setIdCardFile(file);
                        void prepareReviewProof(file).then(setIdCardFile).catch(() => setIdCardFile(file));
                      }}
                    />
                    <div className="foot" style={{ padding: '10px 6px' }}>
                      ID documents are scheduled for deletion within 48 hours of review.
                    </div>
                    <div id="su-err">{errorLine}</div>
                  </div>
                )}
              </div>

              <div className="pad signup-cta">
                {step === 3 && (
                  <div className="w-full min-w-0 max-w-full empty:hidden">{challenge.widget}</div>
                )}
                {step === 3 ? (
                  <>
                    <button
                      type="submit"
                      className="btn hit-44 p"
                      style={{ marginTop: 16, height: 54 }}
                      disabled={submitting}
                    >
                      {submitting ? 'Submitting…' : proof ? 'Submit for review' : 'Submit without proof'}
                    </button>
                    <button
                      type="button"
                      className="btn hit-44 g"
                      style={{ marginTop: 10, height: 54 }}
                      disabled={submitting}
                      onClick={() => void submitSignup(true)}
                    >
                      Skip for now
                    </button>
                  </>
                ) : (
                  <button type="submit" className="btn hit-44 p" style={{ marginTop: 16, height: 54 }}>
                    {step === 1 ? 'Continue' : 'Create account'}
                  </button>
                )}
              </div>
            </form>
          )}
        </div>
      </div>

      {/* 12: the human check, only reachable while its switch is on. */}
      {humanOpen && (
        <HumanCheck
          onBack={() => setHumanOpen(false)}
          onTrouble={() => {
            setHumanOpen(false);
            window.location.href = 'mailto:support@gsuconnect.com?subject=Sign-in%20help';
          }}
          onDone={() => {
            setHumanDone(true);
            setHumanOpen(false);
            void submitLogin();
          }}
        />
      )}
      {/* 14: the installed app's biometric door. A browser never draws it. */}
      {facePrompt && (
        <FaceIdCard
          title={bio.title}
          kind={biometricKind()}
          onPassword={() => {
            setFacePrompt(false);
            document.getElementById('password')?.focus();
          }}
        />
      )}
      {/* 13: the session ended on its own. One line, one action, ID kept. */}
      {systemSignedOut && !alertSeen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 px-8"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="sysout-title"
          aria-describedby="sysout-body"
        >
          <div className="w-[252px] overflow-hidden rounded-[26px] bg-surface text-center">
            <div className="px-3 pt-5">
              <h2 id="sysout-title" className="text-[17px] font-bold text-ink">Please sign in again</h2>
              <p id="sysout-body" className="mt-2 text-[13px] leading-snug text-ink">
                For your safety we signed you out of this device. Your drafts are still here.
              </p>
            </div>
            <button
              type="button"
              autoFocus
              onClick={() => setAlertSeen(true)}
              className="b mt-4 min-h-[46px] w-full text-[17px] font-semibold"
              style={{ borderTop: '0.5px solid var(--sep)', color: 'var(--accent)' }}
            >
              Sign in
            </button>
          </div>
        </div>
      )}
    </div>
    </>
  );
};

/**
 * Signed-in gate for existing accounts with no acceptance for the current
 * policy. There was no reusable consent screen, so this copies the signup
 * consent rows, copy and button styles exactly without changing CSS.
 */
export const PolicyReacceptanceScreen: React.FC<{
  userId: string;
  onAccepted: () => void;
  onSignOut?: () => void;
}> = ({ userId, onAccepted, onSignOut }) => {
  useDisplayPrefs();
  const [policyVersion, setPolicyVersion] = useState(SIGNUP_POLICY_FALLBACK_VERSION);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /* p.535's change summary for the version being offered. null = nothing stored for it, in which
     case the screen keeps the Book's own two cards rather than showing an empty gate. */
  const [summary, setSummary] = useState<{ lead?: string; changes: PolicyChange[] } | null>(null);
  const [declined, setDeclined] = useState(false);
  const submittingRef = useRef(false);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
    document.title = 'Terms and Privacy Policy — GSU Connect';
    return () => {
      document.title = 'GSU Connect';
    };
  }, []);

  useEffect(() => {
    let active = true;
    void supabase
      .from('app_settings')
      .select('value')
      .eq('key', 'policy_version')
      .maybeSingle()
      .then(({ data }) => {
        const value = (data as { value?: unknown } | null)?.value;
        if (!active || typeof value !== 'string' || !value.trim()) return;
        setPolicyVersion(value.trim());
        /* p.535 asks the screen to say what changed. The rows live in app_settings under
           `policy_change_summary`, keyed by version; with no row the Book's own two cards stay on
           screen, so the gate is never blank. A read failure is not an error state — accepting the
           version is still possible. */
        void fetchPolicySummary(value.trim()).then((found) => {
          if (active && found) setSummary({ lead: found.lead, changes: found.changes });
        });
      });
    return () => {
      active = false;
    };
  }, []);

  /* p.535 replaced the two checkboxes with one "I accept". The version still has to be the current
     one — the RPC refuses anything else — and the two statements the checkboxes used to carry are
     now printed on the screen as the words the button agrees to, so nothing is accepted silently.
     Sign-up (the Book's row 42 path) still ticks both boxes before it can submit; only this
     returning-user gate moved to the single button, because that is what p.535 draws. */
  const handleSubmit = async () => {
    if (submittingRef.current) return;
    setError(null);
    if (!policyVersion.trim()) {
      setError('Unable to load the current policy. Please refresh and try again.');
      return;
    }
    submittingRef.current = true;
    setSubmitting(true);
    try {
      await acceptCurrentPolicy(userId, policyVersion);
      onAccepted();
    } catch (err) {
      const raw = err instanceof Error ? err.message : '';
      setError(
        /policy/i.test(raw)
          ? 'Unable to load the current policy. Please refresh and try again.'
          : formatAuthError(err),
      );
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  if (declined) {
    /* "Not now" is a real answer, and the answer has consequences. Stated plainly, with the two
       things the person can still do: sign out (their account and data are not deleted by this
       decision) or come back and accept. Nothing here reaches the app's surfaces — that is the
       gate's whole job — and the download path stays inside Settings once they are back in. */
    return (
      <div style={{ ...suScreenLike, padding: '0 24px', justifyContent: 'center', gap: 10 }}>
        <h1 style={{ ...suTitleLike(26), textAlign: 'center' }}>You have not accepted the terms</h1>
        <p style={{ fontFamily: 'var(--font-display)', fontSize: 16, lineHeight: '22px', color: 'var(--ink-2)', textAlign: 'center', margin: '0 0 6px' }}>
          GSU Connect stays locked until you do. Your account, your posts and your data are not
          deleted by this — they are kept, and you can export them from Settings once you are back in.
        </p>
        <button
          type="button"
          className="hit-44"
          style={suBtnLike('primary')}
          onClick={() => setDeclined(false)}
        >
          Go back and read them
        </button>
        <button
          type="button"
          className="hit-44"
          style={{ ...suBtnLike('plain'), color: 'var(--red)' }}
          onClick={() => onSignOut?.()}
        >
          Sign out
        </button>
      </div>
    );
  }

  return (
    <TermsNewScreen
      changes={summary?.changes}
      lead={summary?.lead}
      versionLabel={`Version ${policyVersion}`}
      busy={submitting}
      error={error ?? undefined}
      confirmations={[
        'You confirm you are a current or former GSU student, graduate or staff member.',
        'Accepting records your agreement to the Terms and the Privacy Policy at this version.',
      ]}
      onAccept={() => void handleSubmit()}
      onDecline={onSignOut ? () => setDeclined(true) : undefined}
    />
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
                      className="grid h-11 w-11 place-items-center rounded-full text-ink-3 hover:text-ink cursor-pointer"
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
                      met ? 'bg-brand-fill text-on-brand' : 'bg-fill text-transparent shadow-[inset_0_0_0_1px_var(--gx-hairline)]'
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
