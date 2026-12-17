import { DIRECTORY_ROLE_FILTERS, matchesDirectoryRole } from '../lib/directoryFilters';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  MessageCircle,
  Send,
  SlidersHorizontal,
  Users,
  X,
} from 'lucide-react';
import {
  findDmChat,
  listOutgoingStudyPartnerInvites,
  openOrCreateDmChat,
  setStudyPartnerInvite,
} from '../services/supabaseService';
import {
  AppUser,
  ChatThread,
  formatCompactLevelLabel,
  isUserOnline,
  ROLE_LABELS,
  STUDENT_LEVELS,
} from '../types';
import { RoleBadge } from './RoleBadge';
import { useFounderAccount } from '../hooks/useFounder';
import { formatOnlineCount } from '../utils/pluralise';
import { UserAvatar } from './UserAvatar';
import { UserProfileModal } from './UserProfileModal';
import { SkeletonRows } from './ui/DataState';
import { StateBlock } from './ui/StateBlock';
import { GlassSheet } from './ui/Glass';
import { haptic } from '../lib/haptics';

interface PeopleViewProps {
  currentUser: AppUser;
  approvedUsers: AppUser[];
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  chats?: ChatThread[];
  nowMs?: number;
  onlineUserIds?: Set<string>;
  hasMore?: boolean;
  loadingMore?: boolean;
  onLoadMore?: () => void;
  onStartDm: (chatId: string) => void;
  onStartVoiceCall?: (target: AppUser) => Promise<void> | void;
  /** Campus opens straight on study partners. */
  initialSegment?: 'all' | 'dept' | 'staff' | 'study';
  filtersOpen?: boolean;
  onFiltersOpenChange?: (open: boolean) => void;
  onActiveFiltersChange?: (active: boolean) => void;
  variant?: 'zipExplore' | 'partners';
  onOpenStudyPartners?: () => void;
}

function formatOfflineLastSeen(diffMs: number): string {
  const totalMinutes = Math.max(5, Math.floor(diffMs / 60_000));
  if (totalMinutes < 60) return `Last seen ${totalMinutes}m ago`;
  const totalHours = Math.floor(totalMinutes / 60);
  if (totalHours < 24) return `Last seen ${totalHours}h ago`;
  const totalDays = Math.floor(totalHours / 24);
  return `Last seen ${totalDays}d ago`;
}

export const PeopleView: React.FC<PeopleViewProps> = ({
  currentUser,
  approvedUsers,
  loading = false,
  error = null,
  onRetry,
  chats = [],
  nowMs = Date.now(),
  onlineUserIds,
  hasMore = false,
  loadingMore = false,
  onLoadMore,
  onStartDm,
  onStartVoiceCall,
  initialSegment = 'all',
  filtersOpen: filtersOpenProp,
  onFiltersOpenChange,
  onActiveFiltersChange,
  variant = 'zipExplore',
  onOpenStudyPartners,
}) => {
  const founderUid = useFounderAccount();
  const isPartners = variant === 'partners';
  const isZipExplore = variant === 'zipExplore';
  const [segment, setSegment] = useState<'all' | 'dept' | 'staff' | 'study'>(initialSegment);
  const [studyCourseFilter, setStudyCourseFilter] = useState('');
  const [partnerFilter, setPartnerFilter] = useState<'all' | 'online' | 'invited'>('all');
  const [studyLevelFilter, setStudyLevelFilter] = useState<string>('All');
  // Directory filters use profile attributes only; no ID-number queries or columns.
  const [facultyFilter, setFacultyFilter] = useState('All');
  const [roleFilter, setRoleFilter] = useState('All');
  const [localFiltersOpen, setLocalFiltersOpen] = useState(false);
  const controlledFilters = filtersOpenProp !== undefined;
  const moreFiltersOpen = controlledFilters ? filtersOpenProp : localFiltersOpen;
  const toggleMoreFilters = () => {
    const next = !moreFiltersOpen;
    if (!controlledFilters) setLocalFiltersOpen(next);
    onFiltersOpenChange?.(next);
  };
  const filtersActive =
    facultyFilter !== 'All' || studyLevelFilter !== 'All' || (roleFilter !== 'All' && roleFilter !== 'class_rep');

  useEffect(() => {
    onActiveFiltersChange?.(filtersActive);
  }, [filtersActive, onActiveFiltersChange]);

  const [invitedUids, setInvitedUids] = useState<Set<string>>(new Set());
  const [inviteBusyUid, setInviteBusyUid] = useState<string | null>(null);

  const [openingUid, setOpeningUid] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [profileModalUid, setProfileModalUid] = useState<string | null>(null);
  const [profileModalSnapshot, setProfileModalSnapshot] = useState<AppUser | null>(null);
  const dmBusyRef = useRef(false);
  const activeRef = useRef(true);
  const actorRef = useRef(currentUser.uid);
  actorRef.current = currentUser.uid;

  useEffect(() => {
    activeRef.current = true;
    return () => {
      activeRef.current = false;
    };
  }, []);

  useEffect(() => {
    setOpeningUid(null); setActionError(null);
    setProfileModalUid(null); setProfileModalSnapshot(null);
    setInvitedUids(new Set());
  }, [currentUser.uid]);

  useEffect(() => {
    if (!isPartners) return;
    let live = true;
    listOutgoingStudyPartnerInvites(currentUser.uid)
      .then((ids) => { if (live) setInvitedUids(new Set(ids)); })
      .catch((error) => {
        if (live) setActionError(error instanceof Error ? error.message : 'Could not load study invites.');
      });
    return () => { live = false; };
  }, [isPartners, currentUser.uid]);

  const toggleStudyInvite = async (person: AppUser) => {
    const inviting = !invitedUids.has(person.uid);
    setInviteBusyUid(person.uid);
    setActionError(null);
    try {
      await setStudyPartnerInvite(currentUser.uid, person.uid, inviting);
      setInvitedUids((existing) => {
        const next = new Set(existing);
        if (inviting) next.add(person.uid);
        else next.delete(person.uid);
        return next;
      });
      const firstName = person.fullName.trim().split(/\s+/)[0] || 'them';
      window.dispatchEvent(new CustomEvent('gsu:toast', {
        detail: { text: inviting ? `Study invite sent to ${firstName}` : 'Invite withdrawn', tone: 'success' },
      }));
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Could not update study invite.');
    } finally {
      setInviteBusyUid(null);
    }
  };

  const combinedDirectory = approvedUsers;

  const selectedProfileUser = useMemo(() => {
    if (!profileModalUid) return null;
    return combinedDirectory.find((u) => u.uid === profileModalUid) || profileModalSnapshot;
  }, [combinedDirectory, profileModalUid, profileModalSnapshot]);

  const selectedProfileDmChat = useMemo(() => {
    if (!selectedProfileUser) return null;
    return findDmChat(chats, currentUser.uid, selectedProfileUser.uid);
  }, [chats, currentUser.uid, selectedProfileUser]);

  const myCourseSet = useMemo(
    () => new Set((currentUser.studyCourses || []).map((c) => c.toUpperCase())),
    [currentUser.studyCourses]
  );

  const filteredUsers = useMemo(() => {
    const courseFilterUpper = studyCourseFilter.trim().toUpperCase();

    const list = combinedDirectory
      .filter((u) => u.uid !== currentUser.uid)
      .filter((u) => {
        if (segment === 'dept') return u.department === currentUser.department;
        if (!isPartners && segment === 'staff') {
          return u.role === 'lecturer';
        }
        if (isPartners || segment === 'study') {
          if (u.accountType === 'staff' && (!u.studyCourses || u.studyCourses.length === 0)) {
            return false;
          }
          if (isPartners && !(u.studyCourses || []).some((course) => myCourseSet.has(course.toUpperCase()))) return false;
          if (studyLevelFilter !== 'All' && u.level !== studyLevelFilter) {
            return false;
          }
          if (courseFilterUpper) {
            const courses = u.studyCourses || [];
            const matchesCourse = courses.some((c) =>
              c.toUpperCase().includes(courseFilterUpper)
            );
            if (!matchesCourse) return false;
          }
        }
        return true;
      })
      .filter((u) => {
        if (facultyFilter !== 'All' && (u.faculty || '') !== facultyFilter) return false;
        if (!matchesDirectoryRole(u, roleFilter)) return false;
        // Level applies to the whole directory, not only the study-partners
        // list. It used to be checked inside that one branch, so the Filters
        // sheet could offer a Level row that changed nothing here.
        if (studyLevelFilter !== 'All' && (u.level || '') !== studyLevelFilter) return false;
        return true;
      });

    if (isPartners || segment === 'study') {
      return [...list].sort((a, b) => {
        const aCourses = a.studyCourses || [];
        const bCourses = b.studyCourses || [];
        const aShared = aCourses.filter((c) => myCourseSet.has(c.toUpperCase())).length;
        const bShared = bCourses.filter((c) => myCourseSet.has(c.toUpperCase())).length;
        if (bShared !== aShared) return bShared - aShared;
        if ((bCourses.length > 0 ? 1 : 0) !== (aCourses.length > 0 ? 1 : 0)) {
          return (bCourses.length > 0 ? 1 : 0) - (aCourses.length > 0 ? 1 : 0);
        }
        const aSameDept = a.department === currentUser.department ? 1 : 0;
        const bSameDept = b.department === currentUser.department ? 1 : 0;
        if (bSameDept !== aSameDept) return bSameDept - aSameDept;
        return a.fullName.localeCompare(b.fullName);
      });
    }

    return list.sort((a, b) => a.fullName.localeCompare(b.fullName));
  }, [
    isPartners,
    combinedDirectory,
    currentUser.uid,
    currentUser.department,
    segment,
    studyCourseFilter,
    studyLevelFilter,
    facultyFilter,
    roleFilter,
    myCourseSet,
  ]);

  const checkOnline = (u: AppUser) =>
    onlineUserIds ? onlineUserIds.has(u.uid) : isUserOnline(u.lastSeen, nowMs);

  const onlineCount = useMemo(
    () =>
      filteredUsers.filter((u) =>
        onlineUserIds ? onlineUserIds.has(u.uid) : isUserOnline(u.lastSeen, nowMs)
      ).length,
    [filteredUsers, onlineUserIds, nowMs]
  );

  const partnerUsers = useMemo(() => {
    if (!isPartners || partnerFilter === 'all') return filteredUsers;
    if (partnerFilter === 'online') return filteredUsers.filter(checkOnline);
    return filteredUsers.filter((person) => invitedUids.has(person.uid));
  }, [filteredUsers, isPartners, partnerFilter, invitedUids, onlineUserIds, nowMs]);

  const handleMessage = async (target: AppUser) => {
    if (dmBusyRef.current) return;
    dmBusyRef.current = true;
    const actor = currentUser.uid;
    setActionError(null);
    setOpeningUid(target.uid);
    try {
      const chatId = await openOrCreateDmChat(currentUser, target);
      if (activeRef.current && actorRef.current === actor) onStartDm(chatId);
    } catch (err) {
      if (activeRef.current && actorRef.current === actor) setActionError(
        err instanceof Error ? err.message : 'Unable to start direct message.'
      );
    } finally {
      dmBusyRef.current = false;
      if (activeRef.current && actorRef.current === actor) setOpeningUid(null);
    }
  };


  return (
    <div className={isZipExplore ? "space-y-3" : "space-y-4"}>
      {actionError && (
        <div
          role="alert"
          className="rounded-2xl bg-danger-bg dark:bg-danger-bg/50 border border-danger-line dark:border-danger/70 px-4 py-2.5 text-xs text-danger flex items-center justify-between gap-2"
        >
          <span>{actionError}</span>
          <button
            type="button"
            onClick={() => setActionError(null)}
            aria-label="Dismiss error"
            className="-my-1.5 -mr-2 grid h-11 w-11 shrink-0 place-items-center rounded-full text-danger hover:text-danger hover:text-danger-line cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {!isPartners && <>
      {facultyFilter !== 'All' && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex min-h-[44px] items-center gap-1 rounded-full bg-tint-bg pl-3.5 pr-0.5 text-[13px] font-semibold text-brand">
            {facultyFilter}
            <button
              type="button"
              onClick={() => setFacultyFilter('All')}
              aria-label={`Clear ${facultyFilter} faculty filter`}
              className="grid h-11 w-11 place-items-center rounded-full hover:bg-brand/10"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </span>
          <button
            type="button"
            onClick={toggleMoreFilters}
            className="inline-flex min-h-[44px] items-center rounded-full px-3 text-[13px] font-semibold text-ink-2 hover:text-ink"
          >
            Edit filters
          </button>
        </div>
      )}

      {(studyLevelFilter !== 'All' || (roleFilter !== 'All' && roleFilter !== 'class_rep')) && (
        <div className="flex flex-wrap gap-2" aria-label="Active directory filters">
          {studyLevelFilter !== 'All' && <button type="button" aria-label="Clear level filter" onClick={() => setStudyLevelFilter('All')} className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-tint-bg px-4 text-[13px] font-semibold text-brand">{studyLevelFilter} Level <X className="h-4 w-4" aria-hidden="true" /></button>}
          {roleFilter !== 'All' && roleFilter !== 'class_rep' && <button type="button" aria-label="Clear role filter" onClick={() => setRoleFilter('All')} className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-tint-bg px-4 text-[13px] font-semibold text-brand">{DIRECTORY_ROLE_FILTERS.find(option => option.value === roleFilter)?.label || ROLE_LABELS[roleFilter as keyof typeof ROLE_LABELS] || roleFilter} <X className="h-4 w-4" aria-hidden="true" /></button>}
        </div>
      )}
      <GlassSheet
        open={moreFiltersOpen}
        onClose={() => {
          if (!controlledFilters) setLocalFiltersOpen(false);
          onFiltersOpenChange?.(false);
        }}
        title="Filters"
        footer={
          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={() => {
                haptic('light');
                setFacultyFilter('All');
                setRoleFilter('All');
                setStudyLevelFilter('All');
              }}
              className="min-h-[50px] flex-1 rounded-full bg-fill text-[17px] font-bold text-ink"
            >
              Reset
            </button>
            <button
              type="button"
              onClick={() => {
                haptic('medium');
                if (!controlledFilters) setLocalFiltersOpen(false);
                onFiltersOpenChange?.(false);
              }}
              className="min-h-[50px] flex-1 rounded-full bg-brand-fill text-[17px] font-bold text-on-brand"
            >
              Show results
            </button>
          </div>
        }
      >
        <div className={isZipExplore ? "space-y-3" : "space-y-4"}>
          <div className="space-y-1.5">
            <span className="block px-1 text-[13px] font-bold uppercase tracking-[0.05em] text-ink-2">Faculty</span>
            <div className="-mx-1 flex flex-wrap gap-2 px-1 pb-0.5">
              {[
                { value: 'All', label: 'All' },
                ...Array.from(
                  new Set(approvedUsers.map((u) => u.faculty).filter((f): f is string => Boolean(f)))
                )
                  .sort()
                  .map((faculty) => ({ value: faculty, label: faculty })),
              ].map((option) => {
                const on = facultyFilter === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={on}
                    onClick={() => {
                      haptic('selection');
                      setFacultyFilter(option.value);
                    }}
                    className={`hit-44 inline-flex h-9 min-h-9 shrink-0 items-center rounded-full px-[14px] text-[14px] font-normal transition-colors ${
                      on ? 'chip-selected' : 'bg-surface text-ink'
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="block px-1 text-[13px] font-bold uppercase tracking-[0.05em] text-ink-2">Role</span>
            <div className="flex flex-wrap gap-2">
              {DIRECTORY_ROLE_FILTERS.map(
                (option) => {
                  const on = roleFilter === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={on}
                      onClick={() => {
                        haptic('selection');
                        setRoleFilter(option.value);
                      }}
                      className={`hit-44 inline-flex h-9 min-h-9 shrink-0 items-center rounded-full px-[14px] text-[14px] font-normal transition-colors ${
                        on ? 'chip-selected' : 'bg-surface text-ink'
                      }`}
                    >
                      {option.label}
                    </button>
                  );
                }
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="block px-1 text-[13px] font-bold uppercase tracking-[0.05em] text-ink-2">Level</span>
            <div className="flex flex-wrap gap-2">
              {(['All', ...STUDENT_LEVELS] as string[]).map((lvl) => {
                const on = studyLevelFilter === lvl;
                return (
                  <button
                    key={lvl}
                    type="button"
                    aria-pressed={on}
                    onClick={() => {
                      haptic('selection');
                      setStudyLevelFilter(lvl);
                    }}
                    className={`hit-44 inline-flex h-9 min-h-9 shrink-0 items-center rounded-full px-[14px] text-[14px] font-normal transition-colors ${
                      on ? 'chip-selected' : 'bg-surface text-ink'
                    }`}
                  >
                    {lvl === 'All' ? 'All' : `${lvl}L`}
                  </button>
                );
              })}
            </div>
          </div>
          <p className="text-[12px] leading-snug text-ink-2">Filters apply immediately to the loaded directory.</p>
        </div>
      </GlassSheet>
      </>}

      {isPartners && (
        <>
          <div className="flex items-center justify-between gap-2 px-1">
            <h2 className="text-[20px] font-semibold tracking-[-0.02em] text-ink">Matches</h2>
            <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-2" aria-live="polite">
              <span className={`h-2 w-2 rounded-full ${onlineCount > 0 ? 'bg-brand-fill animate-pulse' : 'bg-line-strong'}`} />
              {formatOnlineCount(onlineCount)}
            </span>
          </div>
          <div className="flex items-center gap-3 rounded-[18px] bg-tint-bg px-4 py-3.5 text-tint-text">
            <Users className="h-[22px] w-[22px] shrink-0" aria-hidden="true" />
            <p className="text-[14px] font-medium leading-snug">People in your courses who opened their study profile. Say hi and set a time.</p>
          </div>
          <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4" role="tablist" aria-label="Filter study partners">
            {([
              { id: 'all', label: 'All', count: filteredUsers.length },
              { id: 'online', label: 'Online', count: onlineCount },
              { id: 'invited', label: 'Invited', count: filteredUsers.filter((person) => invitedUids.has(person.uid)).length },
            ] as const).map((filter) => (
              <button key={filter.id} type="button" role="tab" aria-selected={partnerFilter === filter.id} tabIndex={partnerFilter === filter.id ? 0 : -1} onClick={() => { haptic('light'); setPartnerFilter(filter.id); }} className={`hit-44 inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-[15px] text-[14px] font-semibold ${partnerFilter === filter.id ? 'bg-brand-fill text-on-brand' : 'bg-fill text-ink-2'}`}>
                {filter.label}<span className="text-[12px] opacity-75">{filter.count}</span>
              </button>
            ))}
          </div>
        </>
      )}
      {!isPartners && <div
        className={isZipExplore ? "no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-2" : "no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 py-0.5"}
        role={isZipExplore ? "group" : "tablist"}
        aria-label="Directory sections"
      >
          {[
                { id: 'all', label: 'All', active: segment === 'all' && roleFilter !== 'class_rep', pick: () => { setSegment('all'); setRoleFilter('All'); } },
                { id: 'dept', label: 'My dept', active: segment === 'dept', pick: () => { setSegment('dept'); setRoleFilter('All'); } },
                { id: 'reps', label: 'Class reps', active: segment === 'all' && roleFilter === 'class_rep', pick: () => { setSegment('all'); setRoleFilter('class_rep'); } },
                { id: 'staff', label: 'Lecturers', active: segment === 'staff', pick: () => { setSegment('staff'); setRoleFilter('All'); } },
                { id: 'study', label: 'Study buddies', active: segment === 'study', pick: () => { setSegment('study'); setRoleFilter('All'); } },
              ].map((chip) => (
            <button
              key={chip.id}
              type="button"
              role={isZipExplore ? undefined : "tab"}
              aria-pressed={isZipExplore ? chip.active : undefined}
              aria-selected={isZipExplore ? undefined : chip.active}
              tabIndex={isZipExplore ? undefined : chip.active ? 0 : -1}
              onKeyDown={(event) => {
                const buttons = Array.from(event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]') || []);
                const i = buttons.indexOf(event.currentTarget);
                const next = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 : event.key === 'ArrowRight' ? (i + 1) % buttons.length : event.key === 'ArrowLeft' ? (i + buttons.length - 1) % buttons.length : -1;
                if (next < 0) return;
                event.preventDefault(); buttons[next].click(); buttons[next].focus(); buttons[next].scrollIntoView({ block: 'nearest', inline: 'nearest' });
              }}
              onClick={() => {
                haptic('light');
                chip.pick();
              }}
              className={`shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full text-[15px] font-semibold transition-colors ${
                isZipExplore
                  ? `hit-44 inline-flex h-9 min-h-9 px-[15px] ${chip.active ? 'bg-brand-fill text-on-brand' : 'bg-fill text-ink-2'}`
                  : `inline-flex min-h-[44px] px-[15px] ${chip.active ? 'bg-brand-fill text-on-brand' : 'bg-fill text-ink-2'}`
              }`}
            >
              {chip.label}
            </button>
          ))}
          {isZipExplore && segment === 'study' && onOpenStudyPartners && (
            <button
              type="button"
              onClick={() => {
                haptic('light');
                onOpenStudyPartners();
              }}
              className="inline-flex min-h-[44px] shrink-0 items-center rounded-full px-3 text-[14px] font-semibold text-brand"
            >
              Edit courses
            </button>
          )}
        </div>}

      {loading && approvedUsers.length === 0 ? (
        <SkeletonRows label={isPartners ? 'Loading study partners…' : 'Loading campus directory…'} rows={isPartners ? 4 : 5} className={isZipExplore ? "mx-4" : "-mx-4"} />
      ) : error && approvedUsers.length === 0 ? (
        isZipExplore ? (
          <div role="alert" className="mx-4 mt-1 flex items-center gap-3 rounded-[14px] bg-danger-bg px-3.5 py-3 text-danger">
            <Users className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-semibold">Couldn’t load this right now</span>
              <span className="block text-[13px] leading-snug text-ink-2">Check your connection and try again.</span>
            </span>
            {onRetry && <button type="button" onClick={onRetry} className="min-h-[44px] shrink-0 rounded-full bg-surface px-3 text-[14px] font-semibold text-ink">Retry</button>}
          </div>
        ) : (
          <div className="rounded-[22px] bg-surface ring-[0.5px] ring-line">
            <StateBlock kind="error" title="Could not load campus directory" body={error} actionLabel={onRetry ? 'Try again' : undefined} onAction={onRetry} />
          </div>
        )
      ) : partnerUsers.length === 0 ? (
        <div className={`${isZipExplore ? 'mx-4' : ''} overflow-hidden rounded-[22px] bg-surface shadow-[0_0_0_0.5px_var(--line)]`}>
          <StateBlock
            kind="empty"
            icon={isPartners ? BookOpen : Users}
            title={isPartners ? 'No study partners yet' : 'No matching members'}
            body={
              isPartners
                ? 'People who share your courses and opened their study profile will appear here.'
                : segment === 'study'
                  ? 'Add your courses above or clear the course and level filters to meet more study partners.'
                  : 'Try another name, or change the faculty or role filter.'
            }
            actionLabel="Clear filters"
            onAction={() => { setFacultyFilter('All'); setRoleFilter('All'); setStudyLevelFilter('All'); setStudyCourseFilter(''); setSegment('all'); }}
          />
        </div>
      ) : (
        <>
        <div className={`${isPartners ? 'grp people-partners shadow-[0_0_0_0.5px_var(--line)]' : isZipExplore ? 'mx-4 shadow-[0_0_0_0.5px_var(--line)]' : 'ring-[0.5px] ring-line'} overflow-hidden rounded-[22px] bg-surface`}>
          {partnerUsers.map((person, rowIndex) => {
            const lastSeenMs = person.lastSeen?.toMillis() ?? null;
            const diffMs = lastSeenMs !== null ? Math.max(0, nowMs - lastSeenMs) : null;
            const recentlyActive = checkOnline(person);
            const statusTooltip = recentlyActive
              ? 'Online · Active now'
              : diffMs !== null
                ? `Offline · ${formatOfflineLastSeen(diffMs)}`
                : 'Offline';
            const personCourses = person.studyCourses || [];
            const sharedCourses = personCourses.filter((course) => myCourseSet.has(course.toUpperCase()));
            const sharedCourse = sharedCourses[0];

            return (
              <div
                key={person.uid}
                className={`${isPartners ? 'grp-row relative flex min-h-[52px] items-center gap-3 px-4 py-3' : 'relative flex min-h-[72px] gap-3 px-4 py-3'} ${rowIndex > 0 ? 'before:absolute before:left-4 before:right-4 before:top-0 before:h-px before:bg-line' : ''} transition-colors hover:bg-fill/60`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setProfileModalSnapshot(person);
                    setProfileModalUid(person.uid);
                  }}
                  aria-label={`Open ${person.fullName}'s profile`}
                  className={isPartners || isZipExplore ? "relative grid h-12 w-12 shrink-0 place-items-center rounded-full" : "relative -m-1 grid min-h-[52px] min-w-[52px] shrink-0 place-items-center rounded-full p-0.5"}
                >
                  <span className="relative block">
                    <UserAvatar
                      name={person.fullName}
                      photoURL={person.photoURL}
                      avatarId={person.avatarId}
                      size="chat"
                      roundedClass="rounded-full"
                      className={isPartners || isZipExplore ? '!h-[48px] !w-[48px]' : '!h-11 !w-11'}
                    />
                    {/* Presence is shown only for currently online classmates. */}
                    {recentlyActive && (
                      <span
                        title={statusTooltip}
                        aria-label="Online now"
                        className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-brand-fill ring-2 ring-surface"
                      />
                    )}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setProfileModalSnapshot(person);
                    setProfileModalUid(person.uid);
                  }}
                  className="min-h-[44px] min-w-0 flex-1 py-0.5 text-left"
                >
                  <span className="flex min-w-0 flex-wrap items-center gap-1.5">
                    <span className={`min-w-0 leading-tight text-ink ${isZipExplore ? 'block truncate whitespace-nowrap text-[17px] font-semibold' : isPartners ? 't-head text-[15px] font-semibold' : 'text-[17px] font-semibold'}`} style={isPartners ? { fontSize: '15px', fontWeight: 600 } : undefined}>
                      {person.fullName}
                    </span>
                    {!isPartners && <RoleBadge role={person.role} founder={Boolean(founderUid && founderUid === person.uid)} />}
                  </span>
                  <span className={`mt-0.5 block ${isZipExplore ? 'truncate whitespace-nowrap text-[13px] leading-[1.3]' : isPartners ? 'l2 t-foot break-words' : 'break-words text-[13px] leading-[1.3]'} text-ink-2`}>
                    {isPartners
                      ? `${person.department || 'GSU'} · ${formatCompactLevelLabel(person.level, person.is_alumni)}`
                      : `${person.department} · ${formatCompactLevelLabel(person.level, person.is_alumni)}${
                          recentlyActive
                            ? ' · Online'
                            : segment === 'study' && sharedCourse
                              ? ` · ${sharedCourse}`
                              : ''
                        }`}
                  </span>
                  {isPartners && sharedCourses.length > 0 && (
                    <span className="mt-1 flex flex-wrap gap-1" aria-label="Shared courses">
                      {sharedCourses.map((course) => (
                        <span key={course} className="t-cap inline-flex h-[22px] items-center rounded-[11px] bg-tint-bg px-2 font-semibold text-tint-text">{course}</span>
                      ))}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                onClick={() => isPartners ? void toggleStudyInvite(person) : handleMessage(person)}
                disabled={isPartners ? inviteBusyUid === person.uid : openingUid !== null}
                aria-label={isPartners
                  ? `${invitedUids.has(person.uid) ? 'Withdraw invite to' : 'Invite'} ${person.fullName}`
                  : `${isZipExplore ? 'Connect with' : segment === 'study' ? 'Message study buddy' : 'Message'} ${person.fullName}`}
                title={`${isZipExplore ? 'Connect with' : isPartners ? (invitedUids.has(person.uid) ? 'Withdraw invite from' : 'Invite') : 'Message'} ${person.fullName}`}
                data-dir-message={isPartners ? undefined : 'true'}
                className={`inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full font-semibold disabled:opacity-60 ${
                  isZipExplore ? 'hit-44 h-9 min-h-9 w-[86px] px-2 text-[15px] bg-tint-bg text-tint-text' : isPartners ? `hit-44 t-sub h-9 min-h-[36px] px-3.5 ${invitedUids.has(person.uid) ? 'bg-brand-fill text-on-brand' : 'bg-tint-bg text-tint-text'}` : 'min-h-[44px] bg-tint-bg px-3.5 text-[14px] text-tint-text'
                }`} style={isPartners ? { fontSize: '14px' } : undefined}
              >
                {isPartners ? <>{invitedUids.has(person.uid) ? <Check className="h-4 w-4" aria-hidden="true" /> : <Send className="h-4 w-4" aria-hidden="true" />}{inviteBusyUid === person.uid ? '…' : invitedUids.has(person.uid) ? 'Invited' : 'Invite'}</> : <>{!isZipExplore && <MessageCircle className="h-4 w-4" aria-hidden="true" />}{openingUid === person.uid ? 'Opening…' : isZipExplore ? 'Connect' : 'Message'}</>}
              </button>
              </div>
            );
          })}
        </div>

        {hasMore && onLoadMore && (
          <div className="flex justify-center pt-1">
            <button
              type="button"
              disabled={loadingMore}
              onClick={onLoadMore}
              className="min-h-[44px] rounded-full bg-fill px-5 text-[13px] font-semibold text-ink disabled:opacity-60"
            >
              {loadingMore ? 'Loading more...' : 'Load more members'}
            </button>
          </div>
        )}
        </>
      )}

      {selectedProfileUser && (
        <UserProfileModal
          currentUser={currentUser}
          targetUser={selectedProfileUser}
          dmChat={selectedProfileDmChat}
          nowMs={nowMs}
          isOnline={onlineUserIds ? onlineUserIds.has(selectedProfileUser.uid) : undefined}
          onClose={() => {
            setProfileModalUid(null);
            setProfileModalSnapshot(null);
          }}
          onMessage={handleMessage}
          onVoiceCall={onStartVoiceCall}
        />
      )}
    </div>
  );
};
