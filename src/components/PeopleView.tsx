import { DIRECTORY_ROLE_FILTERS, matchesDirectoryRole } from '../lib/directoryFilters';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  MapPin,
  MessageCircle,
  Plus,
  Search,
  SlidersHorizontal,
  Users,
  X,
} from 'lucide-react';
import {
  findDmChat,
  openOrCreateDmChat,
  searchPeople,
  updateOwnStudyProfile,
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
import { SectionTitle } from './ui/SectionTitle';
import { IconTile } from './ui/IconTile';
import { SkeletonRows } from './ui/DataState';
import { StateBlock } from './ui/StateBlock';
import { GlassSheet } from './ui/Glass';
import { SheetPicker } from './ui/SheetPicker';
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
  /** Final §4.2: when set, the header capsule owns the Filters toggle. */
  filtersOpen?: boolean;
  onFiltersOpenChange?: (open: boolean) => void;
  onActiveFiltersChange?: (active: boolean) => void;
  /** Final §7.9 pushed Study partners layout (courses card on top, Message pills). */
  variant?: 'explore' | 'partners';
  /** Explore owns the search field above People / Market / Rides (Final §7.5). */
  hideSearch?: boolean;
  search?: string;
  onSearchChange?: (value: string) => void;
  /** `Edit courses` on the Study buddies rail pushes Study partners. */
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
  variant = 'explore',
  hideSearch = false,
  search: searchProp,
  onSearchChange,
  onOpenStudyPartners,
}) => {
  const founderUid = useFounderAccount();
  const isPartners = variant === 'partners';
  const [localSearch, setLocalSearch] = useState('');
  const search = searchProp ?? localSearch;
  const setSearch = (value: string) => {
    if (onSearchChange) onSearchChange(value);
    else setLocalSearch(value);
  };
  const [remoteSearchUsers, setRemoteSearchUsers] = useState<AppUser[] | null>(null);
  const [searchingRemote, setSearchingRemote] = useState(false);
  const [remoteSearchError, setRemoteSearchError] = useState(false);
  const [searchRetry, setSearchRetry] = useState(0);
  const [segment, setSegment] = useState<'all' | 'dept' | 'staff' | 'study'>(initialSegment);
  const [studyCourseFilter, setStudyCourseFilter] = useState('');
  const [studyLevelFilter, setStudyLevelFilter] = useState<string>('All');
  // Directory filters: name search only; no ID-number queries or columns.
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

  const [myCourses, setMyCourses] = useState<string[]>(currentUser.studyCourses || []);
  const [newCourseInput, setNewCourseInput] = useState('');
  const [myStudySpot, setMyStudySpot] = useState(currentUser.studySpot || '');
  const [savingStudyProfile, setSavingStudyProfile] = useState(false);
  const [studySavedBanner, setStudySavedBanner] = useState(false);

  const [openingUid, setOpeningUid] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [profileModalUid, setProfileModalUid] = useState<string | null>(null);
  const [profileModalSnapshot, setProfileModalSnapshot] = useState<AppUser | null>(null);
  const studyTimerRef = useRef<number | null>(null);
  const dmBusyRef = useRef(false);
  const studyBusyRef = useRef(false);
  const activeRef = useRef(true);
  const actorRef = useRef(currentUser.uid);
  actorRef.current = currentUser.uid;

  useEffect(() => {
    activeRef.current = true;
    return () => {
      activeRef.current = false;
      if (studyTimerRef.current) window.clearTimeout(studyTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const trimmed = search.trim();
    setRemoteSearchError(false);
    setRemoteSearchUsers(null);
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
        if (!cancelled) { setRemoteSearchUsers(null); setRemoteSearchError(true); }
      } finally {
        if (!cancelled) setSearchingRemote(false);
      }
    }, 280);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [search, searchRetry, currentUser.uid]);

  useEffect(() => {
    setMyCourses(currentUser.studyCourses || []);
    setMyStudySpot(currentUser.studySpot || '');
    setNewCourseInput('');
    setStudySavedBanner(false);
  }, [currentUser.uid, currentUser.studyCourses, currentUser.studySpot]);

  useEffect(() => {
    setOpeningUid(null); setSavingStudyProfile(false); setActionError(null);
    setProfileModalUid(null); setProfileModalSnapshot(null);
  }, [currentUser.uid]);

  const combinedDirectory = useMemo(() => {
    if (!remoteSearchUsers || remoteSearchUsers.length === 0) return approvedUsers;
    const byId = new Map<string, AppUser>();
    approvedUsers.forEach((u) => byId.set(u.uid, u));
    remoteSearchUsers.forEach((u) => { if (!byId.has(u.uid)) byId.set(u.uid, u); });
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
        if (!isPartners && segment === 'staff') {
          return u.role === 'lecturer';
        }
        if (isPartners || segment === 'study') {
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
        if (!matchesDirectoryRole(u, roleFilter)) return false;
        // Level applies to the whole directory, not only the study-partners
        // list. It used to be checked inside that one branch, so the Filters
        // sheet could offer a Level row that changed nothing here.
        if (studyLevelFilter !== 'All' && (u.level || '') !== studyLevelFilter) return false;
        if (!q) return true;
        return (
          u.fullName.toLowerCase().includes(q) ||
          (u.department || '').toLowerCase().includes(q) ||
          (u.faculty || '').toLowerCase().includes(q) ||
          (u.studyCourses || []).some((c) => c.toLowerCase().includes(q))
        );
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
    !isPartners &&
    segment === 'all' &&
    !search.trim() &&
    facultyFilter === 'All' &&
    roleFilter === 'All' &&
    studyBuddyRail.length > 0;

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
    if (studyBusyRef.current) return;
    studyBusyRef.current = true;
    const actor = currentUser.uid;
    setActionError(null);
    const pendingClean = newCourseInput.trim().toUpperCase().replace(/\s+/g, ' ').slice(0, 20);
    const finalCourses =
      pendingClean.length >= 2 && !myCourses.includes(pendingClean) && myCourses.length < 8
        ? [...myCourses, pendingClean]
        : myCourses;
    setSavingStudyProfile(true);
    try {
      await updateOwnStudyProfile(currentUser.uid, finalCourses, myStudySpot);
      if (!activeRef.current || actorRef.current !== actor) return;
      if (pendingClean.length >= 2) setNewCourseInput('');
      setMyCourses(finalCourses);
      setStudySavedBanner(true);
      if (studyTimerRef.current) window.clearTimeout(studyTimerRef.current);
      studyTimerRef.current = window.setTimeout(() => setStudySavedBanner(false), 3000);
    } catch (err) {
      if (activeRef.current && actorRef.current === actor) setActionError(
        err instanceof Error ? err.message : 'Unable to save study profile.'
      );
    } finally {
      studyBusyRef.current = false;
      if (activeRef.current && actorRef.current === actor) setSavingStudyProfile(false);
    }
  };

  const studyPartnerTools = (
    <div className="space-y-3">
          <form
            onSubmit={handleSaveStudyProfile}
            aria-label="My study courses"
            className="space-y-3 rounded-[22px] bg-surface p-4 ring-[0.5px] ring-line"
          >
            <fieldset disabled={savingStudyProfile} className="min-w-0 space-y-3 border-0 p-0">
            <legend className="sr-only">Study courses and meeting spot</legend>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex min-w-0 flex-1 items-center gap-2.5">
                <IconTile icon={BookOpen} tone="green" size="sm" />
                <h3 className="text-[17px] font-semibold text-ink">My study courses</h3>
                <span className="rounded-full bg-tint-bg px-2.5 py-0.5 text-[12px] font-bold text-brand">
                  {myCourses.length}/8
                </span>
              </div>
              {studySavedBanner && (
                <span role="status" className="inline-flex items-center gap-1 text-[13px] font-semibold text-brand">
                  <Check className="w-4 h-4" />
                  <span>Saved</span>
                </span>
              )}
            </div>
            <p className="text-[13px] leading-snug text-ink-2">
              Add the courses you’re reading (max 8) so classmates can match with you.
            </p>

            {myCourses.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {myCourses.map((course) => (
                  <span
                    key={course}
                    className="chip-selected inline-flex min-h-[44px] items-center gap-0.5 rounded-full pl-3.5 pr-0.5 text-[14px] font-semibold"
                  >
                    <span>{course}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setMyCourses((prev) => prev.filter((c) => c !== course))
                      }
                      aria-label={`Remove ${course}`}
                      className="grid h-11 w-11 place-items-center rounded-full hover:bg-white/15"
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
                  aria-label="Add study course"
                  placeholder="Add course (e.g. CHM 201)"
                  className="min-h-[44px] min-w-0 flex-1 rounded-[14px] bg-fill px-3 text-[14px] font-semibold uppercase text-ink placeholder:normal-case placeholder:font-normal placeholder:text-ink-2 focus:outline-none focus:ring-2 focus:ring-brand/40"
                />
                <button
                  type="button"
                  onClick={handleAddCourseChip}
                  disabled={myCourses.length >= 8}
                  className="inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-full bg-fill px-3.5 text-[14px] font-semibold text-ink disabled:opacity-50"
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
                  aria-label="Study spot"
                  placeholder="Spot (e.g. Library, 2nd floor)"
                  className="min-h-[44px] w-full rounded-[14px] bg-fill pl-8 pr-3 text-[14px] text-ink placeholder:text-ink-2 focus:outline-none focus:ring-2 focus:ring-brand/40"
                />
              </div>

              <div className="sm:col-span-2">
                <button
                  type="submit"
                  disabled={savingStudyProfile}
                  className="min-h-[44px] w-full rounded-full bg-brand-fill px-4 text-[14px] font-bold text-on-brand disabled:opacity-60"
                >
                  {savingStudyProfile ? 'Saving…' : 'Save'}
                </button>
              </div>
            </div>
            <p className="text-[12px] leading-snug text-ink-2">Your courses and study spot are visible to other members. Save to update your matches.</p>
            </fieldset>
          </form>

          {/* Study Match Filters — kept on the Study-buddies segment of the
              directory, where a student is browsing campus. The prototype's
              Study partners screen goes straight from courses to Matches, so
              it is hidden here rather than pushing Matches below the fold. */}
          <div
            className={`flex flex-col gap-3 rounded-[22px] bg-surface p-3.5 ring-[0.5px] ring-line sm:flex-row sm:items-center ${isPartners ? 'hidden' : ''}`}
          >
            <div className="flex-1 relative">
              <input
                type="text"
                value={studyCourseFilter}
                onChange={(e) => setStudyCourseFilter(e.target.value)}
                placeholder="Filter by course code (e.g. CSC 301)"
                className="min-h-[44px] w-full rounded-[14px] bg-fill pl-3.5 pr-10 text-[14px] font-semibold text-ink placeholder:font-normal placeholder:text-ink-2 focus:outline-none focus:ring-2 focus:ring-brand/40"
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
            <div className="flex flex-wrap items-center gap-1.5">
              {(['All', ...STUDENT_LEVELS] as string[]).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setStudyLevelFilter(lvl)}
                  className={`min-h-[44px] px-3.5 rounded-full text-xs font-semibold whitespace-nowrap border transition-colors cursor-pointer ${
                    studyLevelFilter === lvl
                      ? 'chip-selected'
                      : 'bg-sunken border-line text-ink-2'
                  }`}
                >
                  {lvl === 'All' ? 'Any level' : `${lvl}L`}
                </button>
              ))}
            </div>
          </div>
        </div>
  );

  return (
    <div className="space-y-4">
      {isPartners && studyPartnerTools}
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

      {/* Search: name, department or course code (Final `.search` 20px --fill bar) */}
      {!hideSearch && !isPartners && (
      <div className="flex items-center gap-2">
        <label className="relative flex min-h-[44px] min-w-0 flex-1 items-center gap-2 rounded-[20px] bg-fill px-3 text-ink-2 focus-within:ring-2 focus-within:ring-brand/30">
          <Search className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search people, items, rides"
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
        {!controlledFilters && (
          <button
            type="button"
            onClick={() => {
              haptic('light');
              toggleMoreFilters();
            }}
            aria-expanded={moreFiltersOpen}
            aria-label="Faculty and role filters"
            className={`gx-press relative grid h-11 w-11 shrink-0 place-items-center rounded-full ${
              moreFiltersOpen || filtersActive
                ? 'chip-selected'
                : 'bg-fill text-ink-2'
            }`}
          >
            <SlidersHorizontal className="h-5 w-5" aria-hidden="true" />
            {filtersActive && (
              <span className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-brand" />
            )}
          </button>
        )}
      </div>
      )}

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
      {remoteSearchError && <div role="alert" className="rounded-[16px] bg-gold-soft p-3 text-[14px] text-ink">Campus directory search is unavailable. Showing matches from loaded members.<button type="button" onClick={() => setSearchRetry(n => n + 1)} className="ml-1 min-h-[44px] rounded-full px-3 font-semibold text-brand">Retry search</button></div>}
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
              className="gx-press min-h-[50px] flex-1 rounded-full bg-fill text-[17px] font-bold text-ink"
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
              className="gx-press min-h-[50px] flex-1 rounded-full bg-brand-fill text-[17px] font-bold text-on-brand"
            >
              Show results
            </button>
          </div>
        }
      >
        <div className="space-y-4">
          {/* Chip rows, as the prototype draws them. Two dropdowns made the
              reader open a sheet inside a sheet to see five faculties, and the
              level choice was missing altogether even though the empty state
              already told people to clear it. */}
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
                    className={`inline-flex min-h-[44px] shrink-0 items-center rounded-full px-[14px] text-[14px] font-normal transition-colors ${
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
                      className={`inline-flex min-h-[44px] shrink-0 items-center rounded-full px-[14px] text-[14px] font-normal transition-colors ${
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
                    className={`inline-flex min-h-[44px] shrink-0 items-center rounded-full px-[14px] text-[14px] font-normal transition-colors ${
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

      {/* Study buddies: coursemates who share classes with you (§10) */}
      {showBuddyRail && (
        <section aria-label="Study buddies" className="pt-1">
          <SectionTitle
            action="Edit courses"
            onAction={() => (onOpenStudyPartners ? onOpenStudyPartners() : setSegment('study'))}
          >
            Study buddies
          </SectionTitle>
          <p className="-mt-2 mb-2.5 px-1 text-[13px] text-ink-2">
            {myCourseSet.size > 0
              ? 'Coursemates who share classes with you'
              : 'Add your courses to match with people reading the same thing'}
          </p>
          {/* The rail is exactly the column: no negative bleed, so the track
              never leaves the page margin. Cards snap to the start and the last
              card stops on the same margin. */}
          <div className="no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth pb-1 motion-reduce:scroll-auto">
            {studyBuddyRail.map((person) => {
              const shared = (person.studyCourses || []).filter((c) => myCourseSet.has(c.toUpperCase()));
              const online = checkOnline(person);
              return (
                <article
                  key={person.uid}
                  className="gx-buddy-card flex w-[44%] shrink-0 snap-start flex-col items-center gap-1 rounded-[22px] bg-surface px-2.5 pb-3 pt-3.5 text-center ring-[0.5px] ring-line sm:w-[31%]"
                >
                  <button
                    type="button"
                    onClick={() => {
                      haptic('light');
                      setProfileModalSnapshot(person);
                      setProfileModalUid(person.uid);
                    }}
                    aria-label={`View ${person.fullName}'s profile`}
                    className="gx-press relative -m-2 grid min-h-[80px] min-w-[80px] place-items-center rounded-full"
                  >
                    <span className="relative block">
                      <UserAvatar
                        name={person.fullName}
                        photoURL={person.photoURL}
                        avatarId={person.avatarId}
                        size="xl"
                        roundedClass="rounded-full"
                        className="!h-[64px] !w-[64px]"
                      />
                      {online && (
                        <span
                          aria-label="Online"
                          className="absolute bottom-0 right-0 h-4 w-4 rounded-full bg-brand-fill ring-2 ring-surface"
                        />
                      )}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      haptic('light');
                      setProfileModalSnapshot(person);
                      setProfileModalUid(person.uid);
                    }}
                    aria-label={`View ${person.fullName}'s details`}
                    className="gx-press flex min-h-[44px] w-full flex-col items-center gap-0.5 rounded-[14px] px-1 py-0.5"
                  >
                    <span className="gx-buddy-name w-full truncate text-[15px] font-semibold leading-[1.2] text-ink">
                      {person.fullName.trim().split(/\s+/)[0]}
                    </span>
                    <span className="gx-buddy-dept w-full truncate text-[13px] leading-[normal] text-ink-2">
                      {person.department || person.faculty || 'GSU'}
                    </span>
                    <span className="gx-buddy-tag my-0.5 inline-flex max-w-full items-center truncate rounded-[5px] bg-tint-bg px-1.5 py-0.5 text-[11px] font-semibold text-brand-ink">
                      {shared.length > 0
                        ? `${shared.length} shared · ${shared[0]}`
                        : person.department === currentUser.department
                          ? 'Same dept'
                          : person.studySpot || 'Open to study'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleMessage(person)}
                    disabled={openingUid !== null}
                    aria-label={`Message ${person.fullName}`}
                    className="gx-press relative isolate -my-1 inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-full px-3 text-[14px] font-semibold text-on-brand before:absolute before:inset-x-0 before:inset-y-1.5 before:-z-10 before:rounded-full before:bg-brand-fill disabled:opacity-60"
                  >
                    <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    {openingUid === person.uid ? 'Opening…' : 'Message'}
                  </button>
                </article>
              );
            })}
          </div>
        </section>
      )}

      <div>
        {isPartners ? (
          <div className="mb-1 flex items-center justify-between gap-2 px-1">
            <span className="text-[17px] font-semibold text-ink">Matches</span>
            <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-2">
              <span className={`h-2 w-2 rounded-full ${onlineCount > 0 ? 'bg-brand-fill' : 'bg-line-strong'}`} />
              {formatOnlineCount(onlineCount)}
            </span>
          </div>
        ) : (
          <SectionTitle
            className="!mb-1"
            action={loading || error ? undefined : formatOnlineCount(onlineCount)}
            onAction={undefined}
          >
            {segment === 'study' ? 'Study partners' : 'Directory'}
          </SectionTitle>
        )}
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 py-0.5" role="tablist" aria-label="Directory sections">
          {(isPartners
            ? [
                { id: 'all', label: 'All', active: (segment === 'all' || segment === 'study') && roleFilter !== 'class_rep', pick: () => { setSegment('all'); setRoleFilter('All'); } },
                { id: 'dept', label: 'My dept', active: segment === 'dept', pick: () => { setSegment('dept'); setRoleFilter('All'); } },
                { id: 'reps', label: 'Class reps', active: roleFilter === 'class_rep', pick: () => { setSegment('all'); setRoleFilter('class_rep'); } },
              ]
            : [
                { id: 'all', label: 'All', active: segment === 'all' && roleFilter !== 'class_rep', pick: () => { setSegment('all'); setRoleFilter('All'); } },
                { id: 'dept', label: 'My dept', active: segment === 'dept', pick: () => { setSegment('dept'); setRoleFilter('All'); } },
                { id: 'reps', label: 'Class reps', active: segment === 'all' && roleFilter === 'class_rep', pick: () => { setSegment('all'); setRoleFilter('class_rep'); } },
                { id: 'staff', label: 'Lecturers', active: segment === 'staff', pick: () => { setSegment('staff'); setRoleFilter('All'); } },
                { id: 'study', label: 'Study buddies', active: segment === 'study', pick: () => { setSegment('study'); setRoleFilter('All'); } },
              ]
          ).map((chip) => (
            <button
              key={chip.id}
              type="button"
              role="tab"
              aria-selected={chip.active}
              tabIndex={chip.active ? 0 : -1}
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
              className={`gx-press inline-flex min-h-[44px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-4 text-[14px] font-semibold transition-colors ${
                chip.active ? 'chip-selected' : 'bg-surface text-ink-2 ring-1 ring-line'
              }`}
            >
              {chip.label}
            </button>
          ))}
        </div>
      </div>

      {!isPartners && segment === 'study' && studyPartnerTools}

      {loading && approvedUsers.length === 0 ? (
        <SkeletonRows label="Loading campus directory…" rows={5} className="-mx-4" />
      ) : error && approvedUsers.length === 0 ? (
        <div className="rounded-[22px] bg-surface ring-[0.5px] ring-line">
          <StateBlock
            kind="error"
            title="Could not load campus directory"
            body={error}
            actionLabel={onRetry ? 'Try again' : undefined}
            onAction={onRetry}
          />
        </div>
      ) : filteredUsers.length === 0 ? (
        <div className="rounded-[22px] bg-surface ring-[0.5px] ring-line">
          <StateBlock
            kind="empty"
            icon={Users}
            title={searchingRemote ? 'Searching campus directory…' : 'No matching members'}
            body={
              isPartners || segment === 'study'
                ? 'Add your courses above or clear the course and level filters to meet more study partners.'
                : 'Try another name, or change the faculty or role filter.'
            }
            actionLabel={searchingRemote ? undefined : 'Clear search and filters'}
            onAction={() => { setSearch(''); setFacultyFilter('All'); setRoleFilter('All'); setStudyLevelFilter('All'); setStudyCourseFilter(''); setSegment('all'); }}
          />
        </div>
      ) : (
        <>
        <div className="overflow-hidden rounded-[22px] bg-surface ring-[0.5px] ring-line divide-y divide-line">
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

            const sharedCourse = personCourses.find((c) => myCourseSet.has(c.toUpperCase()));

            return (
              <div
                key={person.uid}
                className={`${isPartners ? 'grid grid-cols-[52px_minmax(0,1fr)] gap-x-3 gap-y-1 sm:flex' : 'gx-dir-row flex gap-3'} min-h-[68px] items-center px-3.5 py-2.5 transition-colors hover:bg-fill/60`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setProfileModalSnapshot(person);
                    setProfileModalUid(person.uid);
                  }}
                  aria-label={`Open ${person.fullName}'s profile`}
                  className="gx-press relative -m-1 grid min-h-[52px] min-w-[52px] shrink-0 place-items-center rounded-full p-0.5"
                >
                  <span className="relative block">
                    <UserAvatar
                      name={person.fullName}
                      photoURL={person.photoURL}
                      avatarId={person.avatarId}
                      size="chat"
                      roundedClass="rounded-full"
                      className={isPartners ? '!h-[48px] !w-[48px]' : '!h-11 !w-11'}
                    />
                    {/* Only presence is drawn, never absence. A grey dot on
                        every offline avatar read as a smudge on the photo
                        edge — the prototype shows a dot when someone is
                        online and nothing when they are not. */}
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
                    <span className={`min-w-0 break-words leading-tight text-ink ${isPartners ? 'text-[16px] font-semibold' : 'text-[17px] font-normal'}`}>
                      {person.fullName}
                    </span>
                    <RoleBadge
                      role={person.role}
                      founder={Boolean(founderUid && founderUid === person.uid)}
                    />
                  </span>
                  <span className={`gx-dir-sub mt-0.5 block ${isPartners ? 'break-words' : 'truncate'} text-[14px] leading-tight text-ink-2`}>
                    {isPartners
                      ? `${(personCourses.length ? personCourses.slice(0, 2) : [person.department || 'GSU']).join(' · ')} · ${person.studySpot || 'Study spot not shared'}`
                      : `${person.department} · ${formatCompactLevelLabel(person.level, person.is_alumni)}${
                          recentlyActive
                            ? ' · Online'
                            : segment === 'study' && sharedCourse
                              ? ` · ${sharedCourse}`
                              : ''
                        }`}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handleMessage(person)}
                  disabled={openingUid !== null}
                  aria-label={`${segment === 'study' ? 'Message study buddy' : 'Message'} ${person.fullName}`}
                  title={`Message ${person.fullName}`}
                  data-dir-message="true"
                  // The prototype's Matches rows carry a secondary Message pill,
                  // not a filled bar: the row's job is to name the classmate,
                  // and a solid green block on every row outshouted the names.
                  className={`gx-press inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-full px-4 text-[14px] font-semibold disabled:opacity-60 ${
                    isPartners ? 'col-start-2 justify-self-start bg-brand-soft text-brand-ink' : 'gx-dir-msg w-11 !px-0 text-brand'
                  }`}
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  {isPartners && (openingUid === person.uid ? 'Opening…' : 'Message')}
                </button>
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
              className="gx-press min-h-[44px] px-5 rounded-full bg-surface text-[13px] font-semibold text-ink ring-[0.5px] ring-line hover:bg-sunken cursor-pointer disabled:opacity-60"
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
