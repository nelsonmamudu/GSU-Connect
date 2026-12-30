import { useEffect, useRef, useState } from "react";
import { AnimatePresence, animate, motion, useMotionValue, useSpring, useTransform } from "motion/react";
import { Camera, Check, Globe, GraduationCap, Moon, Sparkles, Sun, WifiOff, Ghost, HandHeart } from "lucide-react";
import { COLOR, EASE, SP } from "../motion/tokens";
import { Btn, GRADS, Phone, ReplayBtn, TetherMark, useReplay } from "./kit";

export function D_splash() {
  const [k, replay] = useReplay();
  const p = useMotionValue(0);
  const [stage, setStage] = useState(0);
  useEffect(() => {
    setStage(0); p.set(0);
    const c = animate(p, 1, { duration: 0.72, ease: EASE.standard, onComplete: () => setStage(1) });
    return () => c.stop();
  }, [k, p]);
  useEffect(() => { if (stage === 1) { const t = setTimeout(() => setStage(2), 220); return () => clearTimeout(t); } }, [stage]);
  return (
    <div className="space-y-3">
      <Phone>
        <div className="absolute inset-0 bg-neutral-50 p-4 pt-12"><div className="text-[24px] font-bold">Home</div>{[0, 1, 2].map((i) => <div key={i} className="mt-3 h-24 rounded-2xl" style={{ background: GRADS[i] }} />)}</div>
        <AnimatePresence>
          {stage < 3 && (
            <motion.div key="s" className="absolute inset-0 z-40 flex items-center justify-center" style={{ background: "#fff" }} exit={{ opacity: 0, transition: { duration: 0.24 } }}>
              {stage === 2 && <motion.div className="absolute left-1/2 top-1/2 h-24 w-24 -ml-12 -mt-12 rounded-full bg-[#00875a]" initial={{ scale: 1 }} animate={{ scale: 14 }} transition={{ duration: 0.42, ease: EASE.ios }} onAnimationComplete={() => setStage(3)} />}
              <motion.div animate={stage === 1 ? { scale: [1, 0.94] } : stage === 2 ? { scale: 12, opacity: 0 } : {}} transition={{ duration: stage === 1 ? 0.22 : 0.42, ease: EASE.ios }} className="relative z-10">
                <TetherMark progress={p} size={110} stroke={7} />
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </Phone>
      <div className="text-center"><ReplayBtn onClick={replay} /></div>
    </div>
  );
}

export function D_coach() {
  const icons = [GraduationCap, Globe, Sparkles, Camera];
  const [i, setI] = useState(0);
  useEffect(() => { const t = setInterval(() => setI((x) => (x + 1) % icons.length), 1700); return () => clearInterval(t); }, [icons.length]);
  const Ic = icons[i];
  return (
    <Phone dark>
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-10 bg-neutral-900/95">
        <div className="relative flex h-[130px] w-[90px] justify-center rounded-3xl border-2 border-white/30">
          <div className="absolute bottom-3 text-white" style={{ animation: "gsu-hand 1.8s cubic-bezier(.2,0,0,1) infinite" }}><HandHeart size={34} fill="#fff" /></div>
        </div>
        <div className="text-center"><div className="text-[18px] font-bold">Swipe up for more</div><motion.div animate={{ y: [0, -6, 0], opacity: [0.4, 1, 0.4] }} transition={{ repeat: Infinity, duration: 1.2 }} className="mt-2 text-[22px]">⌃</motion.div></div>
        <div className="flex flex-col items-center gap-3">
          <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-[#00875a]">
            <AnimatePresence mode="wait" initial={false}><motion.div key={i} initial={{ scale: 0, rotate: -40 }} animate={{ scale: 1, rotate: 0 }} exit={{ scale: 0, rotate: 40 }} transition={SP.bouncy}><Ic size={38} /></motion.div></AnimatePresence>
          </div>
          <div className="text-[11px] text-white/50">illustration loop · 1.7 s · pause when off-screen</div>
        </div>
      </div>
    </Phone>
  );
}

export function D_empty() {
  const icons = [Camera, Globe, Sparkles, GraduationCap];
  const [i, setI] = useState(0);
  useEffect(() => { const t = setInterval(() => setI((x) => (x + 1) % icons.length), 1800); return () => clearInterval(t); }, [icons.length]);
  const Ic = icons[i];
  return (
    <Phone>
      <div className="flex h-full flex-col items-center justify-center gap-3 px-8 text-center">
        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-neutral-100 text-neutral-700">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={i} initial={{ scale: 0.5, rotate: -25, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} exit={{ scale: 0.5, rotate: 25, opacity: 0 }} transition={{ ...SP.snappy }}><Ic size={36} strokeWidth={1.6} /></motion.div>
          </AnimatePresence>
        </div>
        <div className="text-[18px] font-bold">Explore your interests</div>
        <div className="text-[13px] text-neutral-500">Pick topics and your Explore fills up. Empty states loop gently; they never demand attention.</div>
        <Btn tone="acc" className="mt-2">Choose topics</Btn>
      </div>
    </Phone>
  );
}

export function D_shake() {
  const [k, setK] = useState(0);
  const [bad, setBad] = useState(false);
  const [off, setOff] = useState(false);
  return (
    <Phone>
      <AnimatePresence initial={false}>
        {off && <motion.div key="b" initial={{ height: 0, opacity: 0 }} animate={{ height: 34, opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22, ease: EASE.standard }} className="absolute inset-x-0 top-0 z-30 flex items-end justify-center overflow-hidden bg-neutral-800 pb-1.5 text-[12px] font-semibold text-white"><span className="flex items-center gap-1.5"><WifiOff size={13} /> You're offline</span></motion.div>}
      </AnimatePresence>
      <motion.div className="p-5 pt-14" animate={{ y: off ? 34 : 0 }} transition={{ duration: 0.22, ease: EASE.standard }}>
        <div className="text-[22px] font-bold">Enter code</div>
        <motion.div key={k} animate={bad ? { x: [0, -6, 6, -5, 5, -2, 0] } : { x: 0 }} transition={{ duration: 0.32, ease: "easeInOut" }} className="mt-4 rounded-xl bg-neutral-100 px-4 py-3.5 text-[18px] font-semibold tracking-[0.5em]" style={{ boxShadow: bad ? "inset 0 -2px 0 #ff3b30" : "inset 0 -2px 0 transparent", transition: "box-shadow .2s" }}>
          4 8 2 •
        </motion.div>
        <AnimatePresence>{bad && <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-2 text-[12.5px] font-medium text-red-600">That code didn't match. Try again.</motion.div>}</AnimatePresence>
        <div className="mt-5 flex flex-wrap gap-2"><Btn tone="dark" onClick={() => { setBad(true); setK((x) => x + 1); setTimeout(() => setBad(false), 1600); }}>Wrong code</Btn><Btn onClick={() => setOff(!off)}>{off ? "Go online" : "Go offline"}</Btn></div>
        <p className="mt-4 text-[11.5px] text-neutral-400">Shake: ±6 px, 3 cycles, 320 ms, once. Red underline fades in 200 ms. Haptic warning.</p>
      </motion.div>
    </Phone>
  );
}

export function D_veil() {
  const [anon, setAnon] = useState(false);
  return (
    <Phone>
      <div className="px-4 pt-12">
        <div className="flex items-center gap-3">
          <div className="relative h-12 w-12">
            <motion.div className="absolute inset-0 rounded-full" style={{ background: GRADS[0] }} animate={{ opacity: anon ? 0 : 1, filter: anon ? "blur(10px)" : "blur(0px)", scale: anon ? 0.85 : 1 }} transition={{ duration: 0.36 }} />
            <motion.div className="absolute inset-0 flex items-center justify-center rounded-full bg-[#5856d6] text-white" initial={false} animate={{ opacity: anon ? 1 : 0, filter: anon ? "blur(0px)" : "blur(10px)", scale: anon ? 1 : 1.15 }} transition={{ duration: 0.36 }}><Ghost size={22} /></motion.div>
          </div>
          <div>
            <motion.div animate={{ filter: anon ? "blur(0px)" : "blur(0px)" }} className="text-[15px] font-bold">
              <AnimatePresence mode="wait" initial={false}><motion.span key={String(anon)} initial={{ opacity: 0, filter: "blur(8px)" }} animate={{ opacity: 1, filter: "blur(0px)" }} exit={{ opacity: 0, filter: "blur(8px)" }} transition={{ duration: 0.22 }} className="inline-block">{anon ? "Anonymous" : "Ada Mensah"}</motion.span></AnimatePresence>
            </motion.div>
            <div className="text-[12px] text-neutral-500">{anon ? "Nobody sees who you are" : "Computer Science"}</div>
          </div>
        </div>
        <div className="mt-4 h-24 rounded-2xl bg-neutral-100 p-3 text-[14px] text-neutral-400">What's happening on campus?</div>
      </div>
      <div className="absolute inset-x-0 bottom-0 px-4 pb-5">
        <AnimatePresence>
          {anon && <motion.div initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 30, opacity: 0 }} transition={SP.smooth} className="mb-3 rounded-2xl bg-[#5856d6]/10 p-3 text-[12.5px] leading-snug text-[#3f3da8]"><b>Anonymous post.</b> Your name is hidden from students. Moderators can still act on reports.</motion.div>}
        </AnimatePresence>
        <div className="flex items-center justify-between rounded-xl bg-neutral-50 px-3 py-2.5 text-[14px] font-semibold">
          <span className="flex items-center gap-2"><motion.span animate={{ scale: anon ? [1, 1.3, 1] : 1 }} transition={{ duration: 0.3 }}><Ghost size={18} className={anon ? "text-[#5856d6]" : "text-neutral-400"} fill={anon ? "#5856d6" : "none"} /></motion.span>Post anonymously</span>
          <button onClick={() => setAnon(!anon)} className="flex h-7 w-12 rounded-full p-0.5" style={{ background: anon ? "#5856d6" : "#d1d1d6", justifyContent: anon ? "flex-end" : "flex-start", transition: "background .14s" }}><motion.span layout transition={SP.tap} className="block h-6 w-6 rounded-full bg-white shadow" /></button>
        </div>
      </div>
    </Phone>
  );
}

function MiniUI({ dark }: { dark: boolean }) {
  return (
    <div className="absolute inset-0 p-5 pt-12" style={{ background: dark ? "#000" : "#fff", color: dark ? "#fff" : "#111" }}>
      <div className="text-[22px] font-bold">Appearance</div>
      <div className="mt-4 h-24 rounded-2xl" style={{ background: dark ? "#1c1c1e" : "#f2f2f7" }} />
      <div className="mt-3 h-12 rounded-xl" style={{ background: dark ? "#1c1c1e" : "#f2f2f7" }} />
    </div>
  );
}
export function D_theme() {
  const [dark, setDark] = useState(false);
  const [pend, setPend] = useState<{ dark: boolean; x: number; y: number } | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const toggle = (e: React.MouseEvent) => {
    if (pend) return;
    const r = box.current!.getBoundingClientRect();
    setPend({ dark: !dark, x: e.clientX - r.left, y: e.clientY - r.top });
  };
  return (
    <Phone>
      <div ref={box} className="absolute inset-0">
        <MiniUI dark={dark} />
        {pend && (
          <motion.div className="absolute inset-0" initial={{ clipPath: `circle(0px at ${pend.x}px ${pend.y}px)` }} animate={{ clipPath: `circle(620px at ${pend.x}px ${pend.y}px)` }} transition={{ duration: 0.6, ease: EASE.standard }} onAnimationComplete={() => { setDark(pend.dark); setPend(null); }}>
            <MiniUI dark={pend.dark} />
          </motion.div>
        )}
        <motion.button whileTap={{ scale: 0.92 }} transition={SP.tap} onClick={toggle} className="absolute bottom-8 left-1/2 z-20 flex h-14 w-14 -translate-x-1/2 items-center justify-center rounded-full bg-[#00875a] text-white shadow-lg">
          {(pend ? pend.dark : dark) ? <Sun size={22} /> : <Moon size={22} />}
        </motion.button>
        <div className="absolute bottom-[100px] inset-x-0 z-20 text-center text-[11.5px] text-neutral-400">Reveal expands from the tap point · 600 ms</div>
      </div>
    </Phone>
  );
}

const SEM = [3.1, 3.4, 3.2, 3.7, 3.9, 4.2];
const DON = [{ n: "Videos", v: 46, c: "#00875a" }, { n: "Photos", v: 28, c: "#007aff" }, { n: "Files", v: 16, c: "#f5a300" }, { n: "Other", v: 10, c: "#af52de" }];
export function D_chart() {
  const [k, replay] = useReplay();
  const [hov, setHov] = useState<number | null>(null);
  const [sel, setSel] = useState<number | null>(null);
  const W = 240, H = 90;
  const pts = SEM.map((v, i) => [(i / (SEM.length - 1)) * W, H - ((v - 2.8) / 1.6) * H] as const);
  const d = pts.map((p, i) => `${i ? "L" : "M"}${p[0]},${p[1]}`).join(" ");
  const R = 44, C = 2 * Math.PI * R;
  let acc = 0;
  return (
    <div className="space-y-3">
      <Phone>
        <div className="px-5 pt-12">
          <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">GPA by semester</div>
          <div className="mt-1 text-[30px] font-bold tabular-nums">{(hov !== null ? SEM[hov] : SEM[SEM.length - 1]).toFixed(1)}</div>
          <div className="relative mt-2" style={{ width: W, height: H + 8 }} onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setHov(Math.max(0, Math.min(SEM.length - 1, Math.round(((e.clientX - r.left) / W) * (SEM.length - 1))))); }} onPointerLeave={() => setHov(null)}>
            <svg width={W} height={H + 8} key={k} className="overflow-visible">
              <motion.path d={d} fill="none" stroke="#00875a" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.5, ease: EASE.standard }} />
              {hov !== null && <><line x1={pts[hov][0]} x2={pts[hov][0]} y1={0} y2={H} stroke="rgba(120,120,128,.35)" /><circle cx={pts[hov][0]} cy={pts[hov][1]} r="5" fill="#fff" stroke="#00875a" strokeWidth="3" /></>}
            </svg>
          </div>
          <div className="mt-4 flex items-center gap-4">
            <svg width="110" height="110" viewBox="0 0 110 110" className="-rotate-90 overflow-visible">
              {DON.map((s, i) => {
                const len = (s.v / 100) * C; const start = acc; acc += len;
                const mid = ((start + len / 2) / C) * Math.PI * 2; const on = sel === i;
                return <motion.circle key={i} cx="55" cy="55" r={R} fill="none" stroke={s.c} strokeWidth="16" strokeDasharray={`${len - 2} ${C}`} strokeDashoffset={-start} animate={{ x: on ? Math.cos(mid) * 6 : 0, y: on ? Math.sin(mid) * 6 : 0 }} transition={SP.bouncy} onClick={() => setSel(on ? null : i)} className="cursor-pointer" />;
              })}
            </svg>
            <div className="text-[13px]"><div className="font-bold">{sel === null ? "Storage" : DON[sel].n}</div><div className="text-neutral-500">{sel === null ? "tap a slice" : `${DON[sel].v}% · ${(DON[sel].v * 0.048).toFixed(1)} GB`}</div></div>
          </div>
        </div>
      </Phone>
      <div className="text-center"><ReplayBtn onClick={replay} /></div>
    </div>
  );
}

export function D_upload() {
  const [k, replay] = useReplay();
  const [pct, setPct] = useState(0);
  useEffect(() => {
    setPct(0);
    const i = setInterval(() => setPct((p) => { const n = Math.min(100, p + 3 + Math.random() * 9); if (n >= 100) clearInterval(i); return n; }), 120);
    return () => clearInterval(i);
  }, [k]);
  const done = pct >= 100;
  return (
    <div className="space-y-3">
      <Phone>
        <div className="flex h-full flex-col items-center justify-center gap-5 px-8">
          <div className="h-28 w-28 rounded-2xl" style={{ background: GRADS[3] }} />
          <div className="flex h-11 items-center justify-center">
            <motion.div layout transition={SP.smooth} className="relative flex h-11 items-center justify-center overflow-hidden rounded-full bg-neutral-100" style={{ width: done ? 44 : 220 }}>
              {!done && <motion.div className="absolute inset-y-0 left-0 rounded-full bg-[#00875a]" animate={{ width: `${pct}%` }} transition={{ duration: 0.12, ease: "linear" }} />}
              {!done && <span className="relative text-[12.5px] font-bold text-neutral-700 mix-blend-multiply tabular-nums">{Math.floor(pct)}%</span>}
              {done && <motion.div className="absolute inset-0 flex items-center justify-center bg-[#00875a] text-white" initial={{ scale: 0.6 }} animate={{ scale: 1 }} transition={SP.bouncy}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round"><motion.path d="M5 12.5l4.5 4.5L19 7.5" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.28, delay: 0.1 }} /></svg></motion.div>}
            </motion.div>
          </div>
          <div className="text-[12.5px] font-semibold text-neutral-500">{done ? "Posted" : "Posting…"}</div>
        </div>
      </Phone>
      <div className="text-center"><ReplayBtn onClick={replay} /></div>
    </div>
  );
}

export function D_seasonal() {
  const [mode, setMode] = useState<"fall" | "rise">("fall");
  const px = useMotionValue(0);
  const tilt = useSpring(px, { stiffness: 80, damping: 20 });
  const shift = useTransform(tilt, [-1, 1], [-40, 40]);
  const items = useRef(Array.from({ length: 26 }, (_, i) => ({ l: (i * 37) % 100, s: 5 + ((i * 7) % 8), d: 5 + ((i * 13) % 7), de: -((i * 11) % 9), dx: ((i % 5) - 2) * 14, c: [COLOR.gold, COLOR.pink, COLOR.acc, COLOR.blue, COLOR.purple][i % 5] }))).current;
  return (
    <div className="space-y-3">
      <Phone>
        <div className="absolute inset-0 overflow-hidden" style={{ background: mode === "fall" ? "linear-gradient(#0f2027,#203a43)" : "linear-gradient(#e8f7ef,#fff)" }} onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); px.set(((e.clientX - r.left) / r.width) * 2 - 1); }} onPointerLeave={() => px.set(0)}>
          <motion.div className="absolute inset-0" style={{ x: shift }}>
            {items.map((it, i) => (
              <span key={i} className="absolute" style={{ left: `${it.l}%`, top: mode === "fall" ? 0 : "auto", bottom: mode === "rise" ? 0 : "auto", width: mode === "rise" ? it.s * 2.4 : it.s, height: mode === "rise" ? it.s * 3 : it.s, borderRadius: mode === "rise" ? "50% 50% 50% 50% / 40% 40% 60% 60%" : 99, background: mode === "fall" ? "rgba(255,255,255,.85)" : it.c, opacity: mode === "rise" ? 0.7 : 1, animation: `${mode === "fall" ? "gsu-fall" : "gsu-rise"} ${it.d + 2}s linear ${it.de}s infinite`, ["--dx" as string]: `${it.dx}px` }} />
            ))}
          </motion.div>
          <div className="absolute inset-x-0 top-1/3 px-8 text-center text-[17px] font-bold" style={{ color: mode === "fall" ? "#fff" : "#111" }}>{mode === "fall" ? "Harmattan season" : "Convocation week 🎓"}<div className="mt-1 text-[12px] font-medium opacity-70">Move your pointer (gyroscope on a phone) to push the drift</div></div>
        </div>
      </Phone>
      <div className="flex justify-center gap-2"><Btn tone={mode === "fall" ? "dark" : "neutral"} onClick={() => setMode("fall")}>Falling</Btn><Btn tone={mode === "rise" ? "dark" : "neutral"} onClick={() => setMode("rise")}>Rising balloons</Btn></div>
      <div className="hidden"><Check /></div>
    </div>
  );
}
