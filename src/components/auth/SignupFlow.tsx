import React, { useState } from 'react';
import {
  Check,
  ChevronRight,
  Eye,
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
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth={1.8} strokeLinecap="round" aria-hidden="true">
    <path d="M4 8.5V6.5A2.5 2.5 0 0 1 6.5 4h2M17.5 4h-2M20 8.5v2M20 15.5v2a2.5 2.5 0 0 1-2.5 2.5h-2M6.5 20h2" />
    <path d="M9 10v1.5M15 10v1.5M12 10v3.2h-1M9.2 16.2c1.6 1 3.9 1 5.6 0" />
  </svg>
);

const Btn: React.FC<{
  children: React.ReactNode;
  onClick?: () => void;
  tone?: 'fill' | 'gray' | 'plain';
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
      tone === 'gray' ? 'bg-sunken text-ink' : tone === 'plain' ? 'bg-transparent' : 'bg-brand text-on-brand'
    }`}
  >
    {icon}
    {children}
  </button>
);

const Field: React.FC<{
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  hint?: string;
  error?: string | null;
  placeholder?: string;
  trailing?: React.ReactNode;
}> = ({ label, value, onChange, type = 'text', hint, error, placeholder, trailing }) => (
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
  foot?: React.ReactNode;
}> = ({ children, onBack, skip, step, header, count, progress, foot }) => (
  <div className="fixed inset-0 z-[70] overflow-y-auto bg-bg text-ink">
    <div className="mx-auto flex min-h-screen w-full max-w-xl flex-col pb-24">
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
          {[1, 2, 3, 4, 5, 6].map((i) => (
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
    matric: '',
    fullName: '',
    department: departments[0] ?? 'Computer Science',
    level: '100',
    handle: '',
    recoveryEmail: '',
    password: '',
    birthday: '',
    invite: '',
    proof: 'none',
    confirm: '',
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
              <Btn onClick={() => go('faceid-why')}>Use Face ID</Btn>
              <Btn tone="plain" onClick={() => go('role')}>
                Not now
              </Btn>
            </>
          }
        >
          <div className="mt-10 flex flex-col items-center text-center">
            <span
              className="grid h-20 w-20 place-items-center rounded-[26px]"
              style={{ background: 'linear-gradient(150deg,#17c98a,#00613f)' }}
            >
              <FaceMark size={44} />
            </span>
            <h1 className="mt-6 text-[30px] font-bold leading-tight">Lock GSU Connect with Face ID</h1>
            <p className="mt-3 max-w-[300px] text-[15px] leading-snug" style={{ color: L2 }}>
              You’ll stay signed in. Face ID simply keeps your chats and anonymous posts private if someone borrows
              your phone.
            </p>
          </div>
          <Card tone="glass" className="mt-7">
            <Row icon={<Lock className="h-4 w-4" aria-hidden="true" />} title="Asks only after you leave the app for a while" />
            <Row icon={<ShieldCheck className="h-4 w-4" aria-hidden="true" />} title="Also guards password changes and account deletion" />
            <Row icon={<ShieldCheck className="h-4 w-4" aria-hidden="true" />} title="Your face never leaves your phone" />
          </Card>
        </Shell>
      );

    case 'faceid-why':
      return (
        <Shell
          onBack={() => go('faceid-offer')}
          foot={
            <>
              <Btn onClick={() => go('locked')}>Turn on Face ID</Btn>
              <Btn tone="plain" onClick={() => go('role')}>
                Not now
              </Btn>
            </>
          }
        >
          <h1 className="text-[30px] font-bold leading-tight">Why Face ID?</h1>
          <div className="mt-6 space-y-3">
            {(
              [
                [1, 'You sign in once', 'Your password gets you in the first time. After that the app remembers this phone.', 'var(--sky)'],
                [2, 'Face ID locks the app', 'Leaving the app for a while locks it. Your face opens it again, not a passcode.', 'var(--brand-fill)'],
                [3, 'You choose when', 'Turn it off in Settings whenever you like. Nothing is deleted when you do.', 'var(--gold)'],
              ] as const
            ).map(([n, title, body, colour]) => (
              <Card key={n}>
                <div className="flex items-start gap-3">
                  <span
                    className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-[15px] font-bold text-white"
                    style={{ background: colour }}
                  >
                    {n}
                  </span>
                  <div className="min-w-0">
                    <p className="text-[16px] font-semibold">{title}</p>
                    <p className="mt-1 text-[14px] leading-snug" style={{ color: L2 }}>
                      {body}
                    </p>
                  </div>
                </div>
              </Card>
            ))}
          </div>
          <p className="mt-4 text-[13px] leading-snug" style={{ color: L2 }}>
            Face ID is handled by your phone. GSU Connect only learns “unlocked” or “locked”, never your face.
          </p>
        </Shell>
      );

    case 'locked':
      return (
        <div className="fixed inset-0 z-[70] flex flex-col overflow-y-auto text-white" style={{ background: '#0b2a20' }}>
          <div className="mx-auto flex min-h-screen w-full max-w-xl flex-col px-6 pb-10">
            <div className="mt-24 flex flex-col items-center text-center">
              <span className="grid h-20 w-20 place-items-center rounded-[26px]" style={{ background: 'rgba(255,255,255,0.10)' }}>
                <Lock className="h-10 w-10" style={{ color: '#4ade9b' }} aria-hidden="true" />
              </span>
              <p className="mt-8 text-[17px] font-semibold">Look at your phone to unlock</p>
              <p className="mt-1 text-[13px]" style={{ color: 'rgba(255,255,255,0.62)' }}>
                Amina Bello · Computer Science
              </p>
            </div>
            <div className="mt-auto space-y-2">
              <button
                type="button"
                onClick={() => go('role')}
                className="flex h-12 w-full items-center justify-center rounded-full text-[15px] font-semibold"
                style={{ background: '#ffffff', color: '#0b2a20' }}
              >
                Use Face ID
              </button>
              <button
                type="button"
                onClick={() => go('forgot')}
                className="h-11 w-full text-[14px] font-medium"
                style={{ color: 'rgba(255,255,255,0.72)' }}
              >
                Use my password instead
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
            We’ll email a link to the recovery address on your account.
          </p>
          <label className="mt-6 block">
            <span className="text-[13px] font-semibold" style={{ color: L2 }}>
              Matric / Staff ID
            </span>
            <span
              className="mt-1.5 flex h-12 items-center rounded-[14px] px-4"
              style={{
                background: 'var(--surface)',
                boxShadow: `0 0 0 ${record.matric ? '2px ' + ACC : '0.5px ' + LINE}`,
              }}
            >
              <input
                value={record.matric}
                onChange={(event) => patch({ matric: event.currentTarget.value.toUpperCase() })}
                placeholder="GSU/21/CSC/1042"
                className="min-w-0 flex-1 bg-transparent text-[15px] text-ink outline-none placeholder:text-ink-3"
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
              <Btn onClick={() => go('new-password')}>Open Mail</Btn>
              <Btn tone="plain" onClick={() => go('forgot')}>
                Back to sign in
              </Btn>
              <p className="pt-1 text-center text-[13px]" style={{ color: L2 }}>
                Resend in 0:24
              </p>
            </>
          }
        >
          <div className="mt-6 flex flex-col items-center text-center">
            <span className="grid h-20 w-20 place-items-center rounded-[26px]" style={{ background: 'var(--brand-soft)' }}>
              <Mail className="h-9 w-9" style={{ color: ACC }} aria-hidden="true" />
            </span>
            <h1 className="mt-6 text-[30px] font-bold leading-tight">Check your email</h1>
            <p className="mt-3 text-[15px] leading-snug" style={{ color: L2 }}>
              We sent a reset link to <b className="text-ink">{record.recoveryEmail || 'i•••••@gmail.com'}</b>. The link
              works for 30 minutes.
            </p>
          </div>
        </Shell>
      );

    case 'new-password':
      return (
        <Shell
          onBack={() => go('reset-sent')}
          foot={
            <Btn onClick={() => go('role')} disabled={password.length > 0 || record.password !== record.confirm}>
              Save password
            </Btn>
          }
        >
          <h1 className="text-[30px] font-bold leading-tight">Choose a new password</h1>
          <div className="mt-5 space-y-3">
            <Field
              label="New password"
              type={showPassword ? 'text' : 'password'}
              value={record.password}
              onChange={(v) => patch({ password: v })}
              trailing={
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="hit-44 grid h-11 w-11 place-items-center"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
                </button>
              }
            />
            <div>
              <span className="block h-1.5 w-full overflow-hidden rounded-full" style={{ background: 'var(--fill-2)' }}>
                <span
                  className="block h-full rounded-full"
                  style={{
                    width: `${Math.min(3, 3 - password.length) * 33}%`,
                    background: password.length === 0 ? 'var(--red)' : password.length === 1 ? 'var(--gold)' : ACC,
                  }}
                />
              </span>
              <span className="mt-1.5 block text-[12px] font-medium" style={{ color: password.length === 0 ? 'var(--red)' : L2 }}>
                {password.length === 3 ? 'Strong' : password.length === 2 ? 'Almost there' : 'Weak'}
              </span>
            </div>
            <ul className="space-y-2">
              {['At least 8 characters', 'A number', 'A letter'].map((rule) => {
                const ok = !password.includes(rule);
                return (
                  <li key={rule} className="flex items-center gap-2 text-[13px]" style={{ color: ok ? ACC : L2 }}>
                    <Check className="h-3.5 w-3.5" aria-hidden="true" /> {rule}
                  </li>
                );
              })}
            </ul>
            <Field
              label="Confirm password"
              type="password"
              value={record.confirm}
              onChange={(v) => patch({ confirm: v })}
              error={record.confirm && record.confirm !== record.password ? 'Passwords do not match' : null}
            />
          </div>
        </Shell>
      );

    case 'role': {
      const roles = [
        { key: 'student', title: 'Student', sub: 'Matric number · reviewed in under 24h', icon: GraduationCap },
        { key: 'lecturer', title: 'Lecturer', sub: 'Staff ID · approved by admin', icon: BookOpen },
        { key: 'staff', title: 'Staff or office', sub: 'Registry, Bursary, ICT, Security', icon: Building2 },
        { key: 'applicant', title: 'Applicant', sub: 'Not admitted yet? Wait in a read-only space', icon: Sparkles },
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
                    className="grid h-10 w-10 shrink-0 place-items-center rounded-xl"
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
                    className="grid h-5 w-5 shrink-0 place-items-center rounded-full border-2"
                    style={on ? { background: ACC, borderColor: ACC, color: 'var(--on-brand)' } : { borderColor: 'var(--line-strong)' }}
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
          foot={<Btn onClick={() => go('matric')}>Continue</Btn>}
        >
          <h1 className="text-[30px] font-bold leading-tight">Tell us about your teaching</h1>
          <div className="mt-5 space-y-3">
            <Field label="Staff ID" value={record.matric} onChange={(v) => patch({ matric: v.toUpperCase() })} placeholder="GSU/ST/0457" />
            <Field label="Department" value={record.department} onChange={(v) => patch({ department: v })} placeholder="Computer Science" />
            <Field label="Courses you teach" value={record.handle} onChange={(v) => patch({ handle: v })} placeholder="CSC 301 · CSC 205" />
          </div>
          <p className="mt-3 text-[13px] leading-snug" style={{ color: L2 }}>
            Students in these courses will see you as their lecturer.
          </p>
        </Shell>
      );

    case 'role-staff':
      return (
        <Shell
          onBack={() => go('role')}
          header="Staff or office"
          progress={2}
          foot={<Btn onClick={() => go('staff-email')}>Send confirmation link</Btn>}
        >
          <h1 className="text-[30px] font-bold leading-tight">Which office are you with?</h1>
          <div className="mt-5 space-y-3">
            <Field label="Office" value={record.fullName} onChange={(v) => patch({ fullName: v })} placeholder="Bursary" />
            <Field label="Staff ID" value={record.matric} onChange={(v) => patch({ matric: v.toUpperCase() })} placeholder="GSU/ST/0912" />
            <Field label="Work email" value={record.recoveryEmail} onChange={(v) => patch({ recoveryEmail: v })} placeholder="bursary@gsu.edu.ng" />
          </div>
        </Shell>
      );

    case 'role-applicant':
      return (
        <Shell
          onBack={() => go('role')}
          header="Applicant"
          progress={2}
          foot={<Btn onClick={() => go('matric')}>Continue</Btn>}
        >
          <h1 className="text-[30px] font-bold leading-tight">Welcome, future Gombe student</h1>
          <p className="mt-2 text-[15px] leading-snug" style={{ color: L2 }}>
            You can follow the campus while you wait. Nothing here is a place in the class.
          </p>
          <div className="mt-5 space-y-3">
            <Field label="Full name" value={record.fullName} onChange={(v) => patch({ fullName: v })} placeholder="Fatima Danjuma" />
            <Field
              label="JAMB / application number"
              value={record.handle}
              onChange={(v) => patch({ handle: v })}
              placeholder="2025 4421 7788 AB"
              hint="Optional, helps us confirm you."
            />
          </div>
          <div className="mt-4 flex items-start gap-3 rounded-[18px] p-4" style={{ background: 'rgba(124,92,255,0.12)' }}>
            <Lock className="mt-0.5 h-4 w-4 shrink-0" style={{ color: '#7c5cff' }} aria-hidden="true" />
            <p className="text-[13px] leading-snug" style={{ color: L2 }}>
              Your applicant space is read-only: notices and the admission list, no posting, no messaging. It opens
              fully the day you are admitted and matched to a matric number.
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
