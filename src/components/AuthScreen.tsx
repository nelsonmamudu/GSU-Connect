import {useTurnstile} from './Turnstile';
import {ClientCooldownError, formatAuthError} from '../utils/entryErrors';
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
import { errorTextClass } from './ui/styles';
import React, { useEffect, useRef, useState } from 'react';
import {
  BadgeCheck,
  Briefcase,
  Check,
  ChevronLeft,
  Eye,
  EyeOff,
  FileText,
  GraduationCap,
  KeyRound,
  Lock,
  Mail,
  MessageSquare,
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
import { SUPPORT_MAILTO } from '../lib/constants';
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

// Mixed login/reset fields also accept email. Keep ambiguous text verbatim until blur.
function entryIdentifier(value: string, idOnly = false, finished = false) {
  return idOnly || (!value.includes('@') && (value.includes('/') || finished))
    ? value.toUpperCase() : value;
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
 * The sign-up stepper.
 *
 * Completed steps get a tick, the current step gets a ring, and the connector
 * between them fills as you advance — so the three-step shape is legible before
 * you read a word of the labels.
 */
function StepProgress({ step }: { step: SignupStep }) {
  const total = SIGNUP_STEPS.length;
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-[12px] font-extrabold uppercase tracking-[0.12em] text-ink-muted">
          Step {step} of {total}
        </p>
        <p className="text-[12px] font-bold uppercase tracking-[0.06em] text-brand">
          {SIGNUP_STEPS.find((s) => s.value === step)?.label}
        </p>
      </div>

      <ol className="mt-2.5 flex items-center gap-2" aria-hidden="true">
        {SIGNUP_STEPS.map((s, i) => {
          const done = s.value < step;
          const current = s.value === step;
          return (
            <li key={s.value} className="flex min-w-0 flex-1 items-center gap-2">
              <span
                className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-[12px] font-extrabold transition-colors ${
                  done
                    ? 'bg-brand text-on-brand'
                    : current
                      ? 'border-2 border-brand bg-brand-subtle text-brand'
                      : 'border border-line-strong bg-surface text-ink-muted'
                }`}
              >
                {done ? <Check className="h-3 w-3" strokeWidth={3} /> : s.value}
              </span>
              {i < total - 1 && (
                <span
                  className={`h-[3px] min-w-0 flex-1 rounded-full transition-colors duration-300 ${
                    done ? 'bg-brand' : 'bg-line'
                  }`}
                />
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** The product, shown before anyone is asked for a password. */
function WelcomeStack() {
  return (
    <div
      aria-hidden="true"
      className="relative mx-auto mb-5 h-[286px] w-full max-w-[352px] select-none sm:h-[300px] lg:mb-0 lg:h-[430px] lg:max-w-[440px] lg:scale-[1.16]"
    >
      <div className="auth-float-a absolute left-0 top-0 w-[82%] -rotate-3">
        <div className="auth-stack-card p-3.5">
          <p className="flex items-center gap-1.5 text-[12px] font-semibold text-brand">
            <BadgeCheck className="h-3.5 w-3.5" /> Verified notice
          </p>
          <p className="mt-1.5 font-display text-[15.5px] font-bold leading-snug text-ink">
            Exam timetable is out
          </p>
          <p className="text-[12px] text-ink-muted">Faculty of Science</p>
        </div>
      </div>

      <div className="auth-float-b absolute right-0 top-[100px] w-[88%] rotate-2 lg:top-[136px]">
        <div className="auth-stack-card p-3.5">
          <p className="flex items-center gap-1.5 text-[12px] font-semibold text-ink-soft">
            <MessageSquare className="h-3.5 w-3.5 text-brand" /> Class group
          </p>
          <div className="mt-2 space-y-1.5">
            <p className="w-fit max-w-[92%] rounded-2xl rounded-tl-md bg-sunken/70 px-3 py-1.5 text-[12.5px] leading-snug text-ink-body">
              Anyone have the past questions?
            </p>
            <p className="ml-auto w-fit max-w-[92%] rounded-2xl rounded-br-md bg-brand px-3 py-1.5 text-[12.5px] leading-snug text-on-brand">
              Just posted them
            </p>
          </div>
        </div>
      </div>

      <div className="auth-float-c absolute bottom-[8px] left-[3%] w-[70%] rotate-1 lg:bottom-[30px]">
        <div className="auth-stack-card flex items-center gap-3 p-3">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-subtle/80 text-brand ring-1 ring-brand/15">
            <FileText className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-[13px] font-semibold text-ink">Materials</p>
            <p className="text-[12px] text-ink-muted">PDF · Repository</p>
          </div>
        </div>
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
  const [mode, setMode] = useState<AuthMode>(() =>
    new URLSearchParams(location.search).has('invite') ? 'signup' : 'welcome',
  );
  const [step, setStep] = useState<SignupStep>(1);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator === 'undefined' ? true : navigator.onLine,
  );
  // Focus targets, one per screen: a mode switch moves focus here instead of
  // leaving it on a button that has just unmounted.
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

  // The wallpaper drifts only on Sign in. Cleanup is deliberately
  // unconditional so welcome, recovery, status, and sign-up stay static.
  useEffect(() => {
    const root = document.documentElement;
    if (mode === 'login') {
      root.dataset.wpMotion = 'on';
    } else {
      delete root.dataset.wpMotion;
    }

    return () => {
      delete root.dataset.wpMotion;
    };
  }, [mode]);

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
    } else if (notice) {
      setMode('login');
      setSignupNotice(notice);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Focus follows the screen, once per change: the incoming heading is the
  // predictable landing point for a keyboard, switch or screen-reader user.
  useEffect(() => {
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
  }, [mode]);

  // Moving between steps is a new step, not a new screen: the incoming step
  // heading takes focus so the change is announced with its new copy.
  useEffect(() => {
    if (mode === 'signup' && !signupComplete) signupHeadingRef.current?.focus({ preventScroll: true });
  }, [mode, step, signupComplete]);

  useEffect(() => {
    if (signupComplete) signupCompleteRef.current?.focus({ preventScroll: true });
  }, [signupComplete]);

  // A duplicate can be discovered only after submitting step 3. Wait until
  // React has mounted step 1 again, then put the person directly on the invalid
  // ID field rather than leaving focus on a button that disappeared.
  useEffect(() => {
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
  useEffect(() => {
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
  const [resendSeconds, setResendSeconds] = useState(60);
  const [resending, setResending] = useState(false);
  // The confirmation replaces the form, so it takes focus and announces itself
  // instead of leaving the person on a button that no longer exists.
  useEffect(() => {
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
      if (mode === 'login') return 'Enter your Matric Number, Staff ID or email.';
      if (mode === 'forgot') {
        return 'Enter your Matric Number, Staff ID or email.';
      }
      return accountType === 'staff' ? 'Enter your Staff ID.' : 'Enter your Matric Number.';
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
        ? 'Enter your Matric Number, Staff ID or email.'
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

  const switchMode = (next: AuthMode) => {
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
    switchMode(destination.mode);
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
          title: 'Tell us who you are',
          line: isStaff
            ? 'Your name, staff ID, and department or office. An administrator reviews every staff account.'
            : 'Your name, matric number, department and level. A reviewer in your department checks every account.',
        }
      : step === 2
        ? {
            title: 'Secure your account',
            line: isStaff
              ? 'You’ll sign in with your staff ID. We’ll use your email for password resets.'
              : 'You’ll sign in with your matric number. We’ll use your email for password resets.',
          }
        : { title: 'Add your proof', line: 'This is the last step, and you can skip it. A reviewer needs it to approve you, and you can add it later from your status screen.' };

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

  const renderAccountTypePicker = () => {
    const options = [
      {
        type: 'student' as const,
        label: 'Student',
        hint: 'Current student or graduate',
        Icon: GraduationCap,
      },
      {
        type: 'staff' as const,
        label: 'Lecturer or Staff',
        hint: 'Teaching or non-teaching staff',
        Icon: Briefcase,
      },
    ];
    return (
      <div>
        <span className="sr-only" id="account-type-label">Account type</span>
        <div
          role="group"
          aria-labelledby="account-type-label"
          className="grid grid-cols-2 gap-2"
        >
          {options.map(({ type, label, hint, Icon }) => {
            const selected = accountType === type;
            return (
              <button
                key={type}
                type="button"
                aria-pressed={selected}
                onClick={() => changeAccountType(type)}
                className={`relative flex flex-col items-start gap-1.5 rounded-2xl border p-3 text-left transition-colors cursor-pointer ${
                  selected
                    ? 'border-brand bg-brand-subtle shadow-resting'
                    : 'border-line bg-surface hover:border-line-strong hover:bg-sunken/50'
                }`}
              >
                <span
                  className={`grid h-8 w-8 place-items-center rounded-lg ${
                    selected ? 'bg-brand text-on-brand' : 'bg-sunken text-ink-muted'
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span
                    className={`block text-[13px] font-bold leading-tight ${
                      selected ? 'text-brand' : 'text-ink'
                    }`}
                  >
                    {label}
                  </span>
                  <span className="mt-0.5 block text-[12px] leading-snug text-ink-muted">
                    {hint}
                  </span>
                </span>
                {selected && (
                  <span className="absolute right-2.5 top-2.5 grid h-4 w-4 place-items-center rounded-full bg-brand text-on-brand">
                    <Check className="h-2.5 w-2.5" strokeWidth={3.5} aria-hidden="true" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  const renderProofSection = () => (
    <div className="space-y-5">
      {accountType==='student' && inviteToken && (
        <Alert variant="success" className="!bg-success-bg">
          {inviteDept ? `Class rep invitation: ${inviteDept}. Review is still required.` : 'Unconfirmed invitation. You can register normally.'}
        </Alert>
      )}
      {accountType==='staff' && (
        <StaffPathPicker value={staffPath} onChange={v=>{setStaffPath(v);setIdCardFile(null);scan.current?.abort();setOcrHint('');}}/>
      )}

      <div>
        <p className="text-[12px] font-semibold tracking-[0.12em] text-ink-muted uppercase">
          {accountType === 'student' ? 'Proof of student status' : 'Proof of staff status'}
        </p>
        <ul className="mt-2 flex flex-wrap gap-1.5">
          {(accountType === 'student' ? STUDENT_DOCUMENTS : STAFF_DOCUMENTS).map((label) => (
            <li
              key={label}
              className="rounded-full border border-line/70 bg-surface px-2.5 py-1 text-[12px] font-medium text-ink-body"
            >
              {label}
            </li>
          ))}
        </ul>
      </div>

      {accountType === 'staff' && (staffPath === 'id' || staffPath === 'document') && (
        <p className="text-[12px] leading-relaxed text-ink-muted">
          Optional now — required before admin approval.
        </p>
      )}

      {(accountType==='student' || staffPath==='id' || staffPath==='document') ? (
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
          accept={accountType==='staff' && staffPath==='id' ? proofTypes.filter(t=>t.startsWith('image/')) : proofTypes}
          title={accountType === 'staff' ? staffProof : studentProof}
          note={ocrHint}
        />
      ) : (
        <div className="rounded-2xl border border-line/70 bg-surface p-4 text-left">
          <div className="flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 text-brand shrink-0 mt-0.5" />
            <p className="text-[13px] font-semibold text-ink">Verify after sign-in</p>
          </div>
          <p className="mt-1 pl-6 text-[12.5px] leading-relaxed text-ink-muted">
            {staffPath === 'email'
              ? 'We’ll email a confirmation link to your @gsu.edu.ng inbox after you create your account.'
              : 'After sign-in, ask a verified staff member in your department to confirm your affiliation.'}
          </p>
        </div>
      )}

      <p className="flex items-start gap-2 text-[12px] leading-relaxed text-ink-muted">
        <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        Only you and authorized reviewers can see your proof.
      </p>
    </div>
  );

  const renderDetailsSection = () => (
    <div className="space-y-4">
      {renderAccountTypePicker()}

      <Field label="Full Name" htmlFor="fullName" error={fieldErrors.fullName}>
        <Input
          id="fullName"
          type="text"
          minLength={2}
          maxLength={100}
          value={fullName}
          autoComplete="name"
          onChange={(e) => setFullName(e.target.value)}
          onBlur={() => touchField('fullName')}
          placeholder="e.g. Amina Bello Musa"
        />
      </Field>

      <Field
        label={accountType === 'staff' ? 'Staff ID' : 'Matric Number'}
        htmlFor="idNumber"
        error={fieldErrors.idNumber}
      >
        <Input
          id="idNumber"
          type="text"
          minLength={3}
          maxLength={120}
          value={idNumber}
          autoCapitalize="characters"
          autoComplete="username"
          inputMode="text"
          enterKeyHint="next"
          className="font-mono"
          onChange={(e) => {
            setDuplicateIdError('');
            setError((current) => current === duplicateIdError ? null : current);
            setIdNumber(entryIdentifier(e.target.value, true));
          }}
          onBlur={(e) => {
            setIdNumber(entryIdentifier(e.target.value, true, true));
            touchField('idNumber');
          }}
          placeholder={accountType === 'staff' ? 'e.g. GSU/STF/1042' : 'e.g. UG21/CS/1001'}
        />
      </Field>

      <Field
        label={accountType === 'staff' ? 'Department or Office' : 'Department'}
        htmlFor="department-picker"
        error={fieldErrors.department}
      >
        <DepartmentPicker
          id="department-picker"
          departments={departments}
          solid
          value={department}
          onChange={(v) => { setDepartment(v); touchField('department'); }}
          customOptionLabel={
            accountType === 'staff'
              ? 'Other (Type department or office)'
              : 'Other (Type your department)'
          }
          customPlaceholder={
            accountType === 'staff'
              ? 'e.g. Registry, Bursary, ICT Directorate'
              : 'Enter your department name (e.g. Environmental Management)'
          }
        />
      </Field>

      {accountType === 'student' && (
        <div>
          <fieldset
            id="student-level-group"
            tabIndex={-1}
            aria-invalid={Boolean(fieldErrors.level)}
            aria-describedby={fieldErrors.level ? 'level-error' : undefined}
            className="outline-none"
          >
            <legend className="mb-2 text-[13px] font-semibold text-ink-soft">Level this session</legend>
            <div className="grid grid-cols-3 gap-1.5">
              {[...availableLevels, 'graduate' as const].map(value => {
                const selected = level === value;
                return (
                  <label
                    key={value}
                    className={`relative flex min-h-[52px] cursor-pointer flex-col items-center justify-center rounded-xl border text-[13px] font-bold transition-colors ${
                      selected
                        ? 'border-brand bg-brand text-on-brand shadow-resting'
                        : 'border-line bg-surface text-ink-soft hover:border-line-strong hover:bg-sunken/60'
                    }`}
                  >
                    <input
                      type="radio"
                      name="student-level"
                      value={value}
                      checked={selected}
                      onChange={() => { setLevel(value); touchField('level'); }}
                      className="sr-only"
                    />
                    {value === 'graduate' ? (
                      <>
                        <span className="leading-tight">Graduate</span>
                        <span className={`text-[12px] font-semibold leading-tight ${selected ? 'text-on-brand/80' : 'text-ink-muted'}`}>
                          {graduationLevelLabel()}
                        </span>
                      </>
                    ) : (
                      <span className="tabular-nums">{value}</span>
                    )}
                    {selected && (
                      <Check
                        className="absolute right-1.5 top-1.5 h-3 w-3"
                        strokeWidth={3.5}
                        aria-hidden="true"
                      />
                    )}
                  </label>
                );
              })}
            </div>
          </fieldset>
          {fieldErrors.level && (
            <p id="level-error" className={errorTextClass}>{fieldErrors.level}</p>
          )}
          <p className="mt-1.5 text-[12px] leading-snug text-ink-muted">
            Your actual level{sessionLabel ? ` for ${sessionLabel}` : ''}, not the one on an older document.
          </p>
        </div>
      )}
    </div>
  );

  const renderAccountSection = () => (
    <div className="space-y-4">
      <Field
        label="Recovery email"
        htmlFor="email"
        error={fieldErrors.email}
        hint={
          isStaff
            ? 'Reset links go to this inbox. You sign in with your staff ID.'
            : 'Reset links go to this inbox. You sign in with your matric number.'
        }
      >
        <Input
          id="email"
          type="email"
          maxLength={120}
          value={email}
          autoComplete="email"
          inputMode="email"
          enterKeyHint="next"
          leadingIcon={Mail}
          onChange={(e) => setEmail(e.target.value)}
          onBlur={() => touchField('email')}
          placeholder="you@gmail.com"
        />
      </Field>

      <Field
        label="Phone Number"
        optional
        htmlFor="phone"
        error={fieldErrors.phone}
      >
        <Input
          id="phone"
          type="tel"
          maxLength={20}
          value={phone}
          autoComplete="tel"
          leadingIcon={Phone}
          onChange={(e) => setPhone(e.target.value)}
          onBlur={() => touchField('phone')}
          placeholder="0803 123 4567"
        />
      </Field>

      <Field
        label="Password"
        htmlFor="password"
        error={fieldErrors.password}
        extraDescribedBy="password-strength"
      >
        <Input
          id="password"
          type={showPassword ? 'text' : 'password'}
          minLength={minPasswordLength}
          value={password}
          autoComplete="new-password"
          leadingIcon={Lock}
          onChange={(e) => setPassword(e.target.value)}
          onBlur={() => touchField('password')}
          placeholder="At least 8 characters"
          trailing={
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center text-ink-muted hover:text-ink-soft cursor-pointer"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          }
        />
        <PasswordStrengthMeter value={password} labelId="password-strength" className="mt-2" />
      </Field>

      <Field
        label="Confirm Password"
        htmlFor="confirmPassword"
        error={fieldErrors.confirmPassword}
      >
        <Input
          id="confirmPassword"
          type={showPassword ? 'text' : 'password'}
          minLength={minPasswordLength}
          value={confirmPassword}
          autoComplete="new-password"
          leadingIcon={Lock}
          onChange={(e) => setConfirmPassword(e.target.value)}
          onBlur={() => touchField('confirmPassword')}
          placeholder="Repeat your password"
        />
      </Field>
    </div>
  );

  const header = (
    <header className="flex min-h-14 shrink-0 items-center justify-between gap-3 pt-safe">
      {mode === 'forgot' && forgotSent ? (
        <span aria-hidden="true" />
      ) : mode === 'welcome' ? (
        <div className="flex items-center gap-2.5">
          <span className="grid h-10 w-10 place-items-center rounded-[13px] bg-white/15 text-on-brand shadow-[inset_0_1px_0_rgba(255,255,255,0.3)]">
            <GraduationCap className="h-5 w-5" />
          </span>
          <div>
            <p className="font-display text-[17px] font-extrabold leading-tight tracking-tight text-on-brand">
              GSU Connect
            </p>
            <p className="text-[12px] text-on-brand/75">Gombe State University</p>
          </div>
        </div>
      ) : (
        <>
          <button
            type="button"
            onClick={goBack}
            aria-label={
              signupComplete
                ? 'Back to sign in'
                : mode === 'signup' && step > 1
                  ? 'Back a step'
                  : mode === 'forgot'
                  ? 'Back to sign in'
                  : 'Back to welcome'
            }
            className="lg lg-sm -ml-2 grid h-11 w-11 place-items-center rounded-full text-ink-soft hover:bg-ink/5 focus:outline-none focus-visible:ring-2 focus-visible:ring-focus cursor-pointer"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <span className="text-[12px] font-semibold tracking-[0.1em] text-ink-muted uppercase">
            GSU Connect
          </span>
        </>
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

  const errorAlert = error ? (
    <Alert variant="error" className="!bg-danger-bg shadow-sm">{error}</Alert>
  ) : null;

  return (
    <div
      className={`app-shell relative min-h-[100dvh] overflow-x-clip ${
        mode === 'welcome' ? 'auth-welcome-hero' : 'bg-transparent'
      }`}
    >
      <div
        className={`mx-auto flex w-full flex-col bg-transparent px-5 sm:px-6 ${
          mode === 'welcome'
            ? 'h-[100dvh] max-w-[460px] lg:h-[100dvh] lg:max-w-[1120px] lg:px-10 lg:py-14'
            : 'h-[100dvh] max-w-[460px]'
        }`}
      >
        {header}

        {mode === 'welcome' ? (
          <div
            className="flex min-h-0 flex-1 flex-col overflow-y-auto pt-4 pb-[calc(268px+env(safe-area-inset-bottom,0px))] lg:overflow-visible lg:flex-none lg:pb-0 lg:pt-10"
            style={{
              // The action block is fixed to the bottom on mobile, so the scroll
              // area reserves its full height there; on desktop it is in flow and
              // needs no reservation.
              paddingLeft: 'env(safe-area-inset-left, 0px)',
              paddingRight: 'env(safe-area-inset-right, 0px)',
            }}
          >
            {offlinePill}
            <main className="my-auto shrink-0 lg:my-0 lg:grid lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-14">
              {/* On desktop the product proof sits beside the copy; on mobile it leads. */}
              <div className="lg:order-2">
                <WelcomeStack />
              </div>
              <div className="auth-rise lg:order-1">
                <p className="mb-3 hidden items-center gap-2 text-[12px] font-extrabold uppercase tracking-[0.12em] text-on-brand/80 lg:inline-flex">
                  <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" />
                  Verified campus network
                </p>
                <h1
                  ref={welcomeHeadingRef}
                  tabIndex={-1}
                  className="font-display text-[32px] font-extrabold leading-[1.05] tracking-[-0.035em] text-on-brand outline-none sm:text-[38px] lg:text-[52px]"
                >
                  Your campus,<br /><span className="font-serif font-medium italic tracking-[-0.02em] text-accent-on-brand">all in one place.</span>
                </h1>
                <p className="mt-3 max-w-[30ch] text-[14.5px] leading-relaxed text-on-brand/80 lg:max-w-[36ch] lg:text-[15.5px]">
                  Verified GSU students, graduates and staff — class conversations, trusted notices and study materials in one place.
                </p>

                {/* Proof points: the three things the preview cards above represent. */}
                <ul className="mt-5 hidden flex-wrap gap-x-5 gap-y-2 lg:flex">
                  {[
                    { Icon: BadgeCheck, label: 'Department-verified accounts' },
                    { Icon: Lock, label: 'Private by default' },
                    { Icon: FileText, label: 'Shared study materials' },
                  ].map(({ Icon, label }) => (
                    <li
                      key={label}
                      className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-on-brand/85"
                    >
                      <Icon className="h-3.5 w-3.5 text-accent-on-brand" aria-hidden="true" />
                      {label}
                    </li>
                  ))}
                </ul>
              </div>
            </main>

            <div
              className="fixed inset-x-0 z-20 mx-auto w-full max-w-[460px] lg:static lg:mx-0 lg:mt-10 lg:w-full lg:max-w-[420px] lg:shrink-0"
              style={{
                bottom: 'calc(12px + env(safe-area-inset-bottom, 0px))',
                paddingLeft: 'calc(18px + env(safe-area-inset-left, 0px))',
                paddingRight: 'calc(18px + env(safe-area-inset-right, 0px))',
              }}
            >
              <div className="flex flex-col gap-[10px] lg:flex-row-reverse lg:gap-3">
                <button
                  type="button"
                  onClick={() => switchMode('signup')}
                  className="relative flex h-[54px] w-full items-center justify-center rounded-full border-0 bg-accent px-5 text-[15px] font-extrabold text-on-accent shadow-raised transition-transform active:scale-[0.99] cursor-pointer select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                >
                  Create account
                </button>
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="relative flex h-[54px] w-full items-center justify-center rounded-full border border-on-brand/30 bg-transparent px-5 text-[15px] font-semibold text-on-brand cursor-pointer select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                >
                  Sign in
                </button>
              </div>

              <nav
                aria-label="Policies and support before signup"
                className="mt-1 flex min-h-11 items-center justify-center whitespace-nowrap text-[12px] leading-none text-on-brand/75"
              >
                <a
                  href="#sheet-terms"
                  data-sheet="terms"
                  className="inline-flex min-h-11 items-center px-2 font-semibold text-on-brand underline underline-offset-2"
                >
                  Terms of Use
                </a>
                <span aria-hidden="true">·</span>
                <a
                  href="#sheet-privacy"
                  data-sheet="privacy"
                  className="inline-flex min-h-11 items-center px-2 font-semibold text-on-brand underline underline-offset-2"
                >
                  Privacy Policy
                </a>
                <span aria-hidden="true">·</span>
                <a
                  href={SUPPORT_MAILTO}
                  className="inline-flex min-h-11 items-center px-2 font-semibold text-on-brand underline underline-offset-2"
                >
                  Contact support
                </a>
              </nav>

              <p className="mt-0.5 text-center text-[12px] leading-snug text-on-brand/70">
                Independent and student-built. Not affiliated with or endorsed by Gombe State University.
              </p>
            </div>
          </div>
        ) : signupComplete ? (
          <main
            className="flex flex-1 items-center py-8"
            style={safeAreaX}
          >
            <div
              ref={signupCompleteRef}
              role="status"
              aria-live="polite"
              tabIndex={-1}
              className="auth-rise mx-auto w-full max-w-[370px] text-center outline-none"
            >
              <span className="mx-auto grid h-16 w-16 place-items-center rounded-full border border-success/25 bg-success-bg text-success shadow-sm">
                <BadgeCheck className="h-7 w-7" aria-hidden="true" />
              </span>
              <p className="mt-5 text-[12px] font-semibold tracking-[0.12em] text-brand uppercase">
                Signup complete
              </p>
              <h1 className="mt-2 font-display text-[34px] font-extrabold leading-[1.06] tracking-[-0.035em] text-ink">
                Account created
              </h1>
              <p className="mt-3 text-[14.5px] leading-relaxed text-ink-muted">
                {signupComplete.hasProof
                  ? 'Your proof is attached and your account is ready for review. Sign in to track progress from the status screen.'
                  : 'You created your account without uploaded proof. Sign in to complete verification from your status screen before a reviewer can approve you.'}
              </p>
              <div className="mt-7 space-y-3">
                <Button
                  type="button"
                  variant="glass"
                  size="lg"
                  full
                  onClick={() => {
                    onSignupSessionState?.('idle');
                    switchMode('login');
                  }}
                  className="lg lg-prim min-h-[52px] !rounded-full text-[15px]"
                >
                  Sign in to continue
                </Button>
                <p className="text-[12.5px] leading-relaxed text-ink-muted">
                  Need help?{' '}
                  <a href={SUPPORT_MAILTO} className="font-semibold text-brand underline underline-offset-2">
                    Contact support
                  </a>
                </p>
              </div>
            </div>
          </main>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
            <main
              className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain pb-1 pt-4 [mask-image:linear-gradient(to_bottom,black_calc(100%-18px),transparent_100%)]"
              style={safeAreaX}
            >
              {mode === 'login' && (
                <div className="auth-rise space-y-5">
                  {offlinePill}
                  <div>
                    <h1
                      ref={loginHeadingRef}
                      tabIndex={-1}
                      className="font-display text-[34px] font-extrabold leading-[1.06] tracking-[-0.035em] text-ink outline-none sm:text-[36px]"
                    >
                      Welcome back
                    </h1>
                    <p className="mt-2 max-w-[34ch] text-[14px] leading-relaxed text-ink-muted">
                      Sign in with your matric number, staff ID or email.
                    </p>
                  </div>

                  {signupNotice && (
                    <Alert variant="success" className="!bg-success-bg shadow-sm">
                      {signupNotice}
                    </Alert>
                  )}

                  <div className="space-y-3">
                    <Field label="Matric number, staff ID or email" htmlFor="idNumber" error={fieldErrors.idNumber}>
                      <Input
                        id="idNumber"
                        type="text"
                        minLength={3}
                        maxLength={120}
                        value={idNumber}
                        autoCapitalize="none"
                        autoComplete="username"
                        inputMode="text"
                        enterKeyHint="next"
                        className="font-mono"
                        onChange={(e) => setIdNumber(entryIdentifier(e.target.value, false))}
                        onBlur={(e) => {
                          setIdNumber(entryIdentifier(e.target.value, false, true));
                          touchField('idNumber');
                        }}
                        placeholder="UG21/CS/1001 or you@gmail.com"
                      />
                    </Field>

                    <Field label="Password" htmlFor="password" error={fieldErrors.password}>
                      <Input
                        id="password"
                        type={showPassword ? 'text' : 'password'}
                        required
                        value={password}
                        autoComplete="current-password"
                        leadingIcon={Lock}
                        onChange={(e) => setPassword(e.target.value)}
                        onBlur={() => touchField('password')}
                        placeholder="Enter your password"
                        trailing={
                          <button
                            type="button"
                            onClick={() => setShowPassword((prev) => !prev)}
                            aria-label={showPassword ? 'Hide password' : 'Show password'}
                            className="min-w-11 min-h-11 flex items-center justify-center text-ink-muted hover:text-ink-soft cursor-pointer"
                          >
                            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        }
                      />
                    </Field>

                    <div className="flex min-h-11 items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => switchMode('forgot')}
                        className="inline-flex min-h-[44px] items-center gap-1.5 px-1 text-left text-[13px] font-semibold text-brand hover:underline cursor-pointer"
                      >
                        <KeyRound className="w-3.5 h-3.5 shrink-0" />
                        Forgot your password?
                      </button>
                      <p className="shrink-0 text-right text-[12px] text-ink-muted">Staff? Use your staff ID.</p>
                    </div>
                  </div>
                </div>
              )}

              {mode === 'forgot' && (
                forgotSent ? (
                  <div
                    ref={forgotSentRef}
                    role="status"
                    aria-live="polite"
                    tabIndex={-1}
                    className="auth-rise mx-auto max-w-[360px] text-center outline-none"
                  >
                    <span className="mx-auto grid h-16 w-16 place-items-center rounded-full border border-line bg-surface text-brand shadow-sm">
                      <Mail className="h-7 w-7" aria-hidden="true" />
                    </span>
                    <h1 className="mt-5 font-display text-[34px] font-extrabold leading-[1.06] tracking-[-0.035em] text-ink">
                      Check your inbox
                    </h1>
                    <p className="mt-3 text-[14.5px] leading-relaxed text-ink-muted">
                      If an account exists for what you entered, a reset link is on its way. It expires in 1 hour — check spam if you don’t see it.
                    </p>
                    <p className="mt-5 text-[12.5px] text-ink-muted">
                      Can’t reach that email?{' '}
                      <a href={SUPPORT_MAILTO} className="font-semibold text-brand underline underline-offset-2">
                        Contact support
                      </a>
                    </p>
                  </div>
                ) : (
                  <div className="auth-rise space-y-5">
                    {offlinePill}
                    <div>
                      <h1
                        ref={forgotHeadingRef}
                        tabIndex={-1}
                        className="font-display text-[32px] font-extrabold leading-[1.07] tracking-[-0.035em] text-ink outline-none sm:text-[34px]"
                      >
                        Reset your password
                      </h1>
                      <p className="mt-2 text-[14.5px] leading-relaxed text-ink-muted">
                        Enter your matric number, staff ID or email. We’ll send a link to your recovery email.
                      </p>
                    </div>

                    <Field
                      label="Matric number, staff ID or email"
                      htmlFor="forgotIdentifier"
                      error={fieldErrors.forgotIdentifier}
                    >
                      <Input
                        id="forgotIdentifier"
                        type="text"
                        minLength={3}
                        maxLength={120}
                        value={forgotIdentifier}
                        autoCapitalize="none"
                        autoComplete="username"
                        inputMode="text"
                        enterKeyHint="next"
                        className="font-mono"
                        onChange={(e) => setForgotIdentifier(entryIdentifier(e.target.value))}
                        onBlur={(e) => {
                          setForgotIdentifier(entryIdentifier(e.target.value, false, true));
                          touchField('forgotIdentifier');
                        }}
                        placeholder="UG21/CS/1001 or you@gmail.com"
                      />
                    </Field>
                  </div>
                )
              )}

              {mode === 'signup' && (
                <div className="auth-rise space-y-5">
                  <StepProgress step={step} />
                  <div>
                    <h2
                      ref={signupHeadingRef}
                      tabIndex={-1}
                      className="font-display text-[31px] font-extrabold leading-[1.07] tracking-[-0.035em] text-ink outline-none sm:text-[34px]"
                    >
                      {stepHeading.title}
                    </h2>
                    <p className="mt-2 text-[14.5px] leading-relaxed text-ink-muted">
                      {stepHeading.line}
                    </p>
                  </div>

                  {step === 1 && renderDetailsSection()}
                  {step === 2 && renderAccountSection()}
                  {step === 3 && renderProofSection()}
                </div>
              )}
            </main>

            <div className="sticky bottom-0 z-20 -mx-5 mt-auto space-y-2 bg-transparent px-5 pb-safe-3 pt-5 sm:-mx-6 sm:px-6">
              {errorAlert}

              {mode === 'login' && (
                <>
                  <div className="-mx-1">{challenge.widget}</div>
                  <Button
                    type="submit"
                    variant="glass"
                    size="lg"
                    full
                    loading={submitting}
                    loadingLabel={submitStage === 'checking' ? 'Checking…' : 'Signing in…'}
                    disabled={loginCooldown > 0 || loginLocked}
                    className="lg lg-prim min-h-[52px] !rounded-full text-[15px]"
                  >
                    {loginLocked
                      ? 'Try again later'
                      : loginCooldown > 0
                        ? `Try again in 0:${String(loginCooldown).padStart(2, '0')}`
                        : 'Sign in'}
                  </Button>
                  <p className="pt-0.5 text-center text-[12.5px] text-ink-muted">
                    New to GSU Connect?{' '}
                    <button type="button" onClick={() => switchMode('signup')} className="min-h-[44px] font-semibold text-brand hover:underline cursor-pointer">
                      Create account
                    </button>
                  </p>
                  {footerNote}
                </>
              )}

              {mode === 'forgot' && !forgotSent && (
                <>
                  <div>{challenge.widget}</div>
                  <Button
                    type="submit"
                    variant="glass"
                    size="lg"
                    full
                    loading={submitting}
                    loadingLabel={submitStage === 'checking' ? 'Checking…' : 'Sending…'}
                    className="lg lg-prim min-h-[52px] !rounded-full text-[15px]"
                  >
                    Send reset link
                  </Button>
                  {footerNote}
                </>
              )}

              {mode === 'forgot' && forgotSent && (
                <>
                  <div>{challenge.widget}</div>
                  {isNativeShell() && (
                    <Button
                      type="button"
                      variant="glass"
                      size="lg"
                      full
                      onClick={() => { window.location.href = 'mailto:'; }}
                      className="lg lg-prim min-h-[52px] !rounded-full text-[15px]"
                    >
                      Open email app
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="glass"
                    size="lg"
                    full
                    loading={resending}
                    loadingLabel={submitStage === 'checking' ? 'Checking…' : 'Sending…'}
                    disabled={resendSeconds > 0}
                    onClick={() => void handleResendReset()}
                    className="lg min-h-[52px] !rounded-full text-[15px] text-ink"
                  >
                    {resendSeconds > 0
                      ? `Resend link in 0:${String(resendSeconds).padStart(2, '0')}`
                      : 'Resend link'}
                  </Button>
                  <p className="text-center text-[12.5px] text-ink-muted">
                    <button
                      type="button"
                      onClick={() => switchMode('login')}
                      className="min-h-[44px] font-semibold text-brand hover:underline cursor-pointer"
                    >
                      Back to sign in
                    </button>
                  </p>
                </>
              )}

              {mode === 'signup' && (
                <>
                  {step === 3 && (
                    <>
                      <div className="-mx-1">{challenge.widget}</div>
                      <Button type="submit" variant="glass" size="lg" full loading={submitting} loadingLabel="Creating account…" className="lg lg-prim min-h-[52px] rounded-full text-[15px]">
                        {idCardFile ? 'Create my account' : 'Create account and add proof later'}
                      </Button>
                      <fieldset
                        aria-describedby={consentError ? 'consent-error' : undefined}
                        className="space-y-2 rounded-2xl border border-line/70 bg-surface px-3.5 py-3 text-left"
                      >
                        <legend className="sr-only">Age and policy confirmation</legend>
                        <label className="flex items-start gap-2.5 text-[12.5px] leading-relaxed text-ink-body cursor-pointer">
                          <input
                            ref={ageConsentRef}
                            type="checkbox"
                            className="mt-0.5 h-4 w-4 shrink-0"
                            checked={ageConfirmed}
                            onChange={(e) => {
                              setAgeConfirmed(e.target.checked);
                              if (e.target.checked) setConsentError('');
                            }}
                          />
                          <span>I am 18 or older</span>
                        </label>
                        <label className="flex items-start gap-2.5 text-[12.5px] leading-relaxed text-ink-body cursor-pointer">
                          <input
                            ref={termsConsentRef}
                            type="checkbox"
                            className="mt-0.5 h-4 w-4 shrink-0"
                            checked={termsAccepted}
                            onChange={(e) => {
                              setTermsAccepted(e.target.checked);
                              if (e.target.checked) setConsentError('');
                            }}
                          />
                          <span>
                            I agree to the{' '}
                            <a href="#sheet-terms" data-sheet="terms" className="font-semibold text-brand underline underline-offset-2">
                              Terms of Use
                            </a>{' '}
                            and{' '}
                            <a href="#sheet-privacy" data-sheet="privacy" className="font-semibold text-brand underline underline-offset-2">
                              Privacy Policy
                            </a>
                          </span>
                        </label>
                        {consentError && (
                          <p id="consent-error" className={errorTextClass}>
                            {consentError}
                          </p>
                        )}
                      </fieldset>
                    </>
                  )}
                  {step === 2 && (
                    <Button type="submit" variant="glass" size="lg" full className="lg lg-prim min-h-[52px] rounded-full text-[15px]">
                      Continue
                    </Button>
                  )}
                  {step === 1 && (
                    <>
                      <Button
                        type="submit"
                        size="lg"
                        full
                        variant="glass"
                        className="lg lg-prim min-h-[52px] rounded-full text-[15px]"
                      >
                        Continue
                      </Button>
                      <p className="text-center text-[12.5px] text-ink-muted">
                        Already have an account?{' '}
                        <button type="button" onClick={() => switchMode('login')} className="min-h-[44px] font-semibold text-brand hover:underline cursor-pointer">
                          Sign in
                        </button>
                      </p>
                    </>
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
        className="mx-auto flex min-h-[100dvh] w-full max-w-[460px] flex-col bg-transparent px-5 pt-safe sm:px-6"
      >
        <main
          className="flex flex-1 flex-col justify-center py-8"
          style={{
            paddingLeft: 'env(safe-area-inset-left, 0px)',
            paddingRight: 'env(safe-area-inset-right, 0px)',
          }}
        >
          <div className="auth-rise space-y-5">
            <div>
              <h1
                ref={headingRef}
                tabIndex={-1}
                className="font-display text-[34px] font-extrabold leading-[1.06] tracking-[-0.035em] text-ink outline-none"
              >
                Set a new password
              </h1>
              <p className="mt-2 text-[14.5px] leading-relaxed text-ink-muted">
                Choose something only you would know.
              </p>
            </div>

            <Field
              label="New Password"
              htmlFor="newPassword"
              error={fieldErrors.password}
              extraDescribedBy="new-password-strength new-password-rules"
            >
              <Input
                id="newPassword"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={minPasswordLength}
                value={password}
                autoComplete="new-password"
                onChange={(e) => setPassword(e.target.value)}
                onBlur={() => touch('password')}
                placeholder="Minimum 8 characters"
                leadingIcon={Lock}
                trailing={
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="min-w-11 min-h-11 flex items-center justify-center text-ink-muted hover:text-ink-soft cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                }
              />
              <PasswordStrengthMeter value={password} labelId="new-password-strength" showWhenEmpty className="mt-2" />
            </Field>

            <ul
              id="new-password-rules"
              aria-label="Password requirements"
              className="grid grid-cols-1 gap-2 rounded-2xl border border-line bg-surface p-3.5 shadow-sm sm:grid-cols-2"
            >
              {ruleItems.map(([label, met]) => (
                <li
                  key={label}
                  data-rule-met={met ? 'true' : 'false'}
                  className={`flex items-center gap-2 text-[12.5px] ${met ? 'text-brand' : 'text-ink-muted'}`}
                >
                  <span
                    aria-hidden="true"
                    className={`grid h-4 w-4 place-items-center rounded-full border text-[12px] font-bold ${
                      met ? 'border-brand bg-brand text-on-brand' : 'border-line bg-sunken'
                    }`}
                  >
                    {met ? '✓' : ''}
                  </span>
                  {label}
                </li>
              ))}
            </ul>
            <p className="-mt-3 text-[12px] leading-relaxed text-ink-muted">
              We also block passwords that match your ID, phone, email or name.
            </p>

            <Field
              label="Confirm New Password"
              htmlFor="confirmPassword"
              error={fieldErrors.confirmPassword}
            >
              <Input
                id="confirmPassword"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={minPasswordLength}
                value={confirmPassword}
                autoComplete="new-password"
                onChange={(e) => setConfirmPassword(e.target.value)}
                onBlur={() => touch('confirmPassword')}
                placeholder="Repeat your new password"
                leadingIcon={Lock}
              />
            </Field>
          </div>
        </main>

        <div className="sticky bottom-0 z-20 -mx-5 mt-auto space-y-2 bg-transparent px-5 pb-safe-3 pt-5 sm:-mx-6 sm:px-6">
          {error && (
            <Alert variant="error" className="!bg-danger-bg shadow-sm">{error}</Alert>
          )}
          <Button
            type="submit"
            variant="glass"
            size="lg"
            full
            loading={submitting}
            loadingLabel="Updating…"
            className="lg lg-prim min-h-[52px] !rounded-full text-[15px]"
          >
            Update Password
          </Button>
        </div>
      </form>
    </div>
  );
};