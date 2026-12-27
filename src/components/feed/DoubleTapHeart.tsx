import React, { useState } from 'react';
import { Heart } from 'lucide-react';

export interface DoubleTapHeartProps {
  /** Show while the confirmation is on screen. */
  visible: boolean;
  /** Re-keying this restarts the animation from zero, so rapid taps re-burst. */
  burstKey: number;
  /**
   * Whether the post was already liked when the gesture landed. This is read
   * once per burst and then held: the like this gesture triggers flips the live
   * value almost immediately, and reacting to that swapped the filled heart for
   * an outline halfway through its own animation.
   */
  alreadyLiked?: boolean;
}

/**
 * The confirmation someone sees after double-tapping a post.
 *
 * Reuses `.gx-heart-pop` — the same animation the Moments viewer already uses
 * for its double-tap — so the gesture feels identical in both surfaces instead
 * of inventing a second flourish. That class is also collapsed by the global
 * `prefers-reduced-motion` rule in index.css, which keeps a short fade rather
 * than removing the feedback entirely.
 *
 * Purely decorative: `aria-hidden`, no pointer events, so it can never sit
 * between a finger and a real control.
 */
export const DoubleTapHeart: React.FC<DoubleTapHeartProps> = ({
  visible,
  burstKey,
  alreadyLiked = false,
}) => {
  // Latch the pre-gesture state for this burst. Adjusting state during render is
  // the React-sanctioned way to derive from a changing prop without an effect.
  const [latched, setLatched] = useState({ key: burstKey, liked: alreadyLiked });
  if (latched.key !== burstKey) {
    setLatched({ key: burstKey, liked: alreadyLiked });
  }
  const showOutline = latched.key === burstKey ? latched.liked : alreadyLiked;

  /* Design p.77: the heart lands and throws seven particles — three squares of
     the like pink, two of the brand green and two of the gold — out along a
     ring, each shrinking and fading. Web Animations, not a keyframe block: the
     stylesheet is at its budget and this costs it nothing. */
  const particles = React.useMemo(() => {
    const reduce = typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return [] as { dx: number; dy: number; colour: string; size: number; spin: number }[];
    const colours = ['var(--pink)', 'var(--pink)', 'var(--pink)', 'var(--brand)', 'var(--brand)', '#E8B341', '#E8B341'];
    return colours.map((colour, index) => {
      const angle = (Math.PI * 2 * index) / colours.length - Math.PI / 2;
      const distance = 62 + (index % 3) * 9;
      return {
        dx: Math.cos(angle) * distance,
        dy: Math.sin(angle) * distance,
        colour,
        size: index % 2 === 0 ? 8 : 6,
        spin: index % 2 === 0 ? 90 : -70,
      };
    });
  }, [burstKey]);

  if (!visible) return null;
  return (
    <span
      key={burstKey}
      aria-hidden="true"
      data-testid="double-tap-heart"
      className="pointer-events-none absolute inset-0 z-20 grid place-items-center"
    >
      <span className="relative block">
        {particles.map((particle, index) => (
          <span
            key={`${burstKey}-${index}`}
            ref={(node) => {
              if (!node || typeof node.animate !== 'function') return;
              const fly = [
                { transform: 'translate(0, 0) rotate(0deg) scale(1)', opacity: 1 },
                {
                  transform: `translate(${particle.dx}px, ${particle.dy}px) rotate(${particle.spin}deg) scale(.4)`,
                  opacity: 0,
                },
              ];
              node.getAnimations().forEach((animation) => animation.cancel());
              node.animate(fly, {
                duration: 620,
                delay: index * 12,
                easing: 'cubic-bezier(.2,.7,.3,1)',
                fill: 'both',
              });
            }}
            data-testid="like-burst-particle"
            className="absolute left-1/2 top-1/2 block rounded-[2px]"
            style={{
              width: particle.size,
              height: particle.size,
              marginLeft: -particle.size / 2,
              marginTop: -particle.size / 2,
              background: particle.colour,
            }}
          />
        ))}
      </span>
      <span className="gx-heart-pop block">
        <Heart
          className="h-[92px] w-[92px] drop-shadow-[0_8px_28px_rgba(0,0,0,0.45)]"
          // Inline rather than an arbitrary Tailwind value: the confirmation has
          // to be the same pink as the like button, and an inline fill cannot be
          // dropped by the class scanner or lost to token scoping.
          style={showOutline ? undefined : { fill: 'var(--pink)', color: 'var(--pink)' }}
          fill={showOutline ? 'none' : undefined}
          stroke={showOutline ? 'rgba(255,255,255,0.92)' : undefined}
          strokeWidth={1.5}
        />
      </span>
    </span>
  );
};
