import { useState, useEffect } from 'react';
import { Check, FileText, IdCard, Mail, Users } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { haptic } from '../lib/haptics';
import { Alert } from './ui/Alert';
import { Button } from './ui/Button';
import { Field } from './ui/Field';
import { IconTile, type IconTileTone } from './ui/IconTile';
import { Input } from './ui/Input';
import { focusRing } from './ui/styles';

export const staffPaths = {
  email: 'GSU staff email',
  document: 'Employment document',
  id: 'Staff ID photo',
  vouch: 'Colleague vouch',
} as const;
export type StaffPath = keyof typeof staffPaths;

const STAFF_PATH_META: Record<
  StaffPath,
  { hint: string; detail: string; icon: typeof Mail; tone: IconTileTone }
> = {
  email: {
    hint: 'Verify with your @gsu.edu.ng address',
    detail: 'Confirm a link sent to your @gsu.edu.ng inbox after sign-in. This does not change your recovery email.',
    icon: Mail,
    tone: 'blue',
  },
  document: {
    hint: 'Appointment letter or allocation sheet',
    detail: 'Upload an appointment letter or course allocation sheet showing your name and department (3 MB maximum). Redact unrelated information.',
    icon: FileText,
    tone: 'green',
  },
  id: {
    hint: 'Clear photo of your staff ID',
    detail: 'Upload a clear staff ID photo (3 MB maximum).',
    icon: IdCard,
    tone: 'green',
  },
  vouch: {
    hint: 'A verified colleague confirms you',
    detail: 'After sign-in, ask a verified staff member in your department to confirm your affiliation.',
    icon: Users,
    tone: 'green',
  },
};

/** Final §7.17 Sign-up proof radios: 22px inset group with icon tiles + radio circles. */
export function StaffPathPicker({
  value,
  onChange,
}: {
  value: StaffPath;
  onChange: (p: StaffPath) => void;
}) {
  return (
    <fieldset className="min-w-0 text-left">
      <legend className="mb-2 px-1 text-[13px] font-medium uppercase tracking-[0.05em] text-ink-2">
        How we’ll verify you
      </legend>
      <div role="radiogroup" aria-label="Staff verification method" className="gx-inset-group">
        {(Object.keys(staffPaths) as StaffPath[]).map((key) => {
          const meta = STAFF_PATH_META[key];
          const selected = value === key;
          return (
            <button
              key={key}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => {
                haptic('selection');
                onChange(key);
              }}
              className={`gx-inset-row gx-press w-full cursor-pointer text-left ${focusRing} ${
                selected ? 'bg-tint-bg/60' : ''
              }`}
            >
              <IconTile icon={meta.icon} tone={meta.tone} size="sm" />
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-semibold leading-snug text-ink">
                  {staffPaths[key]}
                </span>
                <span className="block text-[13px] leading-snug text-ink-2">{meta.hint}</span>
              </span>
              <span
                aria-hidden="true"
                className={`grid h-6 w-6 shrink-0 place-items-center rounded-full ${
                  selected
                    ? 'bg-brand-fill text-white'
                    : 'shadow-[inset_0_0_0_2px_var(--ink-3)] text-transparent'
                }`}
              >
                <Check className="h-3.5 w-3.5" strokeWidth={3} />
              </span>
            </button>
          );
        })}
      </div>
      <p className="mt-2 px-1 text-[13px] leading-relaxed text-ink-2">{STAFF_PATH_META[value].detail}</p>
    </fieldset>
  );
}

export function StaffProofAction({
  path,
  onUpdate,
  state,
}: {
  path: StaffPath;
  onUpdate: () => void;
  state: string;
}) {
  const [email, setEmail] = useState(''),
    [choices, setChoices] = useState<{ id: string; full_name: string }[]>([]),
    [w, setW] = useState(''),
    [msg, setMsg] = useState(''),
    [busy, setBusy] = useState(false);
  const [token, setToken] = useState(
    () => /^#staff-confirm=([a-f0-9]{64})$/.exec(location.hash)?.[1] || '',
  );
  useEffect(() => {
    const read = () =>
      setToken(/^#staff-confirm=([a-f0-9]{64})$/.exec(location.hash)?.[1] || '');
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, []);
  useEffect(() => {
    let active = true;
    setMsg('');
    if (path === 'vouch')
      void supabase.rpc('staff_vouch_candidates').then(({ data, error }) => {
        if (active) {
          setChoices(data || []);
          if (error) setMsg('Could not load eligible staff. Try another method or return later.');
        }
      });
    return () => {
      active = false;
    };
  }, [path]);
  async function act() {
    setBusy(true);
    setMsg('');
    try {
      if (path === 'vouch') {
        const r = await supabase.rpc('request_staff_vouch', { w });
        if (r.error) throw r.error;
        setMsg('Request delivered to the staff member’s in-app inbox.');
      } else {
        const r = await supabase.functions.invoke('staff-email', {
          body: token ? { action: 'confirm', token } : { action: 'send', email },
        });
        if (r.error) throw r.error;
        setMsg(
          token
            ? 'Staff email confirmed. Admin review is still required.'
            : 'Check your GSU inbox. The link expires in 20 minutes.',
        );
        if (token) {
          history.replaceState(null, '', location.pathname + location.search);
          setToken('');
        }
      }
      onUpdate();
    } catch {
      setMsg(
        path === 'vouch'
          ? 'Could not request a staff vouch. Please try again.'
          : token
            ? 'Could not confirm this link. Request a fresh link.'
            : 'Could not send a verification link. Check your staff email and try again later.',
      );
    } finally {
      setBusy(false);
    }
  }
  if (path !== 'email' && path !== 'vouch') return null;
  return (
    <section aria-label="Staff verification action" className="gx-inset-group space-y-3 p-4 text-left">
      {path === 'email' ? (
        !token && (
          <Field label="GSU staff email" htmlFor="staff-confirm-email">
            <Input
              id="staff-confirm-email"
              type="email"
              autoComplete="email"
              placeholder="name@gsu.edu.ng"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </Field>
        )
      ) : (
        <>
          <p className="text-[13px] font-medium text-ink-2">
            Request status: <span className="font-semibold text-ink">{state || 'Not requested'}</span>
          </p>
          <Field label="Verified staff member" htmlFor="staff-vouch-person">
            <select
              id="staff-vouch-person"
              aria-label="Verified staff member"
              value={w}
              onChange={(e) => setW(e.target.value)}
              className={`min-h-[44px] w-full rounded-[14px] bg-fill px-3 text-[15px] text-ink cursor-pointer ${focusRing}`}
            >
              <option value="">Choose verified staff</option>
              {choices.map((c) => (
                <option value={c.id} key={c.id}>
                  {c.full_name}
                </option>
              ))}
            </select>
          </Field>
          {!choices.length && (
            <p className="text-[13px] text-ink-2">
              No eligible colleague listed? Use email or a document instead.
            </p>
          )}
        </>
      )}
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="primary"
          loading={busy}
          loadingLabel="Sending…"
          disabled={path === 'vouch' ? !w : !token && !email.trim()}
          onClick={() => void act()}
        >
          {path === 'vouch'
            ? 'Request vouch'
            : token
              ? 'Confirm my staff email'
              : 'Send confirmation link'}
        </Button>
        {path === 'email' && token && (
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              history.replaceState(null, '', location.pathname + location.search);
              setToken('');
              setMsg('');
            }}
          >
            Use a fresh link
          </Button>
        )}
      </div>
      {msg && (
        <p role="status" className="text-[13px] font-medium leading-relaxed text-ink-2">
          {msg}
        </p>
      )}
    </section>
  );
}

export function StaffVouchInbox() {
  const [rows, setRows] = useState<
    { request_id: string; applicant_name: string; department: string }[]
  >([]),
    [msg, setMsg] = useState('');
  useEffect(() => {
    let active = true;
    const load = async () => {
      if (document.hidden) return;
      const { data, error } = await supabase.rpc('my_staff_vouches');
      if (active && !error) setRows(data || []);
    };
    void load();
    const timer = setInterval(load, 30000);
    window.addEventListener('focus', load);
    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener('focus', load);
    };
  }, []);
  async function answer(id: string, confirm: boolean) {
    const { error } = await supabase.rpc('answer_staff_vouch', { request: id, confirm });
    if (!error) setRows((r) => r.filter((x) => x.request_id !== id));
    setMsg(
      error
        ? 'This request could not be updated.'
        : confirm
          ? 'Affiliation confirmed. An admin makes the final decision.'
          : 'Vouch declined.',
    );
  }
  return rows.length || msg ? (
    <aside className="mb-3 space-y-3 rounded-[22px] bg-surface p-4 shadow-[0_0_0_0.5px_var(--gx-hairline)]">
      <h2 className="text-[17px] font-bold text-ink">Staff vouch requests</h2>
      {rows.map((r) => (
        <div key={r.request_id} className="space-y-2 border-t border-line pt-3 first:border-0 first:pt-0">
          <p className="text-[15px] leading-snug text-ink">
            Can you personally confirm that <strong>{r.applicant_name}</strong> works in{' '}
            {r.department}?
          </p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="primary" size="sm" onClick={() => void answer(r.request_id, true)}>
              Confirm affiliation
            </Button>
            <Button type="button" variant="gray" size="sm" onClick={() => void answer(r.request_id, false)}>
              Decline
            </Button>
          </div>
        </div>
      ))}
      {msg && <Alert variant="info">{msg}</Alert>}
    </aside>
  ) : null;
}
