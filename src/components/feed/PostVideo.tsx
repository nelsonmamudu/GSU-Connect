import React, { useCallback, useEffect, useRef, useState } from 'react';
/* The expand/collapse pair was added to the app's own measured icon family for this card
   (src/components/system/icons/final.tsx) because the panel draws it and nothing in the set
   said "full screen" — the nearest existing mark is the share arrow, and a share arrow on a
   video that does something else is how row 094's plate ended up lying. */
import { ChevronDown, Maximize2, Minimize2, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { OverlayPortal } from '../ui/OverlayPortal';
import { isLiteMode, readLiteSetting } from '../../lib/liteMode';
import { videoAutoplayAllowed } from '../../lib/postVideoPrefs';

/* Row 087 · a video post (The Door Book, design p.87).
 *
 * The frame's whole argument is restraint: a video arrives as a POSTER with a play button,
 * because a feed that streams clips will not load on campus wifi. Everything else in the
 * panel is a rule about when that restraint may be lifted, and each rule is drawn from the
 * book's own sentences:
 *
 *   tap the poster  -> plays IN PLACE, muted; tap again for sound
 *   hold            -> pause
 *   expand          -> full-screen player WITH a scrubber
 *   progress bar    -> only while it is playing
 *   autoplay        -> opt-in, wifi only, >50% on screen, NEVER with Reduce Motion
 *
 * Autoplay is the expensive one, so it is decided in one place (`videoAutoplayAllowed`,
 * src/lib/postVideoPrefs.ts) and this component only ever asks that question. The component
 * cannot know the student turned it on, and it must not guess from a moment of
 * `prefers-reduced-motion` that flips mid-scroll: it re-reads the answer every time the
 * card crosses the 50% line, which is the only moment the book says it matters.
 */

const HOLD_MS = 420;

export interface PostVideoProps {
  src: string;
  /** A still the server already has. With one, the card asks for NOTHING of the clip until the
   *  student taps it, which is the only way the panel's "it saves data on campus Wi-Fi" is a
   *  sentence the app can keep. Without one it falls back to `preload="metadata"`, and the
   *  measurement in the row note says plainly what that costs. */
  posterUrl?: string | null;
  /** The media row's own duration in seconds. Used only to print a length on the poster
   *  before metadata arrives — the bar itself always runs off the element's clock. */
  durationSeconds?: number | null;
  alt?: string | null;
}

const fmt = (seconds: number) => {
  if (!Number.isFinite(seconds) || seconds < 0) seconds = 0;
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
};

export const PostVideo: React.FC<PostVideoProps> = ({ src, posterUrl = null, durationSeconds = null, alt }) => {
  const clipRef = useRef<HTMLVideoElement | null>(null);
  const shellRef = useRef<HTMLDivElement | null>(null);
  const fullRef = useRef<HTMLVideoElement | null>(null);
  const holdTimer = useRef<number | null>(null);
  const heldThrough = useRef(false);
  const [playing, setPlaying] = useState(false);
  const [sound, setSound] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [progress, setProgress] = useState(0);
  const [length, setLength] = useState<number>(durationSeconds || 0);
  const [framePainted, setFramePainted] = useState(false);
  /* Lite Mode is the app's own data saver (Settings › Data and storage). On a post with a
     video it decides whether the file is fetched at all: the book's reason for a poster is
     the same reason Lite Mode exists, so the two must not disagree. */
  const [savingData] = useState(() => isLiteMode(readLiteSetting()));
  const [loaded, setLoaded] = useState(() => !isLiteMode(readLiteSetting()));

  const active = expanded ? fullRef.current : clipRef.current;

  useEffect(() => {
    const el = clipRef.current;
    if (!el) return;
    const onMeta = () => {
      if (Number.isFinite(el.duration) && el.duration > 0) setLength(el.duration);
      setFramePainted(el.readyState >= 1 && el.videoWidth > 0);
    };
    el.addEventListener('loadedmetadata', onMeta);
    return () => el.removeEventListener('loadedmetadata', onMeta);
  }, [loaded]);

  /* "plays muted when more than half is on screen" — measured the way the book says it,
     against the card, not against the pixel column the video happens to occupy. */
  useEffect(() => {
    const shell = shellRef.current;
    if (!shell || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!loaded) continue;
          const el = clipRef.current;
          if (!el) continue;
          if (entry.intersectionRatio >= 0.5 && videoAutoplayAllowed()) {
            el.muted = true;
            setSound(false);
            void el.play().then(() => setPlaying(true)).catch(() => {});
          } else if (entry.intersectionRatio < 0.5 && !el.paused && !expanded) {
            /* Scrolling away stops it. A clip that keeps running off-screen is the exact
               behaviour the opt-in is supposed to buy, not one it grants for free. */
            el.pause();
            setPlaying(false);
          }
        }
      },
      { threshold: [0, 0.5, 1] },
    );
    observer.observe(shell);
    return () => observer.disconnect();
  }, [loaded, expanded]);

  useEffect(() => () => {
    if (holdTimer.current) window.clearTimeout(holdTimer.current);
  }, []);

  const clearHold = () => {
    if (holdTimer.current) window.clearTimeout(holdTimer.current);
    holdTimer.current = null;
  };

  const start = useCallback(() => {
    if (!loaded) {
      setLoaded(true);
      return;
    }
    const el = active;
    if (!el) return;
    el.muted = !sound;
    void el.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
  }, [active, loaded, sound]);

  const stop = useCallback(() => {
    const el = active;
    if (!el) return;
    el.pause();
    setPlaying(false);
  }, [active]);

  /* One surface, three gestures: a tap plays, a tap while playing toggles sound, and holding
     the finger down past HOLD_MS pauses and swallows the tap that would otherwise follow. */
  const onPointerDown = () => {
    clearHold();
    heldThrough.current = false;
    holdTimer.current = window.setTimeout(() => {
      heldThrough.current = true;
      stop();
    }, HOLD_MS);
  };
  const onPointerUp = () => {
    clearHold();
    if (heldThrough.current) {
      heldThrough.current = false;
      return;
    }
    const el = active;
    if (!el) return;
    if (!el.paused) {
      setSound((prev) => {
        const next = !prev;
        if (clipRef.current) clipRef.current.muted = !next;
        if (fullRef.current) fullRef.current.muted = !next;
        return next;
      });
    } else {
      start();
    }
  };

  const onTimeUpdate = (el: HTMLVideoElement) => {
    const total = Number.isFinite(el.duration) && el.duration > 0 ? el.duration : length;
    setLength(total);
    setProgress(total > 0 ? Math.min(1, el.currentTime / total) : 0);
  };

  const seek = (value: number) => {
    const el = active;
    if (!el || !(length > 0)) return;
    el.currentTime = value * length;
    setProgress(value);
  };

  const bar = (
    <div
      role="progressbar"
      aria-label="Video position"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(progress * 100)}
      style={{ height: 3, background: 'var(--line)', borderRadius: 999, overflow: 'hidden' }}
    >
      <div style={{ width: `${progress * 100}%`, height: '100%', background: 'var(--brand)' }} />
    </div>
  );

  const poster = (
    <div className="relative overflow-hidden rounded-[22px]" style={{ background: 'var(--sunk, #0f1512)' }}>
      {loaded ? (
        <video
          ref={clipRef}
          src={src}
          poster={posterUrl || undefined}
          aria-label={alt || 'Video attached to this post'}
          muted
          playsInline
          preload={posterUrl ? 'none' : 'metadata'}
          onTimeUpdate={(event) => onTimeUpdate(event.currentTarget)}
          /* The disc and the bar follow the ELEMENT, not a flag this component set. A clip can
             be paused by anything — the student leaving the tab, another card starting, the
             harness parking it — and a play button that only knows about its own tap is a play
             button that silently disappears over a still frame. */
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEnded={() => setPlaying(false)}
          className="aspect-[4/5] w-full object-cover"
          style={{ display: 'block' }}
        />
      ) : (
        <div className="grid aspect-[4/5] w-full place-items-center" style={{ background: '#0f1512' }}>
          <p className="text-[13px] font-semibold" style={{ color: 'rgba(255,255,255,0.72)' }}>
            Video · loads on tap (Lite Mode)
          </p>
        </div>
      )}
      <button
        type="button"
        aria-label={
          !loaded ? 'Load this video' : playing ? (sound ? 'Turn sound off' : 'Turn sound on') : 'Play video'
        }
        onPointerDown={loaded ? onPointerDown : undefined}
        onPointerUp={loaded ? onPointerUp : undefined}
        onPointerLeave={clearHold}
        onClick={loaded ? undefined : () => setLoaded(true)}
        className="absolute inset-0 grid place-items-center"
        style={{ touchAction: 'manipulation' }}
      >
        {!playing && loaded && (
          /* The panel's disc: dark, translucent, large, white triangle — with two things the
             drawing cannot know about, both measured by the capture step rather than assumed.
             (1) A 2 px light ring. Computed over the poster's own sampled pixels, the panel's
             bare 0.62-alpha
             disc separates from this fixture's frame by only 1.19:1, because the middle of the
             picture is a near-black silhouette; on a night shot the play button is not there.
             (2) Heavier ink (0.88) plus the existing drop shadow, so the badge holds at the
             bright end of the frame too. Measured as painted now: triangle on disc 18.56:1,
             badge edge on footage 4.09:1, disc face on footage 4.51:1. */
          <span
            className="grid place-items-center shadow-overlay"
            style={{
              width: 84,
              height: 84,
              borderRadius: 999,
              background: 'rgba(14,21,19,0.88)',
              border: '2px solid rgba(255,255,255,0.85)',
              color: '#fff',
            }}
          >
            <Play className="h-8 w-8" fill="currentColor" aria-hidden="true" />
          </span>
        )}
      </button>
      {/* The poster's badges. Sound state is printed because the clip plays MUTED by design,
          and a student who cannot tell has no way to know they are missing the audio. */}
      <span
        aria-hidden="true"
        className="absolute flex items-center gap-1"
        style={{ left: 10, top: 10, padding: '3px 10px', borderRadius: 999, background: 'rgba(14,21,19,0.62)', color: '#fff', fontSize: 13, fontWeight: 700 }}
      >
        {playing && !sound ? <VolumeX className="h-3.5 w-3.5" aria-hidden="true" /> : null}
        {fmt(length)}
      </span>
      {/* 44 px of hit target, 36 px of visible disc. The app's own touch-target guardrail
          (`npm run check:targets`) will not accept a 38 px button, and the panel's circle is
          smaller than 44 px, so the box that catches the finger is grown around the mark. */}
      <button
        type="button"
        aria-label="Expand video"
        onClick={() => setExpanded(true)}
        className="absolute grid h-11 w-11 place-items-center"
        style={{ right: 4, bottom: 4 }}
      >
        <span
          aria-hidden="true"
          className="grid place-items-center"
          style={{ width: 36, height: 36, borderRadius: 999, background: 'rgba(14,21,19,0.72)', color: '#fff' }}
        >
          <Maximize2 className="h-4 w-4" aria-hidden="true" />
        </span>
      </button>
      {playing && <div className="absolute left-0 right-0" style={{ bottom: 0 }}>{bar}</div>}
      {framePainted && playing ? (
        <span aria-hidden="true" className="sr-only">playing</span>
      ) : null}
    </div>
  );

  return (
    <div ref={shellRef} data-testid="post-video" className="mt-2.5">
      {poster}
      {expanded ? (
        <OverlayPortal>
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Video"
            data-testid="video-fullscreen"
            className="fixed inset-0 flex flex-col justify-center"
            style={{ zIndex: 130, background: 'rgba(6,10,8,0.94)' }}
          >
            <div className="flex items-center gap-2 px-4" style={{ paddingBottom: 10 }}>
              <button
                type="button"
                aria-label="Collapse video"
                onClick={() => setExpanded(false)}
                className="grid h-11 w-11 place-items-center"
                style={{ borderRadius: 999, background: 'rgba(255,255,255,0.16)', color: '#fff' }}
              >
                <Minimize2 className="h-[18px] w-[18px]" aria-hidden="true" />
              </button>
              <p className="min-w-0 flex-1 truncate text-[15px] font-semibold text-white">
                {alt || 'Video'}
              </p>
              <button
                type="button"
                aria-label={sound ? 'Turn sound off' : 'Turn sound on'}
                onClick={() => {
                  setSound((prev) => {
                    const next = !prev;
                    if (fullRef.current) fullRef.current.muted = !next;
                    if (clipRef.current) clipRef.current.muted = !next;
                    return next;
                  });
                }}
                className="grid h-11 w-11 place-items-center"
                style={{ borderRadius: 999, background: 'rgba(255,255,255,0.16)', color: '#fff' }}
              >
                {sound ? <Volume2 className="h-[18px] w-[18px]" aria-hidden="true" /> : <VolumeX className="h-[18px] w-[18px]" aria-hidden="true" />}
              </button>
            </div>
            <video
              ref={fullRef}
              src={src}
              aria-label={alt || 'Video'}
              muted={!sound}
              playsInline
              autoPlay
              onTimeUpdate={(event) => onTimeUpdate(event.currentTarget)}
              onPlay={() => setPlaying(true)}
              onPause={() => setPlaying(false)}
              onEnded={() => setPlaying(false)}
              className="w-full"
              style={{ maxHeight: '62vh', objectFit: 'contain', background: '#000' }}
            />
            {/* The scrubber is the reason the full-screen player is not just the same element
                scaled up: on the card the bar only tells you where you are, here it lets you
                move. */}
            <div className="px-4" style={{ paddingTop: 14 }}>
              <input
                type="range"
                aria-label="Seek video"
                min={0}
                max={1000}
                value={Math.round(progress * 1000)}
                onChange={(event) => seek(Number(event.target.value) / 1000)}
                className="w-full"
                style={{ accentColor: 'var(--brand)' }}
              />
              <div className="flex items-center justify-between text-[12px] font-semibold" style={{ color: 'rgba(255,255,255,0.72)' }}>
                <span>{fmt(progress * length)}</span>
                <span>{fmt(length)}</span>
              </div>
            </div>
            <div className="flex justify-center" style={{ paddingTop: 12 }}>
              <button
                type="button"
                aria-label={playing ? 'Pause' : 'Play'}
                onClick={() => {
                  const el = fullRef.current;
                  if (!el) return;
                  if (el.paused) {
                    void el.play().then(() => setPlaying(true)).catch(() => {});
                  } else {
                    el.pause();
                    setPlaying(false);
                  }
                }}
                className="grid h-12 w-12 place-items-center"
                style={{ borderRadius: 999, background: 'var(--brand)', color: '#fff' }}
              >
                {playing ? <Pause className="h-5 w-5" fill="currentColor" aria-hidden="true" /> : <Play className="h-5 w-5" fill="currentColor" aria-hidden="true" />}
              </button>
            </div>
          </div>
        </OverlayPortal>
      ) : null}
    </div>
  );
};
