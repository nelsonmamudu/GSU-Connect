import { NoticeDetailScreen } from './NoticeDetailScreen';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  FileText,
  Megaphone,
  Paperclip,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useAndroidBack } from '../lib/backButton';
import { MediaImage } from './MediaImage';
import { useBodyScrollLock } from '../lib/scrollLock';
import {
  acknowledgeNotice,
  campusMediaUrlForDisplay,
  createAnnouncement,
  deleteAnnouncement,
  fetchNoticeAckState,
  fetchNoticeAcknowledgers,
  reviewAnnouncement,
  noticeAttachmentUrlForDisplay,
  uploadNoticeAttachment,
  type NoticeAckState,
  type NoticeAcknowledger,
} from '../services/supabaseService';
import {
  Announcement,
  AnnouncementAudience,
  ANNOUNCEMENT_AUDIENCE_LABELS,
  AppUser,
  DepartmentItem,
  formatDateTime,
  formatRelativeDay,
  isAdminUser,
  roleLabel,
  STUDENT_LEVELS,
} from '../types';
import { RoleBadge } from './RoleBadge';
import { UserAvatar } from './UserAvatar';
import { Chip, ChipRow } from './ui/Chip';
import { GlassSheet } from './ui/Glass';
import { SheetPicker } from './ui/SheetPicker';
import { hintClass, inputClass, inputTone, labelClass } from './ui/styles';
import {
  canReviewScopedItem,
  canSubmitNotice,
  getScopedPublishMode,
  noticeScopeTiers,
  ScopeTier,
} from '../config/permissions';

interface AnnouncementsViewProps {
  currentUser: AppUser;
  announcements: Announcement[];
  departments: DepartmentItem[];
  initialScopeFilter?: 'all' | 'global' | 'department' | 'level' | 'faculty';
  scopeFilterNonce?: number;
  hasMore?: boolean;
  loadingMore?: boolean;
  onLoadMore?: () => void;
  isFounder?: boolean;
  /** A notice a notification pointed at: scroll it into view and ring it once. */
  focusNoticeId?: string | null;
  /** Incremented by Create → Notice to open the composer when permitted. */
  composeNonce?: number;
}

function audienceOfTier(tier?: ScopeTier): AnnouncementAudience {
  return tier === 'global' ? 'school' : tier || 'department';
}

function tierOfAudience(
  audience?: AnnouncementAudience | string | null,
  fallback?: ScopeTier | null
): ScopeTier {
  if (fallback === 'global' || fallback === 'faculty' || fallback === 'department' || fallback === 'level') {
    return fallback;
  }
  if (audience === 'school') return 'global';
  if (audience === 'faculty' || audience === 'department' || audience === 'level') return audience;
  return 'department';
}

/**
 * Summary-first notice board with a full-height reading destination. Notices
 * retain their scoped review/receipt actions and at most one photo or PDF.
 */
const AnnouncementsViewBody: React.FC<AnnouncementsViewProps> = ({
  currentUser,
  announcements,
  departments,
  initialScopeFilter,
  scopeFilterNonce,
  hasMore = false,
  loadingMore = false,
  onLoadMore,
  isFounder = false,
  focusNoticeId = null,
  composeNonce = 0,
}) => {
  const live = useRef(true);
  const publishLock = useRef(false);
  const attachmentLock = useRef(false);
  const deleteLock = useRef(false);
  const reviewLock = useRef(false);
  const copyLock = useRef(false);
  const [removedIds, setRemovedIds] = useState<Set<string>>(() => new Set());
  useEffect(() => { live.current = true; return () => { live.current = false; }; }, []);
  const [filter, setFilter] = useState<
    'all' | 'global' | 'faculty' | 'department' | 'level' | 'mine' | 'review'
  >(initialScopeFilter || 'all');
  const [searchQuery, setSearchQuery] = useState('');
  const [composerOpen, setComposerOpen] = useState(false);
  const [selectedNoticeId, setSelectedNoticeId] = useState<string | null>(null);

  // A notification can point at one notice. Land on "All" so the card is actually
  // in the list, then bring it into view instead of leaving the person to hunt.
  useEffect(() => {
    if (!focusNoticeId) return;
    setFilter('all');
    setSearchQuery('');
    const timer = window.setTimeout(() => {
      const node = document.getElementById(`notice-${focusNoticeId}`);
      if (node) node.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 80);
    return () => window.clearTimeout(timer);
  }, [focusNoticeId]);

  useEffect(() => {
    if (initialScopeFilter) {
      setFilter(initialScopeFilter);
    }
  }, [initialScopeFilter, scopeFilterNonce]);

  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  // "I have read this" receipts: who has acknowledged each notice, and whether I have.
  const [ackState, setAckState] = useState<Record<string, NoticeAckState>>({});
  const [ackBusy, setAckBusy] = useState<string | null>(null);
  const [ackLoadError, setAckLoadError] = useState(false);
  const [ackRetry, setAckRetry] = useState(0);
  // Reviewers can open the receipt list to see names, not just a number.
  const [ackWho, setAckWho] = useState<
    Record<string, NoticeAcknowledger[] | 'loading' | 'error'>
  >({});

  const accountRef = useRef(currentUser.uid);
  accountRef.current = currentUser.uid;
  useEffect(() => {
    setAckState({});
    setAckWho({});
    setAckBusy(null);
    setSelectedNoticeId(null);
  }, [currentUser.uid]);

  const toggleAckWho = async (notice: Announcement) => {
    setAckWho((prev) => {
      const next = { ...prev };
      delete next[notice.id];
      return next;
    });
    if (ackWho[notice.id] && ackWho[notice.id] !== 'error') return;
    setAckWho((prev) => ({ ...prev, [notice.id]: 'loading' }));
    const account = currentUser.uid;
    try {
      const people = await fetchNoticeAcknowledgers(notice.id);
      if (accountRef.current === account) setAckWho((prev) => ({ ...prev, [notice.id]: people }));
    } catch {
      if (accountRef.current === account) setAckWho((prev) => ({ ...prev, [notice.id]: 'error' }));
    }
  };

  useEffect(() => {
    const ids = announcements
      .filter(
        (a) =>
          a.approvalStatus !== 'pending' &&
          a.status !== 'pending' &&
          a.approvalStatus !== 'rejected' &&
          a.status !== 'declined'
      )
      .map((a) => a.id);
    if (ids.length === 0) return;
    let cancelled = false;
    setAckLoadError(false);
    fetchNoticeAckState(ids)
      .then((state) => {
        if (!cancelled) setAckState(previous => {
          const next = { ...state };
          for (const id of ids) if (previous[id]?.mine && next[id]) next[id] = { mine: true, count: Math.max(previous[id].count, next[id].count) };
          return next;
        });
      })
      .catch(() => { if (!cancelled) setAckLoadError(true); });
    return () => {
      cancelled = true;
    };
  }, [announcements, currentUser.uid, ackRetry]);

  const handleAcknowledge = async (notice: Announcement) => {
    if (ackBusy) return;
    const account = currentUser.uid;
    setAckBusy(notice.id);
    setActionError(null);
    try {
      const count = await acknowledgeNotice(notice.id);
      if (accountRef.current !== account) return;
      setAckState((prev) => ({ ...prev, [notice.id]: { count, mine: true } }));
    } catch (err) {
      if (accountRef.current === account) setActionError(
        err instanceof Error ? err.message : 'Could not acknowledge that notice.'
      );
    } finally {
      if (accountRef.current === account) setAckBusy(null);
    }
  };
  // Notice attachments live in a private bucket once storage hardening is on,
  // so each one is resolved to a loadable URL and cached by announcement id.
  const [attachmentUrls, setAttachmentUrls] = useState<Record<string, string>>({});
  useEffect(() => {
    let cancelled = false;
    const missing = announcements.filter((a) => a.mediaUrl && !(a.id in attachmentUrls));
    if (missing.length === 0) return;
    void Promise.all(
      missing.map(async (a) => [a.id, await noticeAttachmentUrlForDisplay(a.mediaUrl)] as const)
    ).then((entries) => {
      if (cancelled) return;
      setAttachmentUrls((prev) => {
        const next = { ...prev };
        for (const [id, url] of entries) next[id] = url;
        return next;
      });
    });
    return () => {
      cancelled = true;
    };
  }, [announcements, attachmentUrls]);

  const founderRole = isFounder || currentUser.dbRole === 'founder' || currentUser.role === 'founder';
  const allowedTiers = noticeScopeTiers(currentUser, founderRole);
  const audienceOptions = allowedTiers.map(audienceOfTier);
  const canPost = canSubmitNotice(currentUser, founderRole);
  const lastComposeNonceRef = useRef(0);
  useEffect(() => {
    if (!composeNonce || composeNonce === lastComposeNonceRef.current) return;
    lastComposeNonceRef.current = composeNonce;
    if (canPost) setComposerOpen(true);
  }, [composeNonce, canPost]);
  const [audienceKind, setAudienceKind] = useState<AnnouncementAudience>(() =>
    audienceOfTier(noticeScopeTiers(currentUser, founderRole)[0])
  );
  const [audienceValue, setAudienceValue] = useState('');
  const [levelDepartment, setLevelDepartment] = useState(currentUser.department || '');
  const [durationDays, setDurationDays] = useState<14 | 30 | 60>(14);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [boardNote, setBoardNote] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [attachment, setAttachment] = useState<{ url: string; type: 'image' | 'pdf' } | null>(null);
  // The stored value is an object path in a private bucket; the preview needs
  // a signed link of its own.
  const [attachmentPreview, setAttachmentPreview] = useState<string | null>(null);
  const [attachmentName, setAttachmentName] = useState<string | null>(null);
  const [attachmentBusy, setAttachmentBusy] = useState(false);
  const [attachmentError, setAttachmentError] = useState<string | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  // Android back closes the composer or the delete confirmation first.
  const closeTopLayer = (): boolean => {
    if (deleteLock.current || reviewLock.current) return true;
    if (confirmDeleteId) {
      setConfirmDeleteId(null);
      return true;
    }
    if (composerOpen) {
      if (publishLock.current || attachmentLock.current) return true;
      setComposerOpen(false);
      return true;
    }
    return false;
  };
  const anyLayerOpen = Boolean(confirmDeleteId || composerOpen);
  useAndroidBack(anyLayerOpen, closeTopLayer);
  useBodyScrollLock(anyLayerOpen);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  // Keep the selected tier valid if the profile/role refreshes while this view
  // is mounted. Students/alumni have no tiers, so they never get a composer.
  const allowedAudienceKey = audienceOptions.join(',');
  useEffect(() => {
    if (audienceOptions.length > 0 && !audienceOptions.includes(audienceKind)) {
      setAudienceKind(audienceOptions[0]);
      setAudienceValue('');
    }
    if (!canPost && composerOpen) setComposerOpen(false);
    // audienceOptions is represented by a stable primitive to avoid rerunning
    // merely because map() returned a new array.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allowedAudienceKey, canPost, composerOpen]);

  const composerTier = tierOfAudience(audienceKind);
  const ownFaculty =
    currentUser.faculty ||
    departments.find(
      (d) => d.name.trim().toLowerCase() === currentUser.department.trim().toLowerCase()
    )?.faculty ||
    '';
  const canChooseFaculty = founderRole;
  const canChooseDepartment = isAdminUser(currentUser);
  const canChooseLevel = currentUser.role !== 'class_rep';
  const authorizedDepartments = departments.filter((department) => {
    if (founderRole) return true;
    if (isAdminUser(currentUser)) {
      return Boolean(
        ownFaculty && department.faculty.trim().toLowerCase() === ownFaculty.trim().toLowerCase()
      );
    }
    return department.name.trim().toLowerCase() === currentUser.department.trim().toLowerCase();
  });
  const authorizedFaculties = founderRole
    ? Array.from(new Set(departments.map((d) => d.faculty).filter(Boolean)))
    : ownFaculty
      ? [ownFaculty]
      : [];

  const resolvedAudienceValue =
    audienceKind === 'school'
      ? ''
      : audienceKind === 'faculty'
        ? audienceValue.trim() || ownFaculty
        : audienceKind === 'department'
          ? audienceValue.trim() || currentUser.department
          : audienceValue.trim() || currentUser.level;
  const resolvedTargetDepartment =
    composerTier === 'level'
      ? levelDepartment.trim() || currentUser.department
      : composerTier === 'department'
        ? resolvedAudienceValue
        : '';
  const resolvedTargetFaculty =
    composerTier === 'global'
      ? ''
      : composerTier === 'faculty'
        ? resolvedAudienceValue
        : departments.find(
            (d) =>
              d.name.trim().toLowerCase() === resolvedTargetDepartment.trim().toLowerCase()
          )?.faculty || ownFaculty;
  const publishMode = getScopedPublishMode(currentUser, composerTier, {
    scopeTier: composerTier,
    targetFaculty: resolvedTargetFaculty,
    targetDepartment: resolvedTargetDepartment,
    targetLevel: composerTier === 'level' ? resolvedAudienceValue : null,
  });
  const needsReview = publishMode === 'queue';

  const scopedItemFor = (item: Announcement) => {
    const tier = tierOfAudience(item.audienceKind, item.scopeTier);
    return {
      scopeTier: tier,
      targetFaculty: item.targetFaculty || (tier === 'faculty' ? item.audienceValue : null),
      targetDepartment:
        item.targetDepartment ||
        (tier === 'department' || tier === 'level' ? item.audienceValue : null),
      targetLevel: item.targetLevel || (tier === 'level' ? item.audienceValue : null),
    };
  };

  const canReviewNotice = (item: Announcement) =>
    (item.approvalStatus === 'pending' || item.status === 'pending') &&
    canReviewScopedItem(currentUser, scopedItemFor(item));
  // Receipts follow the same scope as review, but not the pending status: whoever
  // reviews this notice's scope can see who read it.
  const canSeeAcknowledgements = (item: Announcement) =>
    canReviewScopedItem(currentUser, scopedItemFor(item));

  const audienceValueChoices =
    audienceKind === 'department'
      ? authorizedDepartments.map((d) => d.name)
      : audienceKind === 'level'
        ? STUDENT_LEVELS
        : audienceKind === 'faculty'
          ? authorizedFaculties
          : [];

  const isPendingNotice = (a: Announcement) =>
    a.approvalStatus === 'pending' || a.status === 'pending';
  const isRejectedNotice = (a: Announcement) =>
    a.approvalStatus === 'rejected' || a.status === 'declined';

  const reviewQueue = useMemo(
    () => announcements.filter((a) => !removedIds.has(a.id) && isPendingNotice(a) && canReviewNotice(a)),
    // canReviewNotice depends on the same profile fields listed here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [announcements, removedIds, currentUser.role, currentUser.dbRole, currentUser.level, currentUser.department, currentUser.faculty]
  );

  const filteredAnnouncements = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    // Pending/rejected notices are visible only to their author or a reviewer.
    const visible = announcements.filter((a) => {
      if (removedIds.has(a.id)) return false;
      if (isPendingNotice(a) || isRejectedNotice(a)) {
        return a.authorId === currentUser.uid || canReviewNotice(a);
      }
      return true;
    });
    return visible.filter((a) => {
      if (filter === 'review') return isPendingNotice(a) && canReviewNotice(a);
      if (filter === 'mine') return a.authorId === currentUser.uid;
      if (
        (filter === 'global' || filter === 'faculty' || filter === 'department' || filter === 'level') &&
        tierOfAudience(a.audienceKind, a.scopeTier) !== filter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        a.title.toLowerCase().includes(q) ||
        a.body.toLowerCase().includes(q) ||
        a.authorName.toLowerCase().includes(q) ||
        a.scope.toLowerCase().includes(q)
      );
    });
  }, [announcements, removedIds, filter, searchQuery, currentUser.uid, currentUser.role, currentUser.dbRole, currentUser.department, currentUser.faculty, currentUser.level, isFounder]);

  // Consume a notice intent once its permitted data arrives; a refresh must not
  // reopen a detail the reader deliberately closed.
  const focusedIntent = useRef<string | null>(null);
  useEffect(() => {
    if (!focusNoticeId) { focusedIntent.current = null; return; }
    if (focusedIntent.current === focusNoticeId) return;
    const permitted = filteredAnnouncements.find(item => item.id === focusNoticeId);
    if (!permitted) return;
    focusedIntent.current = focusNoticeId;
    setActionError(null);
    setSelectedNoticeId(focusNoticeId);
  }, [focusNoticeId, filteredAnnouncements]);

  const resetComposer = () => {
    setTitle('');
    setBody('');
    setAudienceValue('');
    setLevelDepartment(currentUser.department || '');
    setDurationDays(14);
    setAttachment(null);
    setAttachmentName(null);
    setAttachmentError(null);
    setError(null);
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (publishLock.current) return;
    setError(null);
    if (!canPost || !allowedTiers.includes(composerTier)) {
      setError('Your role cannot post to this notice scope.');
      return;
    }
    if (title.trim().length < 2 || body.trim().length < 2) {
      setError('Add a headline and details before publishing.');
      return;
    }
    if (composerTier === 'faculty' && !resolvedTargetFaculty) {
      setError('Choose a faculty for this notice.');
      return;
    }
    if ((composerTier === 'department' || composerTier === 'level') && !resolvedTargetDepartment) {
      setError('Choose a department for this notice.');
      return;
    }
    if (composerTier === 'level' && !resolvedAudienceValue) {
      setError('Choose a level for this notice.');
      return;
    }
    if (attachmentBusy) {
      setError('Wait for the attachment to finish uploading.');
      return;
    }
    publishLock.current = true;
    setSubmitting(true);
    try {
      const outcome = await createAnnouncement(
        currentUser,
        title,
        body,
        audienceKind,
        resolvedAudienceValue,
        durationDays,
        attachment,
        {
          tier: composerTier,
          faculty: resolvedTargetFaculty || null,
          department: resolvedTargetDepartment || null,
          level: composerTier === 'level' ? resolvedAudienceValue : null,
        }
      );
      if (!live.current) return;
      setBoardNote(
        outcome === 'pending'
          ? 'Sent for review. It appears on the board once a reviewer approves it.'
          : null
      );
      resetComposer();
      setComposerOpen(false);
    } catch (err) {
      if (live.current) setError(err instanceof Error ? err.message : 'Unable to post notice.');
    } finally {
      publishLock.current = false;
      if (live.current) setSubmitting(false);
    }
  };

  const [reviewingId, setReviewingId] = useState<string | null>(null);
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});

  const handleReview = async (item: Announcement, decision: 'approve' | 'decline') => {
    if (reviewLock.current || deleteLock.current || !canReviewNotice(item)) return;
    reviewLock.current = true;
    setActionError(null);
    setReviewingId(item.id);
    try {
      await reviewAnnouncement(item.id, decision, reviewNotes[item.id] || null);
    } catch (err) {
      if (live.current) setActionError(err instanceof Error ? err.message : 'Unable to review this notice.');
    } finally {
      reviewLock.current = false;
      if (live.current) setReviewingId(null);
    }
  };

  const handlePickAttachment = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (attachmentLock.current || publishLock.current) return;
    attachmentLock.current = true;
    setAttachmentError(null);
    setAttachmentBusy(true);
    try {
      const uploaded = await uploadNoticeAttachment(file, currentUser.uid);
      if (!live.current) return;
      setAttachment(uploaded);
      setAttachmentPreview(await noticeAttachmentUrlForDisplay(uploaded.url));
      setAttachmentName(file.name);
    } catch (err) {
      if (live.current) setAttachmentError(err instanceof Error ? err.message : 'Could not upload that file.');
    } finally {
      attachmentLock.current = false;
      if (live.current) setAttachmentBusy(false);
    }
  };

  const handleDeleteAnnouncement = async (announcementId: string) => {
    const item = announcements.find(notice => notice.id === announcementId);
    if (deleteLock.current || reviewLock.current || !item || !(isAdminUser(currentUser) || item.authorId === currentUser.uid)) return;
    deleteLock.current = true;
    setActionError(null);
    setDeletingId(announcementId);
    try {
      await deleteAnnouncement(announcementId);
      if (!live.current) return;
      setRemovedIds(prev => new Set(prev).add(announcementId));
      setConfirmDeleteId(null);
      setSelectedNoticeId(current => current === announcementId ? null : current);
    } catch (err) {
      if (live.current) setActionError(err instanceof Error ? err.message : 'Unable to delete notice.');
    } finally {
      deleteLock.current = false;
      if (live.current) setDeletingId(null);
    }
  };

  const handleCopyAnnouncement = async (item: Announcement) => {
    if (copyLock.current) return;
    copyLock.current = true;
    try {
      await navigator.clipboard.writeText(
        `${item.title}\n\n${item.body}\n— ${item.authorName} (${item.scope})`
      );
      if (!live.current) return;
      setCopiedId(item.id);
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopiedId(null), 2000);
    } catch {
      if (live.current) setActionError('Clipboard copy is not available in this browser.');
    } finally { copyLock.current = false; }
  };

  const filterOptions: {
    id: 'all' | 'global' | 'faculty' | 'department' | 'level' | 'mine' | 'review';
    label: string;
  }[] = [
    { id: 'all', label: 'All' },
    { id: 'global', label: 'University' },
    { id: 'faculty', label: 'Faculty' },
    { id: 'department', label: 'Dept' },
    { id: 'level', label: 'Level' },
    { id: 'mine', label: 'My Submissions' },
    ...(reviewQueue.length > 0
      ? [{ id: 'review' as const, label: `Pending Notices (${reviewQueue.length})` }]
      : []),
  ];

  const selectedNotice = announcements.find(item => item.id === selectedNoticeId &&
    ((!isPendingNotice(item) && !isRejectedNotice(item)) || item.authorId === currentUser.uid || canReviewNotice(item)));
  const backFromNotice = () => {
    if (deleteLock.current || reviewLock.current) return;
    if (confirmDeleteId) setConfirmDeleteId(null);
    else setSelectedNoticeId(null);
  };
  const renderDetail = (item: Announcement) => {
            const canDelete = isAdminUser(currentUser) || item.authorId === currentUser.uid;
            const whoAcked = ackWho[item.id];
            const isConfirming = confirmDeleteId === item.id;
            const isDeleting = deletingId === item.id;
            const isCopied = copiedId === item.id;
            const isMyLevel = item.audienceKind === 'level' && item.audienceValue === currentUser.level;
            const audienceLabel = item.audienceKind
              ? ANNOUNCEMENT_AUDIENCE_LABELS[item.audienceKind]
              : item.scope;

            const highlighted = focusNoticeId === item.id;

            return (
              <article
                key={item.id}
                id={`notice-detail-${item.id}`}
                className={`flex flex-col border-0 bg-transparent ${
                  highlighted
                    ? 'border-brand ring-2 ring-brand/45 shadow-resting'
                    : 'border-line/80'
                }`}
              >
                <div className="space-y-2.5 p-4 sm:p-5">
                  <div className="flex flex-wrap items-center gap-1.5 text-[12px]">
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 font-semibold ${
                        item.audienceKind === 'level' || isMyLevel
                          ? 'bg-gold-soft text-gold-ink'
                          : item.audienceKind === 'faculty'
                            ? 'bg-sky-soft text-sky-ink'
                            : item.audienceKind === 'department'
                              ? 'bg-brand-soft text-brand-ink'
                              : 'bg-ink text-bg'
                      }`}
                    >
                      {audienceLabel}
                      {item.audienceKind && item.audienceKind !== 'school' && item.audienceValue
                        ? ` · ${item.audienceValue}`
                        : ''}
                    </span>
                    <span className="tabular-nums text-ink-muted">
                      {formatRelativeDay(item.createdAt)}
                    </span>
                    {/* Prototype §7.5: an unread notice wears a dot, and the dot
                        clears once the student acknowledges it. Uses the real
                        acknowledgement state, so it never claims an unread the
                        server does not agree with. */}
                    {ackState[item.id]?.mine ? (
                      <span className="inline-flex items-center gap-1 text-ink-3">
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        Acknowledged
                      </span>
                    ) : ackState[item.id] && !isPendingNotice(item) && !isRejectedNotice(item) ? (
                      <span
                        aria-label="Not yet acknowledged"
                        className="ml-auto inline-block h-2.5 w-2.5 rounded-full bg-brand"
                      />
                    ) : null}
                    {isPendingNotice(item) && (
                      <span className="rounded border border-warn-line bg-warn-bg px-1.5 py-0.5 font-semibold text-warn">
                        Pending review
                      </span>
                    )}
                    {isRejectedNotice(item) && (
                      <span className="rounded border border-danger-line bg-danger-bg px-1.5 py-0.5 font-semibold text-danger">
                        Rejected
                      </span>
                    )}
                    {(item.approvalStatus === 'approved' || item.status === 'approved') &&
                      (item.reviewedByName || item.decidedByName) && (
                        <span className="rounded border border-line bg-sunken px-1.5 py-0.5 text-ink-muted">
                          Approved by {item.reviewedByName || item.decidedByName} ·{' '}
                          {item.reviewedByRole || item.decidedByRole
                            ? roleLabel(item.reviewedByRole || item.decidedByRole)
                            : 'Reviewer'}
                        </span>
                      )}
                  </div>

                  {/* type-allow: official-notice-headline */}
                  <h1 className="font-serif break-words text-[30px] font-semibold leading-[1.12] tracking-[-0.01em] text-ink">{item.title}</h1>
                  <div className="flex items-center gap-3 pb-3 text-[14px] text-ink-2"><UserAvatar name={item.authorName} size="sm" roundedClass="rounded-full" /><div className="min-w-0"><p className="break-words text-[16px] font-semibold text-ink">{item.authorName}</p><RoleBadge role={item.authorRole} /></div></div>
                  <p className="whitespace-pre-wrap break-words text-[16px] leading-relaxed text-ink-2">
                    {item.body}
                  </p>

                  {isRejectedNotice(item) && (item.rejectionReason || item.declineReason) && (
                    <p className="rounded-lg border border-danger-line bg-danger-bg px-2.5 py-2 text-[13px] text-danger">
                      Rejected: {item.rejectionReason || item.declineReason}
                    </p>
                  )}

                  {isPendingNotice(item) && !canReviewNotice(item) && (
                    <p className={hintClass}>Waiting for a reviewer in your department or level.</p>
                  )}

                  {item.mediaUrl && item.mediaType === 'image' && (
                    <MediaImage
                      src={attachmentUrls[item.id] || ''}
                      alt={`Attachment on ${item.title}`}
                      displayWidth={560}
                      className="max-h-64 w-full rounded-lg border border-line object-cover"
                    />
                  )}
                  {item.mediaUrl && item.mediaType === 'pdf' && (
                    <a
                      href={attachmentUrls[item.id]}
                      target="_blank"
                      rel="noreferrer"
                      className="flex min-h-[44px] items-center gap-2 rounded-lg border border-line bg-sunken px-3 text-[13px] font-semibold text-ink-soft transition-colors hover:border-line-strong"
                    >
                      <FileText className="h-4 w-4 shrink-0 text-brand" />
                      <span className="truncate">Open attached PDF</span>
                    </a>
                  )}
                </div>

                {canReviewNotice(item) && (
                  <div className="space-y-2 border-t border-line bg-sunken px-4 py-3">
                    <p className="text-[12px] font-semibold text-ink-soft">Waiting for your review</p>
                    <input
                      type="text"
                      value={reviewNotes[item.id] || ''}
                      onChange={(e) =>
                        setReviewNotes((prev) => ({ ...prev, [item.id]: e.target.value }))
                      }
                      placeholder="Reason if you decline (optional)"
                      aria-label={`Decline reason for ${item.title}`}
                      className={`${inputClass} ${inputTone(false)}`}
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={Boolean(reviewingId)}
                        onClick={() => handleReview(item, 'approve')}
                        className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-brand px-3 text-sm font-semibold text-on-brand hover:bg-brand-strong disabled:opacity-60 cursor-pointer"
                      >
                        <Check className="h-4 w-4" />
                        Approve
                      </button>
                      <button
                        type="button"
                        disabled={Boolean(reviewingId)}
                        onClick={() => handleReview(item, 'decline')}
                        className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-danger-line px-3 text-sm font-semibold text-danger hover:bg-danger-bg disabled:opacity-60 cursor-pointer"
                      >
                        <X className="h-4 w-4" />
                        Decline
                      </button>
                    </div>
                  </div>
                )}

                {!isPendingNotice(item) && !isRejectedNotice(item) && (
                    <div className="border-t border-line px-4 py-4">
                      <p className="mb-3 text-center text-[13px] text-ink-2">Reviewers can see who has read this.</p>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        {item.authorId !== currentUser.uid && (
                          <button
                            type="button"
                            disabled={Boolean(ackBusy) || !ackState[item.id] || Boolean(ackState[item.id]?.mine)}
                            aria-pressed={Boolean(ackState[item.id]?.mine)}
                            onClick={() => void handleAcknowledge(item)}
                            className={`inline-flex min-h-[50px] w-full justify-center items-center gap-1.5 rounded-full px-4 text-[16px] font-semibold transition-colors disabled:cursor-default ${
                              ackState[item.id]?.mine
                                ? 'chip-selected'
                                : 'bg-brand-fill text-on-brand disabled:opacity-50'
                            }`}
                          >
                            <Check className="h-4 w-4" />
                            {ackState[item.id]?.mine
                              ? 'Acknowledged'
                              : ackBusy === item.id
                                ? 'Saving…'
                                : !ackState[item.id] ? 'Loading acknowledgement…' : 'Acknowledge'}
                          </button>
                        )}
                        {ackState[item.id] !== undefined &&
                          (canSeeAcknowledgements(item) ? (
                            <button
                              type="button"
                              disabled={whoAcked === 'loading'}
                              aria-expanded={Array.isArray(whoAcked)}
                              onClick={() => void toggleAckWho(item)}
                              className="inline-flex min-h-[44px] items-center rounded-full px-2 text-[12px] font-semibold text-brand hover:underline cursor-pointer"
                            >
                              {ackState[item.id].count}{' '}
                              {ackState[item.id].count === 1 ? 'person has' : 'people have'} read this ·{' '}
                              {Array.isArray(whoAcked) ? 'Hide who' : 'Show who'}
                            </button>
                          ) : (
                            <span className="text-[12px] text-ink-muted">
                              {ackState[item.id].count}{' '}
                              {ackState[item.id].count === 1 ? 'person has' : 'people have'} read this
                            </span>
                          ))}
                      </div>

                      {whoAcked === 'loading' && (
                        <p className="mt-2 text-[12px] text-ink-muted">Loading names…</p>
                      )}
                      {whoAcked === 'error' && (
                        <p className="mt-2 text-[12px] text-ink-muted">
                          Could not load reader names. Try again; only this notice’s reviewers can view them.
                        </p>
                      )}
                      {Array.isArray(whoAcked) &&
                        (whoAcked.length === 0 ? (
                          <p className="mt-2 text-[12px] text-ink-muted">Nobody yet.</p>
                        ) : (
                          <ul className="mt-2 space-y-1">
                            {whoAcked.map((person) => (
                              <li
                                key={`${item.id}-${person.userId}`}
                                className="flex flex-wrap items-baseline gap-x-2 text-[12.5px] text-ink-body"
                              >
                                <span className="font-semibold text-ink">{person.fullName}</span>
                                <span className="text-ink-muted">
                                  {person.department || 'No department'} ·{' '}
                                  {formatDateTime(person.acknowledgedAt)}
                                </span>
                              </li>
                            ))}
                          </ul>
                        ))}
                    </div>
                  )}

                <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-line px-3 py-2">
                  {item.expiresAt && (
                    <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px] text-ink-muted">
                      <span className="truncate">Until {formatDateTime(item.expiresAt)}</span>
                    </div>
                  )}

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleCopyAnnouncement(item)}
                      aria-label={isCopied ? 'Notice copied' : 'Copy notice text'}
                      title="Copy notice"
                      className={`flex h-11 w-11 items-center justify-center rounded-md transition-colors hover:bg-sunken cursor-pointer ${
                        isCopied ? 'text-brand' : 'text-ink-muted hover:text-ink'
                      }`}
                    >
                      {isCopied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                    </button>

                    {canDelete && !isConfirming && (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(item.id)}
                        aria-label="Delete notice"
                        title="Delete notice"
                        className="flex h-11 w-11 items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-danger-bg hover:text-danger cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}

                    {canDelete && isConfirming && (
                      <div className="flex items-center gap-1 rounded-lg border border-danger-line bg-danger-bg p-1">
                        <button
                          type="button"
                          disabled={isDeleting}
                          onClick={() => handleDeleteAnnouncement(item.id)}
                          className="min-h-[44px] rounded-md bg-danger px-2.5 text-[12px] font-semibold text-danger-on disabled:opacity-60 cursor-pointer"
                        >
                          {isDeleting ? 'Deleting…' : 'Delete'}
                        </button>
                        <button
                          type="button"
                          disabled={isDeleting}
                          onClick={() => setConfirmDeleteId(null)}
                          className="min-h-[44px] rounded-md px-2 text-[12px] font-semibold text-ink-soft hover:bg-surface cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </article>
            );
  };
  const renderSummary = (item: Announcement) => {
    const audience = item.audienceKind ? ANNOUNCEMENT_AUDIENCE_LABELS[item.audienceKind] : item.scope;
    return <button key={item.id} id={`notice-${item.id}`} type="button" data-notice-summary={item.id}
      aria-label={`Open notice: ${item.title}`}
      onClick={() => { setActionError(null); setSelectedNoticeId(item.id); }}
      className={`gx-press min-h-[44px] w-full min-w-0 rounded-[22px] border bg-surface p-4 text-left ${focusNoticeId === item.id ? 'border-brand ring-2 ring-brand/45' : 'border-line'}`}>
      <span className="flex flex-wrap items-center gap-2 text-[12px] text-ink-2">
        <span className="rounded-full bg-tint-bg px-2 py-0.5 font-semibold text-brand">{audience}</span>
        <span>{formatRelativeDay(item.createdAt)}</span>
        {isPendingNotice(item) ? <span>Pending review</span> : isRejectedNotice(item) ? <span>Rejected</span> : ackState[item.id]?.mine ? <span className="ml-auto inline-flex items-center gap-1"><Check className="h-3.5 w-3.5" aria-hidden="true" />Acknowledged</span> : ackState[item.id] ? <span aria-label="Not yet acknowledged" className="ml-auto h-2 w-2 shrink-0 rounded-full bg-brand-fill" /> : null}
      </span>
      {/* type-allow: official-notice-headline */}
      <span className="mt-2 line-clamp-3 block break-words font-serif text-[19px] font-semibold leading-[1.25] tracking-[-0.01em] text-ink sm:text-[22px] sm:leading-[1.2]">{item.title}</span>
      <span className="mt-1 line-clamp-2 break-words text-[15px] leading-snug text-ink-2">{item.body}</span>
      {item.mediaUrl && <span className="mt-2 flex items-center gap-1 text-[12px] text-ink-2"><Paperclip className="h-3.5 w-3.5" aria-hidden="true" />{item.mediaType === 'pdf' ? 'PDF attached' : 'Photo attached'}</span>}
    </button>;
  };

  return (
    <div className="space-y-4 bg-transparent">
      {/* Search first, then filters — the prototype's order. `order` keeps the
          desktop side-by-side arrangement while the stacked layout puts the
          box you type in above the chips you scan. */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div
          role="tablist"
          aria-label="Notice filters"
          className="order-2 flex min-w-0 max-w-full self-start overflow-x-auto no-scrollbar gap-2 py-1 lg:order-1"
        >
          {filterOptions.map((option) => (
            <button
              key={option.id}
              role="tab"
              aria-selected={filter === option.id}
              tabIndex={filter === option.id ? 0 : -1}
              onFocus={event => event.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest' })}
              onKeyDown={event => {
                const index = filterOptions.findIndex(item => item.id === filter);
                const next = event.key === 'Home' ? 0 : event.key === 'End' ? filterOptions.length - 1 : event.key === 'ArrowRight' ? (index + 1) % filterOptions.length : event.key === 'ArrowLeft' ? (index + filterOptions.length - 1) % filterOptions.length : -1;
                if (next < 0) return;
                event.preventDefault();
                setFilter(filterOptions[next].id);
                (event.currentTarget.parentElement?.children[next] as HTMLElement)?.focus();
              }}
              type="button"
              onClick={() => setFilter(option.id)}
              className={`gx-press relative min-h-[44px] min-w-[44px] shrink-0 truncate rounded-full border px-4 text-[13px] font-semibold transition-colors cursor-pointer ${
                filter === option.id ? 'border-brand-fill bg-brand-fill text-on-brand' : 'border-line bg-surface text-ink-2 hover:text-ink'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>

        <div className="order-1 flex flex-row items-center gap-2 lg:order-2">
          <div className="relative min-w-0 flex-1 sm:flex-none">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search notices"
              aria-label="Search notices"
              className="min-h-[44px] w-full rounded-full border border-line bg-fill pl-9 pr-11 text-[16px] text-ink outline-none focus:border-focus sm:w-64"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear notice search"
                className="absolute right-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-md text-ink-muted hover:text-ink cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {canPost && (
            <button
              type="button"
              onClick={() => setComposerOpen(true)}
              className="gx-press inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-full bg-brand px-3 text-sm font-semibold text-on-brand transition-colors hover:bg-brand-strong cursor-pointer sm:px-4"
            >
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">Post notice</span>
              <span className="sm:hidden">Post</span>
            </button>
          )}
        </div>
      </div>

      {boardNote && (
        <div
          role="status"
          className="flex items-center justify-between gap-2 rounded-xl border border-brand-line bg-brand-subtle px-3.5 py-2.5 text-[13px] text-brand"
        >
          <span>{boardNote}</span>
          <button
            type="button"
            onClick={() => setBoardNote(null)}
            aria-label="Dismiss message"
            className="flex h-11 w-11 items-center justify-center rounded-md hover:bg-brand-subtle/70 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {actionError && (
        <div
          role="alert"
          className="flex items-center justify-between gap-2 rounded-xl border border-danger-line bg-danger-bg px-3.5 py-2.5 text-[13px] text-danger"
        >
          <span>{actionError}</span>
          <button
            type="button"
            onClick={() => setActionError(null)}
            aria-label="Dismiss error"
            className="flex h-11 w-11 items-center justify-center rounded-md hover:bg-danger-line/40 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {reviewQueue.length > 0 && (
        <section
          aria-label="Pending Notices review queue"
          className="space-y-2 rounded-xl border border-line/80 glass-card p-4"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[13px] font-semibold text-ink">
              Pending Notices ({reviewQueue.length})
            </h2>
            <button
              type="button"
              onClick={() => setFilter('review')}
              className="inline-flex min-h-[44px] items-center rounded-full px-2 text-[12px] font-semibold text-brand hover:underline cursor-pointer"
            >
              View queue
            </button>
          </div>
          {reviewQueue.slice(0, 3).map((item) => (
            <div
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-sunken px-3 py-2"
            >
              <div className="min-w-0">
                <p className="truncate text-[13px] font-semibold text-ink">{item.title}</p>
                <p className="text-[12px] text-ink-muted">
                  {item.authorName} ·{' '}
                  {ANNOUNCEMENT_AUDIENCE_LABELS[
                    (tierOfAudience(item.audienceKind, item.scopeTier) === 'global'
                      ? 'school'
                      : tierOfAudience(item.audienceKind, item.scopeTier)) as AnnouncementAudience
                  ]}
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={Boolean(reviewingId)}
                  onClick={() => handleReview(item, 'approve')}
                  className="min-h-[44px] rounded-md bg-brand px-3 text-[12px] font-semibold text-on-brand disabled:opacity-60 cursor-pointer"
                >
                  Approve
                </button>
                <button
                  type="button"
                  disabled={Boolean(reviewingId)}
                  onClick={() => handleReview(item, 'decline')}
                  className="min-h-[44px] rounded-md border border-danger-line px-3 text-[12px] font-semibold text-danger disabled:opacity-60 cursor-pointer"
                >
                  Reject
                </button>
              </div>
            </div>
          ))}
        </section>
      )}

      {filteredAnnouncements.length === 0 ? (
        <div className="rounded-xl border border-line/80 glass-card px-6 py-12 text-center">
          <Megaphone className="mx-auto h-6 w-6 text-ink-muted" />
          <h2 className="mt-3 text-sm font-semibold text-ink">
            {searchQuery.trim() ? 'No notices match that search' : 'No notices yet'}
          </h2>
          <p className="mx-auto mt-1 max-w-sm text-[13px] leading-relaxed text-ink-muted">
            {searchQuery.trim()
              ? 'Try a different word, or clear the filters above.'
              : 'Notices for your faculty, department and level appear here. They are not official university communications.'}
          </p>
        </div>
      ) : (
        <div className="mx-auto grid max-w-[760px] gap-3">
          {filteredAnnouncements.map(renderSummary)}
        </div>
      )}

      {selectedNotice && <NoticeDetailScreen onBack={backFromNotice}>
        {actionError && <p role="alert" className="m-4 rounded-2xl bg-coral-soft p-3 text-sm text-coral-ink">{actionError}</p>}
        {ackLoadError && !isPendingNotice(selectedNotice) && !isRejectedNotice(selectedNotice) && <div role="alert" className="m-4 rounded-2xl bg-coral-soft p-3 text-sm text-coral-ink"><p>Could not load acknowledgement status.</p><button type="button" onClick={() => setAckRetry(value => value + 1)} className="min-h-[44px] rounded-full px-4 font-semibold underline">Retry</button></div>}
        {renderDetail(selectedNotice)}
      </NoticeDetailScreen>}

      {hasMore && onLoadMore && (
        <div className="flex justify-center pt-1">
          <button
            type="button"
            disabled={loadingMore}
            onClick={onLoadMore}
            className="min-h-[44px] rounded-lg border border-line/80 glass-card px-5 text-[13px] font-semibold text-ink-soft transition-colors hover:bg-sunken disabled:opacity-60 cursor-pointer"
          >
            {loadingMore ? 'Loading…' : 'Load older notices'}
          </button>
        </div>
      )}

      <GlassSheet
        open={composerOpen}
        onClose={() => {
          if (submitting || attachmentBusy) return;
          setComposerOpen(false);
          resetComposer();
        }}
        title="New notice"
        subtitle="One photo or PDF can go with it."
        size="tall"
        action={
          <button
            type="submit"
            form="notice-composer-form"
            disabled={submitting || attachmentBusy}
            className="gx-press inline-flex min-h-[44px] shrink-0 items-center rounded-full bg-brand-fill px-4 text-[14px] font-bold text-on-brand disabled:opacity-60"
          >
            {submitting ? 'Sending…' : needsReview ? 'Submit' : 'Publish'}
          </button>
        }
      >
        <form id="notice-composer-form" onSubmit={handlePublish} className="space-y-4">
          <fieldset disabled={submitting || attachmentBusy} className="min-w-0 space-y-4 border-0 p-0"><legend className="sr-only">Notice content</legend>
              <div>
                <p className={labelClass}>Who is this for?</p>
                <div className="grid grid-cols-2 gap-2">
                  {audienceOptions.map((kind) => (
                    <button
                      key={kind}
                      type="button"
                      onClick={() => {
                        setAudienceKind(kind);
                        setAudienceValue('');
                        setLevelDepartment(currentUser.department || '');
                      }}
                      aria-pressed={audienceKind === kind}
                      className={`min-h-[44px] rounded-lg border px-2 text-[13px] font-semibold transition-colors cursor-pointer ${
                        audienceKind === kind
                          ? 'border-brand bg-brand-subtle text-brand'
                          : 'border-line bg-surface text-ink-soft hover:bg-sunken'
                      }`}
                    >
                      {ANNOUNCEMENT_AUDIENCE_LABELS[kind]}
                    </button>
                  ))}
                </div>
                {audienceKind === 'faculty' && (
                  canChooseFaculty ? (
                    <div className="mt-2">
                      <SheetPicker
                        label="Faculty audience"
                        placeholder="Choose faculty…"
                        value={audienceValue}
                        options={audienceValueChoices.map((value) => ({ value, label: value }))}
                        onChange={(next) => setAudienceValue(next)}
                      />
                    </div>
                  ) : (
                    <p className={`${hintClass} mt-2`}>Faculty: {ownFaculty || 'not assigned'}</p>
                  )
                )}
                {audienceKind === 'department' && (
                  canChooseDepartment ? (
                    <div className="mt-2">
                      <SheetPicker
                        label="Department audience"
                        placeholder="Choose department…"
                        value={audienceValue}
                        options={audienceValueChoices.map((value) => ({ value, label: value }))}
                        onChange={(next) => setAudienceValue(next)}
                      />
                    </div>
                  ) : (
                    <p className={`${hintClass} mt-2`}>Department: {currentUser.department}</p>
                  )
                )}
                {audienceKind === 'level' && (
                  <div className="mt-2 space-y-2">
                    {canChooseDepartment ? (
                      <SheetPicker
                        label="Level notice department"
                        placeholder="Choose department…"
                        value={levelDepartment}
                        options={authorizedDepartments.map((department) => ({
                          value: department.name,
                          label: department.name,
                        }))}
                        onChange={(next) => setLevelDepartment(next)}
                      />
                    ) : (
                      <p className={hintClass}>Department: {currentUser.department}</p>
                    )}
                    {canChooseLevel ? (
                      <ChipRow label="Level audience">
                        {STUDENT_LEVELS.map((value) => (
                          <Chip
                            key={value}
                            active={audienceValue === value}
                            onClick={() => setAudienceValue(value)}
                          >
                            {value} Level
                          </Chip>
                        ))}
                      </ChipRow>
                    ) : (
                      <p className={hintClass}>Level: {currentUser.level}</p>
                    )}
                  </div>
                )}
                {needsReview ? (
                  <p className="mt-1.5 text-[13px] font-medium text-warn">
                    This scope no longer matches your role. Close the editor and try again.
                  </p>
                ) : (
                  <p className="mt-1.5 text-[13px] font-medium text-brand">
                    Publishes immediately to the scope shown above.
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="annTitle" className={labelClass}>
                  Headline
                </label>
                <input
                  id="annTitle"
                  type="text"
                  required
                  minLength={2}
                  maxLength={140}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="CSC 301 moves to Lecture Hall B"
                  className={`${inputClass} ${inputTone(false)}`}
                />
              </div>

              <div>
                <label htmlFor="annBody" className={labelClass}>
                  Details
                </label>
                <textarea
                  id="annBody"
                  required
                  minLength={2}
                  maxLength={3000}
                  rows={4}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="What changed, from when, and who to ask."
                  className={`${inputClass} ${inputTone(false)} min-h-[112px] py-2.5 leading-relaxed`}
                />
                <p className={hintClass}>{body.length}/3000</p>
              </div>

              <div>
                <p className={labelClass}>Attachment</p>
                {attachment ? (
                  <div className="flex items-center gap-2 rounded-lg border border-line bg-sunken p-2">
                    {attachment.type === 'image' ? (
                      <img
                        src={attachmentPreview || ''}
                        alt="Attachment preview"
                        className="h-12 w-12 rounded border border-line object-cover"
                      />
                    ) : (
                      <span className="flex h-12 w-12 items-center justify-center rounded border border-line/80 glass-card text-brand">
                        <FileText className="h-5 w-5" />
                      </span>
                    )}
                    <p className="min-w-0 flex-1 truncate text-[13px] font-semibold text-ink-soft">
                      {attachmentName || (attachment.type === 'pdf' ? 'PDF attached' : 'Photo attached')}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setAttachment(null);
                        setAttachmentPreview(null);
                        setAttachmentName(null);
                      }}
                      aria-label="Remove attachment"
                      className="flex h-11 w-11 items-center justify-center rounded-md text-ink-muted hover:bg-surface hover:text-danger cursor-pointer"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <label className="flex min-h-[44px] cursor-pointer items-center justify-between gap-3 rounded-lg border border-dashed border-line-strong bg-sunken px-3 py-2.5">
                    <span className="flex items-center gap-2 text-[13px] text-ink-body">
                      <Paperclip className="h-4 w-4 text-ink-muted" />
                      Photo or PDF, up to 8 MB
                    </span>
                    <span className="text-[12px] font-semibold text-brand">
                      {attachmentBusy ? 'Uploading…' : 'Choose'}
                    </span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,application/pdf"
                      onChange={handlePickAttachment}
                      disabled={attachmentBusy || submitting}
                      className="sr-only"
                    />
                  </label>
                )}
                {attachmentError && <p className="mt-1.5 text-[13px] font-medium text-danger">{attachmentError}</p>}
              </div>

              <div>
                <span className={labelClass}>Stays on the board for</span>
                <ChipRow label="Stays on the board for">
                  {([14, 30, 60] as const).map((days) => (
                    <Chip
                      key={days}
                      active={durationDays === days}
                      onClick={() => setDurationDays(days)}
                    >
                      {days} days
                    </Chip>
                  ))}
                </ChipRow>
                <p className={hintClass}>It hides itself after this. Nothing is deleted.</p>
              </div>

              {error && (
                <div role="alert" className="rounded-lg border border-danger-line bg-danger-bg px-3 py-2 text-[13px] text-danger">
                  {error}
                </div>
              )}

          </fieldset>
        </form>
      </GlassSheet>
    </div>
  );
};

export const AnnouncementsView: React.FC<AnnouncementsViewProps> = props => <AnnouncementsViewBody key={props.currentUser.uid} {...props} />;
