import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, ChevronLeft, ChevronRight, Heart, Loader2, Play, Plus, Send, Volume2, VolumeX, X } from 'lucide-react';
import {
  campusMediaUrlForDisplay,
  createMoment,
  fetchMoments,
  fetchProfileById,
  openOrCreateDmChat,
  sendMessage,
  uploadCampusMedia,
} from '../services/supabaseService';
import { useAndroidBack } from '../lib/backButton';
import { useBodyScrollLock } from '../lib/scrollLock';
import { topModal, useDialogFocus } from '../lib/dialogFocus';
import { useLiteMode } from '../lib/liteMode';
import { haptic } from '../lib/haptics';
import { AppUser, formatShortTime, MOMENT_MAX_SECONDS, Moment } from '../types';
import { UserAvatar } from './UserAvatar';
import { usePrefersReducedMotion } from './ui/Glass';
import { OverlayPortal } from './ui/OverlayPortal';
import { shortName } from '../lib/personName';
import { requestErrorText } from '../lib/requestError';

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
      missing.map(async (m) => {
        try { return [m.id, await campusMediaUrlForDisplay(m.mediaUrl)] as const; }
        catch { return [m.id, ''] as const; }
      })
    ).then((entries) => {
      if (cancelled) return;
      setSources((prev) => {
        const next = { ...prev };
        for (const [id, url] of entries) next[id] = url;
        return next;
      });
    }).catch(() => { /* The viewer exposes an unavailable-media state. */ });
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
    const timer = window.setTimeout(() => { cleanup(); reject(new Error('That video took too long to open. Try another clip.')); }, 15000);
    video.src = url;
    const cleanup = () => {
      window.clearTimeout(timer);
      URL.revokeObjectURL(url);
      video.removeAttribute('src');
    };
    video.onloadedmetadata = () => {
      // MediaRecorder WebM carries no duration in its header until the browser
      // seeks it, so a perfectly good clip reports Infinity here. Callers treat
      // 0 as 'unknown length' and fall back to what they know.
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
  // Clips already under 12 MB upload directly: real-time canvas re-encoding on a
  // phone costs up to 60s and WebView often blocks gesture-less video.play().
  if (file.size <= 12 * 1024 * 1024) return file;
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
    await Promise.race([
      new Promise<void>((resolve, reject) => {
        video.onloadeddata = () => resolve();
        video.onerror = () => reject(new Error('Could not open that video.'));
      }),
      new Promise<void>((_, reject) =>
        window.setTimeout(() => reject(new Error('Video decode timed out')), 5000)
      ),
    ]);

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
    // Autoplay blocked by WebView without a fresh gesture: upload the original
    // clip rather than recording a frozen canvas until "Compressing…" hangs.
    if (video.paused) {
      try {
        recorder.stop();
      } catch {
        // Already inactive.
      }
      return file;
    }

    const draw = () => {
      if (video.paused || video.ended) return;
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      requestAnimationFrame(draw);
    };
    draw();

    const limitMs = Math.min(durationSeconds || 60, MOMENT_MAX_SECONDS) * 1000;
    const startedAt = performance.now();
    let lastAdvanceAt = startedAt;
    let lastTime = -1;
    let stalled = false;
    await new Promise<void>((resolve) => {
      const tick = () => {
        const now = performance.now();
        if (video.currentTime !== lastTime) {
          lastTime = video.currentTime;
          lastAdvanceAt = now;
        }
        // If playback stalls for >2.5s (codec/decoder stall in WebView), bail out
        // to the original file instead of trapping the user on "Compressing…".
        if (now - lastAdvanceAt > 2500) {
          stalled = true;
          resolve();
          return;
        }
        if (video.ended || now - startedAt >= limitMs) {
          resolve();
          return;
        }
        setTimeout(tick, 200);
      };
      tick();
    });
    if (stalled) {
      try {
        recorder.stop();
      } catch {
        // Ignore.
      }
      return file;
    }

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

interface MomentsStripProps {
  currentUserId: string;
  addNonce?: number;
  /** Optional signed-in user so the create ring shows their real avatar (§07). */
  currentUser?: AppUser;
  /** Pulse already introduces Moments visually; hides the redundant caption. */
  hideHeader?: boolean;
}
const MomentsStripBody: React.FC<MomentsStripProps> = ({ currentUserId, addNonce = 0, currentUser, hideHeader = false }) => {
  const live = useRef(true);
  const uploadLock = useRef(false);
  const replyLock = useRef(false);
  const cameraVersion = useRef(0);
  const activeIdRef = useRef<string | null>(null);
  const viewerRef = useRef<HTMLDivElement>(null);
  const cameraRef = useRef<HTMLDivElement>(null);
  useEffect(() => { live.current = true; return () => { live.current = false; cameraVersion.current += 1; }; }, []);
  const { lite } = useLiteMode();
  const [moments, setMoments] = useState<Moment[]>([]);
  const sources = useMomentSources(moments);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState<string | null>(null);
  /**
   * Prototype Camera → Moment: record in the app rather than posting from the
   * gallery. The sheet captures up to 60s with MediaRecorder (the same API the
   * voice notes use), then hands the clip to handlePick so validation, size
   * limits and upload stay in one place. Browsers without getUserMedia keep the
   * old file-picker door, so nothing regresses where capture is unavailable.
   */
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraPreview, setCameraPreview] = useState<{ file: File; url: string } | null>(null);
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const cameraVideoRef = useRef<HTMLVideoElement | null>(null);
  const cameraStreamRef = useRef<MediaStream | null>(null);
  const cameraRecorderRef = useRef<MediaRecorder | null>(null);
  const cameraChunksRef = useRef<Blob[]>([]);
  const cameraTimerRef = useRef<number | null>(null);
  const cameraStopRef = useRef<(() => void) | null>(null);
  const startedAtRef = useRef(0);
  const [error, setError] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [closingMoment, setClosingMoment] = useState<Moment | null>(null);
  const [viewerShown, setViewerShown] = useState(false);
  const [viewerClosing, setViewerClosing] = useState(false);
  const closeViewerTimerRef = useRef<number | null>(null);
  const [progress, setProgress] = useState(0);
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(true);
  const [seen, setSeen] = useState<Set<string>>(() => readIdSet(`${SEEN_KEY}_${currentUserId}`));
  const [liked, setLiked] = useState<Set<string>>(() => readIdSet(`${LIKED_KEY}_${currentUserId}`));
  const reduceMotion = usePrefersReducedMotion();
  const [authorProfiles, setAuthorProfiles] = useState<Record<string, AppUser | null>>({});
  const [reply, setReply] = useState('');
  const [replyFocused, setReplyFocused] = useState(false);
  const [replyState, setReplyState] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [viewerNotice, setViewerNotice] = useState<string | null>(null);
  const [heartBurst, setHeartBurst] = useState<{ id: number; x: number; y: number } | null>(null);
  const [dragY, setDragY] = useState(0);
  const lastTapRef = useRef<{ time: number; x: number; y: number } | null>(null);
  const tapTimerRef = useRef<number | null>(null);
  const pointerStartRef = useRef<{ x: number; y: number; t: number; swiped: boolean } | null>(null);
  const burstTimerRef = useRef<number | null>(null);
  const noticeTimerRef = useRef<number | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const frameRef = useRef<number | null>(null);
  const lastAddNonceRef = useRef(0);

  // Create → Moment opens the real picker on the live Moments rail.
  useEffect(() => {
    if (addNonce === lastAddNonceRef.current) return;
    lastAddNonceRef.current = addNonce;
    if (addNonce > 0) inputRef.current?.click();
  }, [addNonce]);

  /* DEC-06: the student's own live Moment, when they have one, is what the head ring
     opens. fetchMoments() is newest-first, so the first hit is the one they posted last. */
  const ownIndex = moments.findIndex((m) => m.authorId === currentUserId);
  const ownMoment = ownIndex >= 0 ? moments[ownIndex] : null;
  /** The gallery door: what the whole ring used to be, now the + badge's job. */
  const openMomentPicker = () => {
    haptic('light');
    inputRef.current?.click();
  };
  /** Prototype Camera → Moment: the viewfinder takes the tap wherever the browser can
   *  record; the file input behind it stays the fallback where it cannot. */
  const openViewfinderFirst = (event: React.MouseEvent<HTMLElement>) => {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') return;
    event.preventDefault();
    event.stopPropagation();
    haptic('medium');
    void openCamera();
  };

  const load = useCallback(async () => {
    try {
      const rows = await fetchMoments();
      if (!live.current) return;
      setError(null);
      setMoments(rows);
    } catch (err) {
      if (live.current) setError(requestErrorText(err, 'Could not load moments.'));
    } finally {
      if (live.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') load();
    }, 120_000);
    return () => window.clearInterval(timer);
  }, [load]);

  const active = activeIndex === null ? closingMoment : moments[activeIndex] || null;
  activeIdRef.current = active?.id ?? null;
  useDialogFocus(Boolean(active), viewerRef);
  useDialogFocus(cameraOpen, cameraRef);
  useBodyScrollLock(Boolean(active) || cameraOpen);

  useEffect(() => {
    if (!active || viewerClosing) return;
    const frame = requestAnimationFrame(() => setViewerShown(true));
    return () => cancelAnimationFrame(frame);
  }, [active?.id, viewerClosing]);
  useEffect(() => () => {
    if (closeViewerTimerRef.current !== null) window.clearTimeout(closeViewerTimerRef.current);
  }, []);

  // Mark seen and drive the progress bars from the element's own clock, so a
  // paused or buffering clip never races ahead of its bar.
  useEffect(() => {
    if (!active) return;
    setSeen((previous) => {
      if (previous.has(active.id)) return previous;
      const next = new Set(previous).add(active.id);
      writeIdSet(`${SEEN_KEY}_${currentUserId}`, next);
      return next;
    });
    setProgress(0);
    setReply('');
    setReplyFocused(false);
    setReplyState('idle');
    setViewerNotice(null);
    setHeartBurst(null);
    setDragY(0);
    lastTapRef.current = null;
    const authorId = active.authorId;
    if (authorId && authorId !== currentUserId && !(authorId in authorProfiles)) {
      let cancelled = false;
      void fetchProfileById(authorId)
        .then((profile) => {
          if (!cancelled) setAuthorProfiles((prev) => ({ ...prev, [authorId]: profile }));
        })
        .catch(() => {
          if (!cancelled) setAuthorProfiles((prev) => ({ ...prev, [authorId]: null }));
        });
      return () => {
        cancelled = true;
      };
    }
  }, [active?.id, currentUserId]);

  useEffect(() => {
    if (!active || viewerClosing) return;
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
  }, [active, viewerClosing]);

  const closeViewer = useCallback(() => {
    if (!active) return;
    if (closeViewerTimerRef.current !== null) window.clearTimeout(closeViewerTimerRef.current);
    setClosingMoment(active);
    setViewerClosing(true);
    setActiveIndex(null);
    setPaused(true);
    setProgress(0);
    setDragY(0);
    closeViewerTimerRef.current = window.setTimeout(() => {
      closeViewerTimerRef.current = null;
      setClosingMoment(null);
      setViewerClosing(false);
      setViewerShown(false);
      setPaused(false);
    }, reduceMotion ? 0 : 430);
  }, [active, reduceMotion]);

  const advance = useCallback(
    (direction: 1 | -1) => {
      if (activeIndex === null) return;
      const next = activeIndex + direction;
      if (next < 0) {
        setActiveIndex(0);
        return;
      }
      if (next >= moments.length) {
        closeViewer();
        return;
      }
      setActiveIndex(next);
    },
    [activeIndex, moments.length, closeViewer]
  );

  useEffect(() => {
    if (activeIndex === null) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || topModal() !== viewerRef.current) return;
      if (event.key === 'Escape') { event.preventDefault(); closeViewer(); }
      if (event.target instanceof HTMLInputElement) return;
      if (event.key === 'ArrowRight') { event.preventDefault(); advance(1); }
      if (event.key === 'ArrowLeft') { event.preventDefault(); advance(-1); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeIndex, advance, closeViewer]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = muted;
  }, [muted, activeIndex]);

  // Blueprint §15: in Lite Mode a story never autoplays video on open; the
  // student explicitly taps Play for each clip they want to spend data on.
  const [litePlayedId, setLitePlayedId] = useState<string | null>(null);
  const waitingForLitePlay = Boolean(lite && active && litePlayedId !== active.id);
  const effectivePaused = paused || waitingForLitePlay;

  useEffect(() => {
    if (!active) return;
    const video = videoRef.current;
    if (!video) return;
    if (replyFocused || effectivePaused) {
      video.pause();
    } else {
      void video.play().catch(() => undefined);
    }
  }, [replyFocused, effectivePaused, active]);

  useEffect(
    () => () => {
      if (tapTimerRef.current) window.clearTimeout(tapTimerRef.current);
      if (burstTimerRef.current) window.clearTimeout(burstTimerRef.current);
      if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
    },
    []
  );

  const showViewerNotice = useCallback((text: string) => {
    setViewerNotice(text);
    if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = window.setTimeout(() => setViewerNotice(null), 2400);
  }, []);

  const triggerHeart = useCallback(
    (x: number, y: number) => {
      if (!active) return;
      if (!liked.has(active.id)) {
        setLiked((previous) => {
          const next = new Set(previous);
          next.add(active.id);
          writeIdSet(`${LIKED_KEY}_${currentUserId}`, next);
          return next;
        });
      }
      haptic('success');
      if (!reduceMotion) {
        setHeartBurst({ id: Date.now(), x, y });
        if (burstTimerRef.current) window.clearTimeout(burstTimerRef.current);
        burstTimerRef.current = window.setTimeout(() => setHeartBurst(null), 760);
      }
    },
    [active, liked, reduceMotion]
  );

  const canReply = Boolean(active && currentUser && active.authorId !== currentUserId);

  const handleSendReply = async () => {
    if (!active || !currentUser || !canReply) return;
    const trimmed = reply.trim();
    if (!trimmed || replyLock.current) return;
    const activeId = active.id;
    replyLock.current = true;
    setReplyState('sending');
    try {
      const target =
        authorProfiles[active.authorId] ?? (await fetchProfileById(active.authorId));
      if (!live.current || activeIdRef.current !== activeId) return;
      if (!target) throw new Error('Could not find that student right now.');
      const chatId = await openOrCreateDmChat(currentUser, target);
      if (!live.current || activeIdRef.current !== activeId) return;
      await sendMessage(chatId, currentUser, trimmed);
      if (!live.current || activeIdRef.current !== activeId) return;
      haptic('success');
      setReply('');
      setReplyState('sent');
      showViewerNotice(`Sent to ${shortName(active.authorName)}`);
      window.setTimeout(() => setReplyState('idle'), 1600);
    } catch (err) {
      if (!live.current || activeIdRef.current !== activeId) return;
      haptic('warning');
      setReplyState('idle');
      showViewerNotice(requestErrorText(err, 'Reply could not be sent.'));
    } finally { replyLock.current = false; }
  };

  const handleStagePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (replyFocused) return;
    pointerStartRef.current = { x: event.clientX, y: event.clientY, t: Date.now(), swiped: false };
    setPaused(true);
    videoRef.current?.pause();
  };

  const handleStagePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const start = pointerStartRef.current;
    if (!start) return;
    const dy = event.clientY - start.y;
    const dx = event.clientX - start.x;
    if (dy > 12 && Math.abs(dy) > Math.abs(dx) * 1.2) {
      start.swiped = true;
      setDragY(Math.max(0, dy));
    }
  };

  const handleStagePointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    const start = pointerStartRef.current;
    pointerStartRef.current = null;
    setPaused(false);
    if (!replyFocused) void videoRef.current?.play().catch(() => undefined);
    if (!start) return;
    if (start.swiped) {
      setDragY(0);
      if (event.clientY - start.y > 110) {
        haptic('light');
        closeViewer();
      }
      return;
    }
    const rect = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const now = Date.now();
    const last = lastTapRef.current;
    if (last && now - last.time < 300 && Math.hypot(x - last.x, y - last.y) < 44) {
      if (tapTimerRef.current) window.clearTimeout(tapTimerRef.current);
      tapTimerRef.current = null;
      lastTapRef.current = null;
      triggerHeart(x, y);
      return;
    }
    lastTapRef.current = { time: now, x, y };
    if (tapTimerRef.current) window.clearTimeout(tapTimerRef.current);
    tapTimerRef.current = window.setTimeout(() => {
      advance(x < rect.width * 0.3 ? -1 : 1);
      tapTimerRef.current = null;
    }, 280);
  };

  const toggleLike = (id: string) => {
    setLiked((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      writeIdSet(`${LIKED_KEY}_${currentUserId}`, next);
      return next;
    });
  };

  const closeCamera = useCallback(() => {
    cameraVersion.current += 1;
    if (cameraTimerRef.current) {
      window.clearInterval(cameraTimerRef.current);
      cameraTimerRef.current = null;
    }
    cameraStopRef.current = null;
    const recorder = cameraRecorderRef.current;
    if (recorder) { recorder.onstop = null; recorder.ondataavailable = null; }
    if (recorder && recorder.state !== 'inactive') {
      try {
        recorder.stop();
      } catch {
        // Already stopped.
      }
    }
    cameraRecorderRef.current = null;
    cameraStreamRef.current?.getTracks().forEach((track) => track.stop());
    cameraStreamRef.current = null;
    setRecording(false);
    setElapsed(0);
    setCameraReady(false);
    setCameraError(null);
    setCameraPreview((previous) => {
      if (previous) URL.revokeObjectURL(previous.url);
      return null;
    });
    setCameraOpen(false);
  }, []);

  useAndroidBack(Boolean(active) || cameraOpen, () => { if (cameraOpen) closeCamera(); else closeViewer(); });
  useEffect(() => {
    if (!cameraOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented && topModal() === cameraRef.current) { event.preventDefault(); event.stopImmediatePropagation(); closeCamera(); }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [cameraOpen, closeCamera]);

  const openCamera = useCallback(async () => {
    // No capture support (or the student declined the camera): fall back to the
    // gallery picker instead of showing a viewfinder that cannot record.
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      inputRef.current?.click();
      return;
    }
    const version = ++cameraVersion.current;
    setCameraError(null);
    setCameraOpen(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 720 }, height: { ideal: 1280 } },
        audio: true,
      });
      if (!live.current || version !== cameraVersion.current) { stream.getTracks().forEach(track => track.stop()); return; }
      cameraStreamRef.current = stream;
      if (cameraVideoRef.current) {
        cameraVideoRef.current.srcObject = stream;
        await cameraVideoRef.current.play().catch(() => undefined);
      }
      if (live.current && version === cameraVersion.current) setCameraReady(true);
    } catch {
      if (live.current && version === cameraVersion.current) setCameraError('Camera unavailable. You can still choose a clip from your phone.');
      setCameraReady(false);
    }
  }, []);

  const startRecording = useCallback(() => {
    const stream = cameraStreamRef.current;
    if (!stream || cameraRecorderRef.current?.state === 'recording') return;
    const mime = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'].find(
      (type) => MediaRecorder.isTypeSupported?.(type)
    );
    if (!mime) {
      setCameraError('This browser cannot record video. Choose a clip instead.');
      return;
    }
    const recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 1_100_000 });
    cameraChunksRef.current = [];
    recorder.ondataavailable = (event) => {
      if (event.data.size) cameraChunksRef.current.push(event.data);
    };
    const version = cameraVersion.current;
    const finish = () => {
      if (!live.current || version !== cameraVersion.current) return;
      if (cameraTimerRef.current) {
        window.clearInterval(cameraTimerRef.current);
        cameraTimerRef.current = null;
      }
      setRecording(false);
      const blob = new Blob(cameraChunksRef.current, { type: mime });
      cameraChunksRef.current = [];
      cameraStreamRef.current?.getTracks().forEach((track) => track.stop());
      cameraStreamRef.current = null;
      setCameraReady(false);
      if (blob.size > 0) {
        recordedSecondsRef.current = Math.max(
          1,
          Math.min(MOMENT_MAX_SECONDS, Math.round((Date.now() - startedAtRef.current) / 1000))
        );
        const file = new File([blob], `moment-${Date.now()}.webm`, { type: mime });
        const url = URL.createObjectURL(blob);
        setCameraPreview({ file, url });
      } else {
        closeCamera();
      }
    };
    // Keeping the callback in a ref lets the UI's stop button reach it without
    // re-creating the recorder.
    cameraStopRef.current = finish;
    recorder.onstop = finish;
    recorder.start(400);
    cameraRecorderRef.current = recorder;
    setRecording(true);
    setElapsed(0);
    const startedAt = Date.now();
    startedAtRef.current = startedAt;
    cameraTimerRef.current = window.setInterval(() => {
      const seconds = Math.floor((Date.now() - startedAt) / 1000);
      setElapsed(seconds);
      // Prototype caps a Moment at 60s; stop on the boundary rather than
      // letting the clip run past what the feed will accept.
      if (seconds >= MOMENT_MAX_SECONDS) {
        const rec = cameraRecorderRef.current;
        if (rec && rec.state !== 'inactive') rec.stop();
      }
    }, 250);
  }, [closeCamera]);

  const stopRecording = useCallback(() => {
    const recorder = cameraRecorderRef.current;
    if (recorder && recorder.state !== 'inactive') recorder.stop();
  }, []);

  useEffect(() => () => {
    if (cameraPreview) URL.revokeObjectURL(cameraPreview.url);
  }, [cameraPreview]);

  // Release the camera if the strip unmounts mid-recording.
  useEffect(() => () => {
    if (cameraTimerRef.current) window.clearInterval(cameraTimerRef.current);
    const recorder = cameraRecorderRef.current;
    if (recorder) {
      recorder.onstop = null; recorder.ondataavailable = null;
      if (recorder.state !== 'inactive') { try { recorder.stop(); } catch { /* Already stopped. */ } }
    }
    cameraStreamRef.current?.getTracks().forEach((track) => track.stop());
  }, []);

  /** Set while a clip came from our own viewfinder, where we timed the recording. */
  const recordedSecondsRef = useRef<number | null>(null);

  const handlePick = async (file: File | null) => {
    if (!file || uploadLock.current) return;
    if (!file.type.startsWith('video/')) {
      setError('Moments are videos only.');
      return;
    }
    if (file.size > MAX_VIDEO_BYTES) {
      setError('That video is too large. Keep it under 60 MB.');
      return;
    }
    uploadLock.current = true;
    setError(null);
    setUploading('Checking your video...');
    try {
      // A clip from our own viewfinder is timed by the recorder, which is
      // authoritative when the file itself reports no duration.
      const recorded = recordedSecondsRef.current;
      recordedSecondsRef.current = null;
      const probed = await readVideoDuration(file);
      if (probed > MOMENT_MAX_SECONDS + 1) {
        throw new Error(`Moments can be at most ${MOMENT_MAX_SECONDS} seconds.`);
      }
      const duration = probed || recorded || 0;
      if (!duration) {
        throw new Error('That video could not be read. Try another clip.');
      }
      setUploading('Compressing...');
      const compressed = await compressVideo(file, duration);
      if (!live.current) return;
      setUploading('Uploading...');
      const mediaUrl = await uploadCampusMedia(compressed, 'video', currentUserId);
      if (!live.current) return;
      await createMoment({
        mediaUrl,
        durationSeconds: Math.min(Math.round(duration), MOMENT_MAX_SECONDS),
      });
      await load();
      haptic('medium');
    } catch (err) {
      if (live.current) setError(requestErrorText(err, 'Could not add your moment.'));
    } finally {
      uploadLock.current = false;
      if (live.current) setUploading(null);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <section className={hideHeader ? 'space-y-1' : 'space-y-2.5'}>
      {hideHeader ? (
        <input
          ref={inputRef}
          type="file"
          accept="video/*"
          className="hidden"
          onChange={(e) => handlePick(e.target.files?.[0] || null)}
        />
      ) : (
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
      )}

      {uploading && (
        <div className="flex items-center gap-2 rounded-xl border border-success-line bg-brand-subtle px-3 py-2 text-[12px] font-semibold text-brand">
          <span className="h-3 w-3 shrink-0 gx-spin rounded-full border-2 border-brand/30 border-t-brand" aria-hidden="true" />
          <span className="min-w-0 truncate">{uploading}</span>
        </div>
      )}
      {error && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-danger-line bg-danger-bg px-3 py-2 text-[12px] text-danger">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError(null)}
            aria-label="Dismiss moment error"
            className="-my-2 -mr-2 grid h-11 w-11 shrink-0 place-items-center rounded-full"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {loading ? (
        <div className="gx-story-rail" aria-hidden="true">
          {[0, 1, 2, 3, 4].map((n) => (
            <div key={n} className="w-[68px] shrink-0 space-y-2">
              <div className="h-[64px] w-[64px] gx-shimmer rounded-full bg-sunken" />
              <div className="mx-auto h-2 w-10 gx-shimmer rounded-full bg-sunken" />
            </div>
          ))}
        </div>
      ) : (
        <div className="gx-story-rail">
          {/* DEC-06 (Door Book): the first ring is your own Moment and it opens your
              own Moment. The create door moves onto the + badge, so a student with
              something live is not sent to the camera for their own face. With nothing
              live of your own the ring is still the create door — the viewfinder first,
              the gallery as the fallback. Either way this ring keeps the head of the
              rail, so adding never moves as stories arrive. */}
          <div
            className="relative flex min-h-[76px] w-[64px] shrink-0 flex-col items-center text-center"
            style={{ scrollSnapAlign: 'start' }}
          >
            <button
              type="button"
              disabled={Boolean(uploading)}
              onClick={() => {
                if (!ownMoment) {
                  openMomentPicker();
                  return;
                }
                haptic('light');
                setActiveIndex(ownIndex);
              }}
              onClickCapture={ownMoment ? undefined : openViewfinderFirst}
              aria-label={ownMoment ? 'Your moment' : 'Add a moment'}
              className="gx-press group flex min-h-[76px] w-full flex-col items-center text-center disabled:opacity-60"
            >
              {ownMoment ? (
                <span className="gx-story-ring relative mx-auto block h-[58px] w-[58px] rounded-full p-[2.5px] transition-transform group-active:scale-95">
                  <span className="relative block h-full w-full rounded-full bg-bg p-[2.5px]">
                    <UserAvatar
                      name={ownMoment.authorName || currentUser?.fullName || 'You'}
                      photoURL={ownMoment.authorPhotoURL ?? currentUser?.photoURL}
                      avatarId={ownMoment.authorAvatarId ?? currentUser?.avatarId}
                      size="xl"
                      roundedClass="rounded-full"
                      className="!h-full !w-full"
                    />
                  </span>
                </span>
              ) : (
                <span className="relative mx-auto block h-[50px] w-[50px]">
                  {currentUser ? (
                    <UserAvatar
                      name={currentUser.fullName}
                      photoURL={currentUser.photoURL}
                      avatarId={currentUser.avatarId}
                      size="chat"
                      roundedClass="rounded-full"
                      fallbackClassName="bg-brand-fill text-on-brand"
                    />
                  ) : (
                    <span className="grid h-[50px] w-[50px] place-items-center rounded-full border-2 border-dashed border-line-strong bg-brand-soft text-brand-ink">
                      <Plus className="h-6 w-6" strokeWidth={2.5} aria-hidden="true" />
                    </span>
                  )}
                  <span className="absolute bottom-0 right-0 grid h-[20px] w-[20px] place-items-center rounded-full bg-brand-fill text-on-brand ring-2 ring-bg">
                    <Plus className="h-3 w-3" strokeWidth={3.5} aria-hidden="true" />
                  </span>
                </span>
              )}
              {/* The label is wider than the 68 px ring, so it overflows its own
                  centre instead of reading “Your mom…”. */}
              <span className="mt-1 block whitespace-nowrap text-center text-[12px] font-medium leading-tight text-ink">
                Your moment
              </span>
            </button>
            {ownMoment && (
              <button
                type="button"
                disabled={Boolean(uploading)}
                onClick={openMomentPicker}
                onClickCapture={openViewfinderFirst}
                aria-label="Add a moment"
                /* The hit box is the 44 px the book asks for, but it is pushed to the
                   ring's bottom-right corner — over the gap between rings, not over the
                   face — so tapping your own Moment still opens your own Moment. */
                className="gx-press absolute z-10 h-11 w-11 rounded-full disabled:opacity-60"
                style={{ right: -6, top: 34 }}
              >
                <span className="absolute grid h-[20px] w-[20px] place-items-center rounded-full bg-brand-fill text-on-brand ring-2 ring-bg" style={{ left: 18, top: 4 }}>
                  <Plus className="h-3 w-3" strokeWidth={3.5} aria-hidden="true" />
                </span>
              </button>
            )}
          </div>

          {/*
             * Chapter rule (04-home.md): "unseen rings rotate their gradient at 6s linear; seen
             * rings are static grey". The pattern library caps that loop at three rings on screen
             * at once — "max 3 animated rings visible at once (others static) to protect scroll
             * performance" — so the loop is granted to the first three unseen rings in reading
             * order; every ring after them keeps the static gradient the design already draws.
             * Under either reduced-motion setting the rule resolves to `animation: none`, which is
             * the pack's own twin ("rings static: gradient fixed, no echo").
             */}
          {moments.map((moment, index) => {
            /* The own Moment is the head ring (DEC-06); it must not appear twice. */
            if (ownMoment && moment.id === ownMoment.id) return null;
            const isSeen = seen.has(moment.id);
            const spins = (() => {
              let count = 0;
              for (const m of moments) {
                if (m.id === ownMoment?.id || seen.has(m.id)) continue;
                if (m.id === moment.id) break;
                count += 1;
              }
              return count < 3;
            })();

            return (
              <button
                key={moment.id}
                type="button"
                onClick={() => setActiveIndex(index)}
                className="hm-m-chip group flex min-h-[76px] w-[64px] shrink-0 flex-col items-center text-center"
                style={{ scrollSnapAlign: 'start' }}
              >
                <span
                  /* Old shell motion removed: `gx-press` + `transition-transform group-active:scale-95`
                     — .95 is neither of the pack's two press numbers (surfaces .97, icon/chip .92) and
                     it rode the shell's own spring. The ring is a chip, so it presses at .92 on SP.tap,
                     and the gradient it carries is the only thing allowed to move. */
                  className={`relative block h-[58px] w-[58px] shrink-0 rounded-full p-[2.5px] ${
                    isSeen ? 'gx-story-ring-seen' : spins ? 'gx-story-ring hm-m-ring-spin' : 'gx-story-ring'
                  }`}
                >
                  <span className="relative block h-full w-full rounded-full bg-bg p-[2.5px]">
                    <UserAvatar name={moment.authorName} photoURL={moment.authorPhotoURL} avatarId={moment.authorAvatarId} size="xl" roundedClass="rounded-full" className={`!h-full !w-full ${isSeen ? 'opacity-60' : ''}`} />
                  </span>
                </span>
                <span
                  className={`mt-1.5 block w-full truncate text-[12px] font-medium leading-tight ${
                    isSeen ? 'text-ink-2' : 'text-ink'
                  }`}
                >
                  {moment.authorId === currentUserId ? 'You' : shortName(moment.authorName)}
                </span>
              </button>
            );
          })}

          {moments.length === 0 && !hideHeader && (
            <div className="flex w-[13.5rem] shrink-0 flex-col justify-center rounded-2xl border border-dashed border-line bg-sunken px-3 py-2 md:w-[18rem]">
              <p className="text-[12px] font-semibold text-ink-soft">Nothing here yet</p>
              <p className="text-[12px] leading-snug text-ink-2">
                Post a 24-hour moment and it shows up first.
              </p>
            </div>
          )}
        </div>
      )}

      {active && (
        <OverlayPortal>
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Moment from ${active.authorName}`}
          ref={viewerRef}
          tabIndex={-1}
          className="gx-cover-scrim fixed inset-0 z-[75] flex items-center justify-center bg-black md:bg-black/80 md:p-4"
          style={{ opacity: viewerClosing ? 0 : 1 }}
          onClick={(event) => {
            if (event.target === event.currentTarget) closeViewer();
          }}
        >
          <div
            className="gx-cover-panel relative flex h-full w-full flex-col overflow-hidden bg-black md:aspect-[9/16] md:h-auto md:max-h-full md:w-auto md:max-w-[430px] md:rounded-[28px] md:ring-1 md:ring-white/15"
            style={{
              transform: dragY > 0 && !reduceMotion
                ? `translateY(${dragY}px)`
                : viewerClosing
                  ? 'translateY(100%) scale(.9)'
                  : viewerShown ? 'none' : 'translateY(100%) scale(.92)',
              opacity: dragY > 0 ? Math.max(0.4, 1 - dragY / 520) : 1,
              borderRadius: viewerClosing || !viewerShown ? '48px' : undefined,
              transition: reduceMotion ? 'none' : dragY > 0
                ? 'none'
                : 'transform 430ms var(--out), border-radius 430ms var(--out)',
            }}
          >
            {/* Vignettes keep chrome legible on bright clips (Story spec). */}
            <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-44 bg-gradient-to-b from-black/65 to-transparent" />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-52 bg-gradient-to-t from-black/75 to-transparent" />

            {/* Progress bars: one segment per moment in the rail. */}
            <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex gap-1 px-3 pt-[calc(env(safe-area-inset-top,0px)+10px)] md:pt-3">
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
                    className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/30"
                  >
                    <span
                      className="block h-full rounded-full bg-white"
                      style={{ width: `${fill * 100}%` }}
                    />
                  </span>
                );
              })}
            </div>

            <div className="absolute inset-x-0 top-0 z-20 flex items-center justify-between gap-2 px-3 pt-[calc(env(safe-area-inset-top,0px)+24px)] md:pt-6">
              <div className="flex min-w-0 items-center gap-2.5">
                {(() => {
                  const author =
                    active.authorId === currentUserId ? currentUser : authorProfiles[active.authorId];
                  return (
                    <UserAvatar
                      name={active.authorName}
                      photoURL={author?.photoURL}
                      avatarId={author?.avatarId}
                      size="md"
                    />
                  );
                })()}
                <div className="min-w-0">
                  <p className="truncate text-[14px] font-semibold leading-tight text-white drop-shadow">
                    {active.authorName}
                  </p>
                  <p className="text-[12px] text-white/75">
                    {authorProfiles[active.authorId]?.department
                      ? `${authorProfiles[active.authorId]?.department} · `
                      : ''}
                    {formatShortTime(active.createdAt)}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setMuted((value) => !value)}
                  aria-label={muted ? 'Turn sound on' : 'Turn sound off'}
                  className="glass-dark gx-press grid h-11 w-11 place-items-center rounded-full text-white"
                >
                  {muted ? <VolumeX className="h-4.5 w-4.5" /> : <Volume2 className="h-4.5 w-4.5" />}
                </button>
                <button
                  type="button"
                  onClick={closeViewer}
                  aria-label="Close moment"
                  className="glass-dark gx-press grid h-11 w-11 place-items-center rounded-full text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Single tap L/R steps; hold pauses; double-tap appreciates; swipe down dismisses. */}
            <div
              className="absolute inset-0 touch-pan-x select-none"
              onPointerDown={handleStagePointerDown}
              onPointerMove={handleStagePointerMove}
              onPointerUp={handleStagePointerUp}
              onPointerCancel={() => {
                pointerStartRef.current = null;
                setDragY(0);
                setPaused(false);
                if (!replyFocused) void videoRef.current?.play().catch(() => undefined);
              }}
            >
              <video
                ref={videoRef}
                src={waitingForLitePlay ? undefined : sources[active.id] || undefined}
                preload={lite ? 'none' : 'auto'}
                autoPlay={!lite}
                playsInline
                muted={muted}
                onError={() => showViewerNotice('This clip could not be played. Try the next moment or reopen it.')}
                onEnded={() => advance(1)}
                className="pointer-events-none h-full w-full bg-black object-contain"
              />
            </div>

            {sources[active.id] === '' && (
              <p role="alert" className="absolute inset-x-6 top-1/2 text-center text-white">This clip is unavailable. Try the next moment or reopen it.</p>
            )}
            {waitingForLitePlay && (
              <div className="absolute inset-0 z-10 grid place-items-center bg-black/40 px-6">
                <button
                  type="button"
                  onPointerDown={(event) => event.stopPropagation()}
                  onClick={() => {
                    haptic('light');
                    setLitePlayedId(active.id);
                    setPaused(false);
                  }}
                  className="gx-press inline-flex min-h-[56px] items-center gap-2.5 rounded-full bg-white px-6 text-[15px] font-bold text-[#0e1513] shadow-overlay"
                >
                  <Play className="h-5 w-5 fill-current" aria-hidden="true" />
                  Play video
                </button>
                <p className="pointer-events-none absolute mt-24 text-[13px] font-semibold text-white/85">
                  Data saver is on · video loads on tap
                </p>
              </div>
            )}

            {heartBurst && (
              <span
                key={heartBurst.id}
                aria-hidden="true"
                className="gx-heart-pop pointer-events-none absolute z-20 text-[#ff5a47] drop-shadow-[0_4px_18px_rgba(0,0,0,0.45)]"
                style={{ left: heartBurst.x, top: heartBurst.y }}
              >
                <Heart className="h-24 w-24 fill-current" strokeWidth={1.5} />
              </span>
            )}

            {activeIndex !== null && activeIndex > 0 && (
              <div className="pointer-events-none absolute inset-y-28 left-2 z-10 hidden items-center md:flex">
                <span className="grid h-9 w-9 place-items-center rounded-full bg-black/30 text-white/80">
                  <ChevronLeft className="h-5 w-5" />
                </span>
              </div>
            )}
            {activeIndex !== null && activeIndex < moments.length - 1 && (
              <div className="pointer-events-none absolute inset-y-28 right-2 z-10 hidden items-center md:flex">
                <span className="grid h-9 w-9 place-items-center rounded-full bg-black/30 text-white/80">
                  <ChevronRight className="h-5 w-5" />
                </span>
              </div>
            )}

            {(effectivePaused || replyFocused) && !viewerNotice && !waitingForLitePlay && (
              <div className="pointer-events-none absolute inset-0 z-10 grid place-items-center">
                <span className="glass-dark inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[12px] font-semibold text-white">
                  {replyFocused ? 'Paused while replying' : 'Paused'}
                  <ChevronDown className="h-3.5 w-3.5 opacity-70" aria-hidden="true" />
                </span>
              </div>
            )}

            {viewerNotice && (
              <div
                role="status"
                className="gx-pill-in pointer-events-none absolute inset-x-6 bottom-[calc(env(safe-area-inset-bottom,0px)+88px)] z-30 flex justify-center"
              >
                <span className="glass-dark inline-flex max-w-full items-center gap-2 rounded-full px-4 py-2.5 text-[13px] font-semibold text-white shadow-float">
                  {replyState === 'sent' && <Check className="h-4 w-4 text-[#2fd48c]" />}
                  <span className="truncate">{viewerNotice}</span>
                </span>
              </div>
            )}

            {/* Reply + like bar (§07 Story spec). Own moments show stats/hint instead of self-DM. */}
            <div className="absolute inset-x-3 bottom-[calc(env(safe-area-inset-bottom,0px)+14px)] z-20">
              <div className="flex items-center gap-2">
                {canReply ? (
                  <form
                    className="glass-dark flex h-12 min-w-0 flex-1 items-center rounded-full pl-4 pr-1"
                    onSubmit={(event) => {
                      event.preventDefault();
                      void handleSendReply();
                    }}
                  >
                    <input
                      value={reply}
                      onChange={(event) => setReply(event.target.value)}
                      onFocus={() => setReplyFocused(true)}
                      onBlur={() => setReplyFocused(false)}
                      placeholder={`Reply to ${shortName(active.authorName)}…`}
                      aria-label={`Reply to ${active.authorName}`}
                      disabled={replyState === 'sending'}
                      maxLength={500}
                      className="h-full min-w-0 flex-1 bg-transparent text-[14px] text-white outline-none placeholder:text-white/60"
                    />
                    <button
                      type="submit"
                      disabled={!reply.trim() || replyState === 'sending'}
                      aria-label="Send reply"
                      className="gx-press grid h-11 w-11 shrink-0 place-items-center rounded-full bg-brand text-on-brand transition-opacity disabled:opacity-45"
                    >
                      {replyState === 'sending' ? (
                        <Loader2 className="h-4 w-4 gx-spin" />
                      ) : replyState === 'sent' ? (
                        <Check className="h-4 w-4" />
                      ) : (
                        <Send className="h-4 w-4" />
                      )}
                    </button>
                  </form>
                ) : (
                  <p className="glass-dark flex h-12 min-w-0 flex-1 items-center rounded-full px-4 text-[13px] text-white/85">
                    {active.authorId === currentUserId
                      ? 'Your moment · disappears after 24 hours'
                      : 'Double-tap to appreciate'}
                  </p>
                )}
                <button
                  type="button"
                  onClick={(event) => {
                    const rect = event.currentTarget.closest('.relative')?.getBoundingClientRect();
                    if (!liked.has(active.id) && rect) {
                      triggerHeart(rect.width - 44, rect.height - 120);
                    } else {
                      toggleLike(active.id);
                      haptic('light');
                    }
                  }}
                  aria-pressed={liked.has(active.id)}
                  aria-label="Appreciate this moment"
                  className={`gx-press grid h-12 w-12 shrink-0 place-items-center rounded-full ${
                    liked.has(active.id) ? 'bg-coral-fill text-white' : 'glass-dark text-white'
                  }`}
                >
                  <Heart className={`h-5 w-5 ${liked.has(active.id) ? 'fill-current' : ''}`} />
                </button>
              </div>
            </div>
          </div>
        </div>
        </OverlayPortal>
      )}

      {/* Prototype Camera → Moment: a dark viewfinder with one shutter, capped at
          60s, then the existing validate/compress/upload path takes the clip. */}
      {cameraOpen && (
        <OverlayPortal>
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Camera to Moment"
            ref={cameraRef}
            tabIndex={-1}
            className="fixed inset-0 z-[80] flex flex-col bg-black text-white"
          >
            <div className="flex items-center justify-between px-3 pt-[calc(env(safe-area-inset-top,0px)+12px)]">
              <button
                type="button"
                onClick={closeCamera}
                aria-label="Close camera"
                className="grid h-11 w-11 place-items-center rounded-full glass-dark text-white"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
              <span className="glass-dark rounded-full px-3.5 py-2 text-[13px] font-semibold text-white">
                {cameraPreview
                  ? 'Your moment'
                  : recording
                    ? `Recording ${elapsed}s · max ${MOMENT_MAX_SECONDS}s`
                    : 'Video · max 60s'}
              </span>
              <span className="h-11 w-11" aria-hidden="true" />
            </div>

            {cameraPreview ? (
              <>
                <div className="relative flex-1 overflow-hidden bg-black">
                  <video
                    src={cameraPreview.url}
                    playsInline
                    autoPlay
                    loop
                    muted
                    controls
                    className="h-full w-full object-contain"
                  />
                </div>
                <div className="space-y-2 px-4 pb-[calc(env(safe-area-inset-bottom,0px)+24px)] pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      URL.revokeObjectURL(cameraPreview.url);
                      recordedSecondsRef.current = null;
                      setCameraPreview(null);
                      setCameraReady(false);
                      cameraVersion.current += 1;
                      void openCamera();
                    }}
                    className="min-h-[48px] w-full rounded-full bg-white/15 text-[15px] font-semibold text-white"
                  >
                    Retake
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const file = cameraPreview.file;
                      setCameraPreview(null);
                      closeCamera();
                      void handlePick(file);
                    }}
                    className="min-h-[48px] w-full rounded-full bg-white text-[15px] font-bold text-ink"
                  >
                    Share to Moments
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="relative flex-1 overflow-hidden">
                  <video
                    ref={cameraVideoRef}
                    playsInline
                    muted
                    autoPlay
                    className="h-full w-full object-cover"
                  />
                  {!cameraReady && (
                    <div className="absolute inset-0 grid place-items-center px-8 text-center">
                      <p className="max-w-[26ch] text-[14px] leading-snug text-white/75">
                        {cameraError ||
                          'Starting the camera… On a laptop or phone, allow camera access when asked.'}
                      </p>
                    </div>
                  )}
                  {cameraError && (
                    <button
                      type="button"
                      onClick={() => {
                        closeCamera();
                        inputRef.current?.click();
                      }}
                      className="absolute inset-x-6 bottom-6 min-h-[48px] rounded-full bg-white text-[15px] font-bold text-ink"
                    >
                      Choose a clip instead
                    </button>
                  )}
                </div>

                <div className="flex items-center justify-center gap-6 pb-[calc(env(safe-area-inset-bottom,0px)+28px)] pt-6">
                  <button
                    type="button"
                    disabled={!cameraReady}
                    onClick={() => {
                      if (recording) stopRecording();
                      else startRecording();
                    }}
                    aria-label={recording ? 'Stop recording' : 'Start recording a moment'}
                    className="grid h-[84px] w-[84px] place-items-center rounded-full disabled:opacity-40"
                    style={{ boxShadow: '0 0 0 4px rgba(255,255,255,.9)' }}
                  >
                    <span
                      className={`block bg-white transition-all ${
                        recording ? 'h-8 w-8 rounded-[10px]' : 'h-[68px] w-[68px] rounded-full'
                      }`}
                    />
                  </button>
                </div>
                <p className="pb-6 text-center text-[12px] text-white/55">
                  {recording ? 'Tap to stop · posts for 24 hours' : 'Tap to record · up to 60 seconds'}
                </p>
              </>
            )}
          </div>
        </OverlayPortal>
      )}
    </section>
  );
};

export const MomentsStrip: React.FC<MomentsStripProps> = props => <MomentsStripBody key={props.currentUserId} {...props} />;
