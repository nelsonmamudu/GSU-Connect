import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Flame, Ghost, Heart, Lock, ShieldCheck, Sparkles, WifiOff } from 'lucide-react';
import { BrandCap } from '../ui/BrandCap';
import { BRAND_GREEN } from '../ui/brandPaths';
import { haptic } from '../../lib/haptics';
import { OverlayPortal } from '../ui/OverlayPortal';
import { listGuestPosts, type GuestPost } from '../../services/guestFeed';
import './launch.css';

/**
 * Chapter 01 · Launch & Welcome. Screens 1–5 of the design (pages 4–5).
 *
 * Splash → three swipeable intros → Get started. Every size, radius and word
 * here is the design's own: a 112px white mark tile at 30px radius, 36/700 on
 * the splash, 32/700 intros over 16/regular body, a 52px button, dots at 7px
 * that grow to 20px. Our own cap mark is used in place of the design's rings.
 */

const SEEN_KEY = 'gsu:launch-welcome-seen';

/** The intro is a first-run story; once it is closed it stays closed. */
function hasSeenWelcome(): boolean {
  try {
    return window.localStorage.getItem(SEEN_KEY) === '1';
  } catch {
    return false;
  }
}

function rememberWelcome(): void {
  try {
    window.localStorage.setItem(SEEN_KEY, '1');
  } catch {
    /* private mode: the intros simply show again */
  }
}

/** The design's 52px button, drawn here so the launch screens keep its numbers. */
const LAUNCH_BTN =
  'flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full px-6 text-[17px] font-semibold transition active:scale-[0.99]';

const LaunchBtn: React.FC<{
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
    className={`hit-44 ${LAUNCH_BTN} ${
      tone === 'fill'
        ? 'bg-brand-fill text-on-brand shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_4px_12px_rgba(10,122,79,0.28)]'
        : 'bg-fill text-ink'
    }`}
  >
    {children}
  </button>
);

/* ------------------------------------------------------------------ */
/* 1 · Splash                                                          */
/* ------------------------------------------------------------------ */

export const SplashScreen: React.FC = () => (
  <div
    className="launch-glow fixed inset-0 z-[80] flex flex-col items-center justify-center text-white"
    role="status"
    aria-label="Loading GSU Connect"
  >
    <div className="launch-rise flex h-[112px] w-[112px] items-center justify-center rounded-[30px] bg-white shadow-2xl">
      <BrandCap className="h-[72px] w-[72px]" cap={BRAND_GREEN} />
    </div>
    <div className="mt-6 text-[36px] font-bold tracking-[-0.04em]">GSU Connect</div>
    <div className="mt-1 text-[17px] text-white/80">Your campus. Your people.</div>
    <div className="absolute inset-x-0 bottom-[44px] px-6 text-center text-[12px] leading-snug text-white/60">
      Independent · Not affiliated with Gombe State University
    </div>
  </div>
);

/* ------------------------------------------------------------------ */
/* 2–4 · The three intros                                              */
/* ------------------------------------------------------------------ */

const Photo: React.FC<{ src: string; className?: string; style?: React.CSSProperties }> = ({
  src,
  className = '',
  style,
}) => (
  <div
    aria-hidden="true"
    className={`bg-cover bg-center ${className}`}
    style={{ backgroundImage: `url(${src})`, ...style }}
  />
);

const Chip: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = '' }) => (
  <div
    className={`absolute flex items-center gap-2 rounded-full bg-surface px-3.5 py-2 text-[14px] font-semibold text-ink shadow-xl ${className}`}
  >
    {children}
  </div>
);

const AnonCard: React.FC<{ text: string; dept: string; time: string; counts: [string, string, string] }> = ({
  text,
  dept,
  time,
  counts,
}) => (
  <div className="rounded-[24px] bg-gradient-to-br from-[#2f2478] to-[#3d2a9e] p-3.5 text-white shadow-xl">
    <div className="flex items-center gap-2">
      <span className="flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-[2px] text-[11px] font-bold uppercase tracking-[0.08em]">
        <Ghost size={12} strokeWidth={2.6} /> Anonymous
      </span>
      <span className="ml-auto text-[11px] text-white/75">
        {dept} · {time}
      </span>
    </div>
    <div className="mt-2 text-[17px] font-semibold leading-[1.3]">{text}</div>
    {/* The design's own reaction emoji live on its anonymous cards: user content. */}
    <div className="mt-3 flex items-center gap-2">
      {counts.map((count, i) => (
        <span
          key={i}
          className="flex h-[26px] items-center gap-1.5 rounded-full bg-white/12 px-2.5 text-[12px] font-semibold"
        >
          {/* emoji-allow: user-content */}
          <span aria-hidden="true">{['🔥', '😂', '💀'][i]}</span> {count}
        </span>
      ))}
      <span className="ml-auto flex items-center gap-1.5 text-[13px] font-semibold text-white/80">
        <MessageCircleIcon /> 36
      </span>
    </div>
    <div className="mt-2 flex items-center gap-1.5 border-t border-white/12 pt-1 text-[11px] text-white/60">
      <Lock size={12} strokeWidth={2.2} /> Hidden from students · disappears in 7 days
    </div>
  </div>
);

const MessageCircleIcon: React.FC = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
    <path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 9 9 0 0 1-3.9-.9L3 21l1.9-3.9A8.4 8.4 0 0 1 12 3a8.4 8.4 0 0 1 9 8.4Z" />
  </svg>
);

const VisualPeople: React.FC = () => (
  <div className="launch-float relative h-[480px]">
    <Photo
      src="/landing/students.webp"
      className="absolute left-6 top-6 h-[250px] w-[180px] rounded-[28px] shadow-xl"
      style={{ transform: 'rotate(-6deg)' }}
    />
    <Photo
      src="/landing/campus.webp"
      className="absolute right-6 top-2 h-[210px] w-[160px] rounded-[28px] shadow-xl"
      style={{ transform: 'translateY(30px) rotate(5deg)' }}
    />
    <Photo
      src="/landing/community.webp"
      className="absolute bottom-6 left-20 h-[190px] w-[200px] rounded-[28px] shadow-xl"
      style={{ transform: 'rotate(-2deg)' }}
    />
    <Chip className="right-8 top-[250px]">
      <Heart size={16} className="text-[#ff2d55]" fill="currentColor" strokeWidth={0} /> Amina reacted
    </Chip>
    <Chip className="left-8 top-[300px]">
      <Flame size={16} className="text-[#ff9500]" fill="currentColor" strokeWidth={0} /> 14-day streak
    </Chip>
  </div>
);

const VisualAnonymous: React.FC = () => (
  <div className="space-y-3 px-5 pt-8">
    <AnonCard
      // emoji-allow: user-content
      text="Who else is lowkey scared of the CSC 301 exam? 😭"
      dept="Computer Science"
      time="now"
      counts={['214', '98', '41']}
    />
    <div className="ml-6">
      <AnonCard
        text="Cafeteria jollof on Thursdays is undefeated. Fight me."
        dept="Law"
        time="5m"
        counts={['402', '106', '31']}
      />
    </div>
    <div className="mx-auto flex w-fit items-center gap-2 rounded-full bg-[#4b3fd6] px-4 py-2 text-[14px] font-semibold text-white">
      <Lock size={15} strokeWidth={2.4} /> Identity sealed · nobody can browse it
    </div>
  </div>
);

/** The Registry glyph: a columned institution, as the design draws it. */
const LandmarkGlyph: React.FC = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
    <path d="M3 21h18M4 10h16M12 3 3 8h18l-9-5Z" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M6.5 10v8M10.2 10v8M13.8 10v8M17.5 10v8" strokeLinecap="round" />
  </svg>
);

const VisualCampus: React.FC = () => (
  <div className="space-y-3 px-5 pt-8">
    <div className="launch-glow rounded-[24px] p-4 text-white shadow-xl">
      <div className="text-[12px] font-bold uppercase tracking-wider text-white/75">Next class · 40 min</div>
      <div className="mt-1 text-[24px] font-bold tracking-[-0.02em]">CSC 301 · Operating Systems</div>
      <div className="text-[14px] text-white/80">LT2 · Dr. Abdullahi</div>
    </div>
    <div className="flex items-center gap-3 rounded-[24px] bg-surface p-3.5 shadow-xl">
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[#0b6b4a] to-[#02402c] text-white shadow-[0_0_0_2px_#f5b301]">
        <LandmarkGlyph />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1 text-[15px] font-semibold text-ink">
          Registry <ShieldCheck size={14} className="text-[#f5b301]" strokeWidth={2.6} />
        </div>
        <div className="text-[13px] text-ink-2">Exam timetable released · 2m ago</div>
      </div>
    </div>
    <div className="flex items-center gap-3 rounded-[24px] bg-surface p-3.5 shadow-xl">
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-[14px] bg-brand-fill text-on-brand">
        <CheckCircle2 size={24} strokeWidth={2.2} />
      </span>
      <div className="min-w-0 flex-1">
        <div className="text-[15px] font-semibold text-ink">Checked in to MTH 201</div>
        <div className="text-[13px] text-ink-2">Attendance streak · 9 classes</div>
      </div>
      <span className="rounded-full bg-brand-soft px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.04em] text-brand">+10 pts</span>
    </div>
  </div>
);

/** The design's visual block: 480px tall under a 24px gap. */
const VISUAL_HEIGHT = 480;

const SLIDES = [
  {
    title: 'Your people, all in one place.',
    sub: 'Moments, chats and the gist from every department at Gombe State.',
    visual: <VisualPeople />,
  },
  {
    title: 'Say it. Without your name.',
    sub: 'Anonymous is the campus feed where other students never see your name. Lecturers and management can’t browse authors either. Only a recorded safety or legal check, approved by two people, can look.',
    visual: <VisualAnonymous />,
  },
  {
    title: 'School life, sorted.',
    sub: 'Timetable, verified notices, past questions and class check-in. Already here.',
    visual: <VisualCampus />,
  },
] as const;

const Dots: React.FC<{ index: number }> = ({ index }) => (
  <div className="flex items-center justify-center gap-[6px]" aria-hidden="true">
    {SLIDES.map((_, i) => (
      <span
        key={i}
        className={`h-[7px] rounded-full transition-all duration-300 ${
          i === index ? 'w-[20px] bg-brand-fill' : 'w-[7px] bg-line-strong'
        }`}
      />
    ))}
  </div>
);

export const WelcomeIntro: React.FC<{
  index: number;
  onIndex: (index: number) => void;
  onSkip: () => void;
  onDone: () => void;
}> = ({ index, onIndex, onSkip, onDone }) => {
  const startX = useRef<number | null>(null);
  const boxRef = useRef<HTMLDivElement | null>(null);
  const [drag, setDrag] = useState(0);
  // Short phones cannot hold the design's 480px visual; the collage keeps its
  // composition and shrinks as one piece instead of colliding with the copy.
  const [scale, setScale] = useState(1);
  const last = index === SLIDES.length - 1;

  useEffect(() => {
    const el = boxRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const fit = () => { const v = el.clientHeight; (window as any).__fit = v; setScale(Math.min(1, v / VISUAL_HEIGHT)); };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const settle = useCallback(
    (dx: number) => {
      if (Math.abs(dx) > 55) {
        const next = Math.min(SLIDES.length - 1, Math.max(0, index + (dx < 0 ? 1 : -1)));
        if (next !== index) {
          haptic('light');
          onIndex(next);
        }
      }
      setDrag(0);
      startX.current = null;
    },
    [index, onIndex],
  );

  const step = () => {
    if (last) onDone();
    else onIndex(index + 1);
  };

  const slide = SLIDES[index];

  return (
    <div
      className="fixed inset-0 z-[70] flex flex-col overflow-hidden bg-canvas pt-[54px] text-ink"
      onTouchStart={(event) => {
        startX.current = event.touches[0]?.clientX ?? null;
      }}
      onTouchMove={(event) => {
        if (startX.current === null) return;
        setDrag((event.touches[0]?.clientX ?? startX.current) - startX.current);
      }}
      onTouchEnd={() => settle(drag)}
      onPointerDown={(event) => {
        if (event.pointerType === 'touch') return;
        startX.current = event.clientX;
      }}
      onPointerMove={(event) => {
        if (event.pointerType === 'touch' || startX.current === null) return;
        setDrag(event.clientX - startX.current);
      }}
      onPointerUp={(event) => {
        if (event.pointerType === 'touch') return;
        settle(drag);
      }}
      onPointerCancel={() => settle(0)}
    >
      <button
        type="button"
        onClick={() => {
          haptic('light');
          onSkip();
        }}
        className="absolute right-5 top-[62px] z-20 min-h-[44px] px-1 text-[16px] text-ink-2"
      >
        Skip
      </button>

      {/* mt-6 h-[480px] visual, exactly the design's block. */}
      <div ref={boxRef} className="relative mt-6 h-[480px] min-h-[180px] shrink overflow-hidden">
        <div
          className="launch-track flex h-full"
          data-dragging={drag !== 0 ? 'true' : 'false'}
          style={{ transform: `translate3d(calc(${-index * 100}% + ${drag}px), 0, 0)` }}
        >
          {SLIDES.map((item, i) => (
            <div key={item.title} className="relative h-full w-full shrink-0" aria-hidden={i !== index}>
              <div
                className="w-full"
                style={{
                  height: VISUAL_HEIGHT,
                  transform: `scale(${scale})`,
                  transformOrigin: 'top center',
                }}
              >
                {item.visual}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="relative z-10 mt-auto px-6 pb-[34px]">
        <Dots index={index} />
        <div className="mt-5 text-center text-[32px] font-bold leading-[1.1] tracking-[-0.03em]">{slide.title}</div>
        <div className="mt-2 text-center text-[16px] leading-snug text-ink-2">{slide.sub}</div>
        <div className="mt-6">
          <LaunchBtn onClick={step}>{last ? 'Get started' : 'Continue'}</LaunchBtn>
        </div>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* 5 · Get started                                                     */
/* ------------------------------------------------------------------ */

export const GetStartedScreen: React.FC<{
  onCreate: () => void;
  onSignIn: () => void;
  onLookAround: () => void;
}> = ({ onCreate, onSignIn, onLookAround }) => (
  <div className="fixed inset-0 z-[70] overflow-hidden bg-canvas text-ink">
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-0 bg-gradient-to-b from-brand-soft to-transparent"
      style={{ height: 474 }}
    />
    <div className="relative flex h-[474px] flex-col items-center justify-center pt-[54px]">
      <span className="grid h-[104px] w-[104px] place-items-center rounded-[28px] bg-brand-fill shadow-[0_20px_40px_-14px_rgba(0,135,90,0.7)]">
        <BrandCap className="h-[64px] w-[64px]" cap="#ffffff" />
      </span>
      <div className="mt-5 text-[34px] font-bold tracking-[-0.04em]">GSU Connect</div>
      <div className="mt-1 px-6 text-center text-[16px] text-ink-2">
        The social network of Gombe State University
      </div>
    </div>

    <div className="absolute inset-x-5 bottom-[34px] space-y-2.5">
      <LaunchBtn onClick={onCreate}>Create account</LaunchBtn>
      <LaunchBtn tone="gray" onClick={onSignIn}>
        I already have an account
      </LaunchBtn>
      <button
        type="button"
        onClick={() => {
          haptic('light');
          onLookAround();
        }}
        className="block w-full pt-1 text-center text-[15px] text-brand"
      >
        Just looking around
      </button>
      <div className="px-4 pt-1 text-center text-[12px] leading-snug text-ink-2">
        By continuing you agree to our Terms and Community Guidelines. Independent product, not affiliated with GSU.
      </div>
    </div>
  </div>
);

/* ------------------------------------------------------------------ */
/* Guest entry (screens 6–8 are built out in Chapter 02)               */
/* ------------------------------------------------------------------ */

const GATE_ACTIONS: Record<string, { title: string; sub: string; icon: 'heart' | 'lock' | 'chat' }> = {
  like: {
    title: 'Join to like this',
    sub: 'Create a free account with your matric number to like, comment, chat and post.',
    icon: 'heart',
  },
  comment: {
    title: 'Join to comment',
    sub: 'Create a free account with your matric number to like, comment, chat and post.',
    icon: 'chat',
  },
  post: {
    title: 'Join to post',
    sub: 'Create a free account with your matric number to like, comment, chat and post.',
    icon: 'lock',
  },
};

export const GuestGateSheet: React.FC<{
  action: keyof typeof GATE_ACTIONS;
  onCreate: () => void;
  onSignIn: () => void;
  onClose: () => void;
}> = ({ action, onCreate, onSignIn, onClose }) => {
  const copy = GATE_ACTIONS[action] ?? GATE_ACTIONS.like;
  return (
    <OverlayPortal>
      <div className="fixed inset-0 z-[85] flex items-end">
        <button type="button" aria-label="Close" onClick={onClose} className="absolute inset-0 bg-black/40" />
        <div
          role="dialog"
          aria-modal="true"
          aria-label={copy.title}
          className="relative w-full rounded-t-[30px] bg-surface pb-[max(24px,env(safe-area-inset-bottom,0px))] pt-3 text-ink shadow-2xl"
        >
          <div className="mx-auto h-[5px] w-[38px] rounded-full bg-line-strong" aria-hidden="true" />
          <div className="px-6 pt-4 text-center">
            <div className="mx-auto flex h-[60px] w-[60px] items-center justify-center rounded-[20px] bg-brand-soft text-brand">
              {copy.icon === 'heart' ? (
                <Heart size={28} strokeWidth={2.2} />
              ) : copy.icon === 'chat' ? (
                <Sparkles size={28} strokeWidth={2.2} />
              ) : (
                <Lock size={28} strokeWidth={2.2} />
              )}
            </div>
            <div className="mt-3 text-[22px] font-bold tracking-[-0.02em]">{copy.title}</div>
            <div className="mt-1 text-[15px] leading-snug text-ink-2">{copy.sub}</div>
            <div className="mt-5 space-y-2.5">
              <LaunchBtn onClick={onCreate}>Create account</LaunchBtn>
              <LaunchBtn tone="gray" onClick={onSignIn}>
                Sign in
              </LaunchBtn>
              <button
                type="button"
                onClick={onClose}
                className="block w-full py-2 text-center text-[15px] text-brand"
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

const timeAgo = (iso: string | null): string => {
  if (!iso) return 'now';
  const minutes = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (minutes < 1) return 'now';
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h`;
  return `${Math.round(hours / 24)}d`;
};

export const GuestHome: React.FC<{
  onJoin: () => void;
  onGate: (action: keyof typeof GATE_ACTIONS) => void;
}> = ({ onJoin, onGate }) => {
  const [posts, setPosts] = useState<GuestPost[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let live = true;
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
  }, []);

  return (
    <div className="fixed inset-0 z-[70] overflow-y-auto bg-canvas text-ink">
      <div className="mx-auto w-full max-w-[720px] pb-10">
        <div className="mx-4 mt-4 flex items-center gap-3 rounded-[18px] bg-brand-soft p-3">
          <Sparkles size={20} className="shrink-0 text-brand" />
          <div className="flex-1 text-[14px] font-semibold text-ink">
            You’re looking around. Join to like, chat and post.
          </div>
          <button
            type="button"
            onClick={onJoin}
            className="hit-44 h-[32px] shrink-0 rounded-full bg-brand-fill px-4 text-[14px] font-semibold text-on-brand"
          >
            Join
          </button>
        </div>

        <div className="mt-3 px-3">
          {posts === null && (
            <div className="rounded-[24px] bg-surface p-4 text-[14px] text-ink-2 shadow-[0_0_0_1px_var(--color-line)]">
              Reading public posts…
            </div>
          )}
          {posts?.map((post) => (
            <button
              key={post.id}
              type="button"
              onClick={() => onGate('like')}
              className="mb-2 block w-full rounded-[24px] bg-surface p-4 text-left shadow-[0_0_0_1px_var(--color-line)]"
            >
              <div className="flex items-center gap-2.5">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand-soft text-[15px] font-bold text-brand">
                  {(post.authorName || 'G').slice(0, 1)}
                </span>
                <div className="min-w-0">
                  <div className="truncate text-[15px] font-semibold">{post.authorName || 'Student'}</div>
                  <div className="text-[12px] text-ink-2">
                    {[post.department, timeAgo(post.createdAt)].filter(Boolean).join(' · ')}
                  </div>
                </div>
              </div>
              <div className="mt-2.5 text-[16px] leading-snug">{post.text}</div>
              {post.mediaUrl && (
                <div
                  aria-hidden="true"
                  className="mt-2.5 h-[180px] rounded-[18px] bg-cover bg-center"
                  style={{ backgroundImage: `url(${post.mediaUrl})` }}
                />
              )}
              <div className="mt-3 flex gap-6 text-ink-2">
                <Heart size={21} />
                <span className="text-[15px]">Comment</span>
                <span className="text-[15px]">Share</span>
              </div>
            </button>
          ))}
          {posts?.length === 0 && (
            <div className="rounded-[24px] bg-surface p-4 shadow-[0_0_0_1px_var(--color-line)]">
              <div className="flex items-center gap-2 text-[15px] font-semibold">
                {failed ? <WifiOff size={18} /> : <Sparkles size={18} />}
                {failed ? 'Public posts could not load' : 'Nothing public yet'}
              </div>
              <div className="mt-1 text-[14px] leading-snug text-ink-2">
                {failed
                  ? 'Check your connection, or create an account to see the campus feed.'
                  : 'Public posts appear here as students write them. Join to see the whole campus.'}
              </div>
            </div>
          )}
        </div>

        <div className="mt-2 text-center">
          <button
            type="button"
            onClick={onJoin}
            className="min-h-[44px] px-4 text-[15px] text-brand"
          >
            Create an account
          </button>
        </div>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* The flow                                                            */
/* ------------------------------------------------------------------ */

export type LaunchStage = 'splash' | 'welcome' | 'getstarted' | 'auth' | 'guest';

export const LaunchFlow: React.FC<{
  /** Render the app's own sign-in / sign-up screen for the chosen door. */
  renderAuth: (mode: 'signin' | 'signup') => React.ReactNode;
}> = ({ renderAuth }) => {
  const [stage, setStage] = useState<LaunchStage>('splash');
  const [slide, setSlide] = useState(0);
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [gate, setGate] = useState<keyof typeof GATE_ACTIONS | null>(null);

  // The splash holds while the offline shell loads; never longer than the
  // design's 1 second.
  useEffect(() => {
    if (stage !== 'splash') return undefined;
    const timer = window.setTimeout(() => {
      setStage(hasSeenWelcome() ? 'getstarted' : 'welcome');
    }, 700);
    return () => window.clearTimeout(timer);
  }, [stage]);

  const openAuth = useMemo(
    () => (mode: 'signin' | 'signup') => {
      setAuthMode(mode);
      setGate(null);
      setStage('auth');
    },
    [],
  );

  const finishWelcome = useCallback(() => {
    rememberWelcome();
    setStage('getstarted');
  }, []);

  if (stage === 'splash') return <SplashScreen />;
  if (stage === 'auth') return <>{renderAuth(authMode)}</>;

  if (stage === 'guest') {
    return (
      <>
        <GuestHome onJoin={() => setStage('getstarted')} onGate={(action) => setGate(action)} />
        {gate && (
          <GuestGateSheet
            action={gate}
            onCreate={() => openAuth('signup')}
            onSignIn={() => openAuth('signin')}
            onClose={() => setGate(null)}
          />
        )}
      </>
    );
  }

  if (stage === 'welcome') {
    return (
      <WelcomeIntro
        index={slide}
        onIndex={setSlide}
        onSkip={finishWelcome}
        onDone={finishWelcome}
      />
    );
  }

  return (
    <GetStartedScreen
      onCreate={() => openAuth('signup')}
      onSignIn={() => openAuth('signin')}
      onLookAround={() => setStage('guest')}
    />
  );
};
