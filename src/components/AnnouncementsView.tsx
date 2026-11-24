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
import {
  campusMediaUrlForDisplay,
  createAnnouncement,
  deleteAnnouncement,
  reviewAnnouncement,
  uploadNoticeAttachment,
} from '../services/supabaseService';
import {
  Announcement,
  AnnouncementAudience,
  ANNOUNCEMENT_AUDIENCE_LABELS,
  AppUser,
  DepartmentItem,
  formatDateTime,
  STUDENT_LEVELS,
} from '../types';
import { RoleBadge } from './RoleBadge';
import { hintClass, inputClass, inputTone, labelClass } from './ui/styles';

interface AnnouncementsViewProps {
  currentUser: AppUser;
  announcements: Announcement[];
  departments: DepartmentItem[];
  initialScopeFilter?: 'all' | 'department';
  scopeFilterNonce?: number;
  hasMore?: boolean;
  loadingMore?: boolean;
  onLoadMore?: () => void;
  isFounder?: boolean;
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
}) => {
  const [filter, setFilter] = useState<'all' | 'department' | 'level' | 'review'>(
    initialScopeFilter || 'all'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [composerOpen, setComposerOpen] = useState(false);

  useEffect(() => {
    if (initialScopeFilter) {
      setFilter(initialScopeFilter);
    }
  }, [initialScopeFilter, scopeFilterNonce]);

  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const isAdmin = currentUser.role === 'admin' || isFounder;
  // Notice attachments live in a private bucket once storage hardening is on,
  // so each one is resolved to a loadable URL and cached by announcement id.
  const [attachmentUrls, setAttachmentUrls] = useState<Record<string, string>>({});
  useEffect(() => {
    let cancelled = false;
    const missing = announcements.filter((a) => a.mediaUrl && !(a.id in attachmentUrls));
    if (missing.length === 0) return;
    void Promise.all(
      missing.map(async (a) => [a.id, await campusMediaUrlForDisplay(a.mediaUrl)] as const)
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

  const [audienceKind, setAudienceKind] = useState<AnnouncementAudience>(
    isAdmin || currentUser.role === 'lecturer'
      ? 'school'
      : currentUser.role === 'classRep'
        ? 'level'
        : 'department'
  );
  const [audienceValue, setAudienceValue] = useState('');
  const [durationDays, setDurationDays] = useState<14 | 30 | 60>(14);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [boardNote, setBoardNote] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [attachment, setAttachment] = useState<{ url: string; type: 'image' | 'pdf' } | null>(null);
  const [attachmentName, setAttachmentName] = useState<string | null>(null);
  const [attachmentBusy, setAttachmentBusy] = useState(false);
  const [attachmentError, setAttachmentError] = useState<string | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const canPost = isAdmin || ['classRep', 'deptHelper', 'lecturer'].includes(currentUser.role);

  // Who each role may address. The database trigger enforces the same rule and
  // anything above a role's own scope becomes a request for review.
  const audienceOptions: AnnouncementAudience[] = isAdmin
    ? ['school', 'faculty', 'department', 'level']
    : currentUser.role === 'lecturer'
      ? ['school', 'faculty', 'department', 'level']
      : currentUser.role === 'classRep'
        ? ['level', 'department', 'faculty', 'school']
        : ['level', 'department', 'faculty', 'school'];

  const needsReview =
    !isAdmin &&
    (currentUser.role === 'classRep'
      ? audienceKind !== 'level'
      : currentUser.role === 'deptHelper'
        ? audienceKind === 'faculty' || audienceKind === 'school'
        : false);

  const canReviewNotice = (item: Announcement) => {
    if (item.status !== 'pending') return false;
    if (isAdmin || currentUser.role === 'lecturer') return true;
    if (currentUser.role === 'deptHelper') {
      return item.audienceKind === 'department' || item.audienceKind === 'level';
    }
    if (currentUser.role === 'classRep') {
      return item.audienceKind === 'level' && item.audienceValue === currentUser.level;
    }
    return false;
  };

  const resolvedAudienceValue =
    audienceKind === 'school'
      ? ''
      : isAdmin
        ? audienceValue
        : audienceKind === 'level'
          ? currentUser.level
          : audienceKind === 'department'
            ? currentUser.department
            : departments.find((d) => d.name === currentUser.department)?.faculty || '';

  const audienceValueChoices =
    audienceKind === 'department'
      ? departments.map((d) => d.name)
      : audienceKind === 'level'
        ? STUDENT_LEVELS
        : audienceKind === 'faculty'
          ? Array.from(new Set(departments.map((d) => d.faculty).filter(Boolean)))
          : [];

  const reviewQueue = useMemo(
    () => announcements.filter((a) => a.status === 'pending' && canReviewNotice(a)),
    // canReviewNotice depends on the same fields listed here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [announcements, currentUser.role, currentUser.level, isAdmin]
  );

  const filteredAnnouncements = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    // Someone else's pending notice is not a notice yet; declined ones stay with the author.
    const visible = announcements.filter((a) => {
      if (a.status === 'pending') return a.authorId === currentUser.uid || canReviewNotice(a);
      if (a.status === 'declined') return a.authorId === currentUser.uid;
      return true;
    });
    return visible.filter((a) => {
      if (filter === 'review') return a.status === 'pending' && canReviewNotice(a);
      if (
        filter === 'department' &&
        a.audienceKind !== 'school' &&
        a.audienceValue !== currentUser.department
      ) {
        return false;
      }
      if (filter === 'level' && a.audienceKind !== 'school' && a.audienceValue !== currentUser.level) {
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
  }, [announcements, filter, searchQuery, currentUser.department, currentUser.level, currentUser.uid]);

  const resetComposer = () => {
    setTitle('');
    setBody('');
    setAudienceValue('');
    setDurationDays(14);
    setAttachment(null);
    setAttachmentName(null);
    setAttachmentError(null);
    setError(null);
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (title.trim().length < 2 || body.trim().length < 2) {
      setError('Add a headline and details before publishing.');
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
        attachment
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

  const filterOptions: { id: 'all' | 'level' | 'department' | 'review'; label: string }[] = [
    { id: 'all', label: 'All notices' },
    { id: 'level', label: 'My level' },
    { id: 'department', label: 'My department' },
    ...(canPost
      ? [
          {
            id: 'review' as const,
            label: reviewQueue.length ? `Review (${reviewQueue.length})` : 'Review',
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-4">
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
              className={`relative min-h-[40px] shrink-0 truncate rounded-full px-3.5 text-[13px] font-semibold transition-colors cursor-pointer ${
                filter === option.id ? 'text-ink' : 'text-ink-muted hover:text-ink'
              }`}
            >
              {filter === option.id && (
                <span
                  aria-hidden="true"
                  className="absolute inset-0 rounded-full bg-surface/85 shadow-resting"
                />
              )}
              <span className="relative z-10">{option.label}</span>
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
                className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-md text-ink-muted hover:text-ink cursor-pointer"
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
            className="flex h-9 w-9 items-center justify-center rounded-md hover:bg-brand-subtle/70 cursor-pointer"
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
            className="flex h-9 w-9 items-center justify-center rounded-md hover:bg-danger-line/40 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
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
            const canDelete = currentUser.role === 'admin' || item.authorId === currentUser.uid;
            const isConfirming = confirmDeleteId === item.id;
            const isDeleting = deletingId === item.id;
            const isCopied = copiedId === item.id;
            const isMyLevel = item.audienceKind === 'level' && item.audienceValue === currentUser.level;
            const audienceLabel = item.audienceKind
              ? ANNOUNCEMENT_AUDIENCE_LABELS[item.audienceKind]
              : item.scope;

            return (
              <article
                key={item.id}
                className="flex flex-col rounded-xl border border-line/80 glass-card"
              >
                <div className="space-y-2.5 p-4 sm:p-5">
                  <div className="flex flex-wrap items-center gap-1.5 text-[12px]">
                    <span
                      className={`rounded border px-1.5 py-0.5 font-semibold ${
                        isMyLevel
                          ? 'border-accent-line bg-accent-subtle text-accent'
                          : 'border-line bg-sunken text-ink-muted'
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
                    {item.status === 'pending' && (
                      <span className="rounded border border-warn-line bg-warn-bg px-1.5 py-0.5 font-semibold text-warn">
                        Pending review
                      </span>
                    )}
                    {item.status === 'declined' && (
                      <span className="rounded border border-danger-line bg-danger-bg px-1.5 py-0.5 font-semibold text-danger">
                        Declined
                      </span>
                    )}
                    {item.status === 'approved' && item.decidedByName && (
                      <span className="rounded border border-line bg-sunken px-1.5 py-0.5 text-ink-muted">
                        Approved by {item.decidedByName}
                      </span>
                    )}
                  </div>

                  <h2 className="text-[15px] font-semibold leading-snug text-ink">{item.title}</h2>
                  <p className="whitespace-pre-wrap text-sm leading-relaxed text-ink-body">
                    {item.body}
                  </p>

                  {item.status === 'declined' && item.declineReason && (
                    <p className="rounded-lg border border-danger-line bg-danger-bg px-2.5 py-2 text-[13px] text-danger">
                      Declined: {item.declineReason}
                    </p>
                  )}

                  {item.status === 'pending' && !canReviewNotice(item) && (
                    <p className={hintClass}>Waiting for a reviewer in your department or level.</p>
                  )}

                  {item.mediaUrl && item.mediaType === 'image' && (
                    <img
                      src={attachmentUrls[item.id]}
                      alt={`Attachment on ${item.title}`}
                      loading="lazy"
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
                  <div className="space-y-2 border-t border-line bg-sunken/60 px-4 py-3">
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
                          className="min-h-[36px] rounded-md bg-danger px-2.5 text-[12px] font-semibold text-danger-on disabled:opacity-60 cursor-pointer"
                        >
                          {isDeleting ? 'Deleting…' : 'Delete'}
                        </button>
                        <button
                          type="button"
                          disabled={isDeleting}
                          onClick={() => setConfirmDeleteId(null)}
                          className="min-h-[36px] rounded-md px-2 text-[12px] font-semibold text-ink-soft hover:bg-surface cursor-pointer"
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

      {composerOpen && (
        <div
          className="scrim flex items-end justify-center sm:items-center sm:p-4"
          role="presentation"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="notice-composer-title"
            className="glass-sheet sheet-rise max-h-[86dvh] w-full space-y-4 overflow-y-auto rounded-t-2xl p-5 pb-safe sm:max-w-lg sm:rounded-2xl sm:p-6"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="notice-composer-title" className="text-base font-semibold text-ink">New notice</h2>
                <p className="text-[13px] text-ink-muted">
                  One photo or PDF can go with it.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (submitting) return;
                  setComposerOpen(false);
                  resetComposer();
                }}
                aria-label="Close notice editor"
                className="flex h-11 w-11 -mr-2 -mt-2 items-center justify-center rounded-lg text-ink-muted hover:bg-sunken cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handlePublish} className="space-y-4">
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
                {audienceKind !== 'school' &&
                  (isAdmin ? (
                    <select
                      aria-label="Audience"
                      value={audienceValue}
                      onChange={(e) => setAudienceValue(e.target.value)}
                      className={`${inputClass} ${inputTone(false)} mt-2`}
                    >
                      <option value="">Choose {audienceKind}…</option>
                      {audienceValueChoices.map((value) => (
                        <option key={value} value={value}>
                          {value}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <p className={hintClass}>Goes to {resolvedAudienceValue || 'your own group'}.</p>
                  ))}
                {needsReview && (
                  <p className="mt-1.5 text-[13px] font-medium text-warn">
                    This is above your own scope, so a reviewer must approve it first.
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
                        src={attachment.url}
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
                <label htmlFor="annDuration" className={labelClass}>
                  Stays on the board for
                </label>
                <select
                  id="annDuration"
                  value={durationDays}
                  onChange={(e) => setDurationDays(Number(e.target.value) as 14 | 30 | 60)}
                  className={`${inputClass} ${inputTone(false)}`}
                >
                  <option value={14}>14 days</option>
                  <option value={30}>30 days</option>
                  <option value={60}>60 days</option>
                </select>
                <p className={hintClass}>It hides itself after this. Nothing is deleted.</p>
              </div>

              {error && (
                <div className="rounded-lg border border-danger-line bg-danger-bg px-3 py-2 text-[13px] text-danger">
                  {error}
                </div>
              )}

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setComposerOpen(false);
                    resetComposer();
                  }}
                  className="min-h-[44px] flex-1 rounded-lg border border-line text-sm font-semibold text-ink-soft hover:bg-sunken cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting || attachmentBusy}
                  className="min-h-[44px] flex-1 rounded-lg bg-brand text-sm font-semibold text-on-brand hover:bg-brand-strong disabled:opacity-60 cursor-pointer"
                >
                  {submitting ? 'Sending…' : needsReview ? 'Send for review' : 'Publish'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
