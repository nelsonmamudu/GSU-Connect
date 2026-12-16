import { useRef } from 'react';
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from 'motion/react';
import { BadgeCheck } from 'lucide-react';
import { HandNote } from './ui';

interface Chat {
  x: number; // left, % of the field
  y: number; // top, % of the field
  rot: number;
  z: number;
  group: string;
  text: string;
  hot?: boolean;
  hideSmall?: boolean;
}

const CHATS: Chat[] = [
  { x: 3, y: 3, rot: -4, z: 60, group: 'CSC 300 (main)', text: 'who has the new timetable??' },
  { x: 36, y: 0, rot: 3, z: -80, group: 'Class of 2024', text: 'Good morning house 🙏' },
  { x: 66, y: 5, rot: -2, z: 110, group: 'MTH 301 study', text: 'pls is there test today' },
  { x: 12, y: 29, rot: 4, z: -120, group: 'Hostel B', text: 'Sent in the wrong group, sorry' },
  { x: 50, y: 26, rot: -3, z: 40, group: 'CSC 300 (gist)', text: 'Admins please remove this person' },
  { x: 74, y: 34, rot: 5, z: -60, group: 'Dept. updates', text: 'Anybody with BCH 301 past questions?', hideSmall: true },
  { x: 1, y: 55, rot: -5, z: 90, group: 'Class of 2024', text: 'Seen 👀' },
  { x: 30, y: 50, rot: 2, z: -30, group: 'Registration help', text: 'Portal is down again' },
  { x: 58, y: 58, rot: -4, z: 130, group: 'CSC 300 (gist)', text: 'Who is taking attendance?' },
  { x: 76, y: 70, rot: 3, z: -100, group: 'Hostel B', text: 'pls drop your numbers', hideSmall: true },
  { x: 14, y: 76, rot: -2, z: 20, group: 'MTH 301 study', text: 'Hmm. Which course?' },
  { x: 42, y: 80, rot: 2, z: 70, group: 'CSC 300 (main)', text: 'Lab has been moved o', hot: true },
];

function Bubble({ c, p }: { c: Chat; p: MotionValue<number> }) {
  const opacity = useTransform(p, [0, c.hot ? 0.46 : 0.36, c.hot ? 0.6 : 0.54], [1, 1, 0]);
  const left = useTransform(p, [0.1, 0.6], [`${c.x}%`, '38%']);
  const top = useTransform(p, [0.1, 0.6], [`${c.y}%`, '42%']);
  const scale = useTransform(p, [0, 0.1, 0.6], [1, 1, 0.45]);
  const rotate = useTransform(p, [0.1, 0.6], [c.rot, 0]);
  const blurPx = useTransform(p, [0.3, 0.58], [0, 6]);
  const filter = useMotionTemplate`blur(${blurPx}px)`;

  return (
    <motion.div
      style={{ left, top, opacity, scale, rotate, filter, z: c.z }}
      className={`absolute w-[min(46vw,210px)] ${c.hideSmall ? 'hidden sm:block' : ''}`}
    >
      <div
        className={
          c.hot
            ? 'rounded-2xl rounded-bl-md bg-gold px-3.5 py-2.5 text-ink shadow-[0_18px_30px_-14px_rgba(122,82,0,0.6)] ring-1 ring-gold-ink/20'
            : 'rounded-2xl rounded-bl-md bg-white/[0.08] px-3.5 py-2.5 text-white shadow-[0_18px_30px_-14px_rgba(0,0,0,0.7)] ring-1 ring-white/12'
        }
      >
        <div className={`font-mono text-[9.5px] uppercase tracking-wider ${c.hot ? 'text-gold-ink' : 'text-mint/80'}`}>
          {c.group}
        </div>
        <div className="mt-0.5 text-[14px] leading-snug">{c.text}</div>
      </div>
    </motion.div>
  );
}

/**
 * Scroll-scrubbed story: the group-chat noise we all know, then the same message as one clean, verified notice.
 */
export function Problem() {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  const p = useSpring(scrollYProgress, { stiffness: 110, damping: 26, mass: 0.35 });

  // pointer parallax on top of the scroll-driven tilt
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const smx = useSpring(mx, { stiffness: 70, damping: 16 });
  const smy = useSpring(my, { stiffness: 70, damping: 16 });
  const fieldRotY = useTransform(smx, [-1, 1], [-9, 9]);
  const scrollRotX = useTransform(p, [0, 0.6], [14, 0]);
  const fieldRotX = useTransform([scrollRotX, smy] as MotionValue<number>[], ([a, b]: number[]) => a - b * 6);

  const textA = useTransform(p, [0, 0.36, 0.46], [1, 1, 0]);
  const textAy = useTransform(p, [0.36, 0.46], [0, -24]);
  const textB = useTransform(p, [0.56, 0.68], [0, 1]);
  const textBy = useTransform(p, [0.56, 0.68], [24, 0]);

  const cardOp = useTransform(p, [0.5, 0.66], [0, 1]);
  const cardScale = useTransform(p, [0.5, 0.7], [0.7, 1]);
  const cardRotX = useTransform(p, [0.5, 0.72], [28, 0]);
  const cardY = useTransform(p, [0.5, 0.7], [40, 0]);

  return (
    <section
      id="problem"
      ref={ref}
      className="relative bg-night text-white"
      style={{ height: reduce ? 'auto' : '300vh' }}
      onPointerMove={(e) => {
        if (reduce || e.pointerType === 'touch') return;
        mx.set((e.clientX / window.innerWidth - 0.5) * 2);
        my.set((e.clientY / window.innerHeight - 0.5) * 2);
      }}
    >
      <div className="sticky top-0 flex h-[100svh] flex-col items-center overflow-hidden px-5 pt-24 sm:pt-28">
        <div className="pointer-events-none absolute left-1/2 top-[58%] h-[60vh] w-[60vh] -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand/20 blur-[110px]" />

        {/* headline: before / after */}
        <div className="relative z-10 h-[8.5rem] w-full max-w-3xl text-center sm:h-[9.5rem]">
          {reduce ? (
            <div>
              <h2 className="font-serif text-[clamp(1.9rem,5vw,3.6rem)] font-medium leading-[1.03] tracking-[-0.025em]">
                The lab moved. <span className="italic text-gold">The notice had a name on it.</span>
              </h2>
            </div>
          ) : (
            <>
              <motion.div style={{ opacity: textA, y: textAy }} className="absolute inset-0">
                <HandNote tone="light" rotate={-2} className="mb-2">
                  Tuesday, 9:40 AM
                </HandNote>
                <h2 className="font-serif text-[clamp(1.9rem,5vw,3.6rem)] font-medium leading-[1.03] tracking-[-0.025em]">
                  Somebody said the lab moved.
                  <br />
                  <span className="italic text-white/55">Somewhere in there.</span>
                </h2>
              </motion.div>
              <motion.div style={{ opacity: textB, y: textBy }} className="absolute inset-0">
                <HandNote tone="light" rotate={-2} className="mb-2">
                  same message, one place
                </HandNote>
                <h2 className="font-serif text-[clamp(1.9rem,5vw,3.6rem)] font-medium leading-[1.03] tracking-[-0.025em]">
                  Oh. It was a notice,
                  <br />
                  <span className="italic text-gold">with a name on it.</span>
                </h2>
              </motion.div>
            </>
          )}
        </div>

        {/* 3D field */}
        <div className="relative mt-2 w-full max-w-5xl flex-1" style={{ perspective: 1100 }}>
          <motion.div
            className="absolute inset-x-0 bottom-[6%] top-0"
            style={reduce ? undefined : { rotateX: fieldRotX, rotateY: fieldRotY, transformStyle: 'preserve-3d' }}
          >
            {!reduce && CHATS.map((c) => <Bubble key={c.text} c={c} p={p} />)}

            <motion.div
              style={reduce ? undefined : { opacity: cardOp, scale: cardScale, rotateX: cardRotX, y: cardY }}
              className="absolute inset-x-0 top-[20%] mx-auto w-[min(88vw,430px)]"
            >
              <div className="rounded-[26px] bg-white p-5 text-ink shadow-[0_50px_90px_-30px_rgba(0,0,0,0.8)] ring-1 ring-white/20 sm:p-6">
                <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-ink-3">
                  Dept. of Computer Science
                  <BadgeCheck size={15} className="text-sky" />
                  <span className="ml-auto rounded-full bg-gold-soft px-2 py-0.5 text-[10px] font-bold text-gold-ink">Notice</span>
                </div>
                <h3 className="mt-3 font-serif text-[clamp(1.5rem,3.4vw,2rem)] font-medium leading-[1.08] tracking-tight">
                  CSC 300 lab has moved to Thursday.
                </h3>
                <p className="mt-2 text-[15px] leading-relaxed text-ink-3">10:00 AM, Computer Lab 2.</p>
                <div className="mt-4 border-t border-black/[0.07] pt-3 text-[12px] text-ink-3">
                  Posted 9:40 AM · Verified source
                </div>
              </div>
            </motion.div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
