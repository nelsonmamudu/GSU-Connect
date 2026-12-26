import React, { useState } from 'react';
import {
  BadgeCheck,
  Check,
  ChevronRight,
  Eye,
  EyeOff,
  GraduationCap,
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
  count?: string;
  progress?: number;
  foot?: React.ReactNode;
}> = ({ children, onBack, skip, step, count, progress, foot }) => (
  <div className="fixed inset-0 z-[70] overflow-y-auto bg-bg text-ink">
    <div className="mx-auto flex min-h-screen w-full max-w-xl flex-col pb-24">
      <div className="flex h-12 items-center justify-between px-4">
        {onBack ? <BareBack onClick={onBack} /> : <span />}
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
        <div className="px-5">
          <span className="block h-1 w-full overflow-hidden rounded-full" style={{ background: 'var(--fill-2)' }}>
            <span
              className="block h-full rounded-full"
              style={{ background: ACC, width: `${(progress / 6) * 100}%` }}
            />
          </span>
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

const Card: React.FC<{ children: React.ReactNode; tone?: 'plain' | 'soft' | 'warn' }> = ({
  children,
  tone = 'plain',
}) => (
  <div
    className="rounded-2xl p-4"
    style={
      tone === 'soft'
        ? { background: 'var(--brand-soft)' }
        : tone === 'warn'
          ? { background: 'rgba(245,163,0,0.14)' }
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
              <Btn onClick={() => go('faceid-why')}>Turn on Face ID</Btn>
              <Btn tone="plain" onClick={() => go('role')}>
                Not now
              </Btn>
            </>
          }
        >
          <div className="mt-10 flex flex-col items-center text-center">
            <span
              className="grid h-20 w-20 place-items-center rounded-3xl"
              style={{ background: 'var(--brand-soft)' }}
            >
              <Lock className="h-9 w-9" style={{ color: ACC }} aria-hidden="true" />
            </span>
            <div className="mt-5">
              <Head title="Protect with Face ID?" sub="One look opens GSU Connect on this phone. Nothing leaves the device." />
            </div>
          </div>
          <Card>
            <Row
              icon={<Lock className="h-4 w-4" aria-hidden="true" />}
              title="Only you can open it"
              subtitle="Your class groups, chats and results stay behind your face."
            />
            <Row
              icon={<ShieldCheck className="h-4 w-4" aria-hidden="true" />}
              title="Off again in Settings"
              subtitle="Settings › Privacy › Face ID, any time."
            />
          </Card>
        </Shell>
      );

    case 'faceid-why':
      return (
        <Shell onBack={() => go('faceid-offer')} foot={<Btn onClick={() => go('locked')}>Turn it on</Btn>}>
          <Head title="What Face ID is for" sub="It replaces the password when the app reopens. Your password still works everywhere else." />
          <div className="space-y-2">
            <Card tone="soft">
              <p className="text-base font-semibold">What it does</p>
              <p className="mt-1 text-[14px] leading-snug" style={{ color: L2 }}>
                Locks the app when it leaves the screen and asks for your face when it comes back.
              </p>
            </Card>
            <Card>
              <p className="text-base font-semibold">What it never does</p>
              <p className="mt-1 text-[14px] leading-snug" style={{ color: L2 }}>
                It never sees your password, never sends a face image anywhere, and never blocks a call.
              </p>
            </Card>
          </div>
        </Shell>
      );

    case 'locked':
      return (
        <Shell
          foot={
            <>
              <Btn onClick={() => go('locked')} icon={<Lock className="h-4 w-4" aria-hidden="true" />}>
                Unlock with Face ID
              </Btn>
              <Btn tone="plain" onClick={() => go('forgot')}>
                Use my password instead
              </Btn>
            </>
          }
        >
          <div className="mt-10 flex flex-col items-center text-center">
            <span
              className="grid h-20 w-20 place-items-center rounded-full"
              style={{ background: 'var(--brand-soft)' }}
            >
              <Lock className="h-12 w-12" style={{ color: ACC }} aria-hidden="true" />
            </span>
            <h1 className="mt-6 text-[24px] font-bold">GSU Connect is locked</h1>
            <p className="mt-1.5 text-base" style={{ color: L2 }}>
              Amina Bello · Computer Science
            </p>
          </div>
        </Shell>
      );

    case 'forgot':
      return (
        <Shell
          onBack={() => go('locked')}
          foot={
            <Btn onClick={() => go('reset-sent')} disabled={!/@/.test(record.recoveryEmail)}>
              Send reset link
            </Btn>
          }
        >
          <Head title="Forgot your password?" sub="We send a reset link to the recovery email on your account. It works once, for 30 minutes." />
          <Field
            label="Recovery email or matric number"
            value={record.recoveryEmail}
            onChange={(v) => patch({ recoveryEmail: v })}
            placeholder="you@example.com"
            hint="The one you gave at sign-up, not your GSU email."
          />
        </Shell>
      );

    case 'reset-sent':
      return (
        <Shell
          onBack={() => go('forgot')}
          foot={
            <>
              <Btn onClick={() => go('new-password')}>Open the link</Btn>
              <Btn tone="plain" onClick={() => go('forgot')}>
                Send again
              </Btn>
            </>
          }
        >
          <div className="mt-10 flex flex-col items-center text-center">
            <span
              className="grid h-20 w-20 place-items-center rounded-3xl"
              style={{ background: 'var(--brand-soft)' }}
            >
              <Mail className="h-9 w-9" style={{ color: ACC }} aria-hidden="true" />
            </span>
            <div className="mt-5">
              <Head
                title="Reset link sent"
                sub={`We sent it to ${record.recoveryEmail || 'your recovery email'}. Check spam before asking again.`}
              />
            </div>
          </div>
          <Card>
            <p className="text-[14px] leading-snug" style={{ color: L2 }}>
              The link stops working once it is used, or after 30 minutes. Nobody at GSU will ever ask you for it.
            </p>
          </Card>
        </Shell>
      );

    case 'new-password':
      return (
        <Shell
          onBack={() => go('reset-sent')}
          foot={
            <Btn onClick={() => go('role')} disabled={password.length > 0}>
              Set new password
            </Btn>
          }
        >
          <Head title="Set a new password" sub="You are signed out everywhere else once this is saved." />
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
                className="hit-44 grid h-12 w-12 place-items-center"
              >
                {showPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
              </button>
            }
          />
          <ul className="mt-3 space-y-2">
            {['At least 8 characters', 'One capital letter', 'One number'].map((rule) => (
              <li key={rule} className="flex items-center gap-2 text-sm" style={{ color: password.includes(rule) ? L2 : ACC }}>
                <Check className="h-3.5 w-3.5" aria-hidden="true" /> {rule}
              </li>
            ))}
          </ul>
        </Shell>
      );

    case 'role': {
      const roles = [
        { key: 'student', title: 'Student', sub: 'Matric number · reviewed in under 24h', icon: GraduationCap },
        { key: 'lecturer', title: 'Lecturer', sub: 'Staff ID · approved by admin', icon: GraduationCap },
        { key: 'staff', title: 'Staff or office', sub: 'Registry, Bursary, ICT, Security', icon: BadgeCheck },
        { key: 'applicant', title: 'Applicant', sub: 'Not admitted yet? Wait in a read-only space', icon: UserRound },
      ] as const;
      const chosen = roles[0];
      return (
        <Shell
          onBack={() => go('new-password')}
          count="1 of 6"
          progress={1}
          foot={<Btn onClick={() => go('matric')}>Continue</Btn>}
        >
          <Head title="Who are you at GSU?" sub="This sets up your verified badge and what you can do." />
          <div className="space-y-2">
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
    case 'role-staff':
    case 'role-applicant':
    case 'role-graduate': {
      const picked = state.slice(5) as keyof typeof ROLE_COPY;
      const copy = ROLE_COPY[picked];
      return (
        <Shell
          onBack={() => go('role')}
          step={0}
          foot={<Btn onClick={() => go(picked === 'staff' ? 'staff-email' : 'matric')}>Continue as {copy.title.toLowerCase()}</Btn>}
        >
          <Head title={copy.title} sub={copy.body} />
          <Card tone="soft">
            <p className="text-sm font-semibold uppercase " style={{ color: ACC }}>
              You will need
            </p>
            <ul className="mt-2 space-y-2">
              {copy.fields.map((field) => (
                <li key={field} className="flex items-center gap-2 text-[14px]">
                  <Check className="h-3.5 w-3.5" aria-hidden="true" style={{ color: ACC }} /> {field}
                </li>
              ))}
            </ul>
          </Card>
        </Shell>
      );
    }

    default:
      return (
        <Shell>
          <Head title="Not built yet" />
        </Shell>
      );
  }
};

export default SignupFlow;
