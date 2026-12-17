import React, { useEffect, useRef, useState } from 'react';
import { BadgeCheck, Check, ExternalLink, FileText, X } from 'lucide-react';
import { topModal, useDialogFocus } from '../lib/dialogFocus';
import { supabase } from '../lib/supabase';
import { approveOrRejectUser, getPendingUserIdCardSignedUrl } from '../services/supabaseService';
import {
  formatCompactLevelLabel,
  isAdminUser,
  type AppUser,
  type UserRole,
} from '../types';
import { graduationLevelLabel, isGraduateLevel } from '../utils/graduationClass';
import { hasProofEvidence } from '../utils/pendingQueue';
import { useAndroidBack } from '../lib/backButton';
import { useBodyScrollLock } from '../lib/scrollLock';
import { haptic } from '../lib/haptics';
import { UserAvatar } from './UserAvatar';
import { avatarGradientClass } from '../lib/avatarGradient';
import { Button } from './ui/Button';
import { SkeletonRows } from './ui/DataState';
import { Select } from './ui/Select';
import { StateBlock } from './ui/StateBlock';
import { GlassSheet } from './ui/Glass';

export interface ReviewViewProps {
  currentUser: AppUser;
  pendingUsers: AppUser[];
  loading?: boolean;
  error?: string | null;
  onDecided?: (uid: string, decision: 'approved' | 'rejected') => void;
  onRefresh?: () => void;
  hasMore?: boolean;
  loadingMore?: boolean;
  onLoadMore?: () => void;
  onOpenAdminWorkspace?: () => void;
}

function reviewFailure(err: unknown): string {
  const message = err && typeof err === 'object' && 'message' in err ? String(err.message) : '';
  if (/not authorized|review not permitted|permission denied/i.test(message))
    return 'You cannot review this request. Check your review scope and whether the request is still pending.';
  if (/invalid cohort|confirm the student level/i.test(message)) return "Choose the student's level first";
  if (/fetch|network|offline/i.test(message))
    return 'Could not reach the server. Check your connection and try again.';
  if (/rejection reason/i.test(message)) return 'Enter a reason for the rejection.';
  return message || 'The decision could not be confirmed. Refresh the request and try again.';
}

/**
 * Final `R.review` Verification queue push (from Settings → Staff tools).
 * Uses the exact same server RPCs as AdminView (`confirm_review_level` +
 * `review_signup` via `approveOrRejectUser`) so class-rep scope stays enforced.
 */
const ReviewViewBody: React.FC<ReviewViewProps> = ({
  currentUser,
  pendingUsers,
  loading = false,
  error = null,
  onDecided,
  onRefresh,
  hasMore = false,
  loadingMore = false,
  onLoadMore,
  onOpenAdminWorkspace,
}) => {
  const live = useRef(true);
  const busy = useRef(false);
  const proofVersion = useRef(0);
  const rejectRef = useRef<HTMLDivElement>(null);
  useEffect(() => { live.current = true; return () => { live.current = false; proofVersion.current += 1; }; }, []);
  const rejectTitleId = React.useId();
  const isAdmin = isAdminUser(currentUser);
  const [decided, setDecided] = useState<Set<string>>(() => new Set());
  const [draftLevels, setDraftLevels] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorById, setErrorById] = useState<Record<string, string>>({});
  const [banner, setBanner] = useState<string | null>(null);
  const [rejectTarget, setRejectTarget] = useState<AppUser | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [proofOpen, setProofOpen] = useState(false);
  const [proof, setProof] = useState<{
    user: AppUser;
    url: string | null;
    isPdf: boolean;
    fileName?: string;
    loading: boolean;
    error: string | null;
  } | null>(null);

  useAndroidBack(Boolean(rejectTarget), () => {
    if (!busyId) setRejectTarget(null);
  });
  useBodyScrollLock(Boolean(rejectTarget));

  useDialogFocus(Boolean(rejectTarget), rejectRef);
  useEffect(() => {
    if (!rejectTarget) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented || topModal() !== rejectRef.current) return;
      event.preventDefault(); event.stopImmediatePropagation();
      if (!busy.current) setRejectTarget(null);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [rejectTarget]);

  const queue = pendingUsers.filter((u) => !decided.has(u.uid));

  const levelChoices = (user: AppUser): string[] =>
    currentUser.role === 'class_rep'
      ? [currentUser.level]
      : isGraduateLevel(user.level)
        ? [user.level]
        : ['100', '200', '300', '400', '500', '600', graduationLevelLabel()];

  const needsLevel = (user: AppUser) =>
    user.accountType !== 'staff' && user.requestedRole !== 'lecturer';

  const selectedLevel = (user: AppUser) =>
    draftLevels[user.uid] ?? (levelChoices(user).includes(user.level) ? user.level : '');

  const openProof = async (user: AppUser) => {
    const version = ++proofVersion.current;
    haptic('light');
    setProof({ user, url: null, isPdf: false, loading: true, error: null });
    setProofOpen(true);
    try {
      const signed = await getPendingUserIdCardSignedUrl(user.uid);
      if (!live.current || version !== proofVersion.current) return;
      if (!signed) {
        setProof({
          user,
          url: null,
          isPdf: false,
          loading: false,
          error: 'No verification proof is available for this submission.',
        });
        return;
      }
      setProof({
        user,
        url: signed.url,
        isPdf: signed.isPdf,
        fileName: signed.fileName,
        loading: false,
        error: null,
      });
    } catch (err) {
      if (!live.current || version !== proofVersion.current) return;
      setProof({
        user,
        url: null,
        isPdf: false,
        loading: false,
        error: err instanceof Error ? err.message : 'Unable to load verification proof.',
      });
    }
  };

  const decide = async (
    user: AppUser,
    decision: 'approved' | 'rejected',
    reason?: string
  ) => {
    if (busy.current) return;
    busy.current = true;
    haptic(decision === 'approved' ? 'success' : 'warning');
    setBusyId(user.uid);
    setBanner(null);
    setErrorById((prev) => ({ ...prev, [user.uid]: '' }));
    try {
      if (decision === 'approved' && needsLevel(user)) {
        const level = selectedLevel(user);
        if (!level) {
          setErrorById((prev) => ({ ...prev, [user.uid]: "Choose the student's level first" }));
          return;
        }
        const { error } = await supabase.rpc('confirm_review_level', {
          target: user.uid,
          confirmed_level: level,
        });
        if (error) throw error;
      }
      if (!live.current) return;
      const defaultRole: UserRole =
        user.requestedRole === 'lecturer' || user.accountType === 'staff' ? 'lecturer' : 'student';
      await approveOrRejectUser(user, decision, isAdmin && decision === 'approved' ? defaultRole : undefined, reason);
      if (!live.current) return;
      setDecided((prev) => new Set(prev).add(user.uid));
      setRejectTarget(null);
      setRejectReason('');
      setBanner(
        decision === 'approved'
          ? `Approved ${user.fullName} · account approved`
          : `Rejected ${user.fullName} · reason recorded`
      );
      onDecided?.(user.uid, decision);
    } catch (err) {
      if (live.current) setErrorById((prev) => ({ ...prev, [user.uid]: reviewFailure(err) }));
    } finally {
      busy.current = false;
      if (live.current) setBusyId(null);
    }
  };

  return (
    <div data-shell-screen="review" className="mx-auto w-full max-w-[720px] space-y-4">
      <div className="flex items-center justify-between gap-3 px-1">
        <p className="text-[14px] text-ink-2">
          <span className="font-bold text-ink tabular-nums">{queue.length}</span> waiting
          {currentUser.role === 'class_rep' ? ` · ${currentUser.department} ${formatCompactLevelLabel(currentUser.level)}` : ''}
        </p>
        {onOpenAdminWorkspace && (
          <button
            type="button"
            onClick={onOpenAdminWorkspace}
            className="min-h-[44px] rounded-full px-2 text-[14px] font-semibold text-brand"
          >
            Full workspace
          </button>
        )}
      </div>

      {banner && (
        <p
          role="status"
          className="mx-1 rounded-[16px] bg-brand-soft px-4 py-2.5 text-[13.5px] font-semibold text-brand-ink"
        >
          {banner}
        </p>
      )}

      {loading && queue.length === 0 ? (
        <SkeletonRows label="Loading verification queue…" rows={4} className="-mx-4" />
      ) : error && queue.length === 0 ? (
        <div className="rounded-[22px] bg-surface ring-[0.5px] ring-line">
          <StateBlock
            kind="error"
            title="Could not load verification queue"
            body={error}
            actionLabel={onRefresh ? 'Try again' : undefined}
            onAction={onRefresh}
          />
        </div>
      ) : queue.length === 0 ? (
        <div className="rounded-[22px] bg-surface ring-[0.5px] ring-line">
          <StateBlock
            kind="empty"
            icon={BadgeCheck}
            title="Queue is empty"
            body="New registrations will appear here for review."
            actionLabel={onRefresh ? 'Refresh' : undefined}
            onAction={onRefresh}
          />
        </div>
      ) : (
        <div className="space-y-3">
          {queue.map((user) => {
            const hasProof = hasProofEvidence(user);
            const err = errorById[user.uid];
            const roleLine =
              user.accountType === 'staff' || user.requestedRole === 'lecturer'
                ? 'Staff'
                : 'Student';
            const metaLine = [
              roleLine,
              user.department,
              !needsLevel(user) ? null : formatCompactLevelLabel(user.level),
            ]
              .filter(Boolean)
              .join(' · ');
            return (
              <article
                key={user.uid}
                className="rounded-[22px] bg-surface p-4 ring-[0.5px] ring-line"
                aria-label={`Review ${user.fullName}`}
              >
                <div className="flex items-center gap-3">
                  <UserAvatar
                    name={user.fullName}
                    photoURL={user.photoURL}
                    avatarId={user.avatarId}
                    size="md"
                    fallbackClassName={avatarGradientClass(user.uid || user.fullName)}
                  />
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-[16px] font-bold leading-snug text-ink">
                      {user.fullName}
                    </h3>
                    <p className="truncate text-[13px] text-ink-2">{metaLine}</p>
                  </div>
                </div>

                <div className="mt-3 flex items-center gap-2.5 rounded-[14px] bg-fill px-3 py-2.5">
                  <FileText className="h-5 w-5 shrink-0 text-ink-3" aria-hidden="true" />
                  <span className="min-w-0 flex-1 truncate text-[13.5px] text-ink-2">
                    {hasProof ? `Verification proof · ${user.idNumber}` : `No proof yet · ${user.idNumber}`}
                  </span>
                  <button
                    type="button"
                    onClick={() => void openProof(user)}
                    className="-my-1.5 inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full px-2.5 text-[14px] font-semibold text-brand"
                  >
                    View
                  </button>
                </div>
                <p className="mt-1 px-1 text-[11.5px] text-ink-3">
                  Proof files auto-delete 24h after review.
                </p>

                {needsLevel(user) && (
                  <div className="mt-3">
                    <label
                      htmlFor={`review-level-${user.uid}`}
                      className="mb-1 block text-[12.5px] font-semibold text-ink-2"
                    >
                      Confirm level
                    </label>
                    <Select
                      id={`review-level-${user.uid}`}
                      aria-label={`Confirm level for ${user.fullName}`}
                      value={selectedLevel(user)}
                      disabled={busyId === user.uid}
                      onChange={(e) =>
                        setDraftLevels((prev) => ({ ...prev, [user.uid]: e.target.value }))
                      }
                    >
                      <option value="">Choose level…</option>
                      {levelChoices(user).map((lvl) => (
                        <option key={lvl} value={lvl}>
                          {lvl === graduationLevelLabel() ? lvl : `${lvl} level`}
                        </option>
                      ))}
                    </Select>
                  </div>
                )}

                {err && (
                  <p role="alert" className="mt-2 text-[13px] font-medium text-danger">
                    {err}
                  </p>
                )}

                <div className="mt-3 grid grid-cols-2 gap-2">
                  <Button
                    size="md"
                    disabled={Boolean(busyId)}
                    onClick={() => void decide(user, 'approved')}
                  >
                    <Check className="h-4 w-4" aria-hidden="true" />
                    {busyId === user.uid ? 'Saving…' : 'Approve'}
                  </Button>
                  <Button
                    size="md"
                    variant="danger"
                    disabled={Boolean(busyId)}
                    onClick={() => {
                      haptic('light');
                      setRejectReason('');
                      setRejectTarget(user);
                    }}
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                    Reject
                  </Button>
                </div>
              </article>
            );
          })}

          {hasMore && onLoadMore && (
            <div className="flex justify-center pt-1">
              <Button variant="gray" disabled={loadingMore} onClick={onLoadMore}>
                {loadingMore ? 'Loading…' : 'Load more'}
              </Button>
            </div>
          )}
        </div>
      )}

      <GlassSheet
        open={proofOpen && Boolean(proof)}
        onClose={() => setProofOpen(false)}
        title={proof ? `Proof · ${proof.user.fullName}` : 'Verification proof'}
        subtitle={proof?.user.idNumber}
        size="tall"
      >
        {proof?.loading ? (
          <p className="py-10 text-center text-[14px] text-ink-2">Loading signed proof…</p>
        ) : proof?.error || !proof?.url ? (
          <StateBlock
            kind="empty"
            icon={FileText}
            title="No proof available"
            body={proof?.error || 'This submission has no attached proof.'}
          />
        ) : proof.isPdf ? (
          <div className="space-y-3 text-center">
            <p className="text-[14px] text-ink-2">{proof.fileName || 'PDF document'}</p>
            <a
              href={proof.url}
              target="_blank"
              rel="noopener noreferrer"
              className="gx-press inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-brand-fill px-6 text-[15px] font-bold text-on-brand"
            >
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
              Open PDF securely
            </a>
          </div>
        ) : (
          <img
            src={proof.url}
            alt={`Verification proof for ${proof.user.fullName}`}
            className="mx-auto max-h-[62vh] w-auto rounded-[18px] ring-[0.5px] ring-line"
          />
        )}
      </GlassSheet>

      {rejectTarget && (
        <div
          className="scrim grid place-items-end p-4 sm:place-items-center"
          onClick={(e) => {
            if (e.target === e.currentTarget && !busyId) setRejectTarget(null);
          }}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby={rejectTitleId}
            ref={rejectRef}
            tabIndex={-1}
            className="gx-alert-pop max-h-[90dvh] overflow-y-auto w-full max-w-[440px] rounded-[28px] bg-surface p-5 shadow-sheet ring-[0.5px] ring-line"
          >
            <h2 id={rejectTitleId} className="font-display text-[20px] font-bold text-ink">
              Reject {rejectTarget.fullName}?
            </h2>
            <p className="mt-1 text-[14px] leading-snug text-ink-2">
              Tell them what to fix (for example, a clearer ID photo). They will see this reason.
            </p>
            <label htmlFor="review-reject-reason" className="sr-only">
              Reason for rejection
            </label>
            <textarea
              id="review-reject-reason"
              value={rejectReason}
              maxLength={300}
              disabled={Boolean(busyId)}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Reason for rejection…"
              rows={3}
              autoFocus
              className="mt-4 w-full resize-none rounded-[16px] bg-sunken px-3.5 py-3 text-[15px] text-ink placeholder:text-ink-3 focus:outline-none focus:ring-2 focus:ring-brand"
            />
            <div className="mt-4 grid grid-cols-2 gap-2">
              <Button
                variant="gray"
                disabled={Boolean(busyId)}
                onClick={() => setRejectTarget(null)}
              >
                Cancel
              </Button>
              <Button
                variant="dangerSolid"
                disabled={Boolean(busyId) || rejectReason.trim().length < 3}
                onClick={() => void decide(rejectTarget, 'rejected', rejectReason.trim())}
              >
                {busyId ? 'Sending…' : 'Reject & send reason'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const ReviewView: React.FC<ReviewViewProps> = props => <ReviewViewBody key={props.currentUser.uid} {...props} />;
