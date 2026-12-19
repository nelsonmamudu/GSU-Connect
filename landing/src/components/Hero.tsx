import { useRef, useState, type ReactNode } from 'react';
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from 'motion/react';
import { BadgeCheck, MessageCircle } from 'lucide-react';
import type { ApkInfo, Platform } from '../lib/hooks';
import { useHydratedEntrance, useIsomorphicLayoutEffect } from '../lib/hydration';
import { AppScreen } from './AppScreens';
import { CtaMeta, PlatformSwitch, SmartCTA } from './Controls';
import { Phone } from './Phone';
import { EASE, HandNote, Rise, cx } from './ui';

/** A paper slip pinned in front of the phone. Each one drifts at its own depth. */
function Slip({
  sx,
  sy,
  depth,
  rot,
  delay,
  className,
  tone = 'bg-white',
  children,
}: {
  sx: MotionValue<number>;
  sy: MotionValue<number>;
  depth: number;
  rot: number;
  delay: number;
  className: string;
  tone?: string;
  children: ReactNode;
}) {
  const x = useTransform(sx, [-1, 1], [-depth, depth]);
  const y = useTransform(sy, [-1, 1], [-depth * 0.7, depth * 0.7]);
  const controls = useHydratedEntrance({
    from: { opacity: 0, scale: 0.7, rotate: rot * 3, y: 30 },
    to: { opacity: 1, scale: 1, rotate: rot, y: 0, transition: { delay, duration: 0.9, ease: EASE } },
  });
  return (
    <motion.div className={cx('absolute', className)} style={{ x, y }}>
      <motion.div initial={false} animate={controls}>
        <div className="animate-float" style={{ animationDelay: `${delay}s` }}>
          <div
            className={cx(
              'relative w-[190px] rounded-[14px] px-3.5 pb-3 pt-4 text-left shadow-[0_18px_34px_-14px_rgba(11,61,46,0.45)] ring-1 ring-black/[0.07]',
              tone,
            )}
          >
            <span className="absolute -top-1.5 left-1/2 h-3.5 w-3.5 -translate-x-1/2 rounded-full bg-gold shadow-[inset_-2px_-2px_0_rgba(0,0,0,0.18),0_2px_3px_rgba(0,0,0,0.25)]" />
            {children}
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

export function Hero({
  platform,
  setPlatform,
  apk,
  onGetIt,
}: {
  platform: Platform;
  setPlatform: (p: Platform) => void;
  apk: ApkInfo;
  onGetIt: (p: Platform) => void;
}) {
  const reduce = useReducedMotion();
  const [scale, setScale] = useState(0.82);
  useIsomorphicLayoutEffect(() => {
    const updateScale = () => {
      const width = window.innerWidth;
      setScale(width >= 1280 ? 1 : width >= 1024 ? 0.82 : width >= 640 ? 0.88 : width >= 390 ? 0.74 : 0.68);
    };
    updateScale();
    window.addEventListener('resize', updateScale, { passive: true });
    return () => window.removeEventListener('resize', updateScale);
  }, []);

  const ref = useRef<HTMLElement>(null);
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 80, damping: 16 });
  const sy = useSpring(my, { stiffness: 80, damping: 16 });
  const rotateY = useTransform(sx, [-1, 1], [-16, 16]);
  const rotateX = useTransform(sy, [-1, 1], [10, -10]);
  const discX = useTransform(sx, [-1, 1], [22, -22]);
  const discY = useTransform(sy, [-1, 1], [14, -14]);

  // The phone slowly turns as you scroll past the hero.
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const scrollLift = useTransform(scrollYProgress, [0, 1], [0, 60]);
  const scrollTurn = useTransform(scrollYProgress, [0, 1], [0, -22]);
  const noteControls = useHydratedEntrance({ from: { opacity: 0, y: 10, rotate: -6 }, to: { opacity: 1, y: 0, rotate: -2, transition: { duration: 0.8, ease: EASE } } });
  const paragraphControls = useHydratedEntrance({ from: { opacity: 0, y: 24 }, to: { opacity: 1, y: 0, transition: { duration: 0.9, delay: 0.5, ease: EASE } } });
  const buttonControls = useHydratedEntrance({ from: { opacity: 0, y: 24 }, to: { opacity: 1, y: 0, transition: { duration: 0.9, delay: 0.62, ease: EASE } } });
  const trustControls = useHydratedEntrance({ from: { opacity: 0 }, to: { opacity: 1, transition: { duration: 1, delay: 1, ease: EASE } } });
  const discControls = useHydratedEntrance({ from: { scale: 0.6, opacity: 0 }, to: { scale: 1, opacity: 1, transition: { duration: 1.3, delay: 0.15, ease: EASE } } });
  const phoneControls = useHydratedEntrance({
    from: { opacity: 0, y: 70, rotateY: -28, rotateX: 12 },
    to: { opacity: 1, y: 0, rotateY: 0, rotateX: 0, transition: { duration: 1.3, delay: 0.2, ease: EASE } },
  });
  const asideControls = useHydratedEntrance({ from: { opacity: 0 }, to: { opacity: 1, transition: { delay: 1.9, duration: 0.8, ease: EASE } } });
  const underlineControls = useHydratedEntrance({ from: { pathLength: 0 }, to: { pathLength: 1, transition: { delay: 1.1, duration: 0.9, ease: EASE } } });

  const onMove = (e: React.PointerEvent) => {
    if (reduce || e.pointerType === 'touch') return;
    mx.set((e.clientX / window.innerWidth - 0.5) * 2);
    my.set((e.clientY / window.innerHeight - 0.5) * 2);
  };

  return (
    <section
      id="top"
      ref={ref}
      onPointerMove={onMove}
      className="relative isolate overflow-hidden px-5 pb-20 pt-28 sm:pt-32 lg:pb-28 lg:pt-36"
    >
      {/* exercise-book ruling, fading out toward the bottom */}
      <div
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          backgroundImage:
            'repeating-linear-gradient(to bottom, transparent 0, transparent 39px, rgba(11,61,46,0.075) 39px, rgba(11,61,46,0.075) 40px)',
          maskImage: 'linear-gradient(to bottom, black 55%, transparent)',
          WebkitMaskImage: 'linear-gradient(to bottom, black 55%, transparent)',
        }}
      />
      <div className="pointer-events-none absolute inset-y-0 left-4 -z-10 w-px bg-coral/20 sm:left-[max(2rem,calc(50%-39rem))]" />

      <div className="mx-auto grid max-w-6xl items-center gap-14 lg:grid-cols-[1.08fr_0.92fr] lg:gap-6">
        <div className="text-center lg:text-left">
          <motion.div initial={false} animate={noteControls} className="flex justify-center lg:justify-start">
            <HandNote arrow="down-right" rotate={-2}>
              by GSU students, for GSU students
            </HandNote>
          </motion.div>

          <h1 className="mt-5 font-serif text-[clamp(2.5rem,5.3vw,5rem)] font-medium leading-[0.98] tracking-[-0.03em]">
            <Rise delay={0.1} className="whitespace-nowrap">Stop finding out</Rise>
            <Rise delay={0.2} className="whitespace-nowrap">about the test</Rise>
            <Rise delay={0.3} className="whitespace-nowrap">
              <span className="relative inline-block italic text-brand">
                after the test.
                <svg
                  aria-hidden
                  viewBox="0 0 300 14"
                  preserveAspectRatio="none"
                  className="absolute -bottom-[0.08em] left-0 h-[0.16em] w-full overflow-visible"
                >
                  <motion.path
                    d="M2 9 C 60 2, 120 12, 180 5 S 270 9, 298 4"
                    fill="none"
                    stroke="#f6b91a"
                    strokeWidth="5"
                    strokeLinecap="round"
                    vectorEffect="non-scaling-stroke"
                    initial={false}
                    animate={underlineControls}
                  />
                </svg>
              </span>
            </Rise>
          </h1>

          <motion.p
            initial={false}
            animate={paragraphControls}
            className="mx-auto mt-7 max-w-xl text-[clamp(1.05rem,1.6vw,1.28rem)] leading-relaxed text-ink-2 lg:mx-0"
          >
            GSU Connect puts your class chat, department notices, timetable and past questions in one free app. We
            built it because notices kept getting lost between group chats, and we were the ones losing them.
          </motion.p>

          <motion.div
            initial={false}
            animate={buttonControls}
            className="mt-9 flex flex-col items-center gap-4 lg:items-start"
          >
            <SmartCTA platform={platform} apk={apk} onGetIt={onGetIt} />
            <CtaMeta platform={platform} apk={apk} />
            <div className="mt-2 flex flex-col items-center gap-2 lg:items-start">
              <span className="font-mono text-[11.5px] font-medium uppercase tracking-[0.14em] text-ink-3/80">
                Installing on
              </span>
              <PlatformSwitch value={platform} onChange={setPlatform} id="hero" />
            </div>
          </motion.div>

          <motion.p
            initial={false}
            animate={trustControls}
            className="mx-auto mt-9 max-w-md border-l-2 border-gold pl-4 text-left text-[14.5px] leading-relaxed text-ink-2 lg:mx-0"
          >
            No ads, and we don’t sell your data. A person reviews every new account before it joins, so it isn’t
            open to just anyone.
          </motion.p>
        </div>

        {/* 3D stage */}
        <div className="relative mx-auto flex w-full justify-center py-6" style={{ perspective: 1500 }}>
          {/* flat gold disc and ring, the same shapes as the connect card */}
          <motion.div
            aria-hidden
            style={reduce ? undefined : { x: discX, y: discY }}
            className="pointer-events-none absolute left-1/2 top-1/2 -z-10 aspect-square w-[min(92vw,470px)] -translate-x-1/2 -translate-y-1/2"
          >
            <motion.div
              initial={false}
              animate={discControls}
              className="h-full w-full rounded-full bg-gold"
            />
            <div className="absolute inset-[-7%] animate-spin-slow rounded-full border border-dashed border-brand-deep/35" />
          </motion.div>

          <motion.div
            initial={false}
            animate={phoneControls}
            style={{ transformStyle: 'preserve-3d' }}
            className="relative"
          >
            <motion.div
              style={
                reduce
                  ? undefined
                  : { transformPerspective: 1400, rotateX, rotateY, y: scrollLift, transformStyle: 'preserve-3d' }
              }
              className="relative"
            >
              <motion.div style={reduce ? undefined : { rotateZ: scrollTurn }}>
                <div className="animate-float-slow">
                  <Phone scale={scale}>
                    <AppScreen screen="pulse" />
                  </Phone>
                </div>
              </motion.div>

              <Slip sx={sx} sy={sy} depth={34} rot={-4} delay={0.9} className="-left-4 top-[1%] hidden xl:block xl:-left-32">
                <div className="flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-wide text-ink-3">
                  Registry <BadgeCheck size={12} className="text-sky" /> · 12m
                </div>
                <div className="mt-1 font-serif text-[17px] font-semibold leading-tight">Exam timetable is out</div>
              </Slip>

              <Slip sx={sx} sy={sy} depth={52} rot={3} delay={1.15} className="-right-3 top-[44%] hidden xl:block xl:-right-36" tone="bg-brand-deep text-white">
                <div className="flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-wide text-mint">
                  <MessageCircle size={12} /> CSC 300 · Class
                </div>
                <div className="mt-1 text-[13.5px] font-semibold leading-snug">Hauwa: Lab moved to Thursday</div>
                <span className="mt-1.5 inline-block rounded-full bg-gold px-2 py-0.5 text-[10px] font-bold text-ink">12 new</span>
              </Slip>

              <Slip sx={sx} sy={sy} depth={24} rot={-2} delay={1.4} className="-left-2 bottom-[10%] hidden xl:block xl:-left-20" tone="bg-gold-soft">
                <div className="font-mono text-[10.5px] uppercase tracking-wide text-gold-ink">Deadline · tomorrow</div>
                <div className="mt-1 text-[14px] font-semibold leading-snug">CSC 305 assignment, 11:59 PM</div>
              </Slip>
            </motion.div>
          </motion.div>

          <motion.div
            initial={false}
            animate={asideControls}
            className="absolute -top-12 right-2 hidden xl:block"
          >
            <HandNote arrow="down-left" rotate={4}>
              the badge means it’s official
            </HandNote>
          </motion.div>

          {/* ground shadow */}
          <div
            aria-hidden
            className="pointer-events-none absolute bottom-0 left-1/2 -z-10 h-6 w-[60%] -translate-x-1/2 rounded-[50%] bg-brand-deep/25 blur-xl"
          />
        </div>
      </div>
    </section>
  );
}
