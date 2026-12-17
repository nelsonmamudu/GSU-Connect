import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { animate, motion, useInView, useMotionValue, useReducedMotion, useScroll, useSpring } from 'motion/react';
import { BadgeCheck, Download, EyeOff, Lock, Sparkles } from 'lucide-react';
import campusPapers from '../assets/campus-papers.jpg';
import { EASE, HandNote, Reveal, SampleTag, SectionTitle, Tilt3D, cx } from './ui';

/** One entry on the timeline: a time, a plain title, a sentence or two, and something you can poke. */
function Moment({
  time,
  tag,
  title,
  children,
  demo,
}: {
  time: string;
  tag: string;
  title: ReactNode;
  children: ReactNode;
  demo: ReactNode;
}) {
  return (
    <motion.article
      initial={{ opacity: 0, y: 44 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-80px' }}
      transition={{ duration: 0.9, ease: EASE }}
      className="relative pb-20 pl-12 last:pb-4 sm:pb-28 lg:grid lg:grid-cols-[150px_1fr] lg:gap-x-[60px] lg:pl-0"
    >
      {/* dot on the line */}
      <span className="absolute left-[11px] top-2 grid h-3.5 w-3.5 place-items-center rounded-full bg-paper ring-2 ring-brand lg:left-[163px] lg:top-6">
        <i className="block h-1.5 w-1.5 rounded-full bg-brand" />
      </span>

      <div className="mb-4 lg:mb-0 lg:pt-1 lg:text-right">
        <div className="font-serif text-[clamp(2.4rem,4.4vw,3.4rem)] font-medium italic leading-none tracking-[-0.03em] text-ink tabular-nums">
          {time}
        </div>
        <div className="mt-2 font-mono text-[11.5px] font-medium uppercase tracking-[0.16em] text-brand">{tag}</div>
      </div>

      <div className="grid gap-7 lg:grid-cols-[0.85fr_1.15fr] lg:items-center lg:gap-10">
        <div>
          <h3 className="font-serif text-[clamp(1.7rem,3vw,2.4rem)] font-medium leading-[1.05] tracking-[-0.02em] text-ink">
            {title}
          </h3>
          <p className="mt-3 max-w-md text-[16px] leading-relaxed text-ink-3">{children}</p>
        </div>
        <Tilt3D max={5}>{demo}</Tilt3D>
      </div>
    </motion.article>
  );
}

/* ---------- GPA calculator you can actually poke ---------- */

const GRADES = ['A', 'B', 'C', 'D', 'E', 'F'] as const;
const POINTS: Record<(typeof GRADES)[number], number> = { A: 5, B: 4, C: 3, D: 2, E: 1, F: 0 };
const COURSES = [
  { code: 'CSC 305', units: 4 },
  { code: 'MTH 301', units: 3 },
  { code: 'STA 301', units: 3 },
  { code: 'GST 301', units: 2 },
];

function GpaDemo() {
  const [g, setG] = useState<number[]>([0, 1, 0, 1]);
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: '-40px' });
  const reduce = useReducedMotion();
  const gpa = useMemo(() => {
    const units = COURSES.reduce((s, c) => s + c.units, 0);
    return COURSES.reduce((s, c, i) => s + c.units * POINTS[GRADES[g[i]]], 0) / units;
  }, [g]);

  const mv = useMotionValue(0);
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (!inView) return;
    const c = animate(mv, gpa, { duration: reduce ? 0 : 0.9, ease: EASE, onUpdate: setShown });
    return () => c.stop();
  }, [gpa, inView, mv, reduce]);

  return (
    <div ref={ref}>
      <div className="flex items-end justify-between gap-4">
        <div>
          <div className="font-serif text-[clamp(3.4rem,6.5vw,4.6rem)] font-medium leading-[0.9] tracking-[-0.03em] text-ink">
            {shown.toFixed(2)}
          </div>
          <div className="mt-2 font-mono text-[11.5px] uppercase tracking-wider text-gold-ink">sample GPA · out of 5.00</div>
        </div>
        <svg viewBox="0 0 80 80" className="h-[72px] w-[72px] shrink-0 -rotate-90">
          <circle cx="40" cy="40" r="32" fill="none" stroke="rgba(122,82,0,0.15)" strokeWidth="9" />
          <circle
            cx="40"
            cy="40"
            r="32"
            fill="none"
            stroke="#0a7a4f"
            strokeWidth="9"
            strokeLinecap="round"
            strokeDasharray="201"
            strokeDashoffset={201 * (1 - shown / 5)}
          />
        </svg>
      </div>
      <div className="mt-5 space-y-1.5">
        {COURSES.map((c, i) => (
          <div key={c.code} className="flex items-center justify-between rounded-xl bg-white/70 px-3 py-2 text-[13.5px]">
            <span className="font-semibold">{c.code}</span>
            <span className="font-mono text-[12px] text-ink-3">{c.units} units</span>
            <button
              onClick={() => setG((p) => p.map((v, k) => (k === i ? (v + 1) % GRADES.length : v)))}
              aria-label={`${c.code} grade ${GRADES[g[i]]}. Tap to change.`}
              className="grid h-11 w-11 place-items-center rounded-lg bg-brand font-bold text-white transition-transform active:scale-90"
            >
              {GRADES[g[i]]}
            </button>
          </div>
        ))}
      </div>
      <p className="mt-3 text-[12.5px] text-gold-ink/90">Tap a grade to change it. Sample courses, not real results.</p>
    </div>
  );
}

function TypingBubbles() {
  const msgs = [
    { me: false, t: 'Lab moved to Thursday 🙌', n: 'Hauwa' },
    { me: true, t: 'Thanks! Is it still 10am?' },
    { me: false, t: 'Yes, Computer Lab 2', n: 'Hauwa' },
  ];
  return (
    <div className="mt-6 space-y-2.5">
      {msgs.map((m, i) => (
        <motion.div
          key={i}
          initial={{ opacity: 0, y: 14, scale: 0.9 }}
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          viewport={{ once: true }}
          transition={{ delay: 0.5 + i * 0.55, duration: 0.5, ease: EASE }}
          className={cx('flex', m.me ? 'justify-end' : 'justify-start')}
        >
          <div
            className={cx(
              'max-w-[78%] rounded-[20px] px-4 py-2.5 text-[14.5px]',
              m.me ? 'rounded-br-md bg-white text-ink' : 'rounded-bl-md bg-white/12 text-white ring-1 ring-white/15',
            )}
          >
            {!m.me && <div className="mb-0.5 text-[11px] font-bold text-mint">{m.n}</div>}
            {m.t}
          </div>
        </motion.div>
      ))}
      <motion.div
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true }}
        transition={{ delay: 2.3 }}
        className="flex w-fit items-center gap-1 rounded-[20px] rounded-bl-md bg-white/12 px-4 py-3 ring-1 ring-white/15"
      >
        {[0, 1, 2].map((d) => (
          <motion.i
            key={d}
            className="block h-1.5 w-1.5 rounded-full bg-white/80"
            animate={{ opacity: [0.3, 1, 0.3], y: [0, -3, 0] }}
            transition={{ duration: 1.1, repeat: Infinity, delay: d * 0.16 }}
          />
        ))}
      </motion.div>
    </div>
  );
}

export function Features() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 70%', 'end 60%'] });
  const fill = useSpring(scrollYProgress, { stiffness: 90, damping: 24, mass: 0.4 });

  return (
    <section id="features" className="relative bg-paper px-5 py-24 sm:py-32">
      <SectionTitle
        eyebrow="What’s inside"
        title={
          <>
            One ordinary <span className="italic">Tuesday.</span>
          </>
        }
        sub="A lab gets moved. A handout goes up. An assignment is due tonight. Here is where each of those lives, in the order your day brings them."
      />

      <div ref={ref} className="relative mx-auto mt-20 max-w-6xl">
        {/* the line */}
        <div className="absolute bottom-0 left-[17px] top-4 w-[2px] rounded-full bg-ink/10 lg:left-[170px]" />
        <motion.div
          style={{ scaleY: fill }}
          className="absolute bottom-0 left-[17px] top-4 w-[2px] origin-top rounded-full bg-gradient-to-b from-brand to-gold lg:left-[170px]"
        />

        <Moment
          time="07:40"
          tag="Timetable"
          title="Know where you’re meant to be."
          demo={
            <div className="rounded-[24px] bg-white p-5 ring-1 ring-black/[0.07] shadow-[0_30px_60px_-34px_rgba(11,61,46,0.4)]">
              <div className="mb-3 flex items-center justify-between font-mono text-[11px] uppercase tracking-wider text-ink-3">
                <span>Today</span>
                <span className="rounded-full bg-gold-soft px-2 py-0.5 font-semibold text-gold-ink">Deadline tomorrow</span>
              </div>
              <div className="space-y-2 border-l-2 border-black/10 pl-4">
                {(
                  [
                    ['08:00', 'MTH 301 · LT2', false],
                    ['10:00', 'CSC 305 · Computer Lab', true],
                    ['14:00', 'GST 301 · Hall A', false],
                  ] as const
                ).map(([t, n, now]) => (
                  <div key={t} className="relative rounded-2xl bg-paper px-3.5 py-2.5">
                    <span
                      className={cx(
                        'absolute -left-[23px] top-4 h-3 w-3 rounded-full border-2 border-white',
                        now ? 'bg-brand-2 ring-4 ring-brand/15' : 'bg-ink-3/40',
                      )}
                    />
                    {now && <span className="absolute -left-[23px] top-4 h-3 w-3 animate-pulse-ring rounded-full bg-brand-2/60" />}
                    <div className="font-mono text-[11px] font-medium text-ink-3">
                      {t}
                      {now && <span className="ml-2 rounded-full bg-brand px-1.5 py-px text-[9.5px] text-white">now</span>}
                    </div>
                    <div className="text-[14.5px] font-semibold">{n}</div>
                  </div>
                ))}
              </div>
            </div>
          }
        >
          Your lectures with their venues, the calendar, and deadline reminders, all in one view. A Friday assignment
          shouldn’t ambush you on Friday.
        </Moment>

        <Moment
          time="09:12"
          tag="Notices"
          title="The Registry notice, with the Registry’s name on it."
          demo={
            <div className="relative h-[250px] rounded-[24px] bg-white p-5 ring-1 ring-black/[0.07] shadow-[0_30px_60px_-34px_rgba(11,61,46,0.4)]">
              {[
                { t: 'Registry', h: 'Second-semester exam timetable is now available', c: 'bg-gold-soft', r: -2.5, v: true },
                { t: 'Dept. of Computer Science', h: 'Final-year project defence schedule', c: 'bg-brand-soft', r: 1.5, v: true },
                { t: 'Someone on Whispers', h: 'Heard the test might be moved?', c: 'bg-paper', r: -0.5, v: false },
              ].map((n, i) => (
                <motion.div
                  key={n.h}
                  initial={{ opacity: 0, y: 50, rotate: 0 }}
                  whileInView={{ opacity: 1, y: i * 58, rotate: n.r }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.3 + i * 0.18, duration: 0.8, ease: EASE }}
                  className={cx(
                    'absolute inset-x-5 top-5 rounded-[18px] p-4 shadow-[0_14px_30px_-14px_rgba(11,61,46,0.35)] ring-1 ring-black/[0.08]',
                    n.c,
                  )}
                  style={{ zIndex: i }}
                >
                  <div className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wide text-ink-2">
                    {n.t}
                    {n.v ? (
                      <BadgeCheck size={14} className="text-sky" />
                    ) : (
                      <span className="rounded bg-ink/10 px-1.5 py-px text-[9.5px] normal-case tracking-normal">no badge</span>
                    )}
                  </div>
                  <div className="mt-1 font-serif text-[19px] font-medium leading-tight">{n.h}</div>
                </motion.div>
              ))}
            </div>
          }
        >
          Notices go to your school, faculty, department and level. Anything from a verified source carries a badge. No
          badge? Treat it as gist.
        </Moment>

        <Moment
          time="10:05"
          tag="Chats"
          title="The lab moved. Everyone saw it."
          demo={
            <div className="relative overflow-hidden rounded-[24px] bg-brand-deep p-5 text-white ring-1 ring-black/10 shadow-[0_30px_60px_-30px_rgba(6,40,25,0.8)] sm:p-6">
              <div className="pointer-events-none absolute -right-20 -top-20 h-60 w-60 rounded-full border-[24px] border-gold/[0.14]" />
              <div className="relative flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-mint">
                <i className="block h-1.5 w-1.5 rounded-full bg-mint" /> CSC 300 · Class
              </div>
              <TypingBubbles />
            </div>
          }
        >
          Rooms for your class and department, study groups and DMs. Voice notes, files and photos all work, and photos
          are shrunk before they send so they don’t eat your data.
        </Moment>

        <Moment
          time="13:30"
          tag="Study library"
          title="Past questions, ready when you’re offline."
          demo={
            <div className="relative min-h-[300px] overflow-hidden rounded-[24px] bg-night text-white ring-1 ring-black/10 shadow-[0_30px_60px_-30px_rgba(0,0,0,0.6)]">
              <img
                src={campusPapers}
                alt="A stack of past exam papers and a calculator on a library table"
                width={1408}
                height={768}
                className="absolute inset-0 h-full w-full object-cover"
                loading="lazy"
              />
              <SampleTag n={3} label="Library" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
              <div className="relative flex h-full min-h-[300px] flex-col justify-end p-5">
                <div className="flex flex-wrap gap-2">
                  {['PHY 102 · 2019/20 exam.pdf', 'MTH 301 handout.pdf', 'GST 111 notes.pdf'].map((f, i) => (
                    <motion.span
                      key={f}
                      initial={{ opacity: 0, y: 14 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ delay: 0.4 + i * 0.12 }}
                      className="glass-dark flex items-center gap-1.5 rounded-full py-1.5 pl-3 pr-3.5 font-mono text-[12px] text-white"
                    >
                      <Download size={13} className="text-mint" /> {f}
                    </motion.span>
                  ))}
                </div>
              </div>
            </div>
          }
        >
          Notes, handouts and past papers shared by students. Download a file once and read it later without spending
          data.
        </Moment>

        <Moment
          time="21:15"
          tag="GPA calculator"
          title="Do the maths before the result does."
          demo={
            <div className="rounded-[24px] bg-gold-soft p-5 ring-1 ring-black/[0.07] shadow-[0_30px_60px_-34px_rgba(122,82,0,0.45)] sm:p-6">
              <GpaDemo />
            </div>
          }
        >
          Pick your grades and see where your GPA lands on the 5.0 scale. Try it here: tap a grade and watch the number
          move.
        </Moment>

        <Moment
          time="23:40"
          tag="Whispers"
          title="Say it without your name."
          demo={
            <div className="relative overflow-hidden rounded-[24px] bg-night p-6 text-white ring-1 ring-black/10 shadow-[0_30px_60px_-30px_rgba(0,0,0,0.7)] sm:p-7">
              <div className="pointer-events-none absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-brand/25 blur-[70px]" />
              <div className="relative flex items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-full bg-white/10 text-white/80 ring-1 ring-white/15">
                  <EyeOff size={18} />
                </span>
                <div className="leading-tight">
                  <div className="text-[14px] font-semibold">Anonymous</div>
                  <div className="font-mono text-[11px] uppercase tracking-wider text-white/45">Whisper · just now</div>
                </div>
              </div>
              <p className="relative mt-5 font-serif text-[clamp(1.5rem,2.6vw,2rem)] font-medium italic leading-[1.15] text-white/95">
                “Whoever keeps taking the last bus from the library: thank you for waiting for us.”
              </p>
              <div className="relative mt-5 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-[12px] font-semibold text-white/80 ring-1 ring-white/10">
                <Lock size={12} /> Reported posts are reviewed
              </div>
            </div>
          }
        >
          Anonymous gist, with moderation. Reported posts get reviewed, because anonymous doesn’t have to mean unkind.
        </Moment>
      </div>

      {/* the smaller stuff */}
      <Reveal className="mx-auto mt-20 max-w-6xl">
        <div className="mb-6 flex items-end gap-4">
          <h3 className="font-serif text-[clamp(1.6rem,2.6vw,2.1rem)] font-medium italic tracking-tight">Also in there</h3>
          <HandNote arrow="left" rotate={-2} className="hidden sm:inline-flex">
            smaller things, still handy
          </HandNote>
        </div>
        <div className="grid gap-px overflow-hidden rounded-[24px] bg-ink/10 ring-1 ring-ink/10 md:grid-cols-3">
          <div className="bg-paper p-6">
            <h4 className="text-[17px] font-semibold tracking-tight">Moments</h4>
            <p className="mt-2 text-[15px] leading-relaxed text-ink-3">
              Post a quick one from the lecture hall, the quad or the hostel. Your classmates see it in their feed.
            </p>
            <div className="mt-4 flex gap-2.5">
              {['A', 'M', 'H', 'Z', 'I'].map((n, i) => (
                <motion.div
                  key={n}
                  initial={{ opacity: 0, scale: 0.4 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.2 + i * 0.09, type: 'spring', stiffness: 260, damping: 16 }}
                  className="rounded-full p-[2.5px]"
                  style={{ background: i > 3 ? '#d3d8d4' : 'conic-gradient(#f6b91a, #12a56c, #f6b91a)' }}
                >
                  <div className="rounded-full bg-paper p-[2px]">
                    <div
                      className="grid h-9 w-9 place-items-center rounded-full text-[14px] font-bold text-white"
                      style={{ background: ['#0a7a4f', '#b4235a', '#1d4ed8', '#9a5300', '#6d28d9'][i] }}
                    >
                      {n}
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
          <div className="bg-paper p-6">
            <h4 className="text-[17px] font-semibold tracking-tight">Light on data</h4>
            <p className="mt-2 text-[15px] leading-relaxed text-ink-3">
              Screens are kept light, photos shrink before upload, and the app keeps going through a short outage.
            </p>
            <div className="mt-4 flex items-end gap-1.5">
              {[14, 24, 34, 46].map((h, i) => (
                <motion.i
                  key={h}
                  initial={{ scaleY: 0 }}
                  whileInView={{ scaleY: 1 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.3 + i * 0.12, ease: EASE, duration: 0.6 }}
                  style={{ height: h, originY: 1 }}
                  className={cx('block w-3 rounded-full', i < 2 ? 'bg-brand' : 'bg-brand/25')}
                />
              ))}
              <span className="ml-3 text-[13px] font-semibold text-ink-2">Weak signal, still opens</span>
            </div>
          </div>
          <div className="bg-paper p-6">
            <div className="flex items-center gap-2">
              <h4 className="text-[17px] font-semibold tracking-tight">Market and rides</h4>
              <span className="rounded-full bg-gold px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-ink">
                Soon
              </span>
            </div>
            <p className="mt-2 text-[15px] leading-relaxed text-ink-3">
              Sell a textbook, buy a laptop, split a ride into town. It opens in a later release.
            </p>
            <div className="mt-4 flex items-center gap-1.5 text-[13px] font-semibold text-gold-ink">
              <Sparkles size={14} /> Textbooks · Laptops · Rides · Services
            </div>
          </div>
        </div>
      </Reveal>
      <Reveal className="mx-auto mt-8 max-w-6xl text-center text-[13px] text-ink-3">
        Names, screens and figures on this page are samples.
      </Reveal>
    </section>
  );
}
