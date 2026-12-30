import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, Flame } from "lucide-react";
import { COLOR, SP } from "../motion/tokens";
import { Btn, Count, GRADS, Phone, ReplayBtn, Ticker, useReplay } from "./kit";

const CONF = [COLOR.acc, COLOR.gold, COLOR.pink, COLOR.indigo, COLOR.blue, "#34c759"];
export function D_confetti() {
  const [k, setK] = useState(0);
  const pieces = useMemo(() => Array.from({ length: 44 }, (_, i) => ({ dx: (Math.random() - 0.5) * 300, up: 120 + Math.random() * 130, fall: 280 + Math.random() * 120, r: (Math.random() - 0.5) * 900, c: CONF[i % CONF.length], w: 6 + Math.random() * 6, round: i % 3 === 0, d: Math.random() * 0.12 })), [k]);
  return (
    <div className="space-y-3">
      <Phone>
        <div className="flex h-full flex-col items-center justify-center gap-3 pb-6">
          <motion.div key={`b${k}`} initial={{ scale: 0.8 }} animate={{ scale: [0.8, 1.12, 1] }} transition={{ duration: 0.5 }} className="flex h-20 w-20 items-center justify-center rounded-full bg-[#00875a] text-white"><Check size={40} strokeWidth={3} /></motion.div>
          <div className="text-[20px] font-bold">Milestone reached</div>
          <div className="text-[13px] text-neutral-500">1,000 views on your Clip</div>
          <Btn tone="acc" onClick={() => setK((x) => x + 1)}>Celebrate</Btn>
        </div>
        <div className="pointer-events-none absolute inset-x-0 top-[44%] flex justify-center">
          <AnimatePresence>
            {k > 0 && pieces.map((p, i) => (
              <motion.span key={`${k}-${i}`} className="absolute" style={{ width: p.w, height: p.round ? p.w : p.w * 1.7, background: p.c, borderRadius: p.round ? 99 : 2 }}
                initial={{ x: 0, y: 0, rotate: 0, opacity: 1 }}
                animate={{ x: [0, p.dx * 0.7, p.dx], y: [0, -p.up, p.fall], rotate: p.r, opacity: [1, 1, 0] }}
                transition={{ duration: 1.9, delay: p.d, times: [0, 0.3, 1], ease: ["easeOut", "easeIn"] }} />
            ))}
          </AnimatePresence>
        </div>
      </Phone>
    </div>
  );
}

export function D_ember() {
  const [d, setD] = useState(6);
  const [burst, setBurst] = useState(0);
  const mile = d === 7 || d === 30;
  const add = () => { setD((x) => x + 1); if (d + 1 === 7 || d + 1 === 30) setBurst((b) => b + 1); };
  return (
    <Phone>
      <div className="flex h-full flex-col items-center justify-center gap-4">
        <div className="relative">
          <motion.div key={burst} animate={burst ? { scale: [1, 1.35, 1] } : {}} transition={{ duration: 0.45, times: [0, 0.4, 1], ease: ["easeOut", "easeInOut"] }} className="gsu-flicker">
            <Flame size={96} fill="#ff9500" stroke="#ff3b30" strokeWidth={1.5} />
          </motion.div>
          <motion.div className="absolute inset-0 -z-10 rounded-full bg-orange-400 blur-2xl" animate={{ opacity: mile ? 0.6 : 0.22 }} transition={{ duration: 0.4 }} />
          <AnimatePresence>
            {burst > 0 && Array.from({ length: 10 }).map((_, i) => (
              <motion.span key={`${burst}-${i}`} className="absolute left-1/2 top-1/2 h-1.5 w-1.5 rounded-full" style={{ background: i % 2 ? COLOR.gold : "#ff9500" }} initial={{ x: 0, y: 0, opacity: 1 }} animate={{ x: Math.cos((i / 10) * Math.PI * 2) * 74, y: Math.sin((i / 10) * Math.PI * 2) * 74 - 20, opacity: 0, scale: 0.4 }} transition={{ duration: 0.8, ease: [0.05, 0.7, 0.1, 1] }} />
            ))}
          </AnimatePresence>
        </div>
        <div className="flex items-baseline gap-1.5"><Ticker value={d} className="text-[56px] font-bold leading-none" /><span className="text-[16px] font-semibold text-neutral-500">day streak</span></div>
        <div className="h-5 text-[13px] font-semibold text-orange-500">{mile ? "Milestone! 🔥" : ""}</div>
        <div className="flex gap-2"><Btn tone="acc" onClick={add}>Add a day</Btn><Btn onClick={() => { setD(6); setBurst(0); }}>Reset to 6</Btn></div>
      </div>
    </Phone>
  );
}

const Star = ({ s = 14 }: { s?: number }) => <svg width={s} height={s} viewBox="0 0 24 24"><path d="M12 0 L14.5 9.5 L24 12 L14.5 14.5 L12 24 L9.5 14.5 L0 12 L9.5 9.5Z" fill="#fff6c8" /></svg>;
export function D_badge() {
  const spots = [[-6, 18, 0], [120, 4, 0.5], [128, 96, 1.1], [-12, 108, 1.6], [60, -10, 2.1]];
  return (
    <Phone dark>
      <div className="flex h-full flex-col items-center justify-center gap-5">
        <div className="relative h-[130px] w-[130px]">
          <div className="relative h-full w-full overflow-hidden rounded-full" style={{ background: "linear-gradient(145deg,#ffe27a,#f5a300 45%,#b36b00)", boxShadow: "0 12px 40px rgba(245,163,0,.45), inset 0 2px 6px rgba(255,255,255,.6)" }}>
            <div className="flex h-full items-center justify-center text-[54px] font-black text-white/95" style={{ textShadow: "0 3px 8px rgba(120,60,0,.45)" }}>20</div>
            <motion.div className="absolute inset-y-0 w-10 -skew-x-[20deg] bg-white/60 blur-[2px]" initial={{ x: -80 }} animate={{ x: [-80, -80, 190] }} transition={{ repeat: Infinity, duration: 2.8, times: [0, 0.35, 1], ease: "easeInOut" }} />
          </div>
          {spots.map(([x, y, d], i) => (
            <motion.span key={i} className="absolute" style={{ left: x, top: y }} initial={{ scale: 0, opacity: 0, rotate: 0 }} animate={{ scale: [0, 1, 0], opacity: [0, 1, 0], rotate: [0, 45, 90] }} transition={{ repeat: Infinity, duration: 1.6, delay: d, repeatDelay: 0.6 }}><Star s={14 + (i % 2) * 6} /></motion.span>
          ))}
        </div>
        <div className="text-center"><div className="text-[18px] font-bold">Shared 20 Clips</div><div className="text-[12.5px] text-white/60">Idle loop: sheen every 2.8 s, 5 sparkles staggered</div></div>
      </div>
    </Phone>
  );
}

export function D_progress_ring() {
  const [v, setV] = useState(92);
  const [k, replay] = useReplay();
  const R = 62, C = 2 * Math.PI * R;
  return (
    <div className="space-y-3">
      <Phone>
        <div className="flex h-full flex-col items-center justify-center gap-4">
          <div className="relative h-[150px] w-[150px]">
            <svg viewBox="0 0 150 150" className="-rotate-90">
              <circle cx="75" cy="75" r={R} fill="none" stroke="rgba(120,120,128,.14)" strokeWidth="12" />
              <motion.circle key={k} cx="75" cy="75" r={R} fill="none" stroke="#00875a" strokeWidth="12" strokeLinecap="round" strokeDasharray={C} initial={{ strokeDashoffset: C }} animate={{ strokeDashoffset: C * (1 - v / 100) }} transition={{ duration: 0.7, ease: [0.2, 0, 0, 1] }} />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center"><Count key={k} to={v} suffix="%" className="text-[34px] font-bold" /><div className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">Attendance</div></div>
          </div>
          <input type="range" min={0} max={100} value={v} onChange={(e) => setV(+e.target.value)} className="w-48 accent-[#00875a]" />
          <div className="px-8 text-center text-[11.5px] text-neutral-400">On first view the ring draws 700 ms. Later changes tween.</div>
        </div>
      </Phone>
      <div className="text-center"><ReplayBtn onClick={replay} /></div>
    </div>
  );
}

export function D_clash() {
  const [a, setA] = useState(1240);
  const [b, setB] = useState(1180);
  const pct = (a / (a + b)) * 100;
  return (
    <Phone>
      <div className="flex h-full flex-col justify-center gap-5 px-5">
        <div className="text-center text-[11px] font-bold uppercase tracking-widest text-neutral-400">Department Clash · live</div>
        <div className="flex items-end justify-between"><div><div className="text-[12px] font-semibold text-[#00875a]">Computer Sci</div><Ticker value={a.toLocaleString()} className="text-[30px] font-bold" /></div><div className="text-right"><div className="text-[12px] font-semibold text-[#5856d6]">Law</div><Ticker value={b.toLocaleString()} className="text-[30px] font-bold" /></div></div>
        <div className="relative h-5 overflow-hidden rounded-full bg-[#5856d6]">
          <motion.div className="absolute inset-y-0 left-0 bg-[#00875a]" animate={{ width: `${pct}%` }} transition={SP.snappy} />
          <motion.div className="absolute inset-y-0 w-1 -translate-x-1/2 bg-white shadow-[0_0_14px_6px_rgba(255,255,255,.7)]" animate={{ left: `${pct}%` }} transition={SP.snappy} />
        </div>
        <div className="text-center text-[12px] font-semibold text-neutral-500">{pct > 50 ? "Computer Sci leads" : "Law leads"} by <Count to={Math.abs(a - b)} ms={400} /></div>
        <div className="flex gap-2"><Btn tone="acc" className="flex-1 py-3" onClick={() => setA((x) => x + 37)}>Vote CS</Btn><Btn tone="dark" className="flex-1 py-3" onClick={() => setB((x) => x + 37)}>Vote Law</Btn></div>
      </div>
    </Phone>
  );
}

export function D_stamp() {
  const [phase, setPhase] = useState<"code" | "ok" | "bad">("code");
  const [t, setT] = useState(30);
  const [k, setK] = useState(0);
  useEffect(() => { if (phase !== "code") return; const i = setInterval(() => setT((x) => (x <= 0 ? 30 : x - 0.1)), 100); return () => clearInterval(i); }, [phase, k]);
  const R = 70, C = 2 * Math.PI * R;
  return (
    <div className="space-y-3">
      <Phone>
        <div className="flex h-full flex-col items-center justify-center gap-5">
          <div className="relative h-[170px] w-[170px]">
            <svg viewBox="0 0 170 170" className="-rotate-90"><circle cx="85" cy="85" r={R} fill="none" stroke="rgba(120,120,128,.14)" strokeWidth="8" /><circle cx="85" cy="85" r={R} fill="none" stroke={t < 5 ? "#ff9500" : "#00875a"} strokeWidth="8" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - t / 30)} style={{ transition: "stroke .3s" }} /></svg>
            <motion.div className="absolute inset-0 flex items-center justify-center gap-1" key={`c${k}`} animate={phase === "bad" ? { x: [0, -8, 8, -6, 6, -3, 0] } : { x: 0 }} transition={{ duration: 0.32 }}>
              {[4, 8, 2, 7].map((d, i) => <div key={i} className="flex h-11 w-7 items-center justify-center rounded-lg bg-neutral-100 text-[20px] font-bold" style={{ boxShadow: phase === "bad" ? "inset 0 -2px 0 #ff3b30" : undefined }}>{d}</div>)}
            </motion.div>
            <AnimatePresence>
              {phase === "ok" && (
                <>
                  <motion.div key="rip" className="absolute inset-0 rounded-full border-4 border-[#00875a]" initial={{ scale: 0.9, opacity: 0.7 }} animate={{ scale: 1.6, opacity: 0 }} transition={{ duration: 0.6, ease: "easeOut" }} />
                  <motion.div key="st" className="absolute inset-0 flex items-center justify-center rounded-full bg-white/90" initial={{ scale: 1.35, rotate: -8, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={{ ...SP.snappy }}>
                    <div className="flex h-[120px] w-[120px] flex-col items-center justify-center rounded-full border-[5px] border-[#00875a] text-[#00875a]"><Check size={46} strokeWidth={3.4} /><div className="text-[11px] font-black uppercase tracking-widest">Present</div></div>
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>
          <div className="text-[13px] font-semibold text-neutral-500">{phase === "code" ? <>Code refreshes in <span className="tabular-nums">{Math.ceil(t)}s</span></> : phase === "ok" ? "Checked in · haptic success" : "Wrong code · haptic warning"}</div>
          <div className="flex flex-wrap justify-center gap-1.5 px-3"><Btn tone="acc" onClick={() => { setPhase("ok"); }}>Success</Btn><Btn onClick={() => { setPhase("bad"); setK((x) => x + 1); setTimeout(() => setPhase("code"), 900); }}>Wrong code</Btn><Btn onClick={() => { setPhase("code"); setT(30); setK((x) => x + 1); }}>Reset</Btn></div>
        </div>
      </Phone>
    </div>
  );
}

export function D_sparkle_cta() {
  const spots = [[-14, -6, 0], [92, -12, 0.45], [118, 20, 0.9], [-10, 34, 1.3], [58, 40, 1.7]];
  return (
    <Phone>
      <div className="flex h-full flex-col items-center justify-center gap-4">
        <div className="relative">
          <motion.button whileTap={{ scale: 0.96 }} transition={SP.tap} className="rounded-full px-5 py-2.5 text-[14px] font-semibold text-white" style={{ background: GRADS[2] }}>Add interests</motion.button>
          {spots.map(([x, y, d], i) => (
            <motion.svg key={i} width="12" height="12" viewBox="0 0 24 24" className="pointer-events-none absolute" style={{ left: x, top: y }} initial={{ scale: 0, opacity: 0, rotate: 0 }} animate={{ scale: [0, 1, 0], opacity: [0, 1, 0], rotate: [0, 40, 80] }} transition={{ repeat: Infinity, duration: 1.8, delay: d, repeatDelay: 0.3 }}>
              <path d="M12 0 L14.5 9.5 L24 12 L14.5 14.5 L12 24 L9.5 14.5 L0 12 L9.5 9.5Z" fill="#f5a300" />
            </motion.svg>
          ))}
        </div>
        <p className="px-10 text-center text-[11.5px] leading-snug text-neutral-400">Idle sparkle for ONE call-to-action per screen. Stops after 3 loops or when the user scrolls.</p>
      </div>
    </Phone>
  );
}
