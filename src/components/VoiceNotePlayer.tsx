import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { getSignedChatFileUrl } from '../services/supabaseService';
import { formatAudioDuration } from '../types';
import { haptic } from '../lib/haptics';

interface VoiceNotePlayerProps {
  src: string;
  durationSec?: number;
  inverted?: boolean;
}

const VOICE_PLAY_EVENT = 'gsu-voice-note-play';
const PLAYBACK_RATES = [1, 1.5, 2] as const;
const WAVEFORM_BARS = 28;

function isDirectMediaUrl(value: string): boolean {
  return value.startsWith('data:') || value.startsWith('blob:');
}

/** Deterministic 28-bar envelope seeded by clip id so a clip keeps its shape. */
function buildWaveform(seedText: string): number[] {
  let seed = 2166136261;
  for (let i = 0; i < seedText.length; i += 1) {
    seed ^= seedText.charCodeAt(i);
    seed = Math.imul(seed, 16777619);
  }
  const next = () => {
    seed += 0x6d2b79f5;
    let t = seed;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const bars: number[] = [];
  for (let i = 0; i < WAVEFORM_BARS; i += 1) {
    const envelope = 0.45 + 0.55 * Math.sin(((i + 1) / (WAVEFORM_BARS + 1)) * Math.PI);
    const jitter = 0.35 + next() * 0.65;
    bars.push(Math.round(Math.min(1, Math.max(0.22, envelope * jitter)) * 100) / 100);
  }
  return bars;
}

export const VoiceNotePlayer: React.FC<VoiceNotePlayerProps> = ({
  src,
  durationSec = 0,
  inverted = false,
}) => {
  const playerId = useId();
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [resolvedDuration, setResolvedDuration] = useState(durationSec);
  const [rateIndex, setRateIndex] = useState(0);
  const [playbackError, setPlaybackError] = useState(false);
  const [resolvedSrc, setResolvedSrc] = useState<string>(() =>
    isDirectMediaUrl(src) ? src : ''
  );

  const playbackRate = PLAYBACK_RATES[rateIndex];
  const bars = useMemo(() => buildWaveform(`${playerId}:${src}`), [playerId, src]);

  useEffect(() => {
    setIsPlaying(false);
    setCurrentTime(0);
    setResolvedDuration(durationSec);
    setPlaybackError(false);

    if (!src) {
      setResolvedSrc('');
      return;
    }
    if (isDirectMediaUrl(src)) {
      setResolvedSrc(src);
      return;
    }

    let cancelled = false;
    setResolvedSrc('');
    getSignedChatFileUrl(src)
      .then((signedUrl) => {
        if (!cancelled) setResolvedSrc(signedUrl);
      })
      .catch(() => {
        if (!cancelled) setPlaybackError(true);
      });
    return () => {
      cancelled = true;
    };
  }, [src, durationSec]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate]);

  useEffect(() => {
    const handleOtherPlay = (e: Event) => {
      const detail = (e as CustomEvent<{ id: string }>).detail;
      if (detail?.id && detail.id !== playerId && audioRef.current && !audioRef.current.paused) {
        audioRef.current.pause();
      }
    };
    window.addEventListener(VOICE_PLAY_EVENT, handleOtherPlay);
    return () => window.removeEventListener(VOICE_PLAY_EVENT, handleOtherPlay);
  }, [playerId]);

  const effectiveDuration =
    resolvedDuration > 0 ? resolvedDuration : durationSec > 0 ? durationSec : 0;

  const progress =
    effectiveDuration > 0 ? Math.min(1, Math.max(0, currentTime / effectiveDuration)) : 0;

  const togglePlay = async () => {
    const el = audioRef.current;
    if (!el) return;
    haptic('light');
    setPlaybackError(false);
    if (isPlaying) {
      el.pause();
      return;
    }
    if (!isDirectMediaUrl(src) && (el.error || !el.readyState)) {
      try {
        el.src = await getSignedChatFileUrl(src);
      } catch {
        setPlaybackError(true);
        return;
      }
    }
    el.playbackRate = playbackRate;
    window.dispatchEvent(new CustomEvent(VOICE_PLAY_EVENT, { detail: { id: playerId } }));
    el.play().catch((err) => {
      console.error('Audio playback failed:', err);
      setIsPlaying(false);
      setPlaybackError(true);
    });
  };

  const seekTo = (nextSec: number) => {
    const el = audioRef.current;
    if (!el || effectiveDuration <= 0) return;
    const clamped = Math.min(effectiveDuration, Math.max(0, nextSec));
    el.currentTime = clamped;
    setCurrentTime(clamped);
  };

  const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    if (effectiveDuration <= 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return;
    const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    seekTo(ratio * effectiveDuration);
  };

  const handleSliderKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (effectiveDuration <= 0) return;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      seekTo(currentTime + 5);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      seekTo(currentTime - 5);
    } else if (e.key === 'Home') {
      e.preventDefault();
      seekTo(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      seekTo(effectiveDuration);
    }
  };

  const cycleSpeed = () => {
    haptic('selection');
    setRateIndex((prev) => (prev + 1) % PLAYBACK_RATES.length);
  };

  return (
    <div
      className={`flex min-w-[200px] items-center gap-2 sm:min-w-[240px] ${
        inverted ? 'text-on-bubble-out' : 'text-ink'
      }`}
    >
      <audio
        ref={audioRef}
        src={resolvedSrc || undefined}
        preload="metadata"
        onPlay={() => {
          setPlaybackError(false);
          setIsPlaying(true);
          window.dispatchEvent(new CustomEvent(VOICE_PLAY_EVENT, { detail: { id: playerId } }));
        }}
        onPause={() => setIsPlaying(false)}
        onEnded={() => {
          setIsPlaying(false);
          setCurrentTime(0);
        }}
        onError={() => {
          setIsPlaying(false);
          setPlaybackError(true);
        }}
        onTimeUpdate={(e) => {
          setCurrentTime(e.currentTarget.currentTime);
        }}
        onLoadedMetadata={(e) => {
          const dur = e.currentTarget.duration;
          if (Number.isFinite(dur) && dur > 0) {
            setResolvedDuration(Math.round(dur));
          }
        }}
        onDurationChange={(e) => {
          const dur = e.currentTarget.duration;
          if (Number.isFinite(dur) && dur > 0) {
            setResolvedDuration(Math.round(dur));
          }
        }}
      />

      <button
        type="button"
        onClick={togglePlay}
        aria-label={isPlaying ? 'Pause voice note' : 'Play voice note'}
        className={`grid h-11 w-11 shrink-0 place-items-center rounded-full transition-colors ${
          inverted
            ? 'bg-white/20 text-white hover:bg-white/30'
            : 'bg-brand-soft text-brand-ink hover:bg-brand-soft/80'
        }`}
      >
        {isPlaying ? (
          <Pause className="h-4 w-4 fill-current" aria-hidden="true" />
        ) : (
          <Play className="ml-0.5 h-4 w-4 fill-current" aria-hidden="true" />
        )}
      </button>

      <div className="min-w-0 flex-1">
        <div
          role="slider"
          tabIndex={0}
          aria-label="Seek voice note"
          aria-valuemin={0}
          aria-valuemax={Math.max(1, Math.round(effectiveDuration))}
          aria-valuenow={Math.round(currentTime)}
          onClick={handleSeek}
          onKeyDown={handleSliderKeyDown}
          className="flex h-7 cursor-pointer items-center gap-[2px] rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-focus"
        >
          {bars.map((height, i) => {
            const played = i / WAVEFORM_BARS <= progress && (isPlaying || currentTime > 0);
            return (
              <span
                key={i}
                aria-hidden="true"
                style={{ height: `${Math.round(height * 22)}px` }}
                className={`w-[3px] flex-1 rounded-full transition-colors ${
                  inverted
                    ? played
                      ? 'bg-white'
                      : 'bg-white/40'
                    : played
                      ? 'bg-brand'
                      : 'bg-ink-3/35'
                }`}
              />
            );
          })}
        </div>

        <span
          className={`block font-mono text-[12px] font-medium leading-tight tabular-nums ${
            playbackError
              ? inverted
                ? 'text-white'
                : 'text-coral-ink'
              : inverted
                ? 'text-on-bubble-out/85'
                : 'text-ink-2'
          }`}
        >
          {playbackError
            ? 'Audio unavailable'
            : isPlaying || currentTime > 0
              ? `${formatAudioDuration(currentTime)} / ${formatAudioDuration(effectiveDuration)}`
              : formatAudioDuration(effectiveDuration)}
        </span>
      </div>

      <button
        type="button"
        onClick={cycleSpeed}
        aria-label={`Playback speed ${playbackRate}x. Tap to change.`}
        className={`-mr-1.5 grid h-11 w-11 shrink-0 place-items-center rounded-full font-mono text-[12px] font-bold tabular-nums ${
          inverted ? 'text-white hover:bg-white/15' : 'text-ink-2 hover:bg-sunken'
        }`}
      >
        {playbackRate}×
      </button>
    </div>
  );
};
