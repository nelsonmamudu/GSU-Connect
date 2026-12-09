import React, { useEffect, useMemo, useState } from 'react';
import { Check, ShieldCheck, X } from 'lucide-react';
import {
  CAPABILITIES,
  CAPABILITY_GROUPS,
  CAPABILITY_LABELS,
  CAPABILITY_ROLES,
  ROLES,
  SCOPE_LABELS,
  actorScope,
  capabilitiesForActor,
  rolesForActor,
  type Capability,
  type CapabilityRole,
} from '../config/capabilities';
import {
  fetchActiveGrants,
  fetchUnmaskLog,
  grantRole,
  grantsError,
  revokeRoleGrant,
  SAFETY_REASON_LABELS,
  type RoleGrantRow,
  type UnmaskLogRow,
} from '../services/grants';
import type { AppUser } from '../types';
import { Chip, ChipRow } from './ui/Chip';
import { SheetPicker } from './ui/SheetPicker';
import { GlassSheet } from './ui/Glass';
import { haptic } from '../lib/haptics';

interface RolesViewProps {
  currentUser: AppUser;
  /** Approved accounts the granter can search; supplied by the admin panel. */
  candidates?: AppUser[];
  onGrantsChanged?: () => void;
}

type Filter = 'all' | 'stored' | 'granted';

const GROUP_LABEL = Object.fromEntries(CAPABILITY_GROUPS.map((g) => [g.id, g.label])) as Record<
  string,
  string
>;

/** One plain sentence per group, so the legend explains itself without a tooltip. */
const GROUP_HINT: Record<string, string> = {
  access: 'Queues, roles and the settings behind the app.',
  notice: 'Who can publish to the notice board, and where it reaches.',
  academics: 'Timetables, materials, results and study partners.',
  community: 'Gist, groups, events and the class page.',
  account: 'Your own profile, photo and recovery details.',
};

const GRANTABLE_ROLES = CAPABILITY_ROLES.filter((role) => ROLES[role].grantOnly);

const SCOPE_CHOICES = [
  { tier: 'level', label: 'Own class', valueOf: (p?: AppUser) => p?.level || '' },
  { tier: 'department', label: 'Own department', valueOf: (p?: AppUser) => p?.department || '' },
  { tier: 'faculty', label: 'Own faculty', valueOf: (p?: AppUser) => p?.faculty || '' },
  { tier: 'institution', label: 'Whole institution', valueOf: () => '' },
] as const;

/** The free-text field changes with the scope, so "Faculty" never asks for a "Cohort". */
const SCOPE_FIELD: Record<string, { label: string; placeholder: string }> = {
  level: { label: 'Class', placeholder: 'e.g. 200 Level' },
  department: { label: 'Department', placeholder: 'e.g. Environmental Management' },
  faculty: { label: 'Faculty', placeholder: 'e.g. Science' },
  institution: { label: 'Coverage', placeholder: '' },
};

const TERMS = [
  { days: '90', label: 'One term (90 days)' },
  { days: '180', label: 'Two terms (180 days)' },
  { days: '365', label: 'One year (365 days)' },
  { days: '', label: 'No expiry' },
] as const;

function ChevronRightIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="mt-2 h-4 w-4 shrink-0 text-ink-muted"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M9 18l6-6-6-6" />
    </svg>
  );
}

function groupOf(capability: Capability): string {
  return CAPABILITIES.find((entry) => entry.id === capability)?.group || 'community';
}

/** "Ends 3 Mar 2027" / "Never expires" — never "Ends no expiry." */
function termEnd(days: string): string {
  const end = endOfTerm(days);
  return end ? `Ends ${shortDate(end)}` : 'Never expires';
}

function endOfTerm(days: string): string | null {
  if (!days) return null;
  return new Date(Date.now() + Number(days) * 24 * 60 * 60 * 1000).toISOString();
}

function shortDate(value: string | null): string {
  if (!value) return 'no expiry';
  return new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

function scopeText(tier: string, value: string | null): string {
  if (!value) return SCOPE_LABELS[tier as keyof typeof SCOPE_LABELS] || tier;
  return `${SCOPE_LABELS[tier as keyof typeof SCOPE_LABELS] || tier}: ${value}`;
}

/**
 * The access ledger: what each of the twelve roles can do, what you hold, and —
 * for people who can assign roles — the term grants in force.
 *
 * It reads the same matrix the permission flags read, so the screen can never
 * drift from the checks. Stored roles are assigned in Roles & Users; this page
 * only hands out the grant-only bundles, for a fixed window.
 */
export const RolesView: React.FC<RolesViewProps> = ({ currentUser, candidates = [], onGrantsChanged }) => {
  const [filter, setFilter] = useState<Filter>('all');
  const [openRole, setOpenRole] = useState<CapabilityRole | null>(null);
  // Founder holds all 29; showing them all buries the grant control below the fold.
  const [showAllCapabilities, setShowAllCapabilities] = useState(false);

  const [grants, setGrants] = useState<RoleGrantRow[]>([]);
  const [grantsState, setGrantsState] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [unmaskRows, setUnmaskRows] = useState<UnmaskLogRow[]>([]);
  const [unmaskState, setUnmaskState] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const [personId, setPersonId] = useState('');
  const [role, setRole] = useState<CapabilityRole>('moderator');
  const [scopeTier, setScopeTier] = useState<string>('faculty');
  const [scopeValue, setScopeValue] = useState('');
  const [term, setTerm] = useState<string>('90');
  const [reason, setReason] = useState('');

  const actor = {
    role: currentUser.dbRole || currentUser.role,
    status: currentUser.status,
    grants: currentUser.grants,
  };
  const mine = useMemo(
    () => capabilitiesForActor(actor),
    [actor.role, actor.status, currentUser.grants?.join('|')]
  );
  const myRoles = useMemo(
    () => rolesForActor(actor),
    [actor.role, actor.status, currentUser.grants?.join('|')]
  );
  const myScope = actorScope(actor);
  const canGrant = mine.includes('users.assign_role');
  // Trust work is readable by the people trusted with it, not only by the founder.
  const canReadUnmaskLog =
    mine.includes('gist.moderate') || mine.includes('admin.panel.access');

  const nameOf = useMemo(() => {
    const map = new Map<string, string>();
    for (const person of candidates) map.set(person.uid, person.fullName);
    return map;
  }, [candidates]);

  const person = candidates.find((candidate) => candidate.uid === personId);

  useEffect(() => {
    if (!canReadUnmaskLog) return;
    let active = true;
    setUnmaskState('loading');
    fetchUnmaskLog(50)
      .then((rows) => {
        if (!active) return;
        setUnmaskRows(rows);
        setUnmaskState('ready');
      })
      .catch(() => {
        if (!active) return;
        setUnmaskState('error');
      });
    return () => {
      active = false;
    };
  }, [canReadUnmaskLog]);

  useEffect(() => {
    if (!canGrant) return;
    let active = true;
    setGrantsState('loading');
    fetchActiveGrants()
      .then((rows) => {
        if (!active) return;
        setGrants(rows);
        setGrantsState('ready');
      })
      .catch((error) => {
        if (!active) return;
        setGrantsState('error');
        setNotice(grantsError(error));
      });
    return () => {
      active = false;
    };
  }, [canGrant]);

  function choosePerson(uid: string) {
    setPersonId(uid);
    const chosen = candidates.find((candidate) => candidate.uid === uid);
    const choice = SCOPE_CHOICES.find((option) => option.tier === scopeTier);
    if (chosen && choice) setScopeValue(choice.valueOf(chosen));
  }

  function chooseScopeTier(tier: string) {
    setScopeTier(tier);
    const choice = SCOPE_CHOICES.find((option) => option.tier === tier);
    setScopeValue(choice && person ? choice.valueOf(person) : '');
  }

  async function submitGrant(event: React.FormEvent) {
    event.preventDefault();
    if (!personId) {
      setNotice('Choose who receives the grant first.');
      return;
    }
    if (scopeTier !== 'institution' && !scopeValue.trim()) {
      setNotice('Name the cohort this grant covers.');
      return;
    }
    setBusy(true);
    setNotice(null);
    try {
      await grantRole({
        userId: personId,
        role,
        scopeTier,
        scopeValue: scopeTier === 'institution' ? null : scopeValue.trim(),
        expiresAt: endOfTerm(term),
        reason: reason.trim() || null,
      });
      const refreshed = await fetchActiveGrants();
      setGrants(refreshed);
      setGrantsState('ready');
      setNotice(
        `${nameOf.get(personId) || 'That account'} now holds ${ROLES[role].label} for ${scopeText(
          scopeTier,
          scopeTier === 'institution' ? null : scopeValue.trim()
        ).toLowerCase()}.`
      );
      setReason('');
      onGrantsChanged?.();
    } catch (error) {
      setNotice(grantsError(error));
    } finally {
      setBusy(false);
    }
  }

  async function revoke(row: RoleGrantRow) {
    setBusy(true);
    setNotice(null);
    try {
      await revokeRoleGrant(row.id, 'Revoked from the Access tab');
      setGrants((current) => current.filter((entry) => entry.id !== row.id));
      setNotice(`${nameOf.get(row.user_id) || 'That account'} no longer holds ${ROLES[row.role as CapabilityRole]?.label || row.role}.`);
      onGrantsChanged?.();
    } catch (error) {
      setNotice(grantsError(error));
    } finally {
      setBusy(false);
    }
  }

  const openRoleEntry = openRole ? ROLES[openRole] : null;

  function groupedFor(entry: typeof ROLES[CapabilityRole]): Map<string, Capability[]> {
    const grouped = new Map<string, Capability[]>();
    for (const capability of entry.capabilities) {
      const group = groupOf(capability);
      grouped.set(group, [...(grouped.get(group) || []), capability]);
    }
    return grouped;
  }

  const visible = Object.values(ROLES).filter((entry) => {
    if (filter === 'stored') return !entry.grantOnly;
    if (filter === 'granted') return entry.grantOnly;
    return true;
  });

  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-display text-[22px] font-extrabold leading-tight tracking-tight text-ink">
          Roles &amp; capabilities
        </h2>
        <p className="max-w-prose text-[13px] leading-snug text-ink-muted">
          Twelve roles, one matrix. Screens ask for a capability, never for a role name, so a
          grant can widen one person without inventing a new title.
        </p>
      </div>

      <section className="rounded-[28px] border border-line bg-surface p-5" aria-label="Your access">
        <div className="flex flex-wrap items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-brand-ink" aria-hidden="true" />
          <h3 className="text-[15px] font-bold text-ink">You hold</h3>
          {myRoles.map((entry) => (
            <span
              key={entry}
              className="rounded-full border border-line bg-surface px-2.5 py-1 text-[12px] font-semibold text-ink"
            >
              {ROLES[entry].label}
            </span>
          ))}
          <span className="rounded-full bg-brand-soft px-2.5 py-1 text-[12px] font-semibold text-brand-ink">
            {SCOPE_LABELS[myScope]}
          </span>
        </div>
        <p className="mt-2 text-[12.5px] text-ink-muted">
          {mine.length} of {CAPABILITIES.length} capabilities.
        </p>
        <ul className="mt-3 flex flex-wrap gap-1.5">
          {(showAllCapabilities ? mine : mine.slice(0, 8)).map((capability) => (
            <li
              key={capability}
              className="flex items-center gap-1 rounded-full border border-line bg-surface px-2 py-1 text-[12px] font-medium text-ink-muted"
            >
              <Check className="h-3 w-3 text-brand-ink" aria-hidden="true" />
              {CAPABILITY_LABELS[capability]}
            </li>
          ))}
          {!mine.length && (
            <li className="text-[12.5px] text-ink-muted">
              Read-only until an admin approves the account.
            </li>
          )}
        </ul>
        {mine.length > 8 && (
          <button
            type="button"
            onClick={() => setShowAllCapabilities((current) => !current)}
            aria-expanded={showAllCapabilities}
            className="-mx-2 mt-1 inline-flex min-h-[44px] items-center rounded-full px-3 text-[13px] font-semibold text-brand-ink hover:bg-brand-soft"
          >
            {showAllCapabilities ? 'Show fewer' : `Show all ${mine.length}`}
          </button>
        )}
      </section>

      {canGrant && (
        <section className="rounded-[28px] border border-line bg-surface p-5" aria-label="Term grants">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-[15px] font-bold text-ink">Term grants</h3>
            <span className="text-[12px] font-semibold text-ink-muted">
              {grantsState === 'loading' ? 'Loading…' : `${grants.length} in force`}
            </span>
          </div>
          <p className="mt-1 text-[12.5px] leading-snug text-ink-muted">
            A grant widens one person for a fixed window without changing their stored role.
          </p>

          {grants.length > 0 && (
            <ul className="mt-3 divide-y divide-line">
              {grants.map((row) => (
                <li key={row.id} className="flex items-start gap-3 py-2.5">
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13.5px] font-semibold text-ink">
                      {nameOf.get(row.user_id) || row.user_id.slice(0, 8)}
                      <span className="ml-2 rounded-full bg-brand-soft px-2 py-0.5 text-[12px] font-bold text-brand-ink">
                        {ROLES[row.role as CapabilityRole]?.label || row.role}
                      </span>
                    </span>
                    <span className="mt-0.5 block text-[12px] text-ink-muted">
                      {scopeText(row.scope_tier, row.scope_value)} · ends {shortDate(row.expires_at)}
                    </span>
                  </span>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void revoke(row)}
                    className="flex min-h-[44px] items-center gap-1.5 rounded-full border border-danger-line bg-danger-bg px-3.5 text-[12px] font-semibold text-danger text-ink-muted disabled:opacity-50"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                    Revoke
                  </button>
                </li>
              ))}
            </ul>
          )}

          <form onSubmit={submitGrant} className="mt-3 space-y-2.5 border-t border-line pt-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <span className="mb-1 block text-[12px] font-semibold text-ink-muted">Person</span>
                <SheetPicker
                  label="Person"
                  placeholder="Choose an approved account…"
                  value={personId}
                  options={candidates.map((candidate) => ({
                    value: candidate.uid,
                    label: candidate.fullName,
                    hint: candidate.idNumber,
                  }))}
                  onChange={(next) => choosePerson(next)}
                />
              </div>

              <div>
                <span className="mb-1 block text-[12px] font-semibold text-ink-muted">Role</span>
                <SheetPicker
                  label="Role"
                  value={role}
                  options={GRANTABLE_ROLES.map((entry) => ({
                    value: entry,
                    label: ROLES[entry].label,
                  }))}
                  onChange={(next) => setRole(next as CapabilityRole)}
                />
              </div>

              <div className="sm:col-span-2">
                <span className="mb-1 block text-[12px] font-semibold text-ink-muted">Scope</span>
                <ChipRow label="Scope">
                  {SCOPE_CHOICES.map((choice) => (
                    <Chip
                      key={choice.tier}
                      active={scopeTier === choice.tier}
                      onClick={() => chooseScopeTier(choice.tier)}
                    >
                      {choice.label}
                    </Chip>
                  ))}
                </ChipRow>
              </div>

              <label className="text-[12px] font-semibold text-ink-muted">
                {SCOPE_FIELD[scopeTier]?.label || 'Cohort'}
                <input
                  value={scopeTier === 'institution' ? 'All departments' : scopeValue}
                  disabled={scopeTier === 'institution'}
                  onChange={(event) => setScopeValue(event.target.value)}
                  placeholder={SCOPE_FIELD[scopeTier]?.placeholder || 'e.g. Computer Science'}
                  className="mt-1 block min-h-[44px] w-full rounded-[14px] border border-line bg-surface px-3.5 py-2 text-[14px] font-medium text-ink disabled:opacity-60"
                />
              </label>

              <label className="text-[12px] font-semibold text-ink-muted">
                Why (optional)
                <input
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  placeholder="Trust and safety cover"
                  className="mt-1 block min-h-[44px] w-full rounded-[14px] border border-line bg-surface px-3.5 py-2 text-[14px] font-medium text-ink"
                />
              </label>

              <div className="sm:col-span-2">
                <span className="mb-1 block text-[12px] font-semibold text-ink-muted">
                  For how long
                </span>
                <ChipRow label="For how long">
                  {TERMS.map((option) => (
                    <Chip
                      key={option.days || 'none'}
                      active={term === option.days}
                      onClick={() => setTerm(option.days)}
                    >
                      {option.label}
                    </Chip>
                  ))}
                </ChipRow>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="submit"
                disabled={busy || !personId}
                className="min-h-[44px] rounded-full bg-brand px-5 text-[14px] font-bold text-on-brand disabled:opacity-50"
              >
                {busy ? 'Working…' : 'Grant for the term'}
              </button>
              <span className="text-[12px] text-ink-muted">{termEnd(term)}.</span>
            </div>
            {notice && (
              <p className="text-[12.5px] font-medium text-ink-muted" role="status">
                {notice}
              </p>
            )}
          </form>
        </section>
      )}

      {canReadUnmaskLog && (
        <section className="rounded-[28px] border border-line bg-surface p-5" aria-label="Gist unmask lookups">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-[15px] font-bold text-ink">Unmask lookups</h3>
            <span className="text-[12px] font-semibold text-ink-muted">
              {unmaskState === 'loading'
                ? 'Loading…'
                : unmaskState === 'ready'
                  ? `${unmaskRows.length} logged`
                  : 'Unavailable'}
            </span>
          </div>
          <p className="mt-1 text-[12.5px] leading-snug text-ink-muted">
            Every time someone identified an anonymous Gist author: who, when, and the safety
            reason they gave. The author's identity is not listed.
          </p>

          {unmaskState === 'error' && (
            <p className="mt-3 text-[12.5px] font-medium text-ink-muted" role="status">
              The unmask log could not be read just now. Try again in a moment; if it stays
              blank, your account may no longer be trusted with it.
            </p>
          )}

          {unmaskState === 'ready' && unmaskRows.length === 0 && (
            <p className="mt-3 text-[12.5px] text-ink-muted">
              No lookups yet. The first time a moderator identifies an author, it appears here.
            </p>
          )}

          {unmaskRows.length > 0 && (
            <ul className="mt-3 divide-y divide-line">
              {unmaskRows.map((row) => (
                <li key={row.id} className="flex items-start gap-3 py-2.5">
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13.5px] font-semibold text-ink">
                      {row.reviewer_name}
                      <span className="ml-2 rounded-full border border-line px-2 py-0.5 text-[12px] font-semibold text-ink-muted">
                        {ROLES[row.reviewer_role as CapabilityRole]?.label || row.reviewer_role}
                      </span>
                    </span>
                    <span className="mt-0.5 block text-[12px] text-ink-muted">
                      {SAFETY_REASON_LABELS[row.reason] || row.reason}
                      {row.reviewer_department ? ` · ${row.reviewer_department}` : ''}
                      {' · '}
                      {shortDate(row.accessed_at)}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter roles">
        {(
          [
            { key: 'all', label: 'All 12' },
            { key: 'stored', label: 'Stored roles' },
            { key: 'granted', label: 'Grant-only' },
          ] as const
        ).map((option) => (
          <button
            key={option.key}
            type="button"
            onClick={() => setFilter(option.key)}
            aria-pressed={filter === option.key}
            className={`min-h-[44px] rounded-full px-4 text-[13px] font-semibold ${
              filter === option.key
                ? 'chip-selected'
                : 'border border-line bg-surface text-ink-2'
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>

      <ul className="space-y-2.5">
        {visible.map((entry) => {
          const held = myRoles.includes(entry.id);
          return (
            <li key={entry.id} className="overflow-hidden rounded-[28px] border border-line bg-surface">
              <button
                type="button"
                onClick={() => {
                  haptic('light');
                  setOpenRole(entry.id);
                }}
                aria-label={`${entry.label}. ${entry.capabilities.length} capabilities. ${
                  held ? 'You hold this role' : 'Not held'
                }. Open details`}
                className="flex min-h-[44px] w-full items-start gap-3 p-4 text-left active:bg-fill"
              >
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="text-[15px] font-bold text-ink">{entry.label}</span>
                    {held && (
                      <span className="rounded-full bg-brand-soft px-2 py-0.5 text-[12px] font-bold text-brand-ink">
                        Yours
                      </span>
                    )}
                  </span>
                  <span className="mt-1 block text-[12.5px] leading-snug text-ink-muted">
                    {entry.summary}
                  </span>
                  <span className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] font-semibold text-ink-muted">
                    <span>{SCOPE_LABELS[entry.scope]}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {entry.capabilities.length}{' '}
                      {entry.capabilities.length === 1 ? 'capability' : 'capabilities'}
                    </span>
                    {entry.grantOnly && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-brand-ink">Term grants only</span>
                      </>
                    )}
                  </span>
                </span>
                <ChevronRightIcon />
              </button>
            </li>
          );
        })}
      </ul>

      <p className="text-[12px] leading-snug text-ink-muted">
        This list and the server check the same permissions. Even an out-of-date app cannot give
        anyone more reach than their role allows.
      </p>

      {/* Role detail. Inline expansion pushed the form far down the page and read
          like a debug dump; the sheet keeps the list scannable. */}
      <GlassSheet
        open={Boolean(openRoleEntry)}
        onClose={() => setOpenRole(null)}
        title="Role"
      >
        {openRoleEntry && (
          <div className="space-y-4 pb-2">
            <div>
              <p className="font-display text-[22px] font-extrabold leading-tight tracking-tight text-ink">
                {openRoleEntry.label}
              </p>
              <p className="mt-1 text-[13.5px] leading-snug text-ink-muted">
                {openRoleEntry.summary}
              </p>
              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-line px-2.5 py-1 text-[12px] font-semibold text-ink">
                  {SCOPE_LABELS[openRoleEntry.scope]}
                </span>
                <span aria-hidden="true" className="text-[12px] font-bold text-ink-muted">
                  ·
                </span>
                <span className="rounded-full bg-brand-soft px-2.5 py-1 text-[12px] font-semibold text-brand-ink">
                  {openRoleEntry.capabilities.length}{' '}
                  {openRoleEntry.capabilities.length === 1 ? 'capability' : 'capabilities'}
                </span>
                {myRoles.includes(openRoleEntry.id) && (
                  <span className="rounded-full bg-brand-soft px-2.5 py-1 text-[12px] font-bold text-brand-ink">
                    You hold this
                  </span>
                )}
              </div>
            </div>

            {openRoleEntry.capabilities.length === 0 ? (
              <p className="rounded-[16px] border border-line bg-surface p-3.5 text-[13px] leading-snug text-ink-muted">
                Nothing official. Unapproved accounts can read the public pages and nothing else.
              </p>
            ) : (
              <div className="space-y-3">
                {[...groupedFor(openRoleEntry).entries()].map(([group, list]) => (
                  <section key={group} className="rounded-[16px] border border-line bg-surface p-3.5">
                    <p className="text-[12px] font-extrabold uppercase tracking-[0.08em] text-ink-muted">
                      {GROUP_LABEL[group] || group}
                    </p>
                    {GROUP_HINT[group] && (
                      <p className="mt-0.5 text-[12px] leading-snug text-ink-muted">
                        {GROUP_HINT[group]}
                      </p>
                    )}
                    <ul className="mt-2 space-y-1.5">
                      {list.map((capability) => (
                        <li key={capability} className="flex items-start gap-2 text-[13px] text-ink">
                          <Check
                            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-ink"
                            aria-hidden="true"
                          />
                          <span className="min-w-0">{CAPABILITY_LABELS[capability]}</span>
                        </li>
                      ))}
                    </ul>
                  </section>
                ))}
              </div>
            )}

            {openRoleEntry.grantOnly && (
              <p className="text-[12px] leading-snug text-ink-muted">
                This role is only handed out for a fixed window. Assign it under Term grants above.
              </p>
            )}
          </div>
        )}
      </GlassSheet>
    </div>
  );
};
