import React, { useEffect, useMemo, useState } from 'react';
import { Check, Search, Users, X } from 'lucide-react';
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
import { OverlayPortal } from './ui/OverlayPortal';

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
  const createGroupTitleId = React.useId();

  const isAdmin = isAdminUser(currentUser);
  const scopeOptions = isAdmin ? SCOPE_OPTIONS : SCOPE_OPTIONS.filter((o) => o.id === 'invited');
  const [name, setName] = useState('');
  const [scopeType, setScopeType] = useState<CustomGroupScope>(isAdmin ? 'all' : 'invited');
  const [department, setDepartment] = useState(
    currentUser.department || departments[0]?.name || 'Computer Science'
  );
  const [level, setLevel] = useState<AcademicLevel>('100');
  const [memberSearch, setMemberSearch] = useState('');
  const [remoteMembers, setRemoteMembers] = useState<AppUser[] | null>(null);
  const [selectedUids, setSelectedUids] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
      onCreated(chatId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create group.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <OverlayPortal>
    <div className="scrim-soft flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div
        className="w-full sm:max-w-lg lg lg-sheet sheet-rise rounded-t-3xl sm:rounded-3xl p-6 space-y-4 max-h-[92dvh] overflow-y-auto"
        role="dialog"
        aria-modal="true"
        aria-labelledby={createGroupTitleId}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-brand-subtle dark:bg-brand-subtle/60 text-brand flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
            <h3 id={createGroupTitleId} className="text-base font-bold text-ink">Create Group</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close create group modal"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-ink-2 hover:bg-sunken"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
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
            <span className="block text-xs font-semibold text-ink-soft mb-1.5">
              Who should be in this group?
            </span>
            {!isAdmin && (
              <p className="mb-2 text-[12px] leading-snug text-ink-muted">
                Groups you create are private. Invite the people you want, and share the
                invite link with anyone else.
              </p>
            )}
            <div className="grid grid-cols-2 gap-2">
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
                    <p className="text-[13px] font-bold">{opt.label}</p>
                    <p className={`mt-0.5 text-[12px] leading-snug ${active ? 'text-bg/75' : 'text-ink-2'}`}>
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
                  <label
                    htmlFor="groupLevelSelect"
                    className="block text-xs font-semibold text-ink-soft mb-1.5"
                  >
                    Level
                  </label>
                  <select
                    id="groupLevelSelect"
                    value={level}
                    onChange={(e) => setLevel(e.target.value as AcademicLevel)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-line bg-sunken/70 dark:bg-sunken/80 text-sm text-ink focus:outline-none focus:bg-white dark:focus:bg-sunken focus:border-brand"
                  >
                    {STUDENT_LEVELS.map((lvl) => (
                      <option key={lvl} value={lvl}>
                        {lvl} Level
                      </option>
                    ))}
                    <option value="Staff">Staff / Lecturers</option>
                  </select>
                </div>
              )}
            </div>
          )}

          {scopeType === 'invited' && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-ink-soft">
                  Select Members ({selectedUids.length} selected)
                </span>
                {selectedUids.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedUids([])}
                    className="text-xs font-semibold text-ink-muted hover:text-ink dark:hover:text-ink-soft cursor-pointer"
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
                            roundedClass="rounded-xl"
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
                          className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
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
            <div className="rounded-xl bg-danger-bg dark:bg-danger-bg/50 border border-danger-line dark:border-danger/70 px-3.5 py-2.5 text-xs text-danger">
              {error}
            </div>
          )}

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 min-h-[44px] rounded-xl border border-line text-sm font-semibold text-ink-soft hover:bg-sunken cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="flex-1 min-h-[44px] rounded-xl bg-brand hover:bg-brand-strong disabled:opacity-60 text-on-brand text-sm font-semibold cursor-pointer"
            >
              {busy ? 'Creating...' : 'Create Group'}
            </button>
          </div>
        </form>
      </div>
    </div>
    </OverlayPortal>
  );
};
