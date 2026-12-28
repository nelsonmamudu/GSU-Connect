import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { isLiteMode, readLiteSetting } from '../../lib/liteMode';

/* Row 088 · a voice note in the feed (The Door Book, design p.88).
 *
 * The panel gives this card four facts and no decoration: a band that is the whole post
 * ("no photo box is wasted"), a green disc that plays it IN PLACE, the waveform itself as
 * the position indicator — the played bars are green, the rest are grey — and a chip that
 * cycles 1x, 1.5x, 2x.
 *
 * Two things the drawing cannot show are decided here deliberately:
 *
 * Preload. Row 087 measured that `preload="metadata"` is not a data promise — it fetched an
 * entire clip before anything was tapped. A voice note has no poster to hide behind, so the
 * only honest version is `preload="none"`: the band paints from the media row's own
 * `duration_seconds`, and the file is fetched by the tap. That is also why the duration can
 * be printed at rest at all.
 *
 * The waveform. It is data, not a texture: bars are laid out by index, from a seed derived
 * from the media url, so the same note draws the same shape on every load and every device.
 * A random-per-render waveform would be a picture of nothing, and it would make the plate
 * unrepeatable.
 */

/** The three speeds the panel lists, in the order its chip cycles them. */
export const VOICE_SPEEDS = [1, 1.5, 2] as const;
export type VoiceSpeed = (typeof VOICE_SPEEDS)[number];

/** Bars across the band. Fixed at 30 — the panel counts about that many — and NOT derived from
 *  the phone's width: the shape of a note must not change when the phone changes. At 320 the bars
 *  are simply narrower, which is what the design's own narrow frame does to them. */
const BARS = 30;

const fmt = (seconds: number) => {
  if (!Number.isFinite(seconds) || seconds < 0) seconds = 0;
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
};

/** A tiny deterministic hash (FNV-1a) turned into bar heights between 0.24 and 1. */
function barHeights(seed: string): number[] {
  let h = 0x811c9dc5;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  const out: number[] = [];
  for (let i = 0; i < BARS; i += 1) {
    h = (Math.imul(h, 1664525) + 1013904223) >>> 0;
    const unit = (h % 100000) / 100000;
    // Speech has envelope, not evenly spaced spikes: two bands of energy per note.
    const envelope = 0.62 + 0.38 * Math.abs(Math.sin(((i + 1) / (BARS + 2)) * Math.PI * 2));
    out.push(Math.min(1, Math.max(0.24, unit * 0.55 + envelope * 0.62)));
  }
  return out;
}

export interface PostVoiceProps {
  src: string;
  /** Which surface the band sits on. Signed posts carry it on the white card (`light`); an
   *  anonymous voice post is a Whisper, and the app's Whisper card is always deep indigo
   *  (design p.105), so the band has to be legible on that. Only the surfaces change — the
   *  green disc and the green played bars are the same in both, because they are the row's
   *  identity, not its background. */
  tone?: 'light' | 'whisper';
  /** `confession_media.duration_seconds`. Printed at rest, because at rest nothing is loaded. */
  durationSeconds?: number | null;
  /** Row 088's tag: 'Voice masked' shows on anonymous voice posts only. */
  masked?: boolean;
  /** The note's transcript, when the author supplied one. */
  transcript?: string | null;
  alt?: string | null;
}

export const PostVoice: React.FC<PostVoiceProps> = ({
  src,
  durationSeconds = null,
  masked = false,
  transcript = null,
  alt,
  tone = 'light',
}) => {
  const whisper = tone === 'whisper';
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  /* What the band prints: the media row's duration at rest, and once the file has reported its
     own length — which is the first moment anything is downloaded — the file's. `useState` with
     the prop as the initial value would be wrong here, because the feed reads the gallery in a
     second request and the card renders before that arrives. */
  const [fileLength, setFileLength] = useState<number>(0);
  const [speed, setSpeed] = useState<VoiceSpeed>(1);
  const [loaded, setLoaded] = useState(false);
  const bars = useMemo(() => barHeights(src), [src]);
  /* The blueprint's Lite Mode rule for audio is the one row 087 measured for video: a tap, not
     a fetch. `preload="none"` already holds bytes back, so what the flag changes here is only
     whether the band admits that nothing has been downloaded yet. */
  const [savingData] = useState(() => isLiteMode(readLiteSetting()));

  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    el.playbackRate = speed;
  }, [speed, loaded]);

  const onTimeUpdate = useCallback((el: HTMLAudioElement) => {
    if (Number.isFinite(el.duration) && el.duration > 0) {
      setFileLength(el.duration);
      setProgress(Math.min(1, el.currentTime / el.duration));
    }
    if (el.ended) setPlaying(false);
  }, []);

  const toggle = () => {
    const el = audioRef.current;
    if (!el) return;
    if (el.paused) {
      setLoaded(true);
      el.playbackRate = speed;
      void el
        .play()
        .then(() => setPlaying(true))
        .catch(() => setPlaying(false));
    } else {
      el.pause();
      setPlaying(false);
    }
  };

  const cycleSpeed = () => {
    const i = VOICE_SPEEDS.indexOf(speed);
    setSpeed(VOICE_SPEEDS[(i + 1) % VOICE_SPEEDS.length]);
  };

  const transcriptId = `post-voice-transcript-${src.replace(/[^a-z0-9]/gi, '')}`;

  return (
    <div className="mt-2.5" data-testid="post-voice">
      {masked ? (
        <p className="mb-1.5">
          {/* The panel's exact words, on anonymous voice posts only. A named student's note is
              their voice and needs no disclaimer. */}
          <span
            data-testid="voice-masked-tag"
            className="inline-flex items-center rounded-full px-2 py-0.5 text-[12px] font-semibold"
            style={
              whisper
                ? { background: 'rgba(255,255,255,0.14)', color: 'rgba(255,255,255,0.92)' }
                : { background: 'var(--fill-2, rgba(120,132,126,0.16))', color: 'var(--ink-2)' }
            }
          >
            Voice masked
          </span>
        </p>
      ) : null}
      <div
        data-testid="voice-band"
        className="flex items-center gap-2.5"
        style={{
          height: 74,
          paddingInline: 12,
          borderRadius: 20,
          background: whisper ? 'rgba(255,255,255,0.12)' : 'var(--sunk, rgba(120,132,126,0.14))',
        }}
      >
        <button
          type="button"
          aria-label={playing ? 'Pause voice note' : 'Play voice note'}
          onClick={toggle}
          className="grid h-11 w-11 shrink-0 place-items-center"
          style={{ borderRadius: 999, background: 'var(--brand)', color: '#fff' }}
        >
          {playing ? <Pause className="h-5 w-5" fill="currentColor" aria-hidden="true" /> : <Play className="h-5 w-5" fill="currentColor" aria-hidden="true" />}
        </button>
        {/* The waveform IS the progress bar. Bars before the playhead are green; the rest are
            the band's own grey. No separate bar is drawn, because the panel draws none. */}
        {/* aria-hidden on purpose. The panel gives this card two interactions and neither is
            scrubbing — play, and the speed chip — so the waveform is drawn as the state of the
            note rather than wired as a control the design never asked for. The audio element
            underneath is the real control, and it is labelled. */}
        <div
          aria-hidden="true"
          className="flex min-w-0 flex-1 items-center gap-[2px]"
          style={{ height: 34 }}
        >
          {bars.map((h, i) => (
            <span
              key={i}
              data-bar="1"
              aria-hidden="true"
              style={{
                flex: '1 1 0',
                minWidth: 0,
                height: `${Math.round(h * 100)}%`,
                borderRadius: 2,
                background: i / BARS < progress ? 'var(--brand)' : whisper ? '#ffffff' : 'var(--ink-muted, rgba(90,102,97,0.45))',
                opacity: i / BARS < progress ? 1 : whisper ? 0.42 : 0.55,
              }}
            />
          ))}
        </div>
        <span
          className="shrink-0 text-[13px] font-bold"
          style={{ color: whisper ? '#ffffff' : 'var(--ink)' }}
        >
          {fmt(fileLength || durationSeconds || 0)}
        </span>
        {/* 44x44 to hit the target, 34x22 to look like the chip in the panel — the same shape
            row 87's expand button uses, for the same reason. */}
        <button
          type="button"
          aria-label={`Playback speed ${speed} times, tap to change`}
          onClick={cycleSpeed}
          className="grid h-11 w-11 shrink-0 place-items-center"
          data-testid="voice-speed"
        >
          <span
            aria-hidden="true"
            className="text-[12px] font-bold"
            style={{
              minWidth: 34,
              height: 22,
              borderRadius: 999,
              background: whisper ? 'rgba(255,255,255,0.18)' : 'var(--fill-2, rgba(120,132,126,0.16))',
              color: whisper ? '#ffffff' : 'var(--ink-2)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              paddingInline: 6,
            }}
          >
            {speed === 1 ? '1×' : `${speed}×`}
          </span>
        </button>
        <audio
          ref={audioRef}
          src={src}
          preload="none"
          aria-label={alt || 'Voice note attached to this post'}
          aria-describedby={transcript ? transcriptId : undefined}
          onTimeUpdate={(event) => onTimeUpdate(event.currentTarget)}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEnded={() => setPlaying(false)}
        />
        {transcript ? (
          <p id={transcriptId} className="sr-only">
            Transcript: {transcript}
          </p>
        ) : null}
        {!loaded && savingData ? (
          <p className="sr-only">Data saver is on · this voice note downloads when you tap play.</p>
        ) : null}
      </div>
    </div>
  );
};
