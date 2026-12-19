import { useEffect, useMemo, useState } from 'react';
import { animate, motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring, useTransform } from 'motion/react';
import { BadgeCheck, RotateCw, Share2, ShieldCheck, Sparkles } from 'lucide-react';
import { useMediaQuery } from '../lib/hooks';
import { AppIcon, Eyebrow, HandNote, Reveal, btnGold, btnGhostDark } from './ui';

/** Deterministic, symmetric "member mark" so the same member always gets the same pattern. */
function MemberMark({ seed }: { seed: string }) {
  const cells = useMemo(() => {
    let h = 2166136261;
    for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
    const rnd = () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0), (h & 0xffff) / 0xffff);
    const n = 9;
    const out: Array<[number, number]> = [];
    for (let y = 0; y < n; y++)
      for (let x = 0; x < Math.ceil(n / 2); x++)
        if (rnd() > 0.46) {
          out.push([x, y]);
          if (x !== n - 1 - x) out.push([n - 1 - x, y]);
        }
    return out;
  }, [seed]);
  return (
    <svg viewBox="0 0 9 9" className="h-full w-full" shapeRendering="crispEdges">
      {cells.map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" rx="0.18" fill={(x + y) % 5 === 0 ? '#f6b91a' : '#0a7a4f'} />
      ))}
    </svg>
  );
}

export function ConnectCardSection() {
  const reduce = useReducedMotion();
  const hoverPointer = useMediaQuery('(hover: hover) and (pointer: fine)');
  const [flipped, setFlipped] = useState(false);
  const [hasFlipped, setHasFlipped] = useState(false);
  const toggleFlip = () => setFlipped((current) => {
    setHasFlipped(true);
    return !current;
  });

  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 140, damping: 18 });
  const sy = useSpring(my, { stiffness: 140, damping: 18 });
  const tiltY = useTransform(sx, [-0.5, 0.5], [-14, 14]);
  const tiltX = useTransform(sy, [-0.5, 0.5], [12, -12]);
  const glareX = useTransform(sx, [-0.5, 0.5], [0, 100]);
  const glareY = useTransform(sy, [-0.5, 0.5], [0, 100]);
  const glare = useMotionTemplate`radial-gradient(circle at ${glareX}% ${glareY}%, rgba(255,255,255,0.32), transparent 55%)`;
  const foilPos = useTransform(sx, [-0.5, 0.5], [0, 100]);
  const foil = useMotionTemplate`linear-gradient(115deg, transparent 30%, rgba(246,185,26,0.32) 45%, rgba(75,224,160,0.22) 52%, transparent 68%) ${foilPos}% 0 / 260% 100%`;

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reduce || !hoverPointer || e.pointerType !== 'mouse') return;
    const r = e.currentTarget.getBoundingClientRect();
    mx.set((e.clientX - r.left) / r.width - 0.5);
    my.set((e.clientY - r.top) / r.height - 0.5);
  };
  const onLeave = () => {
    mx.set(0);
    my.set(0);
  };

  // Swap the visible face when the card is edge-on, halfway through the turn,
  // so one solid face always faces the viewer and a backface never shows through.
  const flipY = useMotionValue(0);
  useEffect(() => {
    if (reduce) {
      flipY.set(flipped ? 180 : 0);
      return;
    }
    const controls = animate(flipY, flipped ? 180 : 0, { duration: 0.5, ease: [0.22, 1, 0.36, 1] });
    return () => controls.stop();
  }, [flipped, reduce, flipY]);
  const isBackShowing = (angle: number) => {
    const turned = ((angle % 360) + 360) % 360;
    return turned > 90 && turned < 270;
  };
  const frontVisibility = useTransform(flipY, (angle) => (isBackShowing(angle) ? 'hidden' : 'visible'));
  const backVisibility = useTransform(flipY, (angle) => (isBackShowing(angle) ? 'visible' : 'hidden'));

  const face = 'absolute inset-0 overflow-hidden rounded-[26px] backface-hidden';

  return (
    <section id="card" className="relative isolate overflow-hidden bg-brand-deep px-5 py-24 text-white sm:py-32">
      <div className="grain pointer-events-none absolute inset-0 -z-10" />
      {/* big ring, echoing the card artwork */}
      <div className="pointer-events-none absolute -right-48 top-1/2 -z-10 h-[620px] w-[620px] -translate-y-1/2 rounded-full border-[56px] border-gold/[0.12]" />
      <div className="pointer-events-none absolute -left-40 -top-40 -z-10 h-[420px] w-[420px] rounded-full border border-white/10" />

      <div className="mx-auto grid max-w-6xl items-center gap-16 lg:grid-cols-[1fr_1.05fr]">
        <div className="text-center lg:text-left">
          <Reveal>
            <Eyebrow light className="justify-center lg:justify-start">
              The connect card
            </Eyebrow>
          </Reveal>
          <Reveal delay={0.05}>
            <h2 className="font-serif text-[clamp(2.4rem,5.8vw,4.4rem)] font-medium leading-[0.98] tracking-[-0.025em]">
              Meet someone.
              <br />
              Flip the card. <span className="mark-dark italic">Done.</span>
            </h2>
          </Reveal>
          <Reveal delay={0.12}>
            <p className="mx-auto mt-6 max-w-lg text-[clamp(1.02rem,1.5vw,1.2rem)] leading-relaxed text-white/70 lg:mx-0">
              Everyone gets a card. The front has your name, department and level. Flip it for your member mark and a
              share button, so nobody has to shout a long number across a noisy hall.
            </p>
          </Reveal>
          <Reveal delay={0.18}>
            <ul className="mx-auto mt-8 grid max-w-lg gap-3 text-left lg:mx-0">
              {(
                [
                  [BadgeCheck, 'The verified badge shows up once your account is approved'],
                  [Share2, 'Share it from your phone, or copy the link'],
                  [ShieldCheck, 'It says right on the card that it isn’t an official GSU ID'],
                ] as const
              ).map(([Icon, t]) => (
                <li key={t} className="flex items-center gap-3 rounded-2xl bg-white/[0.06] px-4 py-3 ring-1 ring-white/10">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-mint/15 text-mint">
                    <Icon size={18} />
                  </span>
                  <span className="text-[15px] text-white/85">{t}</span>
                </li>
              ))}
            </ul>
          </Reveal>
          <Reveal delay={0.24}>
            <div className="mt-8 flex justify-center lg:justify-start">
              <button onClick={toggleFlip} aria-pressed={flipped} className={flipped ? btnGhostDark : btnGold}>
                <RotateCw size={18} className={flipped ? '' : 'transition-transform duration-500 group-hover:rotate-180'} />
                Flip the card
              </button>
            </div>
          </Reveal>
        </div>

        {/* the card */}
        <Reveal y={50} className="flex flex-col items-center">
          <div style={{ perspective: 1400 }} className="w-[min(88vw,440px)] animate-float-slow">
            <motion.div
              onPointerMove={onMove}
              onPointerLeave={onLeave}
              onClick={toggleFlip}
              role="button"
              tabIndex={0}
              aria-pressed={flipped}
              aria-label={flipped ? 'Connect card back. Press to flip to the front.' : 'Connect card front. Press to flip to the back.'}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), toggleFlip())}
              style={hoverPointer && !reduce ? { rotateX: tiltX, rotateY: tiltY, transformStyle: 'preserve-3d' } : { transformStyle: 'preserve-3d' }}
              className="relative aspect-[1.586] w-full cursor-pointer select-none touch-manipulation"
            >
              {/* two cards underneath, pushed back in depth */}
              <div
                aria-hidden
                className="absolute inset-0 rounded-[26px] bg-[#0f5a3f] ring-1 ring-white/15"
                style={{ transform: hoverPointer ? 'translateZ(-60px) translate(22px, 20px) rotate(4deg)' : 'translateZ(-40px)' }}
              />
              <div
                aria-hidden
                className="absolute inset-0 rounded-[26px] bg-[#16805a] ring-1 ring-white/20"
                style={{ transform: hoverPointer ? 'translateZ(-25px) translate(-12px, 10px) rotate(-2deg)' : 'translateZ(-20px)' }}
              />

              <motion.div
                className="preserve-3d absolute inset-0"
                style={{ rotateY: flipY, transformStyle: 'preserve-3d' }}
              >
                {/* FRONT */}
                <motion.div
                  className={`${face} bg-gradient-to-br from-[#0e5a3d] via-brand to-[#0b3d2e] p-6 shadow-[0_40px_80px_-20px_rgba(0,0,0,0.6)] ring-1 ring-white/25 sm:p-7`}
                  style={{ visibility: frontVisibility }}
                >
                  <div className="absolute -right-10 -top-10 h-44 w-44 rounded-full border-[18px] border-gold/90" />
                  <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full border border-white/20" />
                  <div className="absolute inset-0 bg-[radial-gradient(120%_80%_at_0%_100%,rgba(255,255,255,0.14),transparent_60%)]" />
                  {hoverPointer && (
                    <>
                      <motion.div className="pointer-events-none absolute inset-0 mix-blend-overlay" style={{ background: glare }} />
                      <motion.div className="pointer-events-none absolute inset-0 mix-blend-soft-light" style={{ background: foil }} />
                    </>
                  )}

                  <div className="relative flex h-full flex-col justify-between">
                    <div className="flex items-center gap-2.5">
                      <AppIcon size={30} />
                      <div className="leading-tight">
                        <div className="text-[13px] font-bold tracking-tight">GSUconnect</div>
                        <div className="font-mono text-[9.5px] font-medium uppercase tracking-[0.2em] text-white/70">Member card</div>
                      </div>
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-serif text-[clamp(1.7rem,5.6vw,2.3rem)] font-medium leading-none tracking-tight">Amina Yusuf</h3>
                        <BadgeCheck className="text-sky" fill="white" size={24} />
                      </div>
                      <p className="mt-1.5 text-[14px] text-white/80">Computer Science · 300 Level</p>
                      <div className="mt-4 flex items-end justify-between">
                        <span className="font-mono text-[13px] tracking-[0.2em] text-gold">GSU · 7F3A · 92K1</span>
                        <span className="rounded-full bg-white/15 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider ring-1 ring-white/25">
                          Sample
                        </span>
                      </div>
                    </div>
                  </div>
                </motion.div>

                {/* BACK */}
                <motion.div
                  className={`${face} bg-white p-5 text-ink shadow-[0_40px_80px_-20px_rgba(0,0,0,0.6)] ring-1 ring-black/10 sm:p-6`}
                  style={{ transform: 'rotateY(180deg)', visibility: backVisibility }}
                >
                  <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-brand via-brand-2 to-gold" />
                  <div className="flex h-full min-w-0 items-center gap-3 sm:gap-5">
                    <div className="aspect-square w-[30%] max-w-[112px] shrink-0 rounded-2xl bg-brand-soft p-2.5 ring-1 ring-brand/15 sm:p-3">
                      <MemberMark seed="amina-yusuf-7F3A92K1" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="break-words font-serif text-[clamp(1rem,4.4vw,2rem)] font-medium italic leading-tight">Share to connect.</p>
                      <p className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[clamp(0.68rem,2.8vw,0.82rem)] font-semibold leading-tight text-brand">
                        <BadgeCheck size={14} className="shrink-0" /> Verified member
                      </p>
                      <p className="mt-2 break-words text-[clamp(0.58rem,2.35vw,0.68rem)] leading-snug text-ink-3 sm:mt-3">
                        Not an official GSU ID. Independent, student-built community.
                      </p>
                    </div>
                  </div>
                </motion.div>
              </motion.div>
            </motion.div>
          </div>

          <div className="mt-8 flex flex-col items-center gap-2 sm:mt-12">
            {!hasFlipped && (
              <HandNote tone="light" arrow="up-right" rotate={-3}>
                go on, flip it
              </HandNote>
            )}
            <div className="flex items-center gap-2 text-center text-[13.5px] text-white/55">
              <Sparkles size={15} className="shrink-0 text-gold" />
              {hoverPointer ? 'Move your cursor over it to tilt, or click to flip.' : flipped ? 'Tap to flip back' : 'Tap the card to flip'}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
