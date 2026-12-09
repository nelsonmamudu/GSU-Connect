import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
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
  isAdminUser,
  roleLabel,
  STUDENT_LEVELS,
} from '../types';
import { RoleBadge } from './RoleBadge';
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
  /**
   * Which notice is open. Also the route for "Notice detail" — set it to an id
   * to open the reading page, null to return to the board.
   */
  focusNoticeId?: string | null;
  /** Set the open notice; null returns to the board. */
  onOpenNotice?: (noticeId: string | null) => void;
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
 * The notice board. One column of hairline cards per notice, addressed by tier
 * (school, faculty, department, level) and carrying at most one photo or PDF.
 */
export const AnnouncementsView: React.FC<AnnouncementsViewProps> = ({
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
  onOpenNotice,
  composeNonce = 0,
}) => {
  const [filter, setFilter] = useState<
    'all' | 'global' | 'faculty' | 'department' | 'level' | 'mine' | 'review'
  >(initialScopeFilter || 'all');
  const [searchQuery, setSearchQuery] = useState('');
  const [composerOpen, setComposerOpen] = useState(false);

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
  // Reviewers can open the receipt list to see names, not just a number.
  const [ackWho, setAckWho] = useState<
    Record<string, NoticeAcknowledger[] | 'loading' | 'error'>
  >({});

  const toggleAckWho = async (notice: Announcement) => {
    setAckWho((prev) => {
      const next = { ...prev };
      delete next[notice.id];
      return next;
    });
    if (ackWho[notice.id]) return;
    setAckWho((prev) => ({ ...prev, [notice.id]: 'loading' }));
    try {
      const people = await fetchNoticeAcknowledgers(notice.id);
      setAckWho((prev) => ({ ...prev, [notice.id]: people }));
    } catch {
      setAckWho((prev) => ({ ...prev, [notice.id]: 'error' }));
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
    fetchNoticeAckState(ids)
      .then((state) => {
        if (!cancelled) setAckState(state);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [announcements, currentUser.uid]);

  const handleAcknowledge = async (notice: Announcement) => {
    if (ackBusy) return;
    setAckBusy(notice.id);
    try {
      const count = await acknowledgeNotice(notice.id);
      setAckState((prev) => ({ ...prev, [notice.id]: { count, mine: true } }));
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Could not acknowledge that notice.'
      );
    } finally {
      setAckBusy(null);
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
    if (confirmDeleteId) {
      setConfirmDeleteId(null);
      return true;
    }
    if (composerOpen) {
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
    () => announcements.filter((a) => isPendingNotice(a) && canReviewNotice(a)),
    // canReviewNotice depends on the same profile fields listed here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [announcements, currentUser.role, currentUser.dbRole, currentUser.level, currentUser.department, currentUser.faculty]
  );

  const filteredAnnouncements = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    // Pending/rejected notices are visible only to their author or a reviewer.
    const visible = announcements.filter((a) => {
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
  }, [announcements, filter, searchQuery, currentUser.uid]);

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
      setBoardNote(
        outcome === 'pending'
          ? 'Sent for review. It appears on the board once a reviewer approves it.'
          : null
      );
      resetComposer();
      setComposerOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to post notice.');
    } finally {
      setSubmitting(false);
    }
  };

  const [reviewingId, setReviewingId] = useState<string | null>(null);
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});

  const handleReview = async (item: Announcement, decision: 'approve' | 'decline') => {
    if (reviewingId) return;
    setActionError(null);
    setReviewingId(item.id);
    try {
      await reviewAnnouncement(item.id, decision, reviewNotes[item.id] || null);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to review this notice.');
    } finally {
      setReviewingId(null);
    }
  };

  const handlePickAttachment = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setAttachmentError(null);
    setAttachmentBusy(true);
    try {
      const uploaded = await uploadNoticeAttachment(file, currentUser.uid);
      setAttachment(uploaded);
      setAttachmentPreview(await noticeAttachmentUrlForDisplay(uploaded.url));
      setAttachmentName(file.name);
    } catch (err) {
      setAttachmentError(err instanceof Error ? err.message : 'Could not upload that file.');
    } finally {
      setAttachmentBusy(false);
    }
  };

  const handleDeleteAnnouncement = async (announcementId: string) => {
    if (deletingId) return;
    setActionError(null);
    setDeletingId(announcementId);
    try {
      await deleteAnnouncement(announcementId);
      setConfirmDeleteId(null);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to delete notice.');
    } finally {
      setDeletingId(null);
    }
  };

  const handleCopyAnnouncement = async (item: Announcement) => {
    try {
      await navigator.clipboard.writeText(
        `${item.title}\n\n${item.body}\n— ${item.authorName} (${item.scope})`
      );
      setCopiedId(item.id);
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopiedId(null), 2000);
    } catch {
      setActionError('Clipboard copy is not available in this browser.');
    }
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

  /**
   * Prototype parity: a notice opens as its own reading page — scope, a large
   * serif headline, the author, the full body and one primary Acknowledge —
   * instead of being truncated to three lines forever. `focusNoticeId` doubles
   * as the route here, so notification deep links land on the page too.
   */
  const detailNotice = focusNoticeId
    ? announcements.find((a) => a.id === focusNoticeId) ?? null
    : null;

  if (detailNotice) {
    const d = detailNotice;
    const mine = Boolean(ackState[d.id]?.mine);
    const busy = ackBusy === d.id;
    return (
      <div className="mx-auto w-full max-w-[720px] space-y-4 bg-transparent">
        <button
          type="button"
          onClick={() => onOpenNotice?.(null)}
          className="gx-press inline-flex min-h-[44px] items-center gap-1.5 text-[15px] font-semibold text-brand"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          All notices
        </button>

        <div className="flex flex-wrap items-center gap-1.5 text-[13px]">
          <span
            className={`inline-flex items-center rounded-full px-2.5 py-0.5 font-semibold ${
              d.audienceKind === 'faculty'
                ? 'bg-sky-soft text-sky-ink'
                : d.audienceKind === 'department'
                  ? 'bg-brand-soft text-brand-ink'
                  : d.audienceKind === 'level'
                    ? 'bg-gold-soft text-gold-ink'
                    : 'bg-ink text-bg'
            }`}
          >
            {d.audienceKind ? ANNOUNCEMENT_AUDIENCE_LABELS[d.audienceKind] : d.scope}
          </span>
          <span className="text-ink-muted">{formatDateTime(d.createdAt)}</span>
        </div>

        {/* type-allow: official-notice-headline */}
        <h1 className="font-serif text-[30px] font-semibold leading-[1.15] tracking-[-0.01em] text-ink">
          {d.title}
        </h1>

        <div className="flex items-center gap-2.5">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand-soft text-[13px] font-bold text-brand-ink">
            {(d.authorName || 'GSU').slice(0, 2).toUpperCase()}
          </span>
          <span className="min-w-0">
            <span className="flex items-center gap-1.5 text-[15px] font-semibold text-ink">
              <span className="truncate">{d.authorName}</span>
              {d.authorRole ? <RoleBadge role={d.authorRole} /> : null}
            </span>
            <span className="block text-[13px] text-ink-muted">Official notice</span>
          </span>
        </div>

        <p className="whitespace-pre-wrap text-[16px] leading-relaxed text-ink-body">{d.body}</p>

        {d.mediaUrl && d.mediaType === 'image' && (
          <MediaImage
            src={attachmentUrls[d.id] || ''}
            alt={`Attachment on ${d.title}`}
            displayWidth={720}
            className="max-h-96 w-full rounded-2xl border border-line object-cover"
          />
        )}
        {d.mediaUrl && d.mediaType === 'pdf' && (
          <a
            href={attachmentUrls[d.id]}
            target="_blank"
            rel="noreferrer"
            className="flex min-h-[44px] items-center gap-2 rounded-xl border border-line bg-sunken px-3 text-[14px] font-semibold text-ink-soft"
          >
            <FileText className="h-4 w-4 shrink-0 text-brand" />
            <span className="truncate">Open attached PDF</span>
          </a>
        )}

        {d.authorId !== currentUser.uid && (
          <button
            type="button"
            disabled={busy || mine}
            aria-pressed={mine}
            onClick={() => void handleAcknowledge(d)}
            className={`mt-1 inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl text-[16px] font-bold transition-colors ${
              mine ? 'chip-selected cursor-default' : 'bg-brand text-on-brand hover:bg-brand-strong'
            }`}
          >
            <Check className="h-4 w-4" aria-hidden="true" />
            {mine ? 'Acknowledged' : busy ? 'Saving…' : 'Acknowledge'}
          </button>
        )}

        {d.expiresAt && (
          <p className="text-[13px] text-ink-muted">Until {formatDateTime(d.expiresAt)}</p>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4 bg-transparent">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div
          role="tablist"
          aria-label="Notice filters"
          className="flex max-w-full self-start overflow-x-auto no-scrollbar glass-pill gap-1 rounded-full p-1"
        >
          {filterOptions.map((option) => (
            <button
              key={option.id}
              role="tab"
              aria-selected={filter === option.id}
              type="button"
              onClick={() => setFilter(option.id)}
              className={`gx-press relative min-h-[44px] shrink-0 truncate rounded-full px-4 text-[13px] font-semibold transition-colors cursor-pointer ${
                filter === option.id ? 'chip-selected' : 'text-ink-2 hover:text-ink'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search notices"
              aria-label="Search notices"
              className={`${inputClass} ${inputTone(false)} pl-9 pr-9 sm:w-64`}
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
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg bg-brand px-4 text-sm font-semibold text-on-brand transition-colors hover:bg-brand-strong cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Post notice</span>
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
              : 'Notices from admins, lecturers, class reps and department helpers appear here. They are not official university communications.'}
          </p>
        </div>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2 lg:items-start">
          {filteredAnnouncements.map((item) => {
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
                id={`notice-${item.id}`}
                className={`flex flex-col rounded-[28px] border bg-surface shadow-card transition-shadow ${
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
                    <span className="font-mono tabular-nums text-ink-muted">
                      {formatDateTime(item.createdAt)}
                    </span>
                    {/* Prototype parity: the acknowledgment reads on the card
                        itself, where the student decides whether to open it. */}
                    {ackState[item.id]?.mine && (
                      <span className="inline-flex items-center gap-1 font-semibold text-brand">
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        Acknowledged
                      </span>
                    )}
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
                  <h2 className="font-serif text-[22px] font-semibold leading-[1.2] tracking-[-0.01em] text-ink">
                    {onOpenNotice ? (
                      <button
                        type="button"
                        onClick={() => onOpenNotice(item.id)}
                        className="gx-post-body block w-full min-h-[44px] text-left"
                      >
                        {item.title}
                      </button>
                    ) : (
                      item.title
                    )}
                  </h2>
                  <p className="whitespace-pre-wrap text-[15px] leading-relaxed text-ink-2">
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
                    <div className="border-t border-line px-3 py-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        {item.authorId !== currentUser.uid && (
                          <button
                            type="button"
                            disabled={ackBusy === item.id || Boolean(ackState[item.id]?.mine)}
                            aria-pressed={Boolean(ackState[item.id]?.mine)}
                            onClick={() => void handleAcknowledge(item)}
                            className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-3 text-[13px] font-semibold transition-colors disabled:cursor-default ${
                              ackState[item.id]?.mine
                                ? 'chip-selected'
                                : 'border border-line text-ink-2 hover:bg-sunken'
                            }`}
                          >
                            <Check className="h-4 w-4" />
                            {ackState[item.id]?.mine
                              ? 'Acknowledged'
                              : ackBusy === item.id
                                ? 'Saving…'
                                : 'Acknowledge'}
                          </button>
                        )}
                        {ackState[item.id] !== undefined &&
                          (canSeeAcknowledgements(item) ? (
                            <button
                              type="button"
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
                          Names are only visible to whoever reviews this notice.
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

                <div className="mt-auto flex items-center justify-between gap-2 border-t border-line px-3 py-2">
                  <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px] text-ink-muted">
                    <span className="truncate font-semibold text-ink-soft">{item.authorName}</span>
                    <RoleBadge role={item.authorRole} />
                    {item.expiresAt && (
                      <span className="truncate">
                        · Until {formatDateTime(item.expiresAt)}
                      </span>
                    )}
                  </div>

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
          })}
        </div>
      )}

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
          if (submitting) return;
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
        </form>
      </GlassSheet>
    </div>
  );
};
