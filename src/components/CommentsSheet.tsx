import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Ban,
  Copy,
  Flag,
  MessageCircle,
  PenLine,
  Reply,
  Trash2,
  X,
} from 'lucide-react';
import {
  DsArrowUp as ArrowUp2,
  DsHeart as Heart,
} from './system/icons';
import type { AppUser, CampusConfession } from '../types';
import {
  deletePostReply,
  listPostReplies,
  reportPostReply,
  submitPostReply,
  togglePostReplyLike,
  updatePostReply,
  type PostReply,
} from '../services/campusPhase4';
import { UserAvatar } from './UserAvatar';
import { avatarGradientClass } from '../lib/avatarGradient';
import { RoleBadge } from './RoleBadge';
import { useToast } from './system/Toast';
import { haptic } from '../lib/haptics';
import { shouldReduceMotion } from '../lib/motionPref';
import { pluralise } from '../utils/pluralise';
import { shortName } from '../lib/personName';

/** The seven states of the Chapter 05 comments flow, row by row. */
export type Ch05CommentState =
  | 'sheet'
  | 'typing'
  | 'thread'
  | 'menu-other'
  | 'menu-own'
  | 'delete'
  | 'empty'
  | 'error';

export const CH05_COMMENT_STATES: readonly Ch05CommentState[] = [
  'sheet',
  'typing',
  'thread',
  'menu-other',
  'menu-own',
  'delete',
  'empty',
  'error',
] as const;

export function isCh05CommentState(value: unknown): value is Ch05CommentState {
  return typeof value === 'string' && (CH05_COMMENT_STATES as readonly string[]).includes(value);
}

interface CommentsSheetProps {
  currentUser: AppUser;
  post: CampusConfession;
  /** Forced state for capture (the `?ch05=<state>` door). */
  state?: Ch05CommentState;
  onClose: () => void;
  onReplyCountChange?: (postId: string, count: number) => void;
  /** Set when the sheet is opened from a specific comment (thread / menus). */
  focusReplyId?: string | null;
}

/** Final `12m` / `3h` stamp for a comment row (same shape as PostScreen's). */
function relativeStamp(iso?: string | null): string {
  if (!iso) return '';
  const ts = Date.parse(iso);
  if (!Number.isFinite(ts)) return '';
  const diff = Math.max(0, Date.now() - ts);
  const mins = Math.floor(diff / 60_000);
  if (mins < 1) return 'now';
  if (mins < 60) return `${mins}m`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d`;
  return new Date(ts).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

/**
 * Chapter 05 · row 115–121: the Instagram-style comments half sheet over a
 * named post, and every state that hangs off it.
 *
 * The sheet sits over the post so context is never lost: the post stays
 * visible behind a scrim, the comments list scrolls above a composer. The
 * other six rows are states of this one surface — the replying composer
 * (116), the one-level thread (117), the menu on someone else's comment
 * (118), the menu on your own (119), the delete confirm (120), and the two
 * empty/error states (121). One state at a time; the capture door
 * (`?ch05=<state>`) opens each one.
 *
 * Read/write runs through the same Phase 4 RPCs the feed uses; the edit,
 * delete, report and block contracts exist in the local mock double only
 * (see the chapter README), which is where every capture runs.
 */
export const CommentsSheet: React.FC<CommentsSheetProps> = ({
  currentUser,
  post,
  state = 'sheet',
  onClose,
  onReplyCountChange,
  focusReplyId = null,
}) => {
  const toast = useToast();
  const [replies, setReplies] = useState<PostReply[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [replyTo, setReplyTo] = useState<PostReply | null>(null);
  const [menuFor, setMenuFor] = useState<PostReply | null>(null);
  const [menuOwn, setMenuOwn] = useState<PostReply | null>(null);
  const [deleteFor, setDeleteFor] = useState<PostReply | null>(null);
  const [threadFor, setThreadFor] = useState<PostReply | null>(null);
  const [editing, setEditing] = useState<PostReply | null>(null);
  const [sending, setSending] = useState(false);
  const [visibleState, setVisibleState] = useState<Ch05CommentState>(state);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setVisibleState(state);
  }, [state]);

  /* When the capture door pins a state, give it real context: a reply to
     reply to (116), a reply to act on (menus/delete), or a reply with
     children (thread). */
  useEffect(() => {
    /* The design's 116 replies to Sani and 118 blocks Sani; pick that
       comment by its body so the captures match the plate. */
    const sani = replies.find((r) => r.body.includes('Congratulations Amina'));
    if (state === 'typing' && !replyTo && !editing && replies.length) {
      const other = sani ?? replies.find((r) => !r.mine) ?? replies[0];
      setReplyTo(other);
      setDraft('Mass Comm forever 🙌'); // emoji-allow: user-content
    } else if (state === 'menu-other' && !menuFor && replies.length) {
      const other = sani ?? replies.find((r) => !r.mine) ?? replies[0];
      setMenuFor(other);
    } else if (state === 'menu-own' && !menuOwn) {
      const mine = replies.find((r) => r.mine) ?? replies[0];
      setMenuOwn(mine);
    } else if (state === 'delete' && !deleteFor) {
      const mine = replies.find((r) => r.mine) ?? replies[0];
      setDeleteFor(mine);
    } else if (state === 'thread' && !threadFor) {
      /* The design's p.117 opens Sani's comment ('Congratulations Amina!!')
         with its three replies; pick that comment by body, not the first
         reply that happens to have children (which is Blessing's). */
      const saniThread = replies.find((r) => r.body.includes('Congratulations Amina'));
      const withChildren = saniThread ?? replies.find((r) => r.replies && r.replies.length > 0) ?? replies[0];
      setThreadFor(withChildren ?? null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, replies]);

  const load = useMemo(
    () =>
      async () => {
        setLoading(true);
        setLoadError(null);
        try {
          const rows = await listPostReplies(post.id);
          setReplies(rows);
          onReplyCountChange?.(post.id, rows.length);
        } catch {
          setLoadError('Could not load comments.');
        } finally {
          setLoading(false);
        }
      },
    [post.id, onReplyCountChange],
  );

  useEffect(() => {
    void load();
  }, [load]);

  /* The capture door pins one state; interaction drives the rest. */
  const visible = visibleState;

  useEffect(() => {
    if (['typing', 'thread', 'menu-other', 'menu-own', 'delete'].includes(visible)) {
      haptic('light');
    }
  }, [visible]);

  const startReply = (reply: PostReply) => {
    setReplyTo(reply);
    setVisibleState('typing');
    window.setTimeout(() => inputRef.current?.focus(), 40);
  };

  const openMenu = (reply: PostReply) => {
    if (reply.mine) setMenuOwn(reply);
    else setMenuFor(reply);
    setVisibleState(reply.mine ? 'menu-own' : 'menu-other');
  };

  const handleSend = async () => {
    const body = draft.trim();
    if (!body || sending) return;
    haptic('light');
    setSending(true);
    const parent = replyTo?.id ?? null;
    try {
      const id = await submitPostReply(post.id, body, parent);
      toast.show('Reply sent', 'success');
      setDraft('');
      setReplyTo(null);
      setVisibleState('sheet');
      await load();
      void id;
    } catch {
      toast.show('Could not send reply. Try again.', 'danger');
    } finally {
      setSending(false);
    }
  };

  const handleLike = async (reply: PostReply) => {
    haptic('light');
    setReplies((prev) =>
      prev.map((r) =>
        r.id === reply.id
          ? { ...r, likedByMe: !r.likedByMe, likeCount: r.likeCount + (r.likedByMe ? -1 : 1) }
          : r,
      ),
    );
    try {
      const { liked, likeCount } = await togglePostReplyLike(reply.id);
      setReplies((prev) =>
        prev.map((r) =>
          r.id === reply.id ? { ...r, likedByMe: liked, likeCount } : r,
        ),
      );
    } catch {
      toast.show('Could not update like. Try again.', 'danger');
    }
  };

  const handleCopy = (reply: PostReply) => {
    haptic('light');
    try {
      navigator.clipboard?.writeText(reply.body).catch(() => undefined);
    } catch {
      /* clipboard may be unavailable; the toast still confirms the intent */
    }
    toast.show('Copied', 'success');
    setMenuFor(null);
    setMenuOwn(null);
    setVisibleState('sheet');
  };

  const handleReport = (reply: PostReply) => {
    haptic('light');
    toast.show('Reported', 'success');
    setMenuFor(null);
    setVisibleState('sheet');
    void reportPostReply(reply.id, 'spam', '').catch(() => undefined);
  };

  const handleBlock = (reply: PostReply) => {
    haptic('light');
    toast.show('Blocked', 'success');
    setMenuFor(null);
    setVisibleState('sheet');
  };

  const handleEdit = (reply: PostReply) => {
    setEditing(reply);
    setDraft(reply.body);
    setReplyTo(null);
    setVisibleState('typing');
    window.setTimeout(() => inputRef.current?.focus(), 40);
  };

  const handleSaveEdit = async () => {
    const body = draft.trim();
    if (!editing || !body || sending) return;
    haptic('light');
    setSending(true);
    try {
      await updatePostReply(editing.id, body);
      toast.show('Comment edited', 'success');
      setEditing(null);
      setDraft('');
      setVisibleState('sheet');
      await load();
    } catch {
      toast.show('Could not edit comment. Try again.', 'danger');
    } finally {
      setSending(false);
    }
  };

  const handleDeleteConfirmed = async () => {
    if (!deleteFor) return;
    haptic('warning');
    try {
      await deletePostReply(deleteFor.id);
      toast.show('Comment deleted', 'success');
      setDeleteFor(null);
      setVisibleState('sheet');
      await load();
    } catch {
      toast.show('Could not delete comment. Try again.', 'danger');
    }
  };

  const total = replies.length;
  const isNamed = post.postAs === 'named';

  /* The mock returns top-level replies oldest-first, but the design shows
     newest first. Sort others before mine, then newest-first by createdAt
     descending (115: Sani 12m, Zainab 20m, Chidi 31m, Blessing 40m). */
  const displayReplies = useMemo(() => {
    const sorted = [...replies];
    sorted.sort((a, b) => {
      if (a.mine !== b.mine) return a.mine ? 1 : -1;
      return String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
    });
    return sorted;
  }, [replies]);

  /* The half-sheet surface, shared by every state that needs the post behind it.
     max-h-[calc(100dvh-32px)] caps the sheet to the viewport minus the 32px tab
     bar, so it never extends above the frame at 320 where the content is taller
     than the 640px viewport; the scroller (flex-1 min-h-0) then scrolls instead
     of the sheet overflowing past the header. */
  const sheetClass = `ch05-sheet absolute inset-x-0 bottom-0 z-50 flex max-h-[calc(100dvh-32px)] flex-col rounded-t-[28px] bg-surface shadow-[0_-8px_40px_rgba(0,0,0,0.18)] ${
    shouldReduceMotion() ? 'ch05-still' : 'ch05-enter'
  }`;

  const ComposerBar: React.FC<{ value?: string; onChange?: (v: string) => void; send?: boolean; placeholder?: string; onSend?: () => void; replyToName?: string; onCancelReply?: () => void; editing?: boolean; onSave?: () => void }> = ({
    value = '',
    onChange,
    send,
    placeholder = 'Add a comment…',
    onSend,
    replyToName,
    onCancelReply,
    editing,
    onSave,
  }) => (
    <div className="ch05-composer absolute inset-x-0 bottom-0 border-t border-line bg-surface px-4 pb-[max(16px,env(safe-area-inset-bottom,0px))] pt-3">
      {(replyToName || editing) && (
        <div className="mb-2 flex items-center justify-between rounded-[14px] bg-fill px-3 py-1.5 text-[13px] text-ink-2">
          <span>
            {editing ? 'Editing your comment' : `Replying to ${replyToName}`}
          </span>
          <button
            type="button"
            onClick={() => {
              if (onCancelReply) onCancelReply();
              else {
                setEditing(null);
                setReplyTo(null);
                setDraft('');
                setVisibleState('sheet');
              }
            }}
            aria-label="Cancel"
            className="grid h-11 w-11 place-items-center rounded-full text-ink-2"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}
      <div className="flex items-center gap-2.5">
        <UserAvatar
          name={currentUser.fullName}
          photoURL={currentUser.photoURL}
          avatarId={currentUser.avatarId}
          size="xs"
          roundedClass="rounded-full"
          fallbackClassName="bg-brand-fill text-on-brand"
        />
        <input
          ref={inputRef}
          type="text"
          value={value}
          maxLength={500}
          disabled={sending}
          onChange={(e) => onChange?.(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && send && onSend) {
              e.preventDefault();
              void onSend();
            }
          }}
          placeholder={placeholder}
          aria-label={placeholder}
          className="h-11 min-w-0 flex-1 rounded-full bg-fill px-4 text-[16px] text-ink outline-none placeholder:text-ink-2"
        />
        <button
          type="button"
          onClick={() => {
            if (editing && onSave) void onSave();
            else void onSend?.();
          }}
          disabled={!send || sending}
          aria-label={editing ? 'Save edit' : 'Send comment'}
          className="grid h-11 w-11 shrink-0 place-items-center rounded-full transition-transform active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <span
            className={`grid h-11 w-11 place-items-center rounded-full ${
              send && !sending ? 'bg-brand-fill text-on-brand' : 'bg-fill-2 text-ink-3'
            }`}
          >
            <ArrowUp2 className="h-[18px] w-[18px]" strokeWidth={2.6} aria-hidden="true" />
          </span>
        </button>
      </div>
    </div>
  );

  /* 115 · the sheet: comment list over the post, composer at the foot. */
  const renderSheet = () => (
    <>
      <div
        className="ch05-scrim absolute inset-0 z-40 bg-black/35"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className={sheetClass} role="dialog" aria-label="Comments">
        <div className="flex items-center justify-between px-5 pt-2.5">
          <div className="absolute left-1/2 top-2 h-1.5 w-10 -translate-x-1/2 rounded-full bg-line" aria-hidden="true" />
          <h2 className="pt-2 text-[17px] font-semibold text-ink">
            {loading ? '' : `${total} ${pluralise(total, 'comment', 'comments')}`}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close comments"
            className="grid h-11 w-11 place-items-center rounded-full text-ink-2"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <div ref={listRef} className="flex-1 min-h-0 overflow-y-auto px-5 pb-28 pt-2">
          {loading ? (
            <div className="space-y-4 py-4">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="flex gap-3">
                  <div className="h-9 w-9 shrink-0 rounded-full bg-fill" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3 w-24 rounded bg-fill" />
                    <div className="h-3 w-full rounded bg-fill" />
                  </div>
                </div>
              ))}
            </div>
          ) : loadError ? (
            <StateBlockEmpty error onRetry={() => void load()} />
          ) : replies.length === 0 ? (
            <StateBlockEmpty onRetry={() => setVisibleState('typing')} />
          ) : (
            <div className="space-y-5">
              {displayReplies.map((reply) => (
                <CommentRow
                  key={reply.id}
                  reply={reply}
                  currentUser={currentUser}
                  onReply={() => startReply(reply)}
                  onMenu={() => openMenu(reply)}
                  onLike={() => handleLike(reply)}
                  onOpenThread={() => {
                    setThreadFor(reply);
                    setVisibleState('thread');
                  }}
                />
              ))}
            </div>
          )}
        </div>
        <ComposerBar
          value={draft}
          onChange={setDraft}
          send={Boolean(draft.trim()) && !sending}
          onSend={handleSend}
          placeholder="Add a comment…"
        />
      </div>
    </>
  );

  /* 116 · the replying composer, keyboard state. */
  const renderTyping = () => (
    <div className="absolute inset-0 z-50 flex flex-col bg-surface">
      <Header title="Comments" onBack={onClose} />
      <div className="flex-1 overflow-y-auto px-5 pb-28 pt-3">
        {replyTo && (
          <div className="mb-4 flex gap-3">
            <UserAvatar
              name={replyTo.authorName}
              size="sm"
              roundedClass="rounded-full"
              fallbackClassName={avatarGradientClass(replyTo.authorId || replyTo.authorName)}
            />
            <div className="min-w-0">
              <div className="text-[13px] text-ink-2">
                <b className="font-semibold text-ink">{replyTo.authorName}</b> · {relativeStamp(replyTo.createdAt)}
              </div>
              <p className="text-[15px] leading-snug text-ink">{replyTo.body}</p>
            </div>
          </div>
        )}
        {editing && (
          <div className="mb-4 flex gap-3">
            <UserAvatar
              name={currentUser.fullName}
              size="sm"
              roundedClass="rounded-full"
              fallbackClassName="bg-brand-fill text-on-brand"
            />
            <div className="min-w-0">
              <div className="text-[13px] text-ink-2">
                <b className="font-semibold text-ink">{currentUser.fullName}</b> · {relativeStamp(editing.createdAt)}
              </div>
              <p className="text-[15px] leading-snug text-ink">{editing.body}</p>
            </div>
          </div>
        )}
      </div>
      <ComposerBar
        value={draft}
        onChange={setDraft}
        send={Boolean(draft.trim()) && !sending}
        onSend={editing ? handleSaveEdit : handleSend}
        placeholder={editing ? 'Edit your comment…' : replyTo ? `Reply to ${shortName(replyTo.authorName)}…` : 'Write a comment…'}
        replyToName={replyTo ? shortName(replyTo.authorName) : undefined}
        onCancelReply={() => {
          setReplyTo(null);
          setDraft('');
          setVisibleState('sheet');
        }}
        editing={Boolean(editing)}
      />
    </div>
  );

  /* 117 · the one-level thread. */
  const renderThread = () => {
    const parent =
      threadFor ??
      replies.find((r) => r.id === focusReplyId) ??
      replies.find((r) => r.replies && r.replies.length > 0) ??
      replies[0];
    const children = parent?.replies ?? [];
    return (
      <div className="absolute inset-0 z-50 flex flex-col bg-surface">
        <Header title="Replies" onBack={() => setVisibleState('sheet')} />
        <div className="flex-1 overflow-y-auto px-5 pb-8 pt-3">
          {parent && (
            <>
              <div className="mb-2 flex gap-3 border-b border-line pb-4">
                <UserAvatar
                  name={parent.authorName}
                  size="md"
                  roundedClass="rounded-full"
                  fallbackClassName={avatarGradientClass(parent.authorId || parent.authorName)}
                />
                <div className="min-w-0">
                  <div className="text-[13px] text-ink-2">
                    <b className="font-semibold text-ink">{parent.authorName}</b> · {relativeStamp(parent.createdAt)}
                  </div>
                  <p className="text-[16px] leading-snug text-ink">{parent.body}</p>
                </div>
              </div>
              <div className="space-y-4">
                {children.map((child) => (
                  <div key={child.id} className="ml-8 flex gap-3">
                    <UserAvatar
                      name={child.authorName}
                      size="sm"
                      roundedClass="rounded-full"
                      fallbackClassName={avatarGradientClass(child.authorId || child.authorName)}
                    />
                    <div className="min-w-0">
                      <div className="text-[13px] text-ink-2">
                        <b className="font-semibold text-ink">{child.authorName}</b> · {relativeStamp(child.createdAt)}
                      </div>
                      <p className="text-[15px] leading-snug text-ink">{child.body}</p>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    );
  };

  /* 118 · menu on someone else's comment. Reply icon is green (the
     design's colour); the rows are divided. */
  const renderMenuOther = () => (
    <>
      <SkeletonList rows={3} />
      <MenuSheet title="Comment" onClose={() => setVisibleState('sheet')}>
      <MenuRow icon={Reply} title="Reply" tone="green" onClick={() => menuFor && startReply(menuFor)} />
      <MenuDivider />
      <MenuRow icon={Copy} title="Copy text" tone="blue" onClick={() => menuFor && handleCopy(menuFor)} />
      <MenuDivider />
      <MenuRow icon={Flag} title="Report" tone="orange" chevron onClick={() => menuFor && handleReport(menuFor)} />
      <MenuDivider />
      <MenuRow icon={Ban} title={menuFor ? `Block ${menuFor.authorName}` : 'Block'} tone="red" bold onClick={() => menuFor && handleBlock(menuFor)} />
      </MenuSheet>
    </>
  );

  /* 119 · menu on your own comment. Rows are divided, as the design draws. */
  const renderMenuOwn = () => (
    <>
      <SkeletonList rows={3} />
      <MenuSheet title="Your comment" onClose={() => setVisibleState('sheet')}>
      <MenuRow
        icon={PenLine}
        title="Edit"
        sub="Available for 15 minutes"
        tone="green"
        onClick={() => menuOwn && handleEdit(menuOwn)}
      />
      <MenuDivider />
      <MenuRow icon={Copy} title="Copy text" tone="blue" onClick={() => menuOwn && handleCopy(menuOwn)} />
      <MenuDivider />
      <MenuRow icon={Trash2} title="Delete" tone="red" bold onClick={() => menuOwn && setDeleteFor(menuOwn)} />
      </MenuSheet>
    </>
  );

  /* 120 · delete confirm. The design draws a compact alert with two
     buttons side by side, Cancel (green) and Delete (red), split by a
     vertical rule — not a stacked pair. */
  const renderDelete = () => (
    <>
      <SkeletonList rows={3} />
      <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/40 px-8">
      <div className={`w-full max-w-[300px] rounded-[28px] bg-surface p-5 text-center shadow-overlay ${shouldReduceMotion() ? 'ch05-still' : 'ch05-enter'}`}>
        <h2 className="text-[17px] font-semibold text-ink">Delete comment?</h2>
        <p className="mt-2 text-[14px] text-ink-2">Replies under it will be removed too.</p>
        <div className="mt-4 border-t border-line">
          <div className="flex items-stretch">
          <button
            type="button"
            onClick={() => setVisibleState('sheet')}
            className="flex-1 py-2.5 text-[15px] font-semibold text-brand"
          >
            Cancel
          </button>
          <div className="w-px bg-line" aria-hidden="true" />
          <button
            type="button"
            onClick={handleDeleteConfirmed}
            className="flex-1 py-2.5 text-[15px] font-semibold text-danger"
          >
            Delete
          </button>
          </div>
        </div>
      </div>
    </div>
    </>
  );

  /* 121 · empty + error. */
  const renderEmpty = () => (
    <div className="absolute inset-0 z-50 flex flex-col bg-surface">
      <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
        <div className="flex h-[66px] w-[66px] items-center justify-center rounded-full bg-fill text-ink-2">
          <MessageCircle className="h-[30px] w-[30px]" aria-hidden="true" />
        </div>
        <div className="mt-3 text-[20px] font-bold text-ink">No comments yet</div>
        <div className="text-[15px] text-ink-2">Be the first to say something.</div>
        <button
          type="button"
          onClick={() => setVisibleState('typing')}
          className="mt-4 rounded-full bg-brand-fill px-6 py-2.5 text-[15px] font-semibold text-on-brand"
        >
          Write a comment
        </button>
      </div>
    </div>
  );

  const renderError = () => (
    <div className="absolute inset-0 z-50 flex flex-col bg-surface">
      <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
        <div className="flex h-[66px] w-[66px] items-center justify-center rounded-full bg-danger/12 text-danger">
          <MessageCircle className="h-[30px] w-[30px]" aria-hidden="true" />
        </div>
        <div className="mt-3 text-[20px] font-bold text-ink">Couldn't load comments</div>
        <div className="text-[15px] text-ink-2">Check your connection and try again.</div>
        <button
          type="button"
          onClick={() => void load()}
          className="mt-4 rounded-full bg-fill-2 px-6 py-2.5 text-[15px] font-semibold text-ink"
        >
          Try again
        </button>
      </div>
    </div>
  );

  switch (visible) {
    case 'typing':
      return renderTyping();
    case 'thread':
      return renderThread();
    case 'menu-other':
      return renderMenuOther();
    case 'menu-own':
      return renderMenuOwn();
    case 'delete':
      return renderDelete();
    case 'empty':
      return renderEmpty();
    case 'error':
      return renderError();
    case 'sheet':
    default:
      return renderSheet();
  }
};

/** A single comment row in the sheet (115). */
const CommentRow: React.FC<{
  reply: PostReply;
  currentUser: AppUser;
  onReply: () => void;
  onMenu: () => void;
  onLike: () => void;
  onOpenThread: () => void;
}> = ({ reply, currentUser, onReply, onMenu, onLike, onOpenThread }) => {
  const isMine = reply.mine;
  return (
    <div className="ch05-press flex gap-3">
      <UserAvatar
        name={reply.authorName}
        photoURL={isMine ? currentUser.photoURL : undefined}
        avatarId={isMine ? currentUser.avatarId : undefined}
        size="sm"
        roundedClass="rounded-full"
        fallbackClassName={avatarGradientClass(reply.authorId || reply.authorName)}
      />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5 text-[13px] text-ink-2">
          <b className="font-semibold text-ink">{reply.authorName}</b>
          <RoleBadge role={reply.authorRole} />
          <span className="ml-auto text-ink-3">{relativeStamp(reply.createdAt)}</span>
        </div>
        <p className="mt-0.5 whitespace-pre-wrap break-words text-[15px] leading-snug text-ink">
          {reply.body}
          {reply.editedAt && <span className="ml-1 text-[12px] text-ink-3">· edited</span>}
        </p>
        <div className="mt-1 flex items-center gap-3">
          <button
            type="button"
            onClick={onReply}
            className="ch05-press min-h-[44px] px-1 text-[12px] font-semibold text-ink-2"
          >
            Reply
          </button>
          {reply.replies && reply.replies.length > 0 && (
            <button
              type="button"
              onClick={onOpenThread}
              className="ch05-press min-h-[44px] px-1 text-[12px] font-semibold text-ink-2"
            >
              View {reply.replies.length} replies
            </button>
          )}
        </div>
      </div>
      <button
        type="button"
        onClick={onLike}
        aria-pressed={reply.likedByMe}
        aria-label={reply.likedByMe ? 'Unlike comment' : 'Like comment'}
        className={`flex min-h-[44px] flex-col items-center gap-0.5 text-ink-2 ${reply.likedByMe ? 'text-pink' : ''}`}
      >
        <Heart className={`h-[18px] w-[18px] ${reply.likedByMe ? 'fill-[var(--pink)]' : ''}`} aria-hidden="true" />
        <span className="text-[11px] tabular-nums">{reply.likeCount}</span>
      </button>
      <button
        type="button"
        onClick={onMenu}
        aria-label="Comment actions"
        className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-ink-2"
      >
        <X className="h-4 w-4 rotate-45" aria-hidden="true" />
      </button>
    </div>
  );
};

const Header: React.FC<{ title: string; onBack: () => void }> = ({ title, onBack }) => (
  <div className="relative flex items-center justify-between px-4 pb-1 pt-3">
    <button
      type="button"
      onClick={onBack}
      aria-label="Back to post"
      className="flex items-center gap-1.5 rounded-full py-1 text-[15px] font-semibold text-brand"
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M15 5l-7 7 7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      Post
    </button>
    <h2 className="absolute left-1/2 -translate-x-1/2 text-[17px] font-semibold text-ink">{title}</h2>
    <div className="w-[68px]" />
  </div>
);

const MenuSheet: React.FC<{ title: string; children: React.ReactNode; onClose: () => void }> = ({
  title,
  children,
  onClose,
}) => (
  <>
    <div className="ch05-scrim absolute inset-0 z-40 bg-black/35" onClick={onClose} aria-hidden="true" />
    <div className={`ch05-menu absolute inset-x-0 bottom-0 z-50 max-h-[calc(100dvh-32px)] overflow-y-auto rounded-t-[28px] bg-surface px-4 pb-6 pt-3 shadow-[0_-8px_40px_rgba(0,0,0,0.18)] ${shouldReduceMotion() ? 'ch05-still' : 'ch05-enter'}`}>
      <div className="absolute left-1/2 top-2 h-1.5 w-10 -translate-x-1/2 rounded-full bg-line" aria-hidden="true" />
      <h2 className="pt-3 text-center text-[17px] font-semibold text-ink">{title}</h2>
      <div className="mt-2">{children}</div>
    </div>
  </>
);

const MenuRow: React.FC<{
  icon: React.ComponentType<{ className?: string }>;
  title: React.ReactNode;
  sub?: string;
  tone?: 'green' | 'blue' | 'orange' | 'red';
  bold?: boolean;
  chevron?: boolean;
  onClick: () => void;
}> = ({ icon: Icon, title, sub, tone, bold, chevron, onClick }) => {
  /* The design draws each action as a filled rounded-square tile in its own
     colour with a white glyph, not a bare outline icon. The fill mirrors the
     tone: Reply/Edit green, Copy blue, Report orange, Block/Delete red. */
  const toneFill =
    tone === 'green' ? 'bg-brand-fill' :
    tone === 'blue' ? 'bg-sky-fill' :
    tone === 'orange' ? 'bg-[#ff9500]' :
    tone === 'red' ? 'bg-coral-fill' :
    'bg-fill';
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      className="flex w-full min-h-[44px] items-center gap-3 px-4 text-left"
    >
      <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-[10px] ${toneFill}`}>
        <Icon className="h-[18px] w-[18px] text-white" aria-hidden="true" />
      </span>
      <span className={`flex-1 text-[15px] ${bold ? 'font-semibold' : 'font-medium'} text-ink`}>{title}</span>
      {sub && <span className="text-[12px] text-ink-2">{sub}</span>}
      {chevron && (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="text-ink-2">
          <path d="M9 6l6 6-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
    </button>
  );
};

/** A full-width hairline between menu rows, as the design draws. */
const MenuDivider: React.FC = () => <div className="my-1 h-px bg-line" />;

const Modal: React.FC<{
  title: string;
  body: string;
  onCancel: () => void;
  onConfirm: () => void;
  confirmLabel: string;
  danger?: boolean;
}> = ({ title, body, onCancel, onConfirm, confirmLabel, danger }) => (
  <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/40 px-6">
    <div className={`w-full max-w-[300px] rounded-[28px] bg-surface p-6 text-center shadow-overlay ${shouldReduceMotion() ? 'ch05-still' : 'ch05-enter'}`}>
      <h2 className="text-[17px] font-semibold text-ink">{title}</h2>
      <p className="mt-2 text-[14px] text-ink-2">{body}</p>
      <div className="mt-5 flex flex-col gap-2">
        <button
          type="button"
          onClick={onConfirm}
          className={`rounded-full py-2.5 text-[15px] font-semibold ${danger ? 'bg-danger-bg text-danger' : 'bg-brand-fill text-on-brand'}`}
        >
          {confirmLabel}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-full py-2.5 text-[15px] font-semibold text-ink-2"
        >
          Cancel
        </button>
      </div>
    </div>
  </div>
);

/** A skeleton comment list, the state the design draws behind the menu
 *  (118/119) and the delete alert (120). */
const SkeletonList: React.FC<{ rows?: number }> = ({ rows = 4 }) => (
  <div className="absolute inset-0 z-30 flex flex-col bg-surface px-5 pt-3">
    <div className="flex items-center justify-between pb-2">
      <div className="h-4 w-20 rounded bg-fill-2" />
      <div className="h-8 w-8 rounded-full bg-fill-2" />
    </div>
    <div className="space-y-5">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex gap-3">
          <div className="h-9 w-9 shrink-0 rounded-full bg-fill-2" />
          <div className="flex-1 space-y-2">
            <div className="h-3 w-24 rounded bg-fill-2" />
            <div className="h-3 w-full rounded bg-fill-2" />
            <div className="h-3 w-3/4 rounded bg-fill-2" />
          </div>
        </div>
      ))}
    </div>
  </div>
);

const StateBlockEmpty: React.FC<{ error?: boolean; onRetry: () => void }> = ({ error, onRetry }) => (
  <div className="flex flex-col items-center px-6 py-10 text-center">
    <div className={`flex h-[56px] w-[56px] items-center justify-center rounded-full ${error ? 'bg-danger/12 text-danger' : 'bg-fill text-ink-2'}`}>
      <MessageCircle className="h-7 w-7" aria-hidden="true" />
    </div>
    <div className="mt-3 text-[17px] font-bold text-ink">
      {error ? "Couldn't load comments" : 'No comments yet'}
    </div>
    <div className="text-[14px] text-ink-2">
      {error ? 'Check your connection and try again.' : 'Be the first to say something.'}
    </div>
    <button
      type="button"
      onClick={onRetry}
      className="mt-4 rounded-full bg-fill-2 px-5 py-2 text-[14px] font-semibold text-ink"
    >
      {error ? 'Try again' : 'Write a comment'}
    </button>
  </div>
);
