import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  MapPin,
  MessageCircle,
  Plus,
  Search,
  SlidersHorizontal,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import {
  findDmChat,
  openOrCreateDmChat,
  searchPeople,
  updateOwnStudyProfile,
  updateUserRoleAndStatus,
} from '../services/supabaseService';
import {
  AppUser,
  ASSIGNABLE_USER_ROLES,
  ChatThread,
  formatCompactLevelLabel,
  isAdminUser,
  isUserOnline,
  ROLE_LABELS,
  STUDENT_LEVELS,
  USER_ROLES,
  UserRole,
} from '../types';
import { RoleBadge } from './RoleBadge';
import { useFounderAccount } from '../hooks/useFounder';
import { UserAvatar } from './UserAvatar';
import { UserProfileModal } from './UserProfileModal';
import { SectionTitle } from './ui/SectionTitle';
import { haptic } from '../lib/haptics';

interface PeopleViewProps {
  currentUser: AppUser;
  approvedUsers: AppUser[];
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
  chats = [],
  nowMs = Date.now(),
  onlineUserIds,
  hasMore = false,
  loadingMore = false,
  onLoadMore,
  onStartDm,
  onStartVoiceCall,
  initialSegment = 'all',
}) => {
  const isAdmin = isAdminUser(currentUser);
  const founderUid = useFounderAccount();
  const [search, setSearch] = useState('');
  const [remoteSearchUsers, setRemoteSearchUsers] = useState<AppUser[] | null>(null);
  const [searchingRemote, setSearchingRemote] = useState(false);
  const [segment, setSegment] = useState<'all' | 'dept' | 'staff' | 'study'>(initialSegment);
  const [studyCourseFilter, setStudyCourseFilter] = useState('');
  const [studyLevelFilter, setStudyLevelFilter] = useState<string>('All');
  // Directory filters: name search only; no ID-number queries or columns.
  const [facultyFilter, setFacultyFilter] = useState('All');
  const [roleFilter, setRoleFilter] = useState('All');
  const [moreFiltersOpen, setMoreFiltersOpen] = useState(false);

  const [myCourses, setMyCourses] = useState<string[]>(currentUser.studyCourses || []);
  const [newCourseInput, setNewCourseInput] = useState('');
  const [myStudySpot, setMyStudySpot] = useState(currentUser.studySpot || '');
  const [savingStudyProfile, setSavingStudyProfile] = useState(false);
  const [studySavedBanner, setStudySavedBanner] = useState(false);

  const [openingUid, setOpeningUid] = useState<string | null>(null);
  const [updatingRoleUid, setUpdatingRoleUid] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [profileModalUid, setProfileModalUid] = useState<string | null>(null);
  const [profileModalSnapshot, setProfileModalSnapshot] = useState<AppUser | null>(null);
  const studyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (studyTimerRef.current) window.clearTimeout(studyTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const trimmed = search.trim();
    if (trimmed.length < 2) {
      setRemoteSearchUsers(null);
      setSearchingRemote(false);
      return;
    }
    let cancelled = false;
    setSearchingRemote(true);
    const timer = window.setTimeout(async () => {
      try {
        const matches = await searchPeople(trimmed);
        if (!cancelled) setRemoteSearchUsers(matches);
      } catch {
        if (!cancelled) setRemoteSearchUsers(null);
      } finally {
        if (!cancelled) setSearchingRemote(false);
      }
    }, 280);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [search]);

  useEffect(() => {
    setMyCourses(currentUser.studyCourses || []);
    setMyStudySpot(currentUser.studySpot || '');
  }, [currentUser.studyCourses, currentUser.studySpot]);

  const combinedDirectory = useMemo(() => {
    if (!remoteSearchUsers || remoteSearchUsers.length === 0) return approvedUsers;
    const byId = new Map<string, AppUser>();
    approvedUsers.forEach((u) => byId.set(u.uid, u));
    remoteSearchUsers.forEach((u) => byId.set(u.uid, u));
    return Array.from(byId.values());
  }, [approvedUsers, remoteSearchUsers]);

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
    const q = search.trim().toLowerCase();
    const courseFilterUpper = studyCourseFilter.trim().toUpperCase();

    const list = combinedDirectory
      .filter((u) => u.uid !== currentUser.uid)
      .filter((u) => {
        if (segment === 'dept') return u.department === currentUser.department;
        if (segment === 'staff') {
          return u.accountType === 'staff' || u.role === 'lecturer' || isAdminUser(u);
        }
        if (segment === 'study') {
          if (u.accountType === 'staff' && (!u.studyCourses || u.studyCourses.length === 0)) {
            return false;
          }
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
        if (roleFilter !== 'All' && u.role !== roleFilter) return false;
        if (!q) return true;
        return (
          u.fullName.toLowerCase().includes(q) ||
          (u.department || '').toLowerCase().includes(q) ||
          (u.faculty || '').toLowerCase().includes(q) ||
          (u.studyCourses || []).some((c) => c.toLowerCase().includes(q))
        );
      });

    if (segment === 'study') {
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
    combinedDirectory,
    currentUser.uid,
    currentUser.department,
    search,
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

  const studyBuddyRail = useMemo(() => {
    const peers = combinedDirectory.filter(
      (u) =>
        u.uid !== currentUser.uid &&
        !(u.accountType === 'staff' && (!u.studyCourses || u.studyCourses.length === 0)),
    );
    const sharedCount = (u: AppUser) =>
      (u.studyCourses || []).filter((c) => myCourseSet.has(c.toUpperCase())).length;
    const ranked = [...peers].sort((a, b) => {
      const sharedDiff = sharedCount(b) - sharedCount(a);
      if (sharedDiff !== 0) return sharedDiff;
      const deptDiff =
        (b.department === currentUser.department ? 1 : 0) -
        (a.department === currentUser.department ? 1 : 0);
      if (deptDiff !== 0) return deptDiff;
      const onlineA = onlineUserIds?.has(a.uid) ? 1 : 0;
      const onlineB = onlineUserIds?.has(b.uid) ? 1 : 0;
      return onlineB - onlineA || a.fullName.localeCompare(b.fullName);
    });
    return ranked.slice(0, 8);
  }, [combinedDirectory, currentUser.uid, currentUser.department, myCourseSet, onlineUserIds]);

  const showBuddyRail =
    segment === 'all' &&
    !search.trim() &&
    facultyFilter === 'All' &&
    roleFilter === 'All' &&
    studyBuddyRail.length > 0;

  const handleMessage = async (target: AppUser) => {
    setActionError(null);
    setOpeningUid(target.uid);
    try {
      const chatId = await openOrCreateDmChat(currentUser, target);
      onStartDm(chatId);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Unable to start direct message.'
      );
    } finally {
      setOpeningUid(null);
    }
  };

  const handleRoleChange = async (targetUid: string, role: UserRole) => {
    setActionError(null);
    setUpdatingRoleUid(targetUid);
    try {
      await updateUserRoleAndStatus(targetUid, { role });
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Unable to update member role.'
      );
    } finally {
      setUpdatingRoleUid(null);
    }
  };

  const handleAddCourseChip = () => {
    const clean = newCourseInput.trim().toUpperCase().replace(/\s+/g, ' ').slice(0, 20);
    if (clean.length < 2) return;
    if (myCourses.includes(clean) || myCourses.length >= 8) {
      setNewCourseInput('');
      return;
    }
    setMyCourses((prev) => [...prev, clean]);
    setNewCourseInput('');
  };

  const handleSaveStudyProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingStudyProfile) return;
    setActionError(null);
    const pendingClean = newCourseInput.trim().toUpperCase().replace(/\s+/g, ' ').slice(0, 20);
    const finalCourses =
      pendingClean.length >= 2 && !myCourses.includes(pendingClean) && myCourses.length < 8
        ? [...myCourses, pendingClean]
        : myCourses;
    if (pendingClean.length >= 2) setNewCourseInput('');
    setSavingStudyProfile(true);
    try {
      await updateOwnStudyProfile(currentUser.uid, finalCourses, myStudySpot);
      setMyCourses(finalCourses);
      setStudySavedBanner(true);
      if (studyTimerRef.current) window.clearTimeout(studyTimerRef.current);
      studyTimerRef.current = window.setTimeout(() => setStudySavedBanner(false), 3000);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Unable to save study profile.'
      );
    } finally {
      setSavingStudyProfile(false);
    }
  };

  return (
    <div className="space-y-4">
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
            className="text-danger hover:text-danger hover:text-danger-line cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Search: name, department or course code (§10) */}
      <div className="flex items-center gap-2">
        <label className="relative flex h-12 min-w-0 flex-1 items-center gap-2 rounded-full border border-line bg-surface px-4 text-ink-3 shadow-card focus-within:border-focus">
          <Search className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Name, department or course code"
            aria-label="Search people by name, department or course code"
            className="h-full min-w-0 flex-1 bg-transparent text-[16px] text-ink outline-none placeholder:text-ink-3"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Clear people search"
              className="-mr-2 grid h-11 w-11 shrink-0 place-items-center rounded-full text-ink-3 hover:text-ink"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </label>
        <button
          type="button"
          onClick={() => {
            haptic('selection');
            setMoreFiltersOpen((v) => !v);
          }}
          aria-expanded={moreFiltersOpen}
          aria-label="Faculty and role filters"
          className={`gx-press relative grid h-12 w-12 shrink-0 place-items-center rounded-full border ${
            moreFiltersOpen || facultyFilter !== 'All' || (roleFilter !== 'All' && roleFilter !== 'class_rep')
              ? 'chip-selected border-transparent'
              : 'border-line bg-surface text-ink-2 shadow-card'
          }`}
        >
          <SlidersHorizontal className="h-5 w-5" aria-hidden="true" />
          {facultyFilter !== 'All' && <span className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-coral-fill" />}
        </button>
      </div>

      {(moreFiltersOpen || facultyFilter !== 'All') && (
        <div className="flex flex-wrap gap-2 rounded-[24px] border border-line/70 bg-surface p-3 shadow-card">
          <select
            aria-label="Filter directory by faculty"
            value={facultyFilter}
            onChange={(e) => setFacultyFilter(e.target.value)}
            className="min-h-[44px] flex-1 rounded-full border border-line bg-sunken px-4 text-[13px] font-semibold text-ink focus:outline-none focus:border-focus cursor-pointer"
          >
            <option value="All">All faculties</option>
            {Array.from(
              new Set(approvedUsers.map((u) => u.faculty).filter((f): f is string => Boolean(f)))
            )
              .sort()
              .map((faculty) => (
                <option key={faculty} value={faculty}>
                  {faculty}
                </option>
              ))}
          </select>
          <select
            aria-label="Filter directory by role"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="min-h-[44px] flex-1 rounded-full border border-line bg-sunken px-4 text-[13px] font-semibold text-ink focus:outline-none focus:border-focus cursor-pointer"
          >
            <option value="All">All roles</option>
            {USER_ROLES.map((role) => (
              <option key={role} value={role}>
                {ROLE_LABELS[role]}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Study buddies: coursemates who share classes with you (§10) */}
      {showBuddyRail && (
        <section aria-label="Study buddies" className="pt-1">
          <SectionTitle action="Edit courses" onAction={() => setSegment('study')}>
            Study buddies
          </SectionTitle>
          <p className="-mt-2 mb-3 px-1 text-[14px] text-ink-2">
            {myCourseSet.size > 0
              ? 'Coursemates who share classes with you'
              : 'Add your courses to match with people reading the same thing'}
          </p>
          <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-1 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
            {studyBuddyRail.map((person) => {
              const shared = (person.studyCourses || []).filter((c) => myCourseSet.has(c.toUpperCase()));
              const online = checkOnline(person);
              return (
                <article
                  key={person.uid}
                  className="w-[176px] shrink-0 overflow-hidden rounded-[28px] border border-line/70 bg-surface shadow-card"
                >
                  <button
                    type="button"
                    onClick={() => {
                      haptic('light');
                      setProfileModalSnapshot(person);
                      setProfileModalUid(person.uid);
                    }}
                    aria-label={`View ${person.fullName}'s profile`}
                    className="relative grid h-[112px] w-full place-items-center bg-brand-soft/70"
                  >
                    <UserAvatar
                      name={person.fullName}
                      photoURL={person.photoURL}
                      avatarId={person.avatarId}
                      size="2xl"
                      roundedClass="rounded-full"
                      fallbackClassName="bg-surface text-brand-ink"
                    />
                    {online && (
                      <span
                        aria-label="Online"
                        className="absolute bottom-2.5 right-[calc(50%-36px)] h-3.5 w-3.5 rounded-full bg-brand ring-2 ring-surface"
                      />
                    )}
                  </button>
                  <div className="p-3">
                    <p className="truncate text-[16px] font-semibold text-ink">
                      {person.fullName.trim().split(/\s+/)[0]}
                    </p>
                    <p className="truncate text-[13px] text-ink-3">
                      {person.department || person.faculty || 'GSU'} ·{' '}
                      {formatCompactLevelLabel(person.level, person.is_alumni)}
                    </p>
                    <span className="mt-2 inline-flex max-w-full items-center truncate rounded-full bg-brand-soft px-2.5 py-0.5 text-[12px] font-semibold text-brand-ink">
                      {shared.length > 0
                        ? `${shared.length} shared · ${shared[0]}`
                        : person.department === currentUser.department
                          ? 'Same department'
                          : person.studySpot || 'Open to study'}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleMessage(person)}
                      disabled={openingUid === person.uid}
                      className="gx-press mt-3 flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-full bg-brand text-[14px] font-semibold text-on-brand disabled:opacity-60"
                    >
                      <MessageCircle className="h-4 w-4" aria-hidden="true" />
                      {openingUid === person.uid ? 'Opening…' : 'Message'}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* Directory filter chips (§06: selected is ink, not green) */}
      <div>
        <div className="flex items-center justify-between gap-2 px-1">
          <h2 className="font-display text-[20px] font-bold tracking-[-0.02em] text-ink">
            {segment === 'study' ? 'Study partners' : 'Directory'}
          </h2>
          <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-3">
            <span className={`h-2 w-2 rounded-full ${onlineCount > 0 ? 'bg-brand' : 'bg-line-strong'}`} />
            {onlineCount} online
          </span>
        </div>
        <div className="no-scrollbar -mx-4 mt-2 flex gap-2 overflow-x-auto px-4 py-1 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8" role="tablist" aria-label="Directory sections">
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
              role="tab"
              aria-selected={chip.active}
              onClick={() => {
                haptic('selection');
                chip.pick();
              }}
              className={`gx-press inline-flex min-h-[44px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-4 text-[14px] font-semibold transition-colors ${
                chip.active ? 'chip-selected' : 'bg-surface text-ink-2 ring-1 ring-line'
              }`}
            >
              {chip.id === 'study' && <BookOpen className="h-4 w-4" aria-hidden="true" />}
              {chip.label}
            </button>
          ))}
        </div>
      </div>

      {/* Study Partner Finder Tools & My Study Profile */}
      {segment === 'study' && (
        <div className="space-y-3">
          <form
            onSubmit={handleSaveStudyProfile}
            className="space-y-3.5 rounded-[28px] border border-line/70 bg-surface p-4 shadow-card sm:p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-brand" />
                <div>
                  <h3 className="text-sm font-bold text-ink">
                    My Study Courses &amp; Preferred Spot
                  </h3>
                  <p className="text-xs text-ink-muted">
                    Add courses you are reading (max 8) so classmates in the same course can match with you.
                  </p>
                </div>
              </div>
              {studySavedBanner && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-brand">
                  <Check className="w-4 h-4" />
                  <span>Study profile saved</span>
                </span>
              )}
            </div>

            {myCourses.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {myCourses.map((course) => (
                  <span
                    key={course}
                    className="inline-flex min-h-[44px] items-center gap-1 rounded-full bg-brand-soft pl-3.5 pr-1 text-[13px] font-bold text-brand-ink"
                  >
                    <span>{course}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setMyCourses((prev) => prev.filter((c) => c !== course))
                      }
                      aria-label={`Remove ${course}`}
                      className="grid h-11 w-11 place-items-center rounded-full hover:text-danger cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </span>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <div className="sm:col-span-5 flex gap-1.5">
                <input
                  type="text"
                  maxLength={20}
                  value={newCourseInput}
                  onChange={(e) => setNewCourseInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddCourseChip();
                    }
                  }}
                  placeholder="Add course (e.g. CHM 201)"
                  className="flex-1 min-w-0 min-h-[44px] px-3 rounded-xl border border-line bg-sunken text-xs font-semibold text-ink uppercase placeholder:normal-case focus:outline-none focus:border-focus"
                />
                <button
                  type="button"
                  onClick={handleAddCourseChip}
                  disabled={myCourses.length >= 8}
                  className="min-h-[44px] px-3 rounded-xl bg-sunken hover:bg-sunken text-xs font-semibold text-ink-soft inline-flex items-center gap-1 shrink-0 cursor-pointer disabled:opacity-50"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add</span>
                </button>
              </div>

              <div className="sm:col-span-5 relative">
                <MapPin className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  maxLength={80}
                  value={myStudySpot}
                  onChange={(e) => setMyStudySpot(e.target.value)}
                  placeholder="Preferred spot (e.g. Main Library, Science LT)"
                  className="w-full min-h-[44px] pl-8 pr-3 rounded-xl border border-line bg-sunken text-xs text-ink focus:outline-none focus:border-focus"
                />
              </div>

              <div className="sm:col-span-2">
                <button
                  type="submit"
                  disabled={savingStudyProfile}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-brand hover:bg-brand-strong disabled:opacity-60 text-on-brand text-xs font-semibold cursor-pointer"
                >
                  {savingStudyProfile ? 'Saving...' : 'Save'}
                </button>
              </div>
            </div>
          </form>

          {/* Study Match Filters */}
          <div className="flex flex-col gap-3 rounded-[28px] border border-line/70 bg-surface p-4 shadow-card sm:flex-row sm:items-center">
            <div className="flex-1 relative">
              <input
                type="text"
                value={studyCourseFilter}
                onChange={(e) => setStudyCourseFilter(e.target.value)}
                placeholder="Filter by course code (e.g. CHM 201, CSC 301)..."
                className="w-full min-h-[44px] pl-3.5 pr-9 rounded-xl border border-line bg-sunken text-xs font-semibold text-ink focus:outline-none focus:border-focus"
              />
              {studyCourseFilter && (
                <button
                  type="button"
                  onClick={() => setStudyCourseFilter('')}
                  aria-label="Clear course code filter"
                  className="h-11 w-11 rounded-full flex items-center justify-center text-ink-3 hover:text-ink absolute right-0.5 top-1/2 -translate-y-1/2 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
              {(['All', ...STUDENT_LEVELS] as string[]).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setStudyLevelFilter(lvl)}
                  className={`min-h-[44px] px-3 rounded-xl text-xs font-semibold whitespace-nowrap border transition-colors cursor-pointer ${
                    studyLevelFilter === lvl
                      ? 'chip-selected'
                      : 'bg-sunken border-line text-ink-2'
                  }`}
                >
                  {lvl === 'All' ? 'All Levels' : `${lvl}L`}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {filteredUsers.length === 0 ? (
        <div className="glass-card p-10 text-center space-y-2">
          <Users className="w-8 h-8 text-ink-3 mx-auto" />
          <h3 className="text-base font-bold text-ink">
            {searchingRemote ? 'Searching campus directory...' : 'No matching members'}
          </h3>
          <p className="text-sm text-ink-muted">
            {segment === 'study'
              ? 'No students matched that course code or level yet. Try clearing filters or add your own study courses above!'
              : 'Try another name, or change the faculty or role filter.'}
          </p>
        </div>
      ) : (
        <>
        <div className="grid grid-cols-1 overflow-hidden rounded-[28px] border border-line/70 bg-surface shadow-card divide-y divide-line md:grid-cols-2 md:gap-3 md:divide-y-0 md:overflow-visible md:rounded-none md:border-0 md:bg-transparent md:shadow-none">
          {filteredUsers.map((person) => {
            const lastSeenMs = person.lastSeen?.toMillis() ?? null;
            const diffMs = lastSeenMs !== null ? Math.max(0, nowMs - lastSeenMs) : null;
            const recentlyActive = checkOnline(person);
            const statusTooltip = recentlyActive
              ? 'Online · Active now'
              : diffMs !== null
                ? `Offline · ${formatOfflineLastSeen(diffMs)}`
                : 'Offline';
            const personCourses = person.studyCourses || [];

            return (
              <div
                key={person.uid}
                className="flex flex-col gap-2.5 px-4 py-3.5 transition-colors hover:bg-sunken/40 md:rounded-[28px] md:border md:border-line/70 md:bg-surface md:p-4 md:shadow-card"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setProfileModalSnapshot(person);
                      setProfileModalUid(person.uid);
                    }}
                    className="flex items-center gap-3 min-w-0 flex-1 text-left rounded-xl -m-1 p-1 hover:bg-sunken dark:hover:bg-sunken/60 transition-colors cursor-pointer"
                  >
                    <div className="relative shrink-0">
                      <UserAvatar
                        name={person.fullName}
                        photoURL={person.photoURL}
                        avatarId={person.avatarId}
                        size="chat"
                        roundedClass="rounded-full"
                        fallbackClassName="bg-brand-soft text-brand-ink"
                      />
                      <span
                        title={statusTooltip}
                        aria-label={recentlyActive ? 'Online, recently active' : 'Offline'}
                        className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full ring-2 ring-surface ${
                          recentlyActive ? 'bg-brand' : 'bg-sunken'
                        }`}
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1">
                        <span className="truncate text-[14px] font-bold leading-tight text-ink hover:underline">
                          {person.fullName}
                        </span>
                        <RoleBadge role={person.role} founder={Boolean(founderUid && founderUid === person.uid)} />
                      </div>
                      <p className="mt-0.5 truncate text-[12px] leading-tight text-ink-muted">
                        <span>{person.department}</span>
                        <span aria-hidden="true"> · </span>
                        <span>
                          {formatCompactLevelLabel(person.level, person.is_alumni)}
                        </span>
                      </p>
                      <div className="flex items-center gap-1.5 mt-1 text-xs">
                        <span
                          className={`w-2 h-2 rounded-full shrink-0 ${
                            recentlyActive ? 'bg-brand' : 'bg-sunken'
                          }`}
                        />
                        {recentlyActive ? (
                          <span className="inline-flex items-center gap-1.5 text-brand font-medium truncate">
                            <span>Online</span>
                            <span aria-hidden="true" className="text-brand/50">·</span>
                            <span>Recently active</span>
                          </span>
                        ) : (
                          <span className="text-ink-muted truncate">
                            <span>Offline</span>
                            {diffMs !== null && (
                              <>
                                <span aria-hidden="true"> · </span>
                                <span className="text-ink-muted">
                                  {formatOfflineLastSeen(diffMs)}
                                </span>
                              </>
                            )}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>

                  <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                    {isAdmin && (
                      <select
                        aria-label={`Change role for ${person.fullName}`}
                        value={person.role}
                        disabled={updatingRoleUid === person.uid}
                        onChange={(e) => handleRoleChange(person.uid, e.target.value as UserRole)}
                        className="min-h-[44px] px-2.5 rounded-xl border border-line bg-sunken text-xs font-semibold text-ink focus:outline-none focus:border-focus disabled:opacity-60"
                      >
                        {person.role === 'founder' && (
                          <option value="founder" disabled>Founder</option>
                        )}
                        {ASSIGNABLE_USER_ROLES.map((roleKey) => (
                          <option key={roleKey} value={roleKey}>
                            {ROLE_LABELS[roleKey]}
                          </option>
                        ))}
                      </select>
                    )}

                    <button
                      type="button"
                      onClick={() => handleMessage(person)}
                      disabled={openingUid === person.uid}
                      className="min-h-[44px] px-3.5 rounded-xl bg-brand-subtle dark:bg-brand-subtle/60 hover:bg-brand-subtle dark:hover:bg-brand-subtle/60 text-brand text-xs font-semibold inline-flex items-center gap-1.5 transition-colors shrink-0 cursor-pointer"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>
                        {openingUid === person.uid
                          ? 'Opening...'
                          : segment === 'study'
                            ? 'Study DM'
                            : 'Message'}
                      </span>
                    </button>
                  </div>
                </div>

                {(personCourses.length > 0 || person.studySpot) && (
                  <div className="flex flex-wrap items-center gap-1.5 border-t border-line pt-2.5">
                    {personCourses.map((course) => {
                      const isShared = myCourseSet.has(course.toUpperCase());
                      return (
                        <span
                          key={course}
                          title={isShared ? `${course} — you take this too` : course}
                          className={`inline-flex max-w-[9.5rem] items-center truncate rounded-md px-1.5 py-0.5 font-mono text-[12px] font-bold uppercase tracking-[0.02em] ${
                            isShared
                              ? 'bg-brand text-on-brand'
                              : 'bg-sunken text-ink-soft'
                          }`}
                        >
                          {course}
                        </span>
                      );
                    })}
                    {person.studySpot && (
                      <span
                        title={`Studies at ${person.studySpot}`}
                        className="inline-flex max-w-[10.5rem] items-center gap-1 truncate rounded-md bg-warn-bg px-1.5 py-0.5 text-[12px] font-bold text-warn dark:bg-warn-bg/50"
                      >
                        <MapPin className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
                        <span className="truncate">{person.studySpot}</span>
                      </span>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {!search.trim() && hasMore && onLoadMore && (
          <div className="flex justify-center pt-1">
            <button
              type="button"
              disabled={loadingMore}
              onClick={onLoadMore}
              className="min-h-[44px] px-5 rounded-2xl border border-line/80 glass-card hover:bg-sunken text-xs font-semibold text-ink-soft cursor-pointer disabled:opacity-60"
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
