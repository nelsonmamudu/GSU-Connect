import { useRef, useState } from 'react';
import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useScroll, useSpring, useTransform } from 'motion/react';
import { Activity, Check, Compass, Library, MessageCircle } from 'lucide-react';
import { useMediaQuery } from '../lib/hooks';
import { AppScreen, type ScreenKey } from './AppScreens';
import { Phone } from './Phone';
import { EASE, Eyebrow, cx } from './ui';

const STEPS: Array<{
  key: ScreenKey;
  label: string;
  icon: typeof Activity;
  title: string;
  body: string;
  points: string[];
  glow: string;
}> = [
  {
    key: 'pulse',
    label: 'Pulse',
    icon: Activity,
    title: 'Official notices go first.',
    body: 'Your feed puts notices from verified sources at the top and shows where each one came from. A Registry notice never looks like somebody’s guess. Gist and Moments sit underneath.',
    points: ['Verified sources get a badge', 'Post a Moment in a few taps', 'Whispers: anonymous gist, moderated'],
    glow: 'from-brand/35 to-gold/15',
  },
  {
    key: 'chats',
    label: 'Chats',
    icon: MessageCircle,
    title: 'Your whole class, one thread.',
    body: 'Rooms for your department and level, study groups, and DMs. “Lab moved” stops getting buried under 400 other messages.',
    points: ['Class and department rooms', 'Voice notes and file sharing', 'Photos shrink before they send'],
    glow: 'from-brand-2/35 to-sky/15',
  },
  {
    key: 'campus',
    label: 'Campus',
    icon: Library,
    title: 'What you check every morning.',
    body: 'Timetable, calendar and deadline reminders live together. The study library and a GPA calculator on the GSU grading scale are one tap away.',
    points: ['Timetable and deadline reminders', 'Study files you can save offline', 'GPA calculator on the GSU scale'],
    glow: 'from-gold/30 to-brand/20',
  },
  {
    key: 'explore',
    label: 'Explore',
    icon: Compass,
    title: 'Find people on your course.',
    body: 'Search for classmates by department and level. Look for a study partner or a mentor, and say hi in one tap.',
    points: ['Verified profiles', 'Directory by department and level', 'Rides and a marketplace are coming'],
    glow: 'from-sky/25 to-brand/25',
  },
];

export function Showcase() {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const wide = useMediaQuery('(min-width: 1024px)');
  const tall = useMediaQuery('(min-height: 760px)');
  const short = useMediaQuery('(max-height: 700px)');
  const scale = wide ? 1 : short ? 0.5 : tall ? 0.68 : 0.58;
  const [active, setActive] = useState(0);

  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  const smooth = useSpring(scrollYProgress, { stiffness: 90, damping: 24, mass: 0.4 });
  const rotateY = useTransform(smooth, [0, 0.25, 0.5, 0.75, 1], [-18, 12, -12, 14, -10]);
  const rotateX = useTransform(smooth, [0, 0.5, 1], [6, -3, 6]);
  const progress = useTransform(smooth, [0, 1], ['0%', '100%']);

  useMotionValueEvent(scrollYProgress, 'change', (v) => {
    const i = Math.min(STEPS.length - 1, Math.max(0, Math.floor(v * STEPS.length)));
    setActive((p) => (p === i ? p : i));
  });

  const goTo = (i: number) => {
    const el = ref.current;
    if (!el) return;
    const top = el.offsetTop + ((el.offsetHeight - window.innerHeight) * (i + 0.5)) / STEPS.length;
    window.scrollTo({ top, behavior: 'smooth' });
  };

  const step = STEPS[active];

  return (
    <section id="showcase" ref={ref} className="relative bg-night text-white" style={{ height: `${STEPS.length * 105}vh` }}>
      <div className="sticky top-0 flex h-[100svh] items-center overflow-hidden px-5">
        <AnimatePresence mode="sync">
          <motion.div
            key={step.key}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.9 }}
            className={cx('pointer-events-none absolute right-[-8%] top-1/2 h-[64vh] w-[64vh] -translate-y-1/2 rounded-full bg-gradient-to-br blur-[120px]', step.glow)}
          />
        </AnimatePresence>
        {/* giant step number */}
        <AnimatePresence mode="wait">
          <motion.div
            key={step.key + 'n'}
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -40 }}
            transition={{ duration: 0.6, ease: EASE }}
            aria-hidden
            className="pointer-events-none absolute bottom-[-6vh] left-3 select-none font-serif text-[clamp(10rem,28vw,24rem)] font-medium italic leading-none text-white/[0.04]"
          >
            0{active + 1}
          </motion.div>
        </AnimatePresence>

        <div className="relative mx-auto grid w-full max-w-6xl items-center gap-4 pt-16 lg:grid-cols-2 lg:gap-10 lg:pt-0">
          {/* phone on top for mobile, right on desktop */}
          <div className="order-1 flex justify-center lg:order-2" style={{ perspective: 1600 }}>
            <motion.div style={reduce ? undefined : { transformPerspective: 1600, rotateY, rotateX, transformStyle: 'preserve-3d' }}>
              <Phone scale={scale}>
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.div
                    key={step.key}
                    className="absolute inset-0"
                    initial={{ opacity: 0, scale: 1.06, filter: 'blur(8px)' }}
                    animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
                    exit={{ opacity: 0, scale: 0.96, filter: 'blur(6px)' }}
                    transition={{ duration: 0.55, ease: EASE }}
                  >
                    <AppScreen screen={step.key} />
                  </motion.div>
                </AnimatePresence>
              </Phone>
            </motion.div>
          </div>

          <div className="order-2 lg:order-1">
            <Eyebrow light n={`0${active + 1} / 04`} className="hidden lg:flex">
              Inside the app
            </Eyebrow>

            <div className="min-h-[200px] sm:min-h-[220px] lg:min-h-[340px]">
              <AnimatePresence mode="wait">
                <motion.div
                  key={step.key}
                  initial={{ opacity: 0, y: 26 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -18 }}
                  transition={{ duration: 0.45, ease: EASE }}
                >
                  <div className="mb-2 flex items-center gap-2 text-mint lg:mb-4">
                    <step.icon size={18} />
                    <span className="font-mono text-[13px] font-medium uppercase tracking-[0.14em]">{step.label}</span>
                  </div>
                  <h2 className="font-serif text-[clamp(1.9rem,5.4vw,3.8rem)] font-medium leading-[1.02] tracking-[-0.02em]">
                    {step.title}
                  </h2>
                  <p className="mt-3 max-w-md text-[clamp(0.95rem,1.4vw,1.15rem)] leading-relaxed text-white/65 lg:mt-5">
                    {step.body}
                  </p>
                  <ul className="mt-5 hidden space-y-2.5 lg:block">
                    {step.points.map((p) => (
                      <li key={p} className="flex items-center gap-3 text-[15.5px] text-white/85">
                        <span className="grid h-5 w-5 place-items-center rounded-full bg-mint/15 text-mint">
                          <Check size={12} strokeWidth={3} />
                        </span>
                        {p}
                      </li>
                    ))}
                  </ul>
                </motion.div>
              </AnimatePresence>
            </div>

            <div className="mt-4 flex items-center gap-2 lg:mt-8">
              {STEPS.map((s, i) => (
                <button
                  key={s.key}
                  onClick={() => goTo(i)}
                  aria-label={`Show ${s.label}`}
                  className={cx(
                    'flex min-h-[44px] items-center gap-1.5 rounded-full px-3.5 py-2 text-[13px] font-semibold transition-all',
                    i === active ? 'bg-white text-ink' : 'bg-white/10 text-white/65 hover:bg-white/15',
                  )}
                >
                  <s.icon size={14} />
                  <span className={cx(i === active ? 'inline' : 'hidden sm:inline')}>{s.label}</span>
                </button>
              ))}
            </div>
            <div className="mt-4 hidden h-[3px] w-full max-w-xs overflow-hidden rounded-full bg-white/10 lg:block">
              <motion.div style={{ width: progress }} className="h-full rounded-full bg-gradient-to-r from-mint to-gold" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

const ITEMS: Array<[string, string, string]> = [
  ['09:12', 'Registry', 'Second-semester exam timetable is out'],
  ['09:40', 'CSC 300', 'Lab moved to Thursday'],
  ['10:05', 'MTH 301', 'Handout uploaded to the library'],
  ['11:30', 'Hostel B', 'Water is back on'],
  ['12:15', 'GST 111', 'Notes added for week 6'],
  ['13:02', 'CSC 305', 'Assignment due 11:59 PM'],
  ['14:20', 'Student Affairs', 'Hostel allocation portal opens Monday'],
];

/** A slow news ticker of sample notices. Decorative, so hidden from screen readers. */
export function Marquee() {
  const row = [...ITEMS, ...ITEMS];
  return (
    <div className="relative overflow-hidden bg-brand-deep py-4 text-white" aria-hidden>
      <div className="flex w-max animate-marquee gap-12 whitespace-nowrap">
        {row.map(([t, src, msg], i) => (
          <span key={i} className="flex items-center gap-3 text-[15px]">
            <span className="font-mono text-[12px] text-mint">{t}</span>
            <span className="font-mono text-[12px] font-medium uppercase tracking-wider text-gold">{src}</span>
            <span className="text-white/85">{msg}</span>
            <i className="ml-9 block h-1.5 w-1.5 rotate-45 bg-white/25" />
          </span>
        ))}
      </div>
      <div className="pointer-events-none absolute inset-y-0 left-0 w-20 bg-gradient-to-r from-brand-deep to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-20 bg-gradient-to-l from-brand-deep to-transparent" />
    </div>
  );
}
