import React, { useCallback, useEffect, useRef, useState } from 'react';
import qrcodeFactory from 'qrcode-generator';
import { X } from 'lucide-react';
import { pushBackHandler } from '../../lib/backButton';
import { OverlayPortal } from '../ui/OverlayPortal';
import { haptic } from '../../lib/haptics';
import { usePrefersReducedMotion } from '../ui/Glass';
import {
  CHECKIN_CODE_STEP_SECONDS,
  checkinSecondsLeft,
  checkinStepForTime,
  checkinWindowEndsAtMs,
  deriveCheckinCode,
} from '../../lib/classCheckinHelpers';

/**
 * 394 — projector mode.
 *
 * The lecture hall screen: the code as large as it can be, a QR for the students
 * whose phone is already out, and nothing else. The code is derived on this
 * device from the session secret (the lecturer opened it, so they hold it) and
 * turns every twenty seconds with the ring on the phone.
 */

/** Where the QR points: the class's live page, so scanning is as good as typing. */
export function projectorUrl(courseCode: string): string {
  const code = courseCode.trim().toUpperCase();
  return code ? `https://gsuconnect.com/live?c=${encodeURIComponent(code)}` : 'https://gsuconnect.com/live';
}

/**
 * A QR code as SVG rectangles.
 *
 * One row per dark module, merged into runs, so a 29×29 symbol is a few hundred
 * short path segments rather than a thousand rects. Error correction M holds
 * about 40 bytes, which covers the live URL and the course code in it.
 */
export function QrCode({ value, size = 168, className = '' }: { value: string; size?: number; className?: string }) {
  const modules = React.useMemo(() => {
    try {
      const code = qrcodeFactory(0, 'M');
      code.addData(value);
      code.make();
      const count = code.getModuleCount();
      const dark: Array<[number, number]> = [];
      for (let row = 0; row < count; row += 1) {
        for (let col = 0; col < count; col += 1) {
          if (code.isDark(row, col)) dark.push([row, col]);
        }
      }
      return { count, dark };
    } catch {
      return null;
    }
  }, [value]);

  if (!modules) return null;

  const scale = size / (modules.count + 2);
  return (
    <svg
      role="img"
      aria-label="QR code that opens this class on gsuconnect.com/live"
      viewBox={`0 0 ${modules.count + 2} ${modules.count + 2}`}
      width={size}
      height={size}
      className={className}
      shapeRendering="crispEdges"
    >
      <rect width={modules.count + 2} height={modules.count + 2} fill="#ffffff" />
      {modules.dark.map(([row, col]) => (
        <rect key={`${row}-${col}`} x={col + 1} y={row + 1} width={1.02} height={1.02} fill="#000000" />
      ))}
    </svg>
  );
}

export function CheckinProjector({
  courseCode,
  code,
  secret,
  serverSkewMs,
  open,
  onClose,
}: {
  courseCode: string;
  code: string;
  secret: string | null;
  serverSkewMs: number;
  open: boolean;
  onClose: () => void;
}) {
  const reduceMotion = usePrefersReducedMotion();
  const [nowMs, setNowMs] = useState(() => Date.now() + serverSkewMs);
  const [current, setCurrent] = useState(code);
  const [showExit, setShowExit] = useState(false);
  const hideTimer = useRef<number | null>(null);
  const wakeLock = useRef<{ release: () => Promise<void> } | null>(null);

  // The 20 second slice, on this device, from the same secret the phone uses.
  useEffect(() => {
    if (!open) return;
    const timer = window.setInterval(() => setNowMs(Date.now() + serverSkewMs), 500);
    return () => window.clearInterval(timer);
  }, [open, serverSkewMs]);

  const step = checkinStepForTime(nowMs);
  useEffect(() => {
    if (!open) return;
    if (!secret) {
      setCurrent(code);
      return;
    }
    let cancelled = false;
    void deriveCheckinCode(secret, step)
      .then((next) => {
        if (!cancelled) setCurrent(next);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [open, secret, step, code]);

  // Back and Escape both leave, and the screen stays awake while it is open.
  useEffect(() => {
    if (!open) return;
    const release = pushBackHandler(() => {
      onClose();
      return true;
    });
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);

    let released = false;
    const requestWakeLock = async () => {
      try {
        const api = (navigator as Navigator & {
          wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> };
        }).wakeLock;
        if (!api) return;
        wakeLock.current = await api.request('screen');
      } catch {
        // A projector with a dim screen is a nuisance, not an error.
      }
    };
    void requestWakeLock();
    const onVisibility = () => {
      if (document.visibilityState === 'visible') void requestWakeLock();
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('visibilitychange', onVisibility);
      release();
      if (!released) {
        released = true;
        void wakeLock.current?.release().catch(() => undefined);
        wakeLock.current = null;
      }
    };
  }, [open, onClose]);

  useEffect(() => {
    if (!open) {
      setShowExit(false);
      if (hideTimer.current) window.clearTimeout(hideTimer.current);
    }
  }, [open]);

  const revealExit = useCallback(() => {
    haptic('light');
    setShowExit(true);
    if (hideTimer.current) window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => setShowExit(false), 4000);
  }, []);

  if (!open) return null;

  const secondsLeft = checkinSecondsLeft(nowMs);
  const progress = Math.max(
    0,
    Math.min(1, (checkinWindowEndsAtMs(step) - nowMs) / (CHECKIN_CODE_STEP_SECONDS * 1000)),
  );

  return (
    <OverlayPortal>
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${courseCode} projector`}
      onClick={revealExit}
      className="fixed inset-0 z-[95] flex flex-col items-center justify-center bg-black px-6 text-center text-white"
    >
      <p className="text-[15px] font-bold uppercase tracking-[0.3em] text-white/60">
        {courseCode} · Check in
      </p>

      <p
        className="mt-6 text-[80px] font-black leading-none tracking-[0.03em] text-[#22C55E] tabular-nums"
        style={reduceMotion ? undefined : { letterSpacing: '0.03em' }}
        aria-live="polite"
      >
        {current || '······'}
      </p>

      <div className="mt-6 rounded-[24px] bg-white p-3">
        <QrCode value={projectorUrl(courseCode)} size={148} />
      </div>

      <p className="mt-6 text-[17px] text-white/60">
        gsuconnect.com/live · New code in {secondsLeft}s
      </p>

      <div className="mt-4 h-1 w-[220px] overflow-hidden rounded-full bg-white/15" aria-hidden="true">
        <div
          className="h-full rounded-full bg-[#22C55E]"
          style={{ width: `${progress * 100}%`, transition: reduceMotion ? undefined : 'width 480ms linear' }}
        />
      </div>

      {showExit && (
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onClose();
          }}
          aria-label="Leave projector"
          className="absolute right-4 top-4 grid min-h-[44px] min-w-[44px] place-items-center gap-1 rounded-full bg-white/15 px-3 text-[14px] font-semibold text-white"
        >
          <X className="h-5 w-5" aria-hidden="true" />
          Exit
        </button>
      )}
    </div>
    </OverlayPortal>
  );
}

export default CheckinProjector;
