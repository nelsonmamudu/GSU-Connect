import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Clapperboard, Plus, X } from 'lucide-react';
import {
  campusMediaUrlForDisplay,
  createMoment,
  fetchMoments,
  uploadCampusMedia,
} from '../services/supabaseService';
import { formatShortTime, MOMENT_MAX_SECONDS, Moment } from '../types';

const MAX_VIDEO_BYTES = 60 * 1024 * 1024;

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
  const [moments, setMoments] = useState<Moment[]>([]);
  const sources = useMomentSources(moments);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [active, setActive] = useState<Moment | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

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
    <section className="glass-panel p-4 sm:p-5 space-y-3">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-sm font-bold text-ink inline-flex items-center gap-2">
            <Clapperboard className="w-4 h-4 text-brand" />
            Stories
          </h2>
          <p className="text-xs text-ink-muted">From campus, gone in 24 hours.</p>
        </div>
        <input
          ref={inputRef}
          type="file"
          accept="video/*"
          className="hidden"
          onChange={(e) => handlePick(e.target.files?.[0] || null)}
        />
        <button
          type="button"
          disabled={Boolean(uploading)}
          onClick={() => inputRef.current?.click()}
          className="min-h-[40px] px-3.5 rounded-xl bg-brand text-on-brand text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60 shrink-0"
        >
          <Plus className="w-4 h-4" />
          Add moment
        </button>
      </div>

      {uploading && (
        <div className="rounded-xl bg-brand-subtle px-3 py-2 text-xs text-brand">{uploading}</div>
      )}
      {error && (
        <div className="rounded-xl bg-danger-bg border border-danger-line px-3 py-2 text-xs text-danger flex items-center justify-between gap-2">
          <span>{error}</span>
          <button type="button" onClick={() => setError(null)} aria-label="Dismiss">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {loading ? (
        <div className="flex gap-3" aria-hidden="true">
          {[0, 1, 2].map((n) => (
            <div key={n} className="w-24 shrink-0 space-y-2">
              <div className="h-36 w-24 animate-pulse rounded-2xl bg-sunken" />
              <div className="h-2.5 w-12 animate-pulse rounded-full bg-sunken" />
            </div>
          ))}
        </div>
      ) : moments.length === 0 ? (
        <p className="text-xs text-ink-muted">No moments right now. Be the first to post one.</p>
      ) : (
        <div className="flex gap-3 overflow-x-auto pb-1">
          {moments.map((moment) => (
            <button
              key={moment.id}
              type="button"
              onClick={() => setActive(moment)}
              className="group w-24 shrink-0 text-left"
            >
              <span className="relative block h-36 w-24 overflow-hidden rounded-2xl ring-2 ring-brand/60 ring-offset-2 ring-offset-surface bg-slate-900 shadow-[0_14px_30px_-18px_rgba(6,61,43,0.8)] transition-transform duration-300 ease-out-quint group-hover:-translate-y-1 group-active:scale-95">
                <video
                  src={sources[moment.id] ? `${sources[moment.id]}#t=0.2` : undefined}
                  muted
                  playsInline
                  preload="metadata"
                  className="h-full w-full object-cover opacity-90 group-hover:opacity-100"
                />
                <span className="absolute bottom-1 left-1 rounded-md bg-slate-900/70 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                  {moment.durationSeconds}s
                </span>
                {moment.authorId === currentUserId && (
                  <span className="absolute top-1 left-1 rounded-md bg-brand px-1.5 py-0.5 text-[9px] font-bold text-on-brand">
                    You
                  </span>
                )}
              </span>
              <span className="mt-1 block truncate text-[12px] font-semibold text-ink">
                {moment.authorName.split(' ')[0]}
              </span>
            </button>
          ))}
        </div>
      )}

      {active && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Moment"
          onClick={() => setActive(null)}
          className="scrim fixed inset-0 z-50 flex items-center justify-center p-4"
        >
                      <div onClick={(e) => e.stopPropagation()} className="page-enter relative w-full max-w-sm">
            <button
              type="button"
              onClick={() => setActive(null)}
              aria-label="Close moment"
              className="absolute -top-10 right-0 text-white/80 hover:text-white"
            >
              <X className="w-6 h-6" />
            </button>
            <video
              src={sources[active.id] || undefined}
              controls
              autoPlay
              playsInline
              className="w-full max-h-[80vh] rounded-2xl bg-black"
            />
            <p className="mt-2 text-xs text-white/80">
              {active.authorName} · {formatShortTime(active.createdAt)} · disappears 24h after posting
            </p>
          </div>
        </div>
      )}
    </section>
  );
};
