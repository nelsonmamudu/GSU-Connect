import React, { useMemo, useState } from 'react';
import { Check, ChevronDown, ShieldCheck } from 'lucide-react';
import {
  CAPABILITIES,
  CAPABILITY_GROUPS,
  CAPABILITY_LABELS,
  ROLES,
  SCOPE_LABELS,
  actorScope,
  capabilitiesForActor,
  rolesForActor,
  type Capability,
  type CapabilityRole,
} from '../config/capabilities';
import type { AppUser } from '../types';

interface RolesViewProps {
  currentUser: AppUser;
}

type Filter = 'all' | 'stored' | 'granted';

const GROUP_LABEL = Object.fromEntries(CAPABILITY_GROUPS.map((g) => [g.id, g.label])) as Record<
  string,
  string
>;

function groupOf(capability: Capability): string {
  return CAPABILITIES.find((entry) => entry.id === capability)?.group || 'community';
}

/**
 * The access ledger: what each of the twelve roles can do, and what you hold.
 *
 * It reads the same matrix the permission flags read, so the screen can never
 * drift from the checks. It is deliberately read-only — roles are assigned in
 * Roles & Users, and grants belong to the trust queue, not to this page.
 */
export const RolesView: React.FC<RolesViewProps> = ({ currentUser }) => {
  const [filter, setFilter] = useState<Filter>('all');
  const [openRole, setOpenRole] = useState<CapabilityRole | null>(null);

  const actor = {
    role: currentUser.dbRole || currentUser.role,
    status: currentUser.status,
  };
  const mine = useMemo(() => capabilitiesForActor(actor), [actor.role, actor.status]);
  const myRoles = useMemo(() => rolesForActor(actor), [actor.role, actor.status]);
  const myScope = actorScope(actor);

  const visible = Object.values(ROLES).filter((role) => {
    if (filter === 'stored') return !role.grantOnly;
    if (filter === 'granted') return role.grantOnly;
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

      <section className="glass-card p-4" aria-label="Your access">
        <div className="flex flex-wrap items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-brand" aria-hidden="true" />
          <h3 className="text-[15px] font-bold text-ink">You hold</h3>
          {myRoles.map((role) => (
            <span
              key={role}
              className="rounded-full border border-line bg-surface px-2.5 py-1 text-[12px] font-semibold text-ink"
            >
              {ROLES[role].label}
            </span>
          ))}
          <span className="rounded-full bg-brand-soft px-2.5 py-1 text-[12px] font-semibold text-brand">
            {SCOPE_LABELS[myScope]}
          </span>
        </div>
        <p className="mt-2 text-[12.5px] text-ink-muted">
          {mine.length} of {CAPABILITIES.length} capabilities.
        </p>
        <ul className="mt-3 flex flex-wrap gap-1.5">
          {mine.map((capability) => (
            <li
              key={capability}
              className="flex items-center gap-1 rounded-full border border-line bg-surface px-2 py-1 text-[12px] font-medium text-ink-muted"
            >
              <Check className="h-3 w-3 text-brand" aria-hidden="true" />
              {CAPABILITY_LABELS[capability]}
            </li>
          ))}
          {!mine.length && (
            <li className="text-[12.5px] text-ink-muted">
              Read-only until an admin approves the account.
            </li>
          )}
        </ul>
      </section>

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
            className={`rounded-full px-3 py-1.5 text-[12.5px] font-semibold ${
              filter === option.key
                ? 'bg-ink text-surface'
                : 'border border-line bg-surface text-ink-muted'
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>

      <ul className="space-y-2.5">
        {visible.map((role) => {
          const open = openRole === role.id;
          const grouped = new Map<string, Capability[]>();
          for (const capability of role.capabilities) {
            const group = groupOf(capability);
            grouped.set(group, [...(grouped.get(group) || []), capability]);
          }
          return (
            <li key={role.id} className="glass-card overflow-hidden">
              <button
                type="button"
                onClick={() => setOpenRole(open ? null : role.id)}
                aria-expanded={open}
                className="flex w-full items-start gap-3 p-3.5 text-left"
              >
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="text-[15px] font-bold text-ink">{role.label}</span>
                    <span className="rounded-full border border-line px-2 py-0.5 text-[12px] font-semibold text-ink-muted">
                      {SCOPE_LABELS[role.scope]}
                    </span>
                    {role.grantOnly && (
                      <span className="rounded-full bg-brand-soft px-2 py-0.5 text-[12px] font-semibold text-brand">
                        Grant
                      </span>
                    )}
                  </span>
                  <span className="mt-1 block text-[12.5px] leading-snug text-ink-muted">
                    {role.summary}
                  </span>
                </span>
                <span className="flex shrink-0 items-center gap-1 pt-1 text-[12px] font-semibold text-ink-muted">
                  {role.capabilities.length}
                  <ChevronDown
                    className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`}
                    aria-hidden="true"
                  />
                </span>
              </button>

              {open && (
                <div className="space-y-3 border-t border-line px-3.5 pb-4 pt-3">
                  {role.capabilities.length === 0 ? (
                    <p className="text-[12.5px] text-ink-muted">
                      Nothing. Unapproved accounts can read the public pages and nothing else.
                    </p>
                  ) : (
                    [...grouped.entries()].map(([group, list]) => (
                      <div key={group}>
                        <p className="text-[12px] font-bold uppercase tracking-wide text-ink-muted">
                          {GROUP_LABEL[group] || group}
                        </p>
                        <ul className="mt-1.5 space-y-1">
                          {list.map((capability) => (
                            <li key={capability} className="flex items-start gap-2 text-[13px] text-ink">
                              <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" aria-hidden="true" />
                              <span className="min-w-0">
                                {CAPABILITY_LABELS[capability]}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>

      <p className="text-[12px] leading-snug text-ink-muted">
        The database is the last word: row-level security and the can_*() functions repeat these
        checks on the server, so a stale app cannot widen anyone's reach.
      </p>
    </div>
  );
};
