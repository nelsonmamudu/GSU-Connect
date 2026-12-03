import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Heart, Plus, Volume2, VolumeX, X } from 'lucide-react';
import {
  campusMediaUrlForDisplay,
  createMoment,
  fetchMoments,
  uploadCampusMedia,
} from '../services/supabaseService';
import { useLiteMode } from '../lib/liteMode';
import { formatShortTime, MOMENT_MAX_SECONDS, Moment } from '../types';

const MAX_VIDEO_BYTES = 60 * 1024 * 1024;
const SEEN_KEY = 'gsu_moments_seen';
const LIKED_KEY = 'gsu_moments_liked';

/**
 * Playable URLs for the current moments.
 *
 * `moment.mediaUrl` holds a public URL when storage hardening is off and an
 * object path when it is on; this maps each one to something a <video> tag can
 * load, and caches the result so the list is not re-signed on every render.
 */
function useMomentSources(moments: Moment[]): Record<string, string> {
  const [sources, setSources] = useState<Record<string, string>>({});
  useEffect(() => {
    let cancelled = false;
    const missing = moments.filter((m) => !(m.id in sources));
    if (missing.length === 0) return;
    void Promise.all(
      missing.map(async (m) => [m.id, await campusMediaUrlForDisplay(m.mediaUrl)] as const)
    ).then((entries) => {
      if (cancelled) return;
      setSources((prev) => {
        const next = { ...prev };
        for (const [id, url] of entries) next[id] = url;
        return next;
      });
    });
    return () => {
      cancelled = true;
    };
  }, [moments, sources]);
  return sources;
}

function readIdSet(key: string): Set<string> {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(parsed) ? parsed.filter((id) => typeof id === 'string') : []);
  } catch {
    return new Set();
  }
}

function writeIdSet(key: string, value: Set<string>) {
  try {
    localStorage.setItem(key, JSON.stringify(Array.from(value)));
  } catch {
    // Seen/reaction flags are cosmetic; losing them only replays a story.
  }
}

function readVideoDuration(file: File): Promise<number> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.muted = true;
    video.src = url;
    const cleanup = () => {
      URL.revokeObjectURL(url);
      video.removeAttribute('src');
    };
    video.onloadedmetadata = () => {
      const duration = Number.isFinite(video.duration) ? video.duration : 0;
      cleanup();
      resolve(duration);
    };
    video.onerror = () => {
      cleanup();
      reject(new Error('That video could not be read. Try another file.'));
    };
  });
}

/**
 * Re-encodes a short clip at a reasonable size so uploads are quick and
 * playback is smooth. Falls back to the original file when the browser cannot
 * record a canvas stream.
 */
async function compressVideo(file: File, durationSeconds: number): Promise<File> {
  if (typeof MediaRecorder === 'undefined') return file;
  const supportsCapture = 'captureStream' in HTMLCanvasElement.prototype;
  if (!supportsCapture) return file;

  const url = URL.createObjectURL(file);
  const video = document.createElement('video');
  video.src = url;
  video.muted = true;
  video.playsInline = true;
  video.preload = 'auto';

  try {
    await new Promise<void>((resolve, reject) => {
      video.onloadeddata = () => resolve();
      video.onerror = () => reject(new Error('Could not open that video.'));
    });

    const maxSide = 720;
    const scale = Math.min(1, maxSide / Math.max(video.videoWidth || 720, video.videoHeight || 1280));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(2, Math.round((video.videoWidth || 720) * scale));
    canvas.height = Math.max(2, Math.round((video.videoHeight || 1280) * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;

    const stream = canvas.captureStream(24);
    const mime = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'].find((type) =>
      MediaRecorder.isTypeSupported(type)
    );
    if (!mime) return file;

    const recorder = new MediaRecorder(stream, {
      mimeType: mime,
      videoBitsPerSecond: 1_100_000,
    });
    const chunks: Blob[] = [];
    recorder.ondataavailable = (event) => {
      if (event.data.size) chunks.push(event.data);
    };
    const stopped = new Promise<void>((resolve) => {
      recorder.onstop = () => resolve();
    });

    recorder.start(400);
    await video.play().catch(() => undefined);

    const draw = () => {
      if (video.paused || video.ended) return;
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      requestAnimationFrame(draw);
    };
    draw();

    const limitMs = Math.min(durationSeconds || 60, MOMENT_MAX_SECONDS) * 1000;
    const startedAt = performance.now();
    await new Promise<void>((resolve) => {
      const tick = () => {
        if (video.ended || performance.now() - startedAt >= limitMs) {
          resolve();
          return;
        }
        setTimeout(tick, 200);
      };
      tick();
    });

    recorder.stop();
    await stopped;
    const blob = new Blob(chunks, { type: 'video/webm' });
    if (!blob.size) return file;
    // Only keep the compressed copy when it is actually smaller.
    if (blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.[^.]+$/, '') + '.webm', { type: 'video/webm' });
  } catch {
    return file;
  } finally {
    URL.revokeObjectURL(url);
    video.removeAttribute('src');
  }
}

export const MomentsStrip: React.FC<{ currentUserId: string }> = ({ currentUserId }) => {
  const { lite } = useLiteMode();
  const [moments, setMoments] = useState<Moment[]>([]);
  const sources = useMomentSources(moments);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [progress, setProgress] = useState(0);
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(true);
  const [seen, setSeen] = useState<Set<string>>(() => readIdSet(SEEN_KEY));
  const [liked, setLiked] = useState<Set<string>>(() => readIdSet(LIKED_KEY));
  const inputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const frameRef = useRef<number | null>(null);

  const load = useCallback(async () => {
    try {
      const rows = await fetchMoments();
      setMoments(rows);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load moments.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') load();
    }, 120_000);
    return () => window.clearInterval(timer);
  }, [load]);

  const active = activeIndex === null ? null : moments[activeIndex] || null;

  // Mark seen and drive the progress bars from the element's own clock, so a
  // paused or buffering clip never races ahead of its bar.
  useEffect(() => {
    if (!active) return;
    setSeen((previous) => {
      if (previous.has(active.id)) return previous;
      const next = new Set(previous).add(active.id);
      writeIdSet(SEEN_KEY, next);
      return next;
    });
    setProgress(0);
  }, [active]);

  useEffect(() => {
    if (!active) return;
    const step = () => {
      const video = videoRef.current;
      if (video && Number.isFinite(video.duration) && video.duration > 0) {
        setProgress(Math.min(1, video.currentTime / video.duration));
      }
      frameRef.current = requestAnimationFrame(step);
    };
    frameRef.current = requestAnimationFrame(step);
    return () => {
      if (frameRef.current) cancelAnimationFrame(frameRef.current);
    };
  }, [active]);

  const closeViewer = useCallback(() => {
    setActiveIndex(null);
    setPaused(false);
    setProgress(0);
  }, []);

  const advance = useCallback(
    (direction: 1 | -1) => {
      setActiveIndex((current) => {
        if (current === null) return null;
        const next = current + direction;
        if (next < 0) return 0;
        if (next >= moments.length) return null;
        return next;
      });
    },
    [moments.length]
  );

  useEffect(() => {
    if (activeIndex === null) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeViewer();
      if (event.key === 'ArrowRight') advance(1);
      if (event.key === 'ArrowLeft') advance(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeIndex, advance, closeViewer]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = muted;
  }, [muted, activeIndex]);

  const toggleLike = (id: string) => {
    setLiked((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      writeIdSet(LIKED_KEY, next);
      return next;
    });
  };

  const handlePick = async (file: File | null) => {
    if (!file) return;
    if (!file.type.startsWith('video/')) {
      setError('Moments are videos only.');
      return;
    }
    if (file.size > MAX_VIDEO_BYTES) {
      setError('That video is too large. Keep it under 60 MB.');
      return;
    }
    setError(null);
    setUploading('Checking your video...');
    try {
      const duration = await readVideoDuration(file);
      if (!duration || duration > MOMENT_MAX_SECONDS + 1) {
        throw new Error(`Moments can be at most ${MOMENT_MAX_SECONDS} seconds.`);
      }
      setUploading('Compressing...');
      const compressed = await compressVideo(file, duration);
      setUploading('Uploading...');
      const mediaUrl = await uploadCampusMedia(compressed, 'video', currentUserId);
      await createMoment({
        mediaUrl,
        durationSeconds: Math.min(Math.round(duration), MOMENT_MAX_SECONDS),
      });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add your moment.');
    } finally {
      setUploading(null);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <section className="space-y-2.5">
      <div className="gx-section-head">
        <h2 className="inline-flex items-center gap-1.5">
          Moments · 24h
          {moments.length > 0 && (
            <span className="gx-section-count">{moments.length}</span>
          )}
        </h2>
        <input
          ref={inputRef}
          type="file"
          accept="video/*"
          className="hidden"
          onChange={(e) => handlePick(e.target.files?.[0] || null)}
        />
      </div>

      {uploading && (
        <div className="flex items-center gap-2 rounded-xl border border-success-line bg-brand-subtle px-3 py-2 text-[12px] font-semibold text-brand">
          <span className="h-3 w-3 shrink-0 animate-spin rounded-full border-2 border-brand/30 border-t-brand" aria-hidden="true" />
          <span className="min-w-0 truncate">{uploading}</span>
        </div>
      )}
      {error && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-danger-line bg-danger-bg px-3 py-2 text-[12px] text-danger">
          <span>{error}</span>
          <button type="button" onClick={() => setError(null)} aria-label="Dismiss">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {loading ? (
        <div className="gx-story-rail" aria-hidden="true">
          {[0, 1, 2, 3].map((n) => (
            <div key={n} className="w-[72px] shrink-0 space-y-2">
              <div className="h-[72px] w-[72px] animate-pulse rounded-full bg-sunken" />
              <div className="mx-auto h-2 w-10 animate-pulse rounded-full bg-sunken" />
            </div>
          ))}
        </div>
      ) : (
        <div className="gx-story-rail">
          {/* The create ring is always first, so adding never moves as stories arrive. */}
          <button
            type="button"
            disabled={Boolean(uploading)}
            onClick={() => inputRef.current?.click()}
            className="group w-[72px] shrink-0 text-center disabled:opacity-60"
            style={{ scrollSnapAlign: 'start' }}
          >
            <span className="relative block h-[72px] w-[72px] rounded-full border-2 border-dashed border-line-strong bg-surface p-[3px] transition-colors group-hover:border-brand group-active:scale-95">
              <span className="grid h-full w-full place-items-center rounded-full bg-brand-subtle text-brand transition-colors group-hover:bg-brand group-hover:text-on-brand">
                <Plus className="h-6 w-6" strokeWidth={2.5} aria-hidden="true" />
              </span>
            </span>
            <span className="mt-1.5 block text-[11px] font-bold leading-tight text-brand">
              Add
            </span>
          </button>

          {moments.map((moment, index) => {
            const isSeen = seen.has(moment.id);
            return (
              <button
                key={moment.id}
                type="button"
                onClick={() => setActiveIndex(index)}
                className="group w-[72px] shrink-0 text-center"
                style={{ scrollSnapAlign: 'start' }}
              >
                <span
                  className={`relative block h-[72px] w-[72px] rounded-full p-[2.5px] transition-transform group-active:scale-95 ${
                    isSeen ? 'gx-story-ring-seen' : 'gx-story-ring'
                  }`}
                >
                  <span className="relative block h-full w-full overflow-hidden rounded-full bg-sunken ring-[3px] ring-[var(--color-surface)]">
                    <video
                      src={sources[moment.id] ? `${sources[moment.id]}#t=0.2` : undefined}
                      muted
                      playsInline
                      preload={lite ? 'none' : 'metadata'}
                      className={`h-full w-full object-cover ${isSeen ? 'opacity-60' : 'opacity-100'}`}
                    />
                  </span>
                  {moment.authorId === currentUserId && (
                    <span className="absolute -bottom-0.5 -right-0.5 grid h-5 w-5 place-items-center rounded-full border border-surface bg-brand text-[9px] font-bold leading-none text-on-brand">
                      You
                    </span>
                  )}
                </span>
                <span
                  className={`mt-1.5 block truncate text-[11px] leading-tight ${
                    isSeen ? 'font-semibold text-ink-muted' : 'font-bold text-ink'
                  }`}
                >
                  {moment.authorName.split(' ')[0]}
                </span>
              </button>
            );
          })}

          {moments.length === 0 && (
            <div className="flex w-[13.5rem] shrink-0 flex-col justify-center rounded-2xl border border-dashed border-line bg-sunken/50 px-3 py-2 md:w-[18rem]">
              <p className="text-[12px] font-semibold text-ink-soft">Nothing here yet</p>
              <p className="text-[11px] leading-snug text-ink-muted">
                Post a 24-hour moment and it shows up first.
              </p>
            </div>
          )}
        </div>
      )}

      {active && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Moment from ${active.authorName}`}
          className="fixed inset-0 z-50 flex flex-col bg-black"
        >
          {/* Progress bars: one segment per moment in the rail. */}
          <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex gap-1 px-3 pt-safe-3">
            {moments.map((moment, index) => {
              const fill =
                activeIndex !== null && index < activeIndex
                  ? 1
                  : index === activeIndex
                    ? progress
                    : 0;
              return (
                <span
                  key={moment.id}
                  className="h-[2.5px] flex-1 overflow-hidden rounded-full bg-white/30"
                >
                  <span
                    className="block h-full rounded-full bg-white"
                    style={{ width: `${fill * 100}%` }}
                  />
                </span>
              );
            })}
          </div>

          <div className="absolute inset-x-0 top-0 z-20 flex items-center justify-between gap-2 px-3 pt-[calc(env(safe-area-inset-top,0px)+16px)]">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-white/15 text-[12px] font-bold text-white">
                {active.authorName.trim().charAt(0).toUpperCase()}
              </span>
              <div className="min-w-0">
                <p className="truncate text-[13px] font-bold text-white">{active.authorName}</p>
                <p className="text-[12px] text-white/70">{formatShortTime(active.createdAt)}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={closeViewer}
              aria-label="Close moment"
              className="grid h-9 w-9 place-items-center rounded-full bg-white/15 text-white"
            >
              <X className="h-4.5 w-4.5" />
            </button>
          </div>

          <video
            ref={videoRef}
            src={sources[active.id] || undefined}
            autoPlay
            playsInline
            muted={muted}
            onEnded={() => advance(1)}
            onClick={(event) => {
              const rect = event.currentTarget.getBoundingClientRect();
              const tappedLeft = event.clientX - rect.left < rect.width * 0.3;
              advance(tappedLeft ? -1 : 1);
            }}
            onPointerDown={() => {
              setPaused(true);
              videoRef.current?.pause();
            }}
            onPointerUp={() => {
              setPaused(false);
              void videoRef.current?.play().catch(() => undefined);
            }}
            onPointerCancel={() => {
              setPaused(false);
              void videoRef.current?.play().catch(() => undefined);
            }}
            className="h-full w-full bg-black object-contain"
          />

          {/* Tap zones, kept invisible so the video stays full-bleed. */}
          <div className="pointer-events-none absolute inset-y-24 left-0 flex w-[30%] items-center justify-start pl-2">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-black/30 text-white/80">
              <ChevronLeft className="h-5 w-5" />
            </span>
          </div>
          <div className="pointer-events-none absolute inset-y-24 right-0 flex w-[30%] items-center justify-end pr-2">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-black/30 text-white/80">
              <ChevronRight className="h-5 w-5" />
            </span>
          </div>

          {paused && (
            <div className="pointer-events-none absolute inset-0 grid place-items-center">
              <span className="rounded-full bg-black/40 px-4 py-1.5 text-[12px] font-bold uppercase tracking-widest text-white">
                Paused
              </span>
            </div>
          )}

          {/* Glass action bar */}
          <div className="absolute inset-x-3 bottom-[calc(env(safe-area-inset-bottom,0px)+14px)] z-20">
            <div className="gx-capsule flex items-center justify-between gap-2 px-2 py-1.5">
              <p className="min-w-0 flex-1 truncate px-2 text-[12px] text-white/80">
                Tap to advance · hold to pause
              </p>
              <button
                type="button"
                onClick={() => setMuted((value) => !value)}
                aria-label={muted ? 'Turn sound on' : 'Turn sound off'}
                className="grid h-10 w-10 place-items-center rounded-full bg-white/15 text-white"
              >
                {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              </button>
              <button
                type="button"
                onClick={() => toggleLike(active.id)}
                aria-pressed={liked.has(active.id)}
                aria-label="Appreciate this moment"
                className={`grid h-10 w-10 place-items-center rounded-full ${
                  liked.has(active.id) ? 'bg-[#ff4d6d] text-white' : 'bg-white/15 text-white'
                }`}
              >
                <Heart className={`h-4 w-4 ${liked.has(active.id) ? 'fill-current' : ''}`} />
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
