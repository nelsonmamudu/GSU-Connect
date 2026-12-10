import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Search, X } from 'lucide-react';
import { createAdminGroup, resolveProfilesByIds, searchPeople } from '../services/supabaseService';
import {
  AcademicLevel,
  AppUser,
  canViewMemberIdNumber,
  CustomGroupScope,
  MAX_GROUP_MEMBERS,
  DepartmentItem,
  formatCompactLevelLabel,
  isAdminUser,
  STUDENT_LEVELS,
} from '../types';
import { DepartmentPicker } from './DepartmentPicker';
import { UserAvatar } from './UserAvatar';
import { GlassSheet } from './ui/Glass';
import { SheetPicker } from './ui/SheetPicker';

interface GroupDraft {
  name: string;
  scopeType: CustomGroupScope;
  department: string;
  level: AcademicLevel;
  /** Selected member uids for an invited group. Local session-only. */
  selectedUids: string[];
}

const draftKey = (uid: string) => `gsu_group_draft:${uid}`;

function readDraft(uid: string): GroupDraft | null {
  try {
    const raw = window.sessionStorage.getItem(draftKey(uid));
    if (!raw) return null;
    const d = JSON.parse(raw) as GroupDraft;
    return d &&
      ['all', 'department', 'deptLevel', 'invited'].includes(d.scopeType) &&
      typeof d.department === 'string' &&
      [...STUDENT_LEVELS, 'Staff'].includes(d.level) &&
      typeof d.name === 'string' &&
      Array.isArray(d.selectedUids) &&
      d.selectedUids.every((u) => typeof u === 'string')
      ? d
      : null;
  } catch {
    return null;
  }
}

function writeDraft(uid: string, draft: GroupDraft | null): void {
  try {
    if (draft) window.sessionStorage.setItem(draftKey(uid), JSON.stringify(draft));
    else window.sessionStorage.removeItem(draftKey(uid));
  } catch {
    // Private mode or quota exceeded — the draft is a nicety, not critical.
  }
}

interface CreateGroupModalProps {
  currentUser: AppUser;
  departments: DepartmentItem[];
  approvedUsers: AppUser[];
  onClose: () => void;
  onCreated: (chatId: string) => void;
}

const SCOPE_OPTIONS: { id: CustomGroupScope; label: string; hint: string }[] = [
  { id: 'all', label: 'All GSU', hint: 'Every approved student & staff' },
  { id: 'department', label: 'Department', hint: 'All levels in one department' },
  { id: 'deptLevel', label: 'Dept + Level', hint: 'Specific department & level' },
  { id: 'invited', label: 'Selected Members', hint: 'Choose specific approved people' },
];

export const CreateGroupModal: React.FC<CreateGroupModalProps> = ({
  currentUser,
  departments,
  approvedUsers,
  onClose,
  onCreated,
}) => {
  const active = useRef(false);
  useEffect(() => {
    active.current = true;
    return () => { active.current = false; };
  }, []);

  const isAdmin = isAdminUser(currentUser);
  const [draft] = useState<GroupDraft | null>(() => readDraft(currentUser.uid));
  const [name, setName] = useState(draft?.name || '');
  const [scopeType, setScopeType] = useState<CustomGroupScope>(
    isAdmin ? draft?.scopeType || 'all' : 'invited'
  );
  const [department, setDepartment] = useState(
    draft?.department || currentUser.department || departments[0]?.name || 'Computer Science'
  );
  const [level, setLevel] = useState<AcademicLevel>(draft?.level || '100');
  const [memberSearch, setMemberSearch] = useState('');
  const [remoteMembers, setRemoteMembers] = useState<AppUser[] | null>(null);
  const [selectedUids, setSelectedUids] = useState<string[]>(
    () => [...new Set(draft?.selectedUids || [])].filter((uid) => uid !== currentUser.uid)
  );
  // Search results are transient; a selected person is not. Store only IDs in
  // session drafts, and resolve missing identities again through public profiles.
  const [knownMembers, setKnownMembers] = useState<Record<string, AppUser>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    writeDraft(currentUser.uid, { name, scopeType, department, level, selectedUids });
  }, [name, scopeType, department, level, selectedUids, currentUser.uid]);

  useEffect(() => {
    const trimmed = memberSearch.trim();
    if (scopeType !== 'invited' || trimmed.length < 2) {
      setRemoteMembers(null);
      return;
    }
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      try {
        const rows = await searchPeople(trimmed);
        if (!cancelled) {
          setRemoteMembers(rows);
          setKnownMembers((known) => ({ ...known, ...Object.fromEntries(rows.map((u) => [u.uid, u])) }));
        }
      } catch {
        if (!cancelled) setRemoteMembers(null);
      }
    }, 280);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [memberSearch, scopeType]);

  useEffect(() => {
    const missing = selectedUids.filter((uid) => !approvedUsers.some((u) => u.uid === uid));
    if (missing.length === 0) return;
    let cancelled = false;
    void resolveProfilesByIds(missing).then((people) => {
      if (!cancelled) setKnownMembers((known) => ({ ...known, ...people }));
    });
    return () => { cancelled = true; };
  }, [selectedUids, approvedUsers]);

  const combinedUsers = useMemo(() => {
    const byId = new Map<string, AppUser>();
    Object.values(knownMembers).forEach((u) => byId.set(u.uid, u));
    remoteMembers?.forEach((u) => byId.set(u.uid, u));
    approvedUsers.forEach((u) => byId.set(u.uid, u));
    return Array.from(byId.values()).filter((u) => u.status === 'approved');
  }, [approvedUsers, remoteMembers, knownMembers]);

  const selectableMembers = useMemo(() => {
    const q = memberSearch.trim().toLowerCase();
    return combinedUsers
      .filter((u) => u.uid !== currentUser.uid)
      .filter((u) => {
        if (!q) return true;
        return (
          u.fullName.toLowerCase().includes(q) ||
          (canViewMemberIdNumber(currentUser, u.uid) &&
            u.idNumber.toLowerCase().includes(q)) ||
          u.department.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => a.fullName.localeCompare(b.fullName));
  }, [combinedUsers, currentUser, memberSearch]);

  const toggleMember = (uid: string) => {
    if (!selectedUids.includes(uid) && selectedUids.length >= MAX_GROUP_MEMBERS - 1) {
      setError(
        `A group holds up to ${MAX_GROUP_MEMBERS} members, including you. Deselect someone first.`
      );
      return;
    }
    setError(null);
    setSelectedUids((prev) =>
      prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setError(null);
    // Fail fast when the browser already knows it is offline: waiting for the
    // network stack to reject cost a 7-second spinner with no feedback.
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setError('You appear to be offline. Check your connection and try again.');
      return;
    }

    if (name.trim().length < 2) {
      setError('Please enter a group name (at least 2 characters).');
      return;
    }

    if ((scopeType === 'department' || scopeType === 'deptLevel') && department.trim().length < 2) {
      setError('Please select or enter a department.');
      return;
    }

    const submittedDraft = { name, scopeType, department, level, selectedUids };
    setBusy(true);
    try {
      let invitedUsers: AppUser[] | undefined;
      if (scopeType === 'invited') {
        const byId = new Map(combinedUsers.map((u) => [u.uid, u]));
        const missing = selectedUids.filter((uid) => !byId.has(uid));
        if (missing.length > 0) {
          const resolved = await resolveProfilesByIds(missing);
          Object.values(resolved).forEach((u) => byId.set(u.uid, u));
        }
        invitedUsers = selectedUids.map((uid) => byId.get(uid)).filter(
          (u): u is AppUser => Boolean(u && u.status === 'approved' && u.uid !== currentUser.uid)
        );
        if (invitedUsers.length !== selectedUids.length) {
          setError('Some selected members are unavailable. Remove them from the selection or reconnect and try again.');
          return;
        }
      }
      if (!active.current) return;
      const chatId = await createAdminGroup(currentUser, {
        name,
        scopeType,
        department,
        level,
        invitedUsers,
        allApprovedUsers: approvedUsers,
      });
      // Dismissal cannot cancel an accepted server write. Do not redirect the
      // user later, or erase a different draft they started in the meantime.
      if (JSON.stringify(readDraft(currentUser.uid)) === JSON.stringify(submittedDraft)) {
        writeDraft(currentUser.uid, null);
      }
      if (active.current) onCreated(chatId);
    } catch (err) {
      if (!active.current) return;
      const raw = err instanceof Error ? err.message : '';
      const offline =
        !navigator.onLine || /failed to fetch|networkerror|load failed|typeerror/i.test(raw);
      setError(
        offline
          ? 'You appear to be offline. Check your connection and try again.'
          : raw || 'Unable to create group.'
      );
    } finally {
      if (active.current) setBusy(false);
    }
  };

  return (
    <GlassSheet
      open
      onClose={onClose}
      title="New group"
      subtitle={scopeType === 'invited' ? `${selectedUids.length} selected` : undefined}
      size={scopeType === 'invited' || scopeType === 'deptLevel' ? 'tall' : 'default'}
      action={
        <button
          type="submit"
          form="create-group-form"
          disabled={busy}
          className="gx-press inline-flex min-h-[44px] shrink-0 items-center rounded-full bg-brand-fill px-4 text-[14px] font-bold text-on-brand disabled:opacity-60"
        >
          {busy ? 'Creating…' : 'Create'}
        </button>
      }
    >
      <form id="create-group-form" onSubmit={handleSubmit} noValidate>
        <fieldset disabled={busy} className="min-w-0 space-y-4">
          <div className="flex items-center gap-3 rounded-[22px] bg-surface px-4 py-1 ring-[0.5px] ring-line">
            <label htmlFor="groupNameInput" className="shrink-0 text-[16px] text-ink">
              Name
            </label>
            <input
              id="groupNameInput"
              aria-label="Group Name"
              type="text"
              required
              minLength={2}
              maxLength={120}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. SLT Final Year Project"
              className="min-w-0 min-h-[44px] flex-1 rounded-lg bg-transparent text-[16px] text-ink placeholder:text-ink-3 focus:outline-none focus:ring-2 focus:ring-focus/30"
            />
          </div>

          {!isAdmin && (
            <p className="px-1 text-[13px] leading-snug text-ink-2">
              Groups you create are private. Invite approved people below; they can accept or decline.
            </p>
          )}
          {isAdmin && (
            <div>
              <span className="mb-1.5 block text-[13px] font-semibold text-ink-2">Who should be in this group?</span>
              <div role="group" aria-label="Group audience" className="grid grid-cols-2 gap-2">
                {SCOPE_OPTIONS.map((opt) => {
                  const active = scopeType === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setScopeType(opt.id)}
                      className={`min-h-[54px] rounded-xl border p-2.5 text-left transition-colors ${
                        active ? 'border-transparent chip-selected' : 'border-line bg-surface text-ink'
                      }`}
                    >
                      <span className="block text-[13px] font-bold">{opt.label}</span>
                      <span className={`mt-0.5 block text-[12px] leading-snug ${active ? 'text-white/85' : 'text-ink-2'}`}>{opt.hint}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {(scopeType === 'department' || scopeType === 'deptLevel') && (
            <div className="space-y-3">
              <div>
                <label
                  htmlFor="groupDeptPicker"
                  className="block text-xs font-semibold text-ink-soft mb-1.5"
                >
                  Department
                </label>
                <DepartmentPicker
                  id="groupDeptPicker"
                  departments={departments}
                  value={department}
                  onChange={setDepartment}
                />
              </div>

              {scopeType === 'deptLevel' && (
                <div>
                  <span className="block text-xs font-semibold text-ink-soft mb-1.5">
                    Level
                  </span>
                  <SheetPicker<AcademicLevel>
                    label="Level"
                    value={level}
                    onChange={setLevel}
                    options={[
                      ...STUDENT_LEVELS.map((lvl) => ({ value: lvl as AcademicLevel, label: `${lvl} Level` })),
                      { value: 'Staff' as AcademicLevel, label: 'Staff / Lecturers' },
                    ]}
                  />
                </div>
              )}
            </div>
          )}

          {scopeType === 'invited' && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[13px] font-semibold uppercase tracking-[0.05em] text-ink-2">
                  Add members
                </span>
                {selectedUids.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedUids([])}
                    className="-my-2 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full px-2 text-xs font-semibold text-ink-muted hover:text-ink dark:hover:text-ink-soft cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>

              {selectedUids.length > 0 ? (
                <div role="group" aria-label="Selected members" className="flex flex-wrap gap-2 pb-1">
                  {selectedUids.map((uid) => {
                    const member = combinedUsers.find((u) => u.uid === uid);
                    const label = member?.fullName || 'Unavailable member';
                    return (
                      <button
                        key={uid}
                        type="button"
                        aria-label={`Remove ${label}`}
                        onClick={() => toggleMember(uid)}
                        className="gx-press inline-flex min-h-[44px] max-w-full items-center gap-2 rounded-full bg-brand-fill px-3 text-left text-[13px] font-semibold text-on-brand"
                      >
                        <span className="min-w-0 break-words">{label}</span>
                        <X className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      </button>
                    );
                  })}
                </div>
              ) : (
                <p className="px-1 text-[13px] text-ink-2">Nobody yet — pick from the list, or invite people later.</p>
              )}

              <div className="relative">
                <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={memberSearch}
                  onChange={(e) => setMemberSearch(e.target.value)}
                  aria-label="Search group members"
                  placeholder="Search name or department"
                  className="w-full min-h-[44px] pl-9 pr-3 rounded-xl border border-line bg-sunken/70 dark:bg-sunken/80 text-[16px] text-ink placeholder:text-ink-2 focus:outline-none focus:bg-surface dark:focus:bg-sunken focus:border-brand"
                />
              </div>

              <div role="group" aria-label="Available members" className="overflow-hidden rounded-[22px] bg-surface ring-[0.5px] ring-line divide-y divide-line">
                {selectableMembers.length === 0 ? (
                  <p className="p-4 text-center text-xs text-ink-muted">
                    No other approved members found.
                  </p>
                ) : (
                  selectableMembers.map((member) => {
                    const checked = selectedUids.includes(member.uid);
                    return (
                      <button
                        key={member.uid}
                        type="button"
                        onClick={() => toggleMember(member.uid)}
                        aria-pressed={checked}
                        className={`w-full min-h-[48px] px-3 py-2 text-left flex items-center justify-between gap-2.5 transition-colors cursor-pointer ${
                          checked ? 'bg-brand-subtle/80 dark:bg-brand-subtle/50' : 'hover:bg-sunken dark:hover:bg-sunken/70'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <UserAvatar
                            name={member.fullName}
                            photoURL={member.photoURL}
                            avatarId={member.avatarId}
                            size="sm"
                            roundedClass="rounded-full"
                          />
                          <div className="min-w-0">
                            <p className="text-[16px] font-medium text-ink truncate">
                              {member.fullName}
                            </p>
                            <p className="text-[13px] text-ink-2 truncate">
                              {member.department} ·{' '}
                              {formatCompactLevelLabel(member.level, member.is_alumni)}
                              {canViewMemberIdNumber(currentUser, member.uid) && member.idNumber && (
                                <>
                                  {' · '}
                                  <span className="font-mono">{member.idNumber}</span>
                                </>
                              )}
                            </p>
                          </div>
                        </div>

                        <div
                          aria-hidden="true"
                          className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
                            checked
                              ? 'bg-brand border-brand text-on-brand'
                              : 'border-line glass-field'
                          }`}
                        >
                          {checked && <Check className="w-3.5 h-3.5" />}
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}

        </fieldset>
          {error && (
            <div role="alert" className="rounded-xl bg-danger-bg dark:bg-danger-bg/50 border border-danger-line dark:border-danger/70 px-3.5 py-2.5 text-xs text-danger">
              {error}
            </div>
          )}

      </form>
    </GlassSheet>
  );
};
