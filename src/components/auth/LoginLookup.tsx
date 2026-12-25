import React, { useEffect, useState } from 'react';
import { Lock, WifiOff } from 'lucide-react';
import { BrandCap } from '../ui/BrandCap';
import { haptic } from '../../lib/haptics';
import { UserAvatar } from '../UserAvatar';
import { avatarGradientClass } from '../../lib/avatarGradient';
import { getGuestPost, type GuestPost } from '../../services/guestFeed';
import { metaLine, SAFE_TOP, SheetBtn, Verified } from './GuestScreens';

/* ------------------------------------------------------------------ */
/* 8 · Login lookup (a shared post opened without an account)           */
/* ------------------------------------------------------------------ */

const LookupCard: React.FC<{ post: GuestPost }> = ({ post }) => {
  const name = post.authorName?.trim() || 'GSU student';
  return (
    <article className="mx-4 mt-4 overflow-hidden rounded-[24px] bg-surface shadow-[0_0_0_1px_var(--color-line)]">
      <div className="flex items-center gap-2.5 p-4">
        <UserAvatar
          name={name}
          size="md"
          roundedClass="rounded-full"
          fallbackClassName={avatarGradientClass(name)}
        />
        <div className="min-w-0 pt-0.5">
          <div className="flex min-w-0 items-center gap-1">
            <span className="truncate text-[15px] font-semibold leading-tight text-ink">{name}</span>
            <Verified />
          </div>
          <div className="mt-0.5 truncate text-xs leading-tight text-ink-2">{metaLine(post)}</div>
        </div>
      </div>
      <p className="whitespace-pre-line px-4 pb-3 text-base leading-snug text-ink">{post.text}</p>
      {post.mediaUrl ? (
        <div
          role="img"
          aria-label="Photo attached to this post"
          className="h-[180px] w-full bg-cover bg-center"
          style={{ backgroundImage: `url(${post.mediaUrl})` }}
        />
      ) : null}
    </article>
  );
};

export const LoginLookup: React.FC<{
  postId: string;
  renderAuth: (mode: 'signin' | 'signup') => React.ReactNode;
}> = ({ postId, renderAuth }) => {
  const [post, setPost] = useState<GuestPost | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'missing' | 'failed'>('loading');
  const [attempt, setAttempt] = useState(0);
  const [door, setDoor] = useState<'signin' | 'signup' | null>(null);

  useEffect(() => {
    let live = true;
    setState('loading');
    getGuestPost(postId)
      .then((row) => {
        if (!live) return;
        if (row) {
          setPost(row);
          setState('ready');
        } else {
          setPost(null);
          setState('missing');
        }
      })
      .catch(() => {
        if (live) setState('failed');
      });
    return () => {
      live = false;
    };
  }, [postId, attempt]);

  if (door) return <>{renderAuth(door)}</>;

  const note = 'Comments and reactions are for GSU Connect members';

  return (
    <div className="fixed inset-0 z-[70] flex flex-col bg-canvas text-ink">
      <div className="min-h-0 flex-1 overflow-y-auto" style={SAFE_TOP}>
        <div className="mx-auto w-full max-w-[560px]">
          <div className="flex items-center gap-2.5 px-5" style={{ paddingTop: 48 }}>
            <div
              className="grid h-9 w-9 place-items-center rounded-[11px]"
              style={{ background: 'linear-gradient(135deg, #17c98a 0%, #00613f 100%)' }}
            >
              <BrandCap className="h-6 w-6" cap="#ffffff" />
            </div>
            <div className="text-lg font-bold tracking-[-0.02em] text-ink">GSU Connect</div>
          </div>

          {state === 'loading' && (
            <div className="mx-4 mt-4 overflow-hidden rounded-[24px] bg-surface shadow-[0_0_0_1px_var(--color-line)]">
              <div className="flex items-center gap-2.5 p-4 pb-0">
                <div className="h-10 w-10 gx-skel rounded-full" />
                <div className="flex-1 space-y-1.5">
                  <div className="h-3 w-[46%] gx-skel rounded-full" />
                  <div className="h-2 w-[30%] gx-skel rounded-full" />
                </div>
              </div>
              <div className="space-y-1.5 p-4">
                <div className="h-3 w-[94%] gx-skel rounded-full" />
                <div className="h-3 w-[71%] gx-skel rounded-full" />
              </div>
            </div>
          )}

          {state === 'ready' && post && <LookupCard post={post} />}

          {state === 'missing' && (
            <div className="mx-4 mt-4 rounded-[24px] bg-surface p-4 shadow-[0_0_0_1px_var(--color-line)]">
              <div className="text-[15px] font-semibold text-ink">This post isn’t public</div>
              <p className="mt-1 text-[14px] leading-snug text-ink-2">
                It may have been removed, or it may be a whisper that only members can read. Sign
                in to look for it.
              </p>
            </div>
          )}

          {state === 'failed' && (
            <div className="mx-4 mt-4 rounded-[24px] bg-surface p-4 shadow-[0_0_0_1px_var(--color-line)]">
              <div className="flex items-center gap-2 text-[15px] font-semibold text-ink">
                <WifiOff size={18} aria-hidden="true" />
                Couldn’t open this post
              </div>
              <p className="mt-1 text-[14px] leading-snug text-ink-2">
                Check your connection and try again.
              </p>
              <button
                type="button"
                onClick={() => setAttempt((n) => n + 1)}
                className="hit-44 mt-3 flex min-h-[44px] items-center justify-center rounded-full bg-fill px-5 text-[15px] font-semibold text-ink"
              >
                Try again
              </button>
            </div>
          )}

          {state === 'ready' && (
            <div className="mx-5 mt-4 rounded-[16px] bg-fill p-3.5 text-center text-[13.5px] leading-snug text-ink-2">
              <Lock size={15} className="mr-1 inline" aria-hidden="true" /> {note}
            </div>
          )}
        </div>
      </div>

      <div className="mx-auto w-full max-w-[560px] space-y-2.5 px-4 pb-[max(20px,env(safe-area-inset-bottom,0px))] pt-3">
        <SheetBtn
          onClick={() => {
            haptic('light');
            setDoor('signin');
          }}
        >
          Sign in to see more
        </SheetBtn>
        <SheetBtn
          tone="gray"
          onClick={() => {
            haptic('light');
            setDoor('signup');
          }}
        >
          Create account
        </SheetBtn>
      </div>
    </div>
  );
};
