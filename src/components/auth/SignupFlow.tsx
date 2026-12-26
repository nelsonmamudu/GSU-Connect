import React, { useState } from 'react';
import {
  Check,
  ChevronRight,
  Eye,
  Info,
  EyeOff,
  Building2,
  GraduationCap,
  BookOpen,
  Sparkles,
  Lock,
  Mail,
  ShieldCheck,
  UserRound,
} from 'lucide-react';
import { DsChevronLeft } from '../system/icons';

/**
 * The few shapes Chapter 02 needs that the shared set does not carry. They live
 * here rather than in `system/icons` because they belong to this flow alone and
 * this module is behind its own lazy chunk, so they cost nothing on first load.
 */
const shape = (d: string, extra?: React.ReactNode) => {
  const Shape = ({ size = 18, className, style }: { size?: number; className?: string; style?: React.CSSProperties }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={className} style={style} aria-hidden="true">
      <path d={d} />
      {extra}
    </svg>
  );
  return Shape;
};
const DsBoard = shape('M3 4h18v11H3zM12 15v4M8.5 21l3.5-2 3.5 2');
const DsBuilding = shape('M4 20V6l8-3 8 3v14M4 20h16M8.5 20v-4M12 20v-4M15.5 20v-4M8.5 12h.01M12 12h.01M15.5 12h.01');
const DsSparkle = shape('M12 3.5 13.7 9l5.5 1.7-5.5 1.7L12 18l-1.7-5.6L4.8 10.7 10.3 9 12 3.5ZM18.5 16.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2Z');
const DsIdCard = shape('M3 5h18v14H3zM9 9.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4ZM6 16.5c.7-1.4 1.7-2 3-2s2.3.6 3 2M14.5 10.5H18M14.5 14H18');
const DsBook = shape('M4 5.5A2.5 2.5 0 0 1 6.5 3H19v15H6.5A2.5 2.5 0 0 0 4 20.5zM6.5 18H19v3H6.5');
const DsEnvelope = shape('M3 5.5h18v13H3zM4 8l8 5.5L20 8');
const DsClock = shape('M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17ZM12 7.5V12l3 1.8');
const DsPerson = shape('M12 5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7ZM5 20c.9-3.4 3.6-5 7-5s6.1 1.6 7 5');
const DsDoc = shape('M6 3.5h7l5 5v12H6zM13 3.5v5h5M9 13h6M9 16.5h4');
const DsArrowIn = shape('M14 4.5H6.5A1.5 1.5 0 0 0 5 6v12a1.5 1.5 0 0 0 1.5 1.5H14M12.5 12H21M17.5 8.5 21 12l-3.5 3.5');
const DsKey = shape('M8 12a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Zm2.5 3.5 8-8M16 4.5 19.5 8M13.5 7 16 9.5');
const DsLock = shape('M4.5 10.5h15v10h-15zM8 10.5V8a4 4 0 0 1 8 0v2.5');
const DsShieldTick = shape('M12 3.5 19 6v6.2c0 4-2.8 6.9-7 8.3-4.2-1.4-7-4.3-7-8.3V6zM9 12l2.2 2.2L15.5 10');
const DsCheck = shape('m4.5 12.5 5 5 10-10');
const DsGraduation = shape('M2 9l10-4 10 4-10 4zM6 11v4.5c0 1.7 2.7 3 6 3s6-1.3 6-3V11');
import { STUDENT_LEVELS } from '../../types';

/**
 * Chapter 02 · design 15–56 — the sign-up and account-gate screens.
 *
 * One screen per design page, each addressable (`?signup=<state>`), which is how
 * the design comparison is captured. The controls are real: the matric, invite
 * and code checks are the functions below, the password rules are the same three
 * the auth screen enforces, and the age branch decides between the under-18
 * defaults and the under-16 guardian block.
 */
export const SIGNUP_STATES = [
  'faceid-offer', 'faceid-why', 'locked', 'forgot', 'reset-sent', 'new-password',
  'role', 'role-lecturer', 'role-staff', 'role-applicant', 'role-graduate',
  'matric', 'matric-wrong', 'matric-taken',
  'details', 'photo', 'departments', 'levels', 'handle',
  'recovery', 'code', 'code-wrong', 'code-expired',
  'password', 'age',
  'proof', 'proof-camera', 'proof-review', 'vouch', 'under18', 'invite', 'invite-errors',
  'pending', 'not-approved', 'more-info', 'edit-while-waiting', 'approved',
  'under16', 'vouch-waiting', 'vouch-no', 'staff-email', 'staff-email-expired',
] as const;

export type SignupState = (typeof SIGNUP_STATES)[number];

export interface SignupRecord {
  role: 'student' | 'lecturer' | 'staff' | 'applicant' | 'graduate';
  matric: string;
  fullName: string;
  department: string;
  level: string;
  handle: string;
  recoveryEmail: string;
  password: string;
  birthday: string;
  invite: string;
  proof: 'none' | 'camera' | 'review';
  confirm: string;
}

const FILL = 'var(--fill-2)';
const LINE = 'var(--line)';
const L2 = 'var(--ink-2)';
const ACC = 'var(--brand-ink)';

/** A GSU matric number: four digits, two or three letters, three digits. */
export function matricProblem(value: string): 'empty' | 'shape' | null {
  if (!value.trim()) return 'empty';
  return /^\d{4}[A-Z]{2,4}\d{3}$/i.test(value.trim()) ? null : 'shape';
}

export function passwordProblems(value: string): string[] {
  const out: string[] = [];
  if (value.length < 8) out.push('At least 8 characters');
  if (!/[A-Z]/.test(value)) out.push('One capital letter');
  if (!/[0-9]/.test(value)) out.push('One number');
  return out;
}

/** Invite codes are GSU- plus four characters; GSU-0000 is the spent example. */
export function inviteProblem(value: string): 'shape' | 'used' | null {
  const code = value.trim().toUpperCase();
  if (!code) return null;
  if (!/^GSU-[A-Z0-9]{4}$/.test(code)) return 'shape';
  return code === 'GSU-0000' ? 'used' : null;
}

const ROLE_COPY = {
  lecturer: {
    title: 'Lecturer',
    body: 'Teaching staff sign up with a staff number. Your courses and class groups attach to your department office.',
    fields: ['Staff number', 'Department', 'Courses you teach'],
  },
  staff: {
    title: 'Staff or office',
    body: 'Registry, bursary, faculty and departmental offices sign up with an office email, not a matric number.',
    fields: ['Office', 'Work email', 'Who you report to'],
  },
  applicant: {
    title: 'Applicant',
    body: 'Waiting on admission or a change of course. You get notices and the admission list, nothing else until you are approved.',
    fields: ['JAMB or application number', 'Course you applied for'],
  },
  graduate: {
    title: 'Graduate',
    body: 'Already finished. Your transcript, past questions and class groups stay reachable.',
    fields: ['Matric number', 'Year you finished'],
  },
} as const;

const FaceMark: React.FC<{ size?: number }> = ({ size = 40 }) => (
  <svg width={size} height={size} viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" aria-hidden="true">
    <path d="M5 16v-4a7 7 0 0 1 7-7h4" />
    <path d="M32 5h4a7 7 0 0 1 7 7v4" />
    <path d="M43 32v4a7 7 0 0 1-7 7h-4" />
    <path d="M16 43h-4a7 7 0 0 1-7-7v-4" />
    <path d="M17 19v5" />
    <path d="M31 19v5" />
    <path d="M18 33c3.4 2.6 8.6 2.6 12 0" />
  </svg>
);

const Btn: React.FC<{
  children: React.ReactNode;
  onClick?: () => void;
  tone?: 'fill' | 'gray' | 'plain' | 'link';
  disabled?: boolean;
  icon?: React.ReactNode;
  node?: string;
}> = ({ children, onClick, tone = 'fill', disabled, icon, node }) => (
  <button
    type="button"
    data-node={node}
    onClick={onClick}
    disabled={disabled}
    className={`flex h-12 w-full items-center justify-center gap-2 rounded-full text-base font-semibold transition disabled:opacity-40 ${
      tone === 'gray'
        ? 'bg-sunken text-ink'
        : tone === 'plain'
          ? 'bg-transparent font-semibold'
          : tone === 'link'
            ? 'bg-transparent font-semibold text-brand-ink'
            : 'bg-brand text-on-brand'
    }`}
  >
    {icon}
    {children}
  </button>
);

const Field: React.FC<{
  icon?: React.ReactNode;
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  hint?: string;
  error?: string | null;
  placeholder?: string;
  trailing?: React.ReactNode;
}> = ({ icon, label, value, onChange, type = 'text', hint, error, placeholder, trailing }) => (
  <label className="block">
    <span className="text-sm font-semibold" style={{ color: L2 }}>
      {label}
    </span>
    <span
      className="mt-1.5 flex h-12 items-center gap-2 rounded-xl px-4"
      style={{ background: FILL, boxShadow: error ? '0 0 0 1.5px var(--red)' : undefined }}
    >
      <input
        type={type}
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.currentTarget.value)}
        className="min-w-0 flex-1 bg-transparent text-base text-ink outline-none placeholder:text-ink-3"
      />
      {trailing}
    </span>
    {error ? (
      <span className="mt-1 block text-xs font-medium" style={{ color: 'var(--red)' }}>
        {error}
      </span>
    ) : hint ? (
      <span className="mt-1 block text-xs" style={{ color: L2 }}>
        {hint}
      </span>
    ) : null}
  </label>
);

const Row: React.FC<{
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  onClick?: () => void;
  selected?: boolean;
}> = ({ title, subtitle, icon, onClick, selected }) => (
  <button
    type="button"
    onClick={onClick}
    className="flex w-full items-center gap-2 px-1 py-2.5 text-left"
    style={{ borderBottom: `0.5px solid ${LINE}` }}
  >
    {icon ? (
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full" style={{ background: FILL }}>
        {icon}
      </span>
    ) : null}
    <span className="min-w-0 flex-1">
      <span className="block text-base font-semibold text-ink">{title}</span>
      {subtitle ? (
        <span className="block text-xs" style={{ color: L2 }}>
          {subtitle}
        </span>
      ) : null}
    </span>
    {selected ? <Check className="h-5 w-5" style={{ color: ACC }} aria-hidden="true" /> : null}
  </button>
);

/** The bare green chevron the design draws — no circle, no , no glass. */
export const BareBack: React.FC<{ onClick?: () => void }> = ({ onClick }) => (
  <button
    type="button"
    onClick={onClick}
    aria-label="Back"
    className="hit-44 -ml-2 flex h-12 w-12 items-center justify-center"
    style={{ color: ACC }}
  >
    <DsChevronLeft size={26} />
  </button>
);

const Shell: React.FC<{
  children: React.ReactNode;
  onBack?: () => void;
  skip?: () => void;
  step?: number;
  header?: string;
  count?: string;
  progress?: number;
  segments?: number;
  foot?: React.ReactNode;
}> = ({ children, onBack, skip, step, header, count, progress, segments = 6, foot }) => (
  <div className="fixed inset-0 z-[70] overflow-y-auto bg-bg text-ink">
    <div className="mx-auto flex min-h-screen w-full max-w-xl flex-col pb-12">
      <div className="relative flex h-12 items-center justify-between px-4">
        {onBack ? <BareBack onClick={onBack} /> : <span />}
        {header ? (
          <span className="absolute left-1/2 -translate-x-1/2 text-[16px] font-semibold">{header}</span>
        ) : null}
        {count ? (
          <span className="text-sm font-medium" style={{ color: L2 }}>
            {count}
          </span>
        ) : skip ? (
          <button type="button" onClick={skip} className="hit-44 px-2 text-base" style={{ color: L2 }}>
            Skip
          </button>
        ) : null}
      </div>
      {typeof progress === 'number' ? (
        <div className="flex gap-1.5 px-5">
          {Array.from({ length: segments }, (_, k) => k + 1).map((i) => (
            <span
              key={i}
              className="h-1 flex-1 rounded-full"
              style={{ background: i <= progress ? ACC : 'var(--fill-2)' }}
            />
          ))}
        </div>
      ) : null}
      {typeof step === 'number' ? (
        <div className="flex gap-1.5 px-5">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <span
              key={i}
              className="h-1 flex-1 rounded-full"
              style={{ background: i <= step ? ACC : 'var(--fill-2)' }}
            />
          ))}
        </div>
      ) : null}
      <div className="flex-1 px-5 pt-4">{children}</div>
      {foot ? <div className="mt-6 px-5">{foot}</div> : null}
    </div>
  </div>
);

const Head: React.FC<{ title: string; sub?: string }> = ({ title, sub }) => (
  <div className="mb-4">
    <h1 className="text-2xl font-bold ">{title}</h1>
    {sub ? (
      <p className="mt-1.5 text-base leading-snug" style={{ color: L2 }}>
        {sub}
      </p>
    ) : null}
  </div>
);

const Card: React.FC<{ children: React.ReactNode; tone?: 'plain' | 'soft' | 'warn' | 'glass'; className?: string }> = ({
  children,
  tone = 'plain',
  className = '',
}) => (
  <div
    className={`rounded-[18px] p-4 ${className}`}
    style={
      tone === 'soft'
        ? { background: 'var(--brand-soft)' }
        : tone === 'warn'
          ? { background: 'rgba(245,163,0,0.14)' }
          : tone === 'glass'
            ? { background: 'var(--surface)', backdropFilter: 'blur(12px)', boxShadow: `0 0 0 0.5px ${LINE}` }
            : { background: 'var(--surface)', boxShadow: `0 0 0 0.5px ${LINE}` }
    }
  >
    {children}
  </div>
);

interface Props {
  departments: string[];
  state: SignupState;
  onState: (next: SignupState) => void;
  onSubmit?: (record: SignupRecord) => void;
}

export const SignupFlow: React.FC<Props> = ({ departments, state, onState, onSubmit }) => {
  const [record, setRecord] = useState<SignupRecord>({
    role: 'student',
    matric: 'GSU/ST/0457',
    fullName: 'Bursary',
    department: 'Computer Science',
    level: '100',
    handle: 'CSC 301 · CSC 205',
    recoveryEmail: 'bursary@gsu.edu.ng',
    password: 'compa55',
    birthday: '',
    invite: '',
    proof: 'none',
    confirm: 'wrongpass9',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [code, setCode] = useState('');
  const patch = (next: Partial<SignupRecord>) => setRecord((prev) => ({ ...prev, ...next }));
  const go = (next: SignupState) => onState(next);
  const password = passwordProblems(record.password);
  const deptList = departments.length ? departments : ['Computer Science'];

  switch (state) {
    case 'faceid-offer':
      return (
        <Shell
          foot={
            <>
              <Btn onClick={() => go('faceid-why')} icon={<FaceMark size={20} />}>
                Use Face ID
              </Btn>
              <Btn tone="link" onClick={() => go('role')}>
                Not now
              </Btn>
            </>
          }
        >
          <div className="mt-6 flex flex-col items-center text-center">
            <span
              className="grid h-20 w-20 place-items-center rounded-[26px]"
              style={{ background: 'linear-gradient(150deg,#17c98a,#00613f)' }}
            >
              <FaceMark size={44} />
            </span>
            <h1 className="mt-6 max-w-[300px] text-[30px] font-bold leading-tight">Lock GSU Connect with Face ID</h1>
            <p className="mt-3 max-w-xs text-[15px] leading-snug" style={{ color: L2 }}>
              You’ll stay signed in. Face ID simply keeps your chats and anonymous posts private if someone borrows
              your phone.
            </p>
          </div>
          <div className="mt-6 rounded-[18px] p-4" style={{ background: FILL }}>
            {[
              [DsLock, 'Asks only after you leave the app for a while'],
              [DsKey, 'Also guards password changes and account deletion'],
              [DsShieldTick, 'Your face never leaves your phone'],
            ].map(([Icon, text]) => {
              const I = Icon as React.ComponentType<{ size?: number; className?: string; style?: React.CSSProperties }>;
              return (
                <div key={text as string} className="flex items-start gap-3 py-2">
                  <I size={18} className="mt-0.5 shrink-0" style={{ color: ACC }} />
                  <p className="text-[17px] font-normal leading-snug text-ink">{text as string}</p>
                </div>
              );
            })}
          </div>
        </Shell>
      );

    case 'faceid-why':
      return (
        <Shell
          onBack={() => go('faceid-offer')}
          foot={
            <>
              <Btn onClick={() => go('locked')} icon={<FaceMark size={20} />}>
                Turn on Face ID
              </Btn>
              <Btn tone="link" onClick={() => go('role')}>
                Not now
              </Btn>
            </>
          }
        >
          <h1 className="text-[30px] font-bold leading-tight">Why Face ID?</h1>
          <p className="mt-2 text-[14px] leading-snug" style={{ color: L2 }}>
            You only sign in once. After that the app stays open, so Face ID is not for logging in.
          </p>
          <div className="mt-5 space-y-2.5">
            {[
              [DsArrowIn, '1 You sign in once', 'With your matric number and password. The app then stays signed in on this phone.', 'var(--sky)'],
              [FaceMark, '2 Face ID locks the app', 'It is App Lock. If someone borrows your phone, your chats and anonymous posts stay private.', 'var(--brand-fill)'],
              [DsClock, '3 You choose when', 'Right away, after 1 minute, or after 15. Notifications can hide message text while locked.', 'var(--gold)'],
            ].map(([Icon, title, body, colour]) => {
              const I = Icon as React.ComponentType<{ size?: number; className?: string }>;
              return (
                <div key={title as string} className="flex items-start gap-3 rounded-[18px] p-3.5" style={{ background: 'var(--surface)', boxShadow: `0 0 0 0.5px ${LINE}` }}>
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl" style={{ background: colour as string }}>
                    <I size={18} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[15px] font-semibold">{title as string}</p>
                    <p className="mt-1 text-[13px] leading-snug" style={{ color: L2 }}>
                      {body as string}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-4 flex items-start gap-2.5 rounded-[16px] p-3.5" style={{ background: FILL }}>
            <Info className="mt-0.5 h-4 w-4 shrink-0" style={{ color: L2 }} aria-hidden="true" />
            <p className="text-[13px] leading-snug" style={{ color: L2 }}>
              Face ID only appears on the sign-in screen if App Lock is on and your session has ended. Without it,
              you never see it.
            </p>
          </div>
        </Shell>
      );

    case 'locked':
      return (
        <div className="fixed inset-0 z-[70] overflow-y-auto" style={{ background: 'linear-gradient(180deg,#12b981 0%,#0a6b4b 55%,#064034 100%)' }}>
          <div className="mx-auto flex min-h-screen w-full max-w-xl flex-col px-6 pb-10 text-white">
            <div className="mt-32 flex flex-col items-center">
              <span className="grid h-16 w-16 place-items-center rounded-[20px]" style={{ background: 'rgba(255,255,255,0.18)' }}>
                <DsLock size={30} className="text-white" />
              </span>
              <h1 className="mt-7 text-[26px] font-bold">GSU Connect is locked</h1>
              <p className="mt-1.5 text-[14px]" style={{ color: 'rgba(255,255,255,0.82)' }}>
                Look at your phone to unlock
              </p>
              <div className="mt-10">
                <FaceMark size={100} />
              </div>
            </div>
            <div className="mt-auto space-y-3">
              <button
                type="button"
                onClick={() => go('role')}
                className="flex h-12 w-full items-center justify-center rounded-full bg-white text-[15px] font-semibold"
                style={{ color: '#064034' }}
              >
                Try Face ID again
              </button>
              <button
                type="button"
                onClick={() => go('forgot')}
                className="h-11 w-full text-[14px] font-medium"
                style={{ color: 'rgba(255,255,255,0.72)' }}
              >
                Use passcode
              </button>
            </div>
          </div>
        </div>
      );

    case 'forgot':
      return (
        <Shell
          onBack={() => go('locked')}
          foot={
            <Btn onClick={() => go('reset-sent')} disabled={!record.matric.trim()}>
              Send reset link
            </Btn>
          }
        >
          <h1 className="text-[30px] font-bold leading-tight">Reset your password</h1>
          <p className="mt-2 text-[15px] leading-snug" style={{ color: L2 }}>
            Enter your matric or staff ID. We’ll email the recovery address you added at sign-up.
          </p>
          <label className="mt-6 block">
            <span className="text-[13px] font-semibold" style={{ color: L2 }}>
              Matric / Staff ID
            </span>
            <span
              className="mt-1.5 flex h-12 items-center gap-2.5 rounded-[14px] bg-surface px-3.5"
              style={{ boxShadow: `0 0 0 2px ${ACC}` }}
            >
              <DsIdCard size={18} className="shrink-0" style={{ color: L2 }} />
              <input
                value={record.matric || 'GSU/21/CSC/1042'}
                onChange={(event) => patch({ matric: event.currentTarget.value })}
                autoFocus
                className="min-w-0 flex-1 bg-transparent text-[15px] font-medium text-ink outline-none"
              />
            </span>
          </label>
        </Shell>
      );

    case 'reset-sent':
      return (
        <Shell
          onBack={() => go('forgot')}
          foot={
            <>
              <Btn onClick={() => go('new-password')} icon={<DsEnvelope size={18} />}>
                Open Mail
              </Btn>
              <Btn tone="link" onClick={() => go('forgot')}>
                Back to sign in
              </Btn>
              <p className="pt-1 text-center text-[13px]" style={{ color: L2 }}>
                Resend available in 0:24
              </p>
            </>
          }
        >
          <div className="mt-6 flex flex-col items-center text-center">
            <span className="grid h-24 w-24 place-items-center rounded-3xl" style={{ background: 'linear-gradient(150deg,#17c98a,#00613f)' }}>
              <svg width="64" height="64" viewBox="0 0 48 48" fill="none" stroke="#fff" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="5" y="11" width="38" height="26" rx="5" />
                <path d="m7 15 17 12 17-12" />
                <path d="m30 31 4.5 4.5L44 26" />
              </svg>
            </span>
            <h1 className="mt-6 text-[30px] font-bold leading-tight">Check your email</h1>
            <p className="mt-3 text-[15px] leading-snug" style={{ color: L2 }}>
              We sent a reset link to <span className="text-ink">i•••••@gmail.com</span>. It expires in 30 minutes.
            </p>
          </div>
        </Shell>
      );

    case 'new-password':
      return (
        <Shell
          onBack={() => go('reset-sent')}
        >
          <h1 className="max-w-[300px] text-[36px] font-bold leading-tight">Choose a new password</h1>
          <p className="mt-2 text-[15px] leading-snug" style={{ color: L2 }}>
            Make it one you haven’t used before.
          </p>
          <div className="mt-5 space-y-3">
            <div>
              <span className="text-[13px] font-semibold" style={{ color: L2 }}>
                New password
              </span>
              <span className="mt-1.5 flex h-12 items-center gap-2.5 rounded-[14px] bg-surface px-3.5" style={{ boxShadow: `0 0 0 2px ${ACC}` }}>
                <DsLock size={18} className="shrink-0" style={{ color: L2 }} />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={record.password}
                  onChange={(event) => patch({ password: event.currentTarget.value })}
                  autoFocus
                  className="min-w-0 flex-1 bg-transparent text-[15px] text-ink outline-none"
                />
                <button type="button" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? 'Hide password' : 'Show password'} className="hit-44 grid h-11 w-11 place-items-center">
                  {showPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
                </button>
              </span>
            </div>
            <div>
              <span className="block h-1.5 w-1/4 rounded-full" style={{ background: 'var(--red)' }} />
              <span className="mt-1.5 block text-[12px] font-medium" style={{ color: 'var(--red)' }}>
                Too weak, add more characters
              </span>
            </div>
            <ul className="space-y-2">
              {[
                ['At least 8 characters', false],
                ['A number', true],
                ['A letter', true],
              ].map(([rule, done]) => (
                <li key={rule as string} className="flex items-center gap-2 text-[13px]" style={{ color: L2 }}>
                  {done ? (
                    <span className="grid h-4 w-4 place-items-center rounded-full" style={{ background: ACC }}>
                      <DsCheck size={11} style={{ color: 'var(--on-brand)' }} />
                    </span>
                  ) : (
                    <span className="h-4 w-4 rounded-full border-2" style={{ borderColor: 'var(--line-strong)' }} />
                  )}
                  {rule as string}
                </li>
              ))}
            </ul>
            <div>
              <span className="text-[13px] font-semibold" style={{ color: L2 }}>
                Confirm password
              </span>
              <span className="mt-1.5 flex h-12 items-center gap-2.5 rounded-[14px] px-3.5" style={{ background: 'rgba(220,38,38,0.07)', boxShadow: '0 0 0 2px var(--red)' }}>
                <DsLock size={18} className="shrink-0" style={{ color: 'var(--red)' }} />
                <input
                  type="password"
                  value={record.confirm}
                  onChange={(event) => patch({ confirm: event.currentTarget.value })}
                  className="min-w-0 flex-1 bg-transparent text-[15px] text-ink outline-none"
                />
              </span>
              <span className="mt-1.5 flex items-center gap-1.5 text-[12px] font-medium" style={{ color: 'var(--red)' }}>
                <Info className="h-3.5 w-3.5" aria-hidden="true" /> Passwords don’t match yet
              </span>
            </div>
            <Btn onClick={() => go('role')} disabled={password.length > 0 || record.password !== record.confirm}>
              Save password
            </Btn>
          </div>
        </Shell>
      );

    case 'role': {
      const roles = [
        { key: 'student', title: 'Student', sub: 'Matric number · reviewed in under 24h', icon: DsGraduation },
        { key: 'lecturer', title: 'Lecturer', sub: 'Staff ID · approved by admin', icon: DsBoard },
        { key: 'staff', title: 'Staff or office', sub: 'Registry, Bursary, ICT, Security', icon: DsBuilding },
        { key: 'applicant', title: 'Applicant', sub: 'Not admitted yet? Wait in a read-only space', icon: DsSparkle },
      ] as const;
      const chosen = roles[0];
      return (
        <Shell
          onBack={() => go('new-password')}
          count="1 of 6"
          progress={1}
          foot={<Btn onClick={() => go('matric')}>Continue</Btn>}
        >
          <h1 className="text-[30px] font-bold leading-tight">Who are you at GSU?</h1>
          <p className="mt-2 text-[15px] leading-snug" style={{ color: L2 }}>
            This sets up your verified badge and what you can do.
          </p>
          <div className="mt-5 space-y-2.5">
            {roles.map((role) => {
              const Icon = role.icon;
              const on = role.key === chosen.key;
              return (
                <button
                  key={role.key}
                  type="button"
                  aria-pressed={on}
                  onClick={() => (role.key === 'student' ? go('matric') : go(`role-${role.key}` as SignupState))}
                  className="flex w-full items-center gap-2 rounded-2xl p-4 text-left"
                  style={
                    on
                      ? { background: 'var(--brand-soft)', boxShadow: `0 0 0 2px ${ACC}` }
                      : { background: FILL }
                  }
                >
                  <span
                    className="grid h-11 w-11 shrink-0 place-items-center rounded-xl"
                    style={on ? { background: 'var(--brand-fill)', color: 'var(--on-brand)' } : { background: 'var(--surface)', color: ACC }}
                  >
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-base font-semibold">{role.title}</span>
                    <span className="block text-xs" style={{ color: L2 }}>
                      {role.sub}
                    </span>
                  </span>
                  <span
                    className="grid h-5 w-5 shrink-0 place-items-center rounded-full"
                    style={on ? { background: ACC, borderColor: '#fff', color: 'var(--on-brand)', boxShadow: '0 0 0 2px #fff' } : { borderColor: 'var(--line-strong)' }}
                  >
                    {on ? <Check className="h-3 w-3" aria-hidden="true" /> : null}
                  </span>
                </button>
              );
            })}
          </div>
        </Shell>
      );
    }

    case 'role-lecturer':
      return (
        <Shell
          onBack={() => go('role')}
          header="Lecturer"
          progress={2}
          segments={4}
          foot={<Btn onClick={() => go('matric')}>Continue</Btn>}
        >
          <h1 className="text-[30px] font-bold leading-tight">Tell us about your teaching</h1>
          <div className="mt-5 space-y-3">
            <Field icon={<DsIdCard size={18} />} label="Staff ID" value={record.matric} onChange={(v) => patch({ matric: v.toUpperCase() })} placeholder="GSU/ST/0457" />
            <Field icon={<DsBuilding size={18} />} label="Department" value="Computer Science" onChange={() => undefined} />
            <Field icon={<DsBook size={18} />} label="Courses you teach" value={record.handle} onChange={(v) => patch({ handle: v })} placeholder="CSC 301 · CSC 205" />
          </div>
          <p className="mt-3 text-[13px] leading-snug" style={{ color: L2 }}>
            Students in these courses will see you as their lecturer
          </p>
        </Shell>
      );

    case 'role-staff':
      return (
        <Shell
          onBack={() => go('role')}
          header="Staff or office"
          progress={2}
          segments={4}
          foot={<Btn onClick={() => go('staff-email')}>Send confirmation link</Btn>}
        >
          <h1 className="text-[30px] font-bold leading-tight">Which office are you with?</h1>
          <div className="mt-5 space-y-3">
            <Field icon={<DsBuilding size={18} />} label="Office" value={record.fullName} onChange={(v) => patch({ fullName: v })} placeholder="Bursary" />
            <Field icon={<DsIdCard size={18} />} label="Staff ID" value={record.matric} onChange={(v) => patch({ matric: v.toUpperCase() })} placeholder="GSU/ST/0912" />
            <Field icon={<DsEnvelope size={18} />} label="Work email" value={record.recoveryEmail} onChange={(v) => patch({ recoveryEmail: v })} placeholder="bursary@gsu.edu.ng" />
          </div>
        </Shell>
      );

    case 'role-applicant':
      return (
        <Shell
          onBack={() => go('role')}
          header="Applicant"
          progress={2}
          segments={4}
          foot={<Btn onClick={() => go('matric')}>Continue</Btn>}
        >
          <h1 className="text-[30px] font-bold leading-tight">Welcome, future Gombe student</h1>
          <p className="mt-2 text-[15px] leading-snug" style={{ color: L2 }}>
            No matric number needed. You’ll get a limited account until you’re admitted.
          </p>
          <div className="mt-5 space-y-3">
            <Field icon={<DsPerson size={18} />} label="Full name" value={record.fullName} onChange={(v) => patch({ fullName: v })} placeholder="Fatima Danjuma" />
            <Field
              icon={<DsDoc size={18} />}
              label="JAMB / application number"
              value="2025 4421 7788 AB"
              onChange={() => undefined}
              hint="Optional, helps us confirm you"
            />
          </div>
          <div className="mt-4 flex items-start gap-3 rounded-[18px] p-4" style={{ background: 'rgba(124,92,255,0.12)' }}>
            <DsLock size={18} className="mt-0.5 shrink-0" style={{ color: '#5b46d6' }} />
            <p className="text-[13px] leading-snug" style={{ color: L2 }}>
              Applicants can read public posts and messages from the admissions office. No chatting with students,
              no anonymous feed.
            </p>
          </div>
        </Shell>
      );

    default:
      return (
        <Shell>
          <Head title="Not built yet" />
        </Shell>
      );
  }
};

export default SignupFlow;
