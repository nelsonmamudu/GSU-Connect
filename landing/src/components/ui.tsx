import { useRef, type ReactNode } from 'react';
import { motion, useInView, useMotionValue, useReducedMotion, useSpring, useTransform } from 'motion/react';
import { useHydratedEntrance } from '../lib/hydration';
import { PLACEHOLDERS, SHOW_PLACEHOLDER_TAGS } from '../lib/config';
const iconUrl = '/landing/icon.png';

export const EASE = [0.2, 0.9, 0.25, 1] as const;

export function cx(...c: Array<string | false | null | undefined>) {
  return c.filter(Boolean).join(' ');
}

export function Reveal({
  children,
  delay = 0,
  y = 28,
  className,
}: {
  children: ReactNode;
  delay?: number;
  y?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: '-70px' });
  const controls = useHydratedEntrance({
    from: { opacity: 0, y },
    to: { opacity: 1, y: 0, transition: { duration: 0.8, delay, ease: EASE } },
    active: inView,
  });

  return (
    <motion.div ref={ref} className={className} initial={false} animate={controls}>
      {children}
    </motion.div>
  );
}

/** One line of a headline that rises out of a mask. */
export function Rise({
  children,
  delay = 0,
  className,
  inView = false,
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
  inView?: boolean;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const isInView = useInView(ref, { once: true, margin: '-60px' });
  const controls = useHydratedEntrance({
    from: { y: '112%' },
    to: { y: 0, transition: { duration: 1, delay, ease: EASE } },
    active: inView ? isInView : true,
  });
  return (
    <span className="block overflow-hidden pb-[0.14em] -mb-[0.14em]">
      <motion.span
        ref={ref}
        className={cx('block', className)}
        initial={false}
        animate={controls}
      >
        {children}
      </motion.span>
    </span>
  );
}

/** Pulls toward the cursor a few pixels. Desktop only, off with Reduce Motion. */
export function Magnetic({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const x = useSpring(useMotionValue(0), { stiffness: 220, damping: 16, mass: 0.4 });
  const y = useSpring(useMotionValue(0), { stiffness: 220, damping: 16, mass: 0.4 });
  return (
    <motion.div
      ref={ref}
      style={{ x, y }}
      className={className}
      onPointerMove={(e) => {
        if (reduce || e.pointerType === 'touch' || !ref.current) return;
        const r = ref.current.getBoundingClientRect();
        x.set((e.clientX - (r.left + r.width / 2)) * 0.14);
        y.set((e.clientY - (r.top + r.height / 2)) * 0.2);
      }}
      onPointerLeave={() => {
        x.set(0);
        y.set(0);
      }}
    >
      {children}
    </motion.div>
  );
}

export function AppIcon({ size = 40, className }: { size?: number; className?: string }) {
  return (
    <img
      src={iconUrl}
      alt=""
      width={size}
      height={size}
      draggable={false}
      fetchPriority="high"
      className={cx('select-none', className)}
      style={{ width: size, height: size, borderRadius: size * 0.225 }}
    />
  );
}

/** Small tag on every placeholder photo. Says what to swap it for. See the "Image notes" panel. */
export function SampleTag({ n, label, dark = true }: { n: number; label?: string; dark?: boolean }) {
  if (!SHOW_PLACEHOLDER_TAGS) return null;
  const info = PLACEHOLDERS.find((p) => p.n === n);
  return (
    <span
      title={info?.find}
      className={cx(
        'sample-tag pointer-events-none absolute left-2.5 top-2.5 z-20 max-w-[calc(100%-1.25rem)] rounded-md px-2 py-1 font-mono text-[9.5px] font-semibold uppercase leading-tight tracking-wider backdrop-blur-md',
        dark ? 'bg-black/65 text-white' : 'bg-white/90 text-ink',
      )}
    >
      <span className="text-gold">Sample #{n}</span>
      {label ? ` · ${label}` : ''}
      <span className="block font-normal normal-case tracking-normal opacity-80">Swap for a real photo</span>
    </span>
  );
}

/** A handwritten margin note with an optional hand-drawn arrow. */
export function HandNote({
  children,
  className,
  arrow,
  tone = 'brand',
  rotate = -3,
}: {
  children: ReactNode;
  className?: string;
  arrow?: 'down-left' | 'down-right' | 'right' | 'left' | 'up-right';
  tone?: 'brand' | 'gold' | 'light';
  rotate?: number;
}) {
  const color = tone === 'gold' ? 'text-gold-ink' : tone === 'light' ? 'text-gold' : 'text-brand';
  const paths: Record<string, string> = {
    'down-left': 'M70 4 C 62 30, 40 40, 10 46 M10 46 L 22 36 M10 46 L 24 52',
    'down-right': 'M6 4 C 14 30, 36 40, 66 46 M66 46 L 54 36 M66 46 L 52 52',
    right: 'M4 28 C 26 10, 50 10, 74 26 M74 26 L 62 20 M74 26 L 64 36',
    left: 'M76 28 C 54 10, 30 10, 6 26 M6 26 L 18 20 M6 26 L 16 36',
    'up-right': 'M6 50 C 20 24, 40 12, 70 6 M70 6 L 58 6 M70 6 L 62 17',
  };
  return (
    <span
      className={cx('pointer-events-none inline-flex select-none items-end gap-1 font-hand text-[clamp(1.25rem,2vw,1.6rem)] leading-none', color, className)}
      style={{ transform: `rotate(${rotate}deg)` }}
    >
      {arrow === 'left' || arrow === 'down-left' ? (
        <svg aria-hidden viewBox="0 0 80 56" className="h-9 w-12 shrink-0 overflow-visible" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d={paths[arrow]} />
        </svg>
      ) : null}
      <span>{children}</span>
      {arrow === 'right' || arrow === 'down-right' || arrow === 'up-right' ? (
        <svg aria-hidden viewBox="0 0 80 56" className="h-9 w-12 shrink-0 overflow-visible" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d={paths[arrow]} />
        </svg>
      ) : null}
    </span>
  );
}

/** Tilts toward the pointer in 3D. Desktop only, off with Reduce Motion. */
export function Tilt3D({
  children,
  className,
  max = 7,
}: {
  children: ReactNode;
  className?: string;
  max?: number;
}) {
  const reduce = useReducedMotion();
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 160, damping: 18 });
  const sy = useSpring(my, { stiffness: 160, damping: 18 });
  const rotateY = useTransform(sx, [-0.5, 0.5], [-max, max]);
  const rotateX = useTransform(sy, [-0.5, 0.5], [max, -max]);
  return (
    <div style={{ perspective: 1100 }} className={className}>
      <motion.div
        style={reduce ? undefined : { rotateX, rotateY, transformStyle: 'preserve-3d' }}
        onPointerMove={(e) => {
          if (reduce || e.pointerType === 'touch') return;
          const r = e.currentTarget.getBoundingClientRect();
          mx.set((e.clientX - r.left) / r.width - 0.5);
          my.set((e.clientY - r.top) / r.height - 0.5);
        }}
        onPointerLeave={() => {
          mx.set(0);
          my.set(0);
        }}
        className="h-full"
      >
        {children}
      </motion.div>
    </div>
  );
}

export function Eyebrow({
  children,
  light,
  className,
  n,
}: {
  children: ReactNode;
  light?: boolean;
  className?: string;
  n?: string;
}) {
  return (
    <p
      className={cx(
        'mb-5 flex items-center gap-3 font-mono text-[12px] font-medium uppercase tracking-[0.16em]',
        light ? 'text-mint' : 'text-brand',
        className,
      )}
    >
      <i className={cx('block h-px w-7', light ? 'bg-mint/60' : 'bg-brand/50')} />
      {children}
      {n && <span className={cx('tabular-nums', light ? 'text-white/45' : 'text-ink-3')}>{n}</span>}
    </p>
  );
}

export function SectionTitle({
  eyebrow,
  n,
  title,
  sub,
  light,
  center = true,
}: {
  eyebrow?: string;
  n?: string;
  title: ReactNode;
  sub?: ReactNode;
  light?: boolean;
  center?: boolean;
}) {
  return (
    <div className={cx('mx-auto max-w-3xl', center && 'text-center')}>
      {eyebrow && (
        <Reveal>
          <Eyebrow light={light} n={n} className={center ? 'justify-center' : ''}>
            {eyebrow}
          </Eyebrow>
        </Reveal>
      )}
      <Reveal delay={0.05}>
        <h2
          className={cx(
            'font-serif text-[clamp(2.3rem,5.6vw,4.3rem)] font-medium leading-[1] tracking-[-0.025em]',
            light ? 'text-white' : 'text-ink',
          )}
        >
          {title}
        </h2>
      </Reveal>
      {sub && (
        <Reveal delay={0.12}>
          <p className={cx('mt-5 text-[clamp(1.02rem,1.5vw,1.2rem)] leading-relaxed', light ? 'text-white/70' : 'text-ink-3')}>
            {sub}
          </p>
        </Reveal>
      )}
    </div>
  );
}

export const btnPrimary =
  'group relative inline-flex items-center justify-center gap-2.5 rounded-full bg-brand px-7 py-4 text-[17px] font-semibold text-white shadow-[0_10px_24px_-12px_rgba(10,122,79,0.8)] transition-all duration-300 hover:bg-[#096b45] hover:shadow-[0_16px_32px_-12px_rgba(10,122,79,0.8)] active:scale-[0.97]';
export const btnGhost =
  'inline-flex items-center justify-center gap-2 rounded-full bg-ink/[0.06] px-6 py-4 text-[17px] font-semibold text-ink transition-all duration-300 hover:bg-ink/[0.1] active:scale-[0.97]';
export const btnGhostDark =
  'inline-flex items-center justify-center gap-2 rounded-full bg-white/10 px-6 py-4 text-[17px] font-semibold text-white ring-1 ring-white/15 transition-all duration-300 hover:bg-white/15 active:scale-[0.97]';
export const btnGold =
  'group inline-flex items-center justify-center gap-2.5 rounded-full bg-gold px-7 py-4 text-[17px] font-semibold text-ink shadow-[0_10px_24px_-12px_rgba(246,185,26,0.9)] transition-all duration-300 hover:brightness-105 active:scale-[0.97]';
