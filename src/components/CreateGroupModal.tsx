import React, { useEffect, useMemo, useState } from 'react';
import { Check, Search } from 'lucide-react';
import { createAdminGroup, searchPeople } from '../services/supabaseService';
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

  const isAdmin = isAdminUser(currentUser);
  const scopeOptions = isAdmin ? SCOPE_OPTIONS : SCOPE_OPTIONS.filter((o) => o.id === 'invited');
  const [draft] = useState<GroupDraft | null>(() => readDraft(currentUser.uid));
  const [name, setName] = useState(draft?.name || '');
  const [scopeType, setScopeType] = useState<CustomGroupScope>(
    draft?.scopeType || (isAdmin ? 'all' : 'invited')
  );
  const [department, setDepartment] = useState(
    draft?.department || currentUser.department || departments[0]?.name || 'Computer Science'
  );
  const [level, setLevel] = useState<AcademicLevel>(draft?.level || '100');
  const [memberSearch, setMemberSearch] = useState('');
  const [remoteMembers, setRemoteMembers] = useState<AppUser[] | null>(null);
  const [selectedUids, setSelectedUids] = useState<string[]>(draft?.selectedUids || []);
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
        if (!cancelled) setRemoteMembers(rows);
      } catch {
        if (!cancelled) setRemoteMembers(null);
      }
    }, 280);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [memberSearch, scopeType]);

  const combinedUsers = useMemo(() => {
    if (!remoteMembers || remoteMembers.length === 0) return approvedUsers;
    const byId = new Map<string, AppUser>();
    approvedUsers.forEach((u) => byId.set(u.uid, u));
    remoteMembers.forEach((u) => byId.set(u.uid, u));
    return Array.from(byId.values());
  }, [approvedUsers, remoteMembers]);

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
  }, [combinedUsers, currentUser.uid, memberSearch]);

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

    const invitedUsers =
      scopeType === 'invited'
        ? combinedUsers.filter((u) => selectedUids.includes(u.uid))
        : undefined;

    setBusy(true);
    try {
      const chatId = await createAdminGroup(currentUser, {
        name,
        scopeType,
        department,
        level,
        invitedUsers,
        allApprovedUsers: approvedUsers,
      });
      writeDraft(currentUser.uid, null);
      onCreated(chatId);
    } catch (err) {
      const raw = err instanceof Error ? err.message : '';
      const offline =
        !navigator.onLine || /failed to fetch|networkerror|load failed|typeerror/i.test(raw);
      setError(
        offline
          ? 'You appear to be offline. Check your connection and try again.'
          : raw || 'Unable to create group.'
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <GlassSheet
      open
      onClose={onClose}
      title="New group"
      size={scopeType === 'invited' || scopeType === 'deptLevel' ? 'tall' : 'default'}
      action={
        <button
          type="submit"
          form="create-group-form"
          /* Prototype parity: a group cannot be created unnamed, so the action
             stays visibly disabled until there is a name to create it with
             instead of failing after the tap. */
          disabled={busy || !name.trim()}
          className="gx-press inline-flex min-h-[44px] shrink-0 items-center rounded-full bg-brand-fill px-4 text-[14px] font-bold text-on-brand disabled:opacity-60"
        >
          {busy ? 'Creating…' : 'Create'}
        </button>
      }
    >
      <form id="create-group-form" onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label htmlFor="groupNameInput" className="block text-xs font-semibold text-ink-soft mb-1.5">
              Group Name
            </label>
            <input
              id="groupNameInput"
              type="text"
              required
              minLength={2}
              maxLength={120}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. SLT Final Year Project, SUG Executives, 100L Orientation"
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-line bg-sunken/70 dark:bg-sunken/80 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:bg-white dark:focus:bg-sunken focus:border-brand focus:ring-2 focus:ring-focus/15"
            />
          </div>

          <div>
            {/* A student only ever has one scope — private, invite-only — so a
                "choice" of one rendered as a lone green card that asks a
                question the reader cannot answer. Show the explanation only,
                and keep the picker for admins, who really do choose. */}
            {isAdmin ? (
              <span className="block text-xs font-semibold text-ink-soft mb-1.5">
                Who should be in this group?
              </span>
            ) : (
              <p className="mb-2 text-[12px] leading-snug text-ink-muted">
                Groups you create are private. Invite the people you want, and share the
                invite link with anyone else.
              </p>
            )}
            <div className={isAdmin ? 'grid grid-cols-2 gap-2' : 'hidden'}>
              {scopeOptions.map((opt) => {
                const active = scopeType === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setScopeType(opt.id)}
                    className={`min-h-[54px] p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                      active
                        ? 'border-transparent chip-selected'
                        : 'border-line bg-surface text-ink hover:border-line'
                    }`}
                  >
                    <p className={`text-[13px] font-bold ${active ? 'text-white' : 'text-ink'}`}>{opt.label}</p>
                    <p className={`mt-0.5 text-[12px] leading-snug ${active ? 'text-white/85' : 'text-ink-2'}`}>
                      {opt.hint}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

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
                <span className="text-xs font-semibold text-ink-soft">
                  {selectedUids.length === 0
                    ? 'Select Members'
                    : `Select Members (${selectedUids.length} selected)`}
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

              <p className="text-[12px] leading-snug text-ink-muted">
                They will get an invitation they can accept or decline.
              </p>

              <div className="relative">
                <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={memberSearch}
                  onChange={(e) => setMemberSearch(e.target.value)}
                  placeholder="Search approved people by name, ID, or dept..."
                  className="w-full min-h-[44px] pl-9 pr-3 rounded-xl border border-line bg-sunken/70 dark:bg-sunken/80 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:bg-white dark:focus:bg-sunken focus:border-brand"
                />
              </div>

              <div className="max-h-48 overflow-y-auto rounded-2xl border border-line divide-y divide-line">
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
                            fallbackClassName="bg-sunken text-ink-soft"
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-ink truncate">
                              {member.fullName}
                            </p>
                            <p className="text-[12px] text-ink-muted truncate">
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

          {error && (
            <div role="alert" className="rounded-xl bg-danger-bg dark:bg-danger-bg/50 border border-danger-line dark:border-danger/70 px-3.5 py-2.5 text-xs text-danger">
              {error}
            </div>
          )}

      </form>
    </GlassSheet>
  );
};
