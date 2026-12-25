import React, { useCallback, useEffect, useState } from 'react';
import { Eye, Heart, Lock, MessageCircle, Repeat2, WifiOff } from 'lucide-react';
import { BrandCap } from '../ui/BrandCap';

import { haptic } from '../../lib/haptics';
import { OverlayPortal } from '../ui/OverlayPortal';
import { UserAvatar } from '../UserAvatar';
import { avatarGradientClass } from '../../lib/avatarGradient';
import { TabBar } from '../shell/TabBar';
import { getGuestPost, listGuestPosts, type GuestPost } from '../../services/guestFeed';

/**
 * Chapter 02 · Sign in & Sign up — the guest screens (design 6, 7).
 *
 * 6 · guest-home    the public feed a signed-out visitor lands on
 * 7 · guest-gate    the sheet that turns a tap into a reason to join
 *
 * Screen 8 (a share link opened signed out) is its own module,
 * `LoginLookup.tsx`, because only a link needs it: a visitor who opens the app
 * normally never downloads it.
 *
 * Numbers here are the design's own: an 18px banner at 12px padding, 24px
 * cards with a hairline ring, 40px avatar, 15/600 name, 12px meta, 16px body,
 * 21px action glyphs at 24px gaps; the sheet is a 380px stack with a 60px
 * 20px-radius tint tile, 22/700 title, 15px sub and three doors.
 *
 * No numbers are invented: the feed is the database's own approved, named
 * posts (migration 20261338 gives `anon` exactly those columns), and where the
 * design prints a count we cannot read as a guest, the sentence names the
 * members' area instead of quoting a figure.
 */

/** The four things a guest can try to do, each with its own reason to join. */
export type GateAction = 'like' | 'comment' | 'chat' | 'post';

const GATE_SUB = 'Create a free account with your matric number to like, comment, chat and post.';

export const GATE_ACTIONS: Record<GateAction, { title: string; icon: 'heart' | 'chat' | 'lock' }> = {
  like: { title: 'Join to like this', icon: 'heart' },
  comment: { title: 'Join to comment', icon: 'chat' },
  chat: { title: 'Join to chat', icon: 'chat' },
  post: { title: 'Join to post', icon: 'lock' },
};

export const SAFE_TOP = { paddingTop: 'max(54px, env(safe-area-inset-top, 0px))' } as const;

/** The design's 52px button; the sheet and the lookup both use it. */
const SHEET_BTN =
  'flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full px-6 text-[17px] font-semibold transition active:scale-[0.99]';

export const SheetBtn: React.FC<{
  children: React.ReactNode;
  onClick?: () => void;
  tone?: 'fill' | 'gray';
}> = ({ children, onClick, tone = 'fill' }) => (
  <button
    type="button"
    onClick={() => {
      haptic('light');
      onClick?.();
    }}
    className={`hit-44 ${SHEET_BTN} ${
      tone === 'fill'
        ? 'bg-brand-fill text-on-brand shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_4px_12px_rgba(10,122,79,0.28)]'
        : 'bg-fill text-ink'
    }`}
  >
    {children}
  </button>
);

export const timeAgo = (iso: string | null): string => {
  if (!iso) return 'now';
  const minutes = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (minutes < 1) return 'now';
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.round(hours / 24);
  return days < 7 ? `${days}d` : `${Math.round(days / 7)}w`;
};

export const metaLine = (post: GuestPost): string =>
  [post.department?.trim(), timeAgo(post.createdAt)].filter(Boolean).join(' · ');

/** The design's green Verified seal: a filled scalloped seal with a surface tick. */
export const Verified: React.FC = () => (
  <span className="inline-flex shrink-0 text-brand" role="img" aria-label="Verified student">
    <svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z"
        fill="currentColor"
      />
      <path
        d="m9 12 2 2 4-4"
        fill="none"
        stroke="var(--color-surface)"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  </span>
);

/* ------------------------------------------------------------------ */
/* 6 · Guest home                                                      */
/* ------------------------------------------------------------------ */

/** The skeleton the design draws behind the gate sheet, used while we read. */
const GuestSkeleton: React.FC = () => (
  <div aria-hidden="true" className="space-y-2">
    {[0, 1, 2].map((row) => (
      <div
        key={row}
        className="rounded-[24px] bg-surface p-4 shadow-[0_0_0_1px_var(--color-line)]"
      >
        <div className="flex items-center gap-2.5">
          <div className="h-10 w-10 shrink-0 gx-skel" style={{ borderRadius: '50%' }} />
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="h-3 w-[46%] gx-skel rounded-full" />
            <div className="h-2 w-[30%] gx-skel rounded-full" />
          </div>
        </div>
        <div className="mt-3 space-y-1.5">
          <div className="h-3 w-[94%] gx-skel rounded-full" />
          <div className="h-3 w-[71%] gx-skel rounded-full" />
        </div>
        <div className="mt-3 flex gap-6">
          <div className="gx-skel h-5 w-5" style={{ borderRadius: '50%' }} />
          <div className="gx-skel h-5 w-5" style={{ borderRadius: '50%' }} />
          <div className="gx-skel h-5 w-5" style={{ borderRadius: '50%' }} />
        </div>
      </div>
    ))}
  </div>
);

const GuestPostCard: React.FC<{
  post: GuestPost;
  onGate: (action: GateAction) => void;
}> = ({ post, onGate }) => {
  const name = post.authorName?.trim() || 'GSU student';
  return (
    <article className="overflow-hidden rounded-[24px] bg-surface shadow-[0_0_0_1px_var(--color-line)]">
      <button
        type="button"
        onClick={() => {
          haptic('light');
          onGate('like');
        }}
        className="block w-full p-4 pb-0 text-left"
      >
        <div className="flex items-start gap-2.5">
          <UserAvatar
            name={name}
            size="md"
            roundedClass="rounded-full"
            fallbackClassName={avatarGradientClass(name)}
          />
          <div className="min-w-0 pt-0.5">
            <div className="truncate text-[15px] font-semibold leading-tight text-ink">{name}</div>
            <div className="mt-0.5 truncate text-xs leading-tight text-ink-2">{metaLine(post)}</div>
          </div>
        </div>
        <p className="mt-2.5 whitespace-pre-line text-base leading-snug text-ink">{post.text}</p>
      </button>
      {post.mediaUrl ? (
        <div
          role="img"
          aria-label="Photo attached to this post"
          className="mt-3 h-[180px] w-full bg-cover bg-center"
          style={{ backgroundImage: `url(${post.mediaUrl})` }}
        />
      ) : null}
      <div className="flex gap-6 px-4 pb-4 pt-3 text-ink-2">
        {([
          ['like', Heart, 'Like'],
          ['comment', MessageCircle, 'Comment'],
          ['chat', Repeat2, 'Share'],
        ] as const).map(([action, Icon, label]) => (
          <button
            key={action}
            type="button"
            aria-label={`${label} — join to ${action === 'chat' ? 'share' : action}`}
            onClick={() => {
              haptic('light');
              onGate(action === 'chat' ? 'like' : action);
            }}
            className="hit-44 -m-1 grid h-8 w-8 place-items-center rounded-full transition active:scale-90"
          >
            <Icon size={21} strokeWidth={1.8} aria-hidden="true" />
          </button>
        ))}
      </div>
    </article>
  );
};

export const GuestHome: React.FC<{
  onJoin: () => void;
  onSignIn: () => void;
  onGate: (action: GateAction) => void;
}> = ({ onJoin, onSignIn, onGate }) => {
  const [posts, setPosts] = useState<GuestPost[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let live = true;
    setFailed(false);
    listGuestPosts()
      .then((rows) => {
        if (live) setPosts(rows);
      })
      .catch(() => {
        if (live) {
          setFailed(true);
          setPosts([]);
        }
      });
    return () => {
      live = false;
    };
  }, [attempt]);

  const retry = useCallback(() => {
    setPosts(null);
    setAttempt((n) => n + 1);
  }, []);

  const empty = posts !== null && posts.length === 0;

  return (
    <div className="fixed inset-0 z-[70] flex flex-col bg-canvas text-ink">
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-32" style={SAFE_TOP}>
        <div className="mx-auto w-full max-w-[560px]">
          {/* 6 · the one line that says what a guest is seeing. */}
          <div className="mx-4 mt-2 flex items-center gap-3 rounded-[18px] bg-brand-soft p-3">
            <Eye size={20} className="shrink-0 text-brand" aria-hidden="true" />
            <div className="flex-1 text-sm font-semibold leading-snug text-ink">
              You’re looking around. Join to like, chat and post.
            </div>
            <button
              type="button"
              onClick={() => {
                haptic('light');
                onJoin();
              }}
              className="hit-44 h-[34px] shrink-0 rounded-full bg-brand-fill px-4 text-sm font-semibold text-on-brand transition active:scale-95"
            >
              Join
            </button>
          </div>

          <div className="mt-2 space-y-2 px-3">
            {posts === null && <GuestSkeleton />}

            {posts?.map((post) => (
              <GuestPostCard key={post.id} post={post} onGate={onGate} />
            ))}

            {empty && (
              <div className="rounded-[24px] bg-surface p-4 shadow-[0_0_0_1px_var(--color-line)]">
                <div className="flex items-center gap-2 text-[15px] font-semibold text-ink">
                  {failed ? (
                    <WifiOff size={18} aria-hidden="true" />
                  ) : (
                    <Eye size={18} aria-hidden="true" />
                  )}
                  {failed ? 'Public posts could not load' : 'Nothing public yet'}
                </div>
                <p className="mt-1 text-[14px] leading-snug text-ink-2">
                  {failed
                    ? 'Check your connection and try again — or sign in to see the campus feed.'
                    : 'Public posts appear here as students write them. Join to see the whole campus.'}
                </p>
                {failed && (
                  <button
                    type="button"
                    onClick={retry}
                    className="hit-44 mt-3 flex min-h-[44px] items-center justify-center rounded-full bg-fill px-5 text-[15px] font-semibold text-ink"
                  >
                    Try again
                  </button>
                )}
                <div className="mt-3 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      haptic('light');
                      onJoin();
                    }}
                    className="hit-44 flex min-h-[44px] flex-1 items-center justify-center rounded-full bg-brand-fill px-4 text-[15px] font-semibold text-on-brand"
                  >
                    Create account
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      haptic('light');
                      onSignIn();
                    }}
                    className="hit-44 flex min-h-[44px] flex-1 items-center justify-center rounded-full bg-fill px-4 text-[15px] font-semibold text-ink"
                  >
                    Sign in
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* The app's own dock, in the guest's read-only state: every tap is a door. */}
      <TabBar
        activeTab="pulse"
        onSelect={() => {
          haptic('light');
          onGate('like');
        }}
        onCreate={() => {
          haptic('light');
          onGate('post');
        }}
        unreadChats={0}
        campusAttention={false}
      />
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* 7 · Guest gate                                                      */
/* ------------------------------------------------------------------ */

export const GuestGateSheet: React.FC<{
  action: GateAction;
  onCreate: () => void;
  onSignIn: () => void;
  onClose: () => void;
}> = ({ action, onCreate, onSignIn, onClose }) => {
  const copy = GATE_ACTIONS[action] ?? GATE_ACTIONS.like;

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <OverlayPortal>
      <div className="fixed inset-0 z-[85] flex items-end">
        <button
          type="button"
          aria-label="Close"
          onClick={onClose}
          className="absolute inset-0 bg-black/40"
        />
        <div
          role="dialog"
          aria-modal="true"
          aria-label={copy.title}
          className="gx-sheet-enter relative flex w-full flex-col rounded-t-[30px] bg-surface pb-[max(24px,env(safe-area-inset-bottom,0px))] pt-3 text-ink shadow-2xl"
        >
          <div className="mx-auto h-[5px] w-[38px] rounded-full bg-line-strong" aria-hidden="true" />
          <div className="px-6 pt-2 text-center">
            <div className="mx-auto flex h-[60px] w-[60px] items-center justify-center rounded-[20px] bg-brand-soft text-brand">
              {copy.icon === 'heart' ? (
                <Heart size={28} strokeWidth={2.2} aria-hidden="true" />
              ) : copy.icon === 'chat' ? (
                <MessageCircle size={28} strokeWidth={2.2} aria-hidden="true" />
              ) : (
                <Lock size={28} strokeWidth={2.2} aria-hidden="true" />
              )}
            </div>
            <div className="mt-3 text-[22px] font-bold tracking-[-0.02em] text-ink">{copy.title}</div>
            <div className="mt-1 text-[15px] leading-snug text-ink-2">{GATE_SUB}</div>
            <div className="mt-5 space-y-2.5">
              <SheetBtn onClick={onCreate}>Create account</SheetBtn>
              <SheetBtn tone="gray" onClick={onSignIn}>
                Sign in
              </SheetBtn>
              <button
                type="button"
                onClick={() => {
                  haptic('light');
                  onClose();
                }}
                className="hit-44 block min-h-[44px] w-full py-2.5 text-center text-[16px] font-semibold text-brand"
              >
                Not now
              </button>
            </div>
          </div>
        </div>
      </div>
    </OverlayPortal>
  );
};
