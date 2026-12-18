import React, { useEffect, useRef, useState } from 'react';
import { shouldReduceMotion } from '../../lib/motionPref';
import {
  loadLottiePlayer,
  loadNotoEmojiLottie,
  type NotoEmojiAnimation,
} from '../../lib/notoEmoji';
import { REACTION_EMOJI_URLS } from '../../lib/reactionEmojiAssets';

export type NotoEmojiMode = 'static' | 'loop' | 'once';

interface NotoEmojiProps {
  emoji: string;
  label?: string;
  className?: string;
  /** static: first frame only. loop: play while visible (picker). once: play one tap pop. */
  mode?: NotoEmojiMode;
  /** Change this value to replay a 'once' animation. */
  playKey?: number | string;
  /** Loop animations pause when this is false (for example a closed sheet). */
  active?: boolean;
  /** Optional already-resolved bundled first-frame URL (used by the lazy picker). */
  staticSrc?: string;
}

/**
 * Noto Emoji Animation renderer.
 *
 * The bundled first frame paints immediately and reserves the emoji box, so
 * layout never jumps and offline or slow connections still show a crisp emoji.
 * lottie-web and the Lottie JSON load lazily, only when animation is requested.
 */
export const NotoEmoji: React.FC<NotoEmojiProps> = ({
  emoji,
  label = '',
  className = '',
  mode = 'static',
  playKey,
  active = true,
  staticSrc,
}) => {
  const resolvedUrl = staticSrc ?? REACTION_EMOJI_URLS[emoji] ?? '';
  const [src, setSrc] = useState(resolvedUrl);
  const [staticFailed, setStaticFailed] = useState(false);
  const [runId, setRunId] = useState(0);
  const [inView, setInView] = useState(mode !== 'loop');
  const [animVisible, setAnimVisible] = useState(false);
  const wrapRef = useRef<HTMLSpanElement | null>(null);
  const lottieHostRef = useRef<HTMLSpanElement | null>(null);
  const lastPlayKeyRef = useRef<number | string | undefined>(undefined);

  useEffect(() => {
    setStaticFailed(false);
    if (resolvedUrl) {
      setSrc(resolvedUrl);
      return;
    }
    let current = true;
    setSrc('');
    void import('../../lib/emojiManifest')
      .then(({ EMOJI_URL_BY_KEY }) => {
        if (current) setSrc(EMOJI_URL_BY_KEY[emoji] ?? '');
      })
      .catch(() => {
        if (current) setStaticFailed(true);
      });
    return () => {
      current = false;
    };
  }, [emoji, resolvedUrl]);

  useEffect(() => {
    if (mode !== 'loop') return;
    const node = wrapRef.current;
    if (!node) return;
    if (typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => setInView(entries.some((entry) => entry.isIntersecting)),
      { rootMargin: '120px' },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [mode]);

  useEffect(() => {
    if (mode !== 'once' || playKey === undefined) return;
    if (lastPlayKeyRef.current === playKey) return;
    lastPlayKeyRef.current = playKey;
    if (shouldReduceMotion()) return;
    setRunId((count) => count + 1);
    wrapRef.current?.animate?.(
      [
        { transform: 'scale(1)' },
        { transform: 'scale(1.28)' },
        { transform: 'scale(0.94)' },
        { transform: 'scale(1)' },
      ],
      { duration: 300, easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)' },
    );
  }, [mode, playKey]);

  const wantsAnimation =
    mode === 'once' ? runId > 0 : mode === 'loop' ? active && inView : false;

  useEffect(() => {
    if (!wantsAnimation || !src || shouldReduceMotion()) {
      setAnimVisible(false);
      return;
    }
    const host = lottieHostRef.current;
    if (!host) return;
    let cancelled = false;
    let animation: NotoEmojiAnimation | null = null;
    setAnimVisible(false);
    void (async () => {
      try {
        const [lottie, data] = await Promise.all([
          loadLottiePlayer(),
          loadNotoEmojiLottie(emoji),
        ]);
        if (cancelled || !lottieHostRef.current) return;
        host.replaceChildren();
        animation = lottie.loadAnimation({
          container: host,
          renderer: 'svg',
          loop: mode === 'loop',
          autoplay: false,
          animationData: data,
          rendererSettings: {
            preserveAspectRatio: 'xMidYMid meet',
            progressiveLoad: true,
            hideOnTransparent: true,
          },
        });
        const stop = () => {
          if (cancelled) return;
          setAnimVisible(false);
          animation?.destroy();
          animation = null;
          host.replaceChildren();
        };
        animation.addEventListener('DOMLoaded', () => {
          if (cancelled || !animation) return;
          setAnimVisible(true);
          animation.play();
        });
        animation.addEventListener('data_failed', stop);
        if (mode === 'once') animation.addEventListener('complete', stop);
      } catch {
        if (!cancelled) setAnimVisible(false);
      }
    })();
    return () => {
      cancelled = true;
      try {
        animation?.destroy();
      } catch {
        // The player may already be disposed after a failed load.
      }
      host.replaceChildren();
    };
  }, [wantsAnimation, src, emoji, mode, runId]);

  const showStatic = src !== '' && !staticFailed;

  return (
    <span
      ref={wrapRef}
      aria-hidden={label ? undefined : true}
      className={`relative inline-flex shrink-0 items-center justify-center ${className}`}
    >
      {showStatic ? (
        <img
          src={src}
          alt={label}
          draggable={false}
          onError={() => setStaticFailed(true)}
          className={`pointer-events-none h-full w-full object-contain transition-opacity duration-150 ${
            animVisible ? 'opacity-0' : 'opacity-100'
          }`}
        />
      ) : (
        <span
          aria-hidden="true"
          className="block h-full w-full rounded-full bg-sunken/60"
        />
      )}
      <span
        ref={lottieHostRef}
        aria-hidden="true"
        data-emoji-animation={emoji}
        className={`gx-noto-lottie pointer-events-none absolute inset-0 block transition-opacity duration-150 ${
          animVisible ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </span>
  );
};
