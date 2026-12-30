import { useMemo, useRef, useState } from "react";
import { AnimatePresence, animate, motion, useMotionValue, useTransform } from "motion/react";
import { Archive, Bookmark, Check, Heart, Loader2, Reply, VolumeX, Trash2 } from "lucide-react";
import { DUR, GESTURE, SP } from "../motion/tokens";
import { Btn, Count, GRADS, Hint, Phone, Ticker } from "./kit";

export function D_spark_like() {
  const [liked, setLiked] = useState(false);
  const [n, setN] = useState(128);
  const [burst, setBurst] = useState(0);
  const parts = useMemo(() => Array.from({ length: 7 }, (_, i) => ({ a: (-90 + (i - 3) * 26) * (Math.PI / 180), d: 70 + (i % 3) * 22, c: ["#ff2d55", "#f5a300", "#00875a"][i % 3], s: 8 + (i % 2) * 4 })), [burst]);
  const like = (viaDouble: boolean) => {
    if (viaDouble) setBurst((b) => b + 1);
    if (!liked) { setLiked(true); setN((x) => x + 1); }
    else if (!viaDouble) { setLiked(false); setN((x) => x - 1); }
  };
  return (
    <Phone>
      <div className="px-4 pt-10">
        <div className="mb-2 flex items-center gap-2"><div className="h-8 w-8 rounded-full bg-neutral-200" /><div className="text-[13px] font-semibold">Ada · Computer Science</div></div>
        <div onDoubleClick={() => like(true)} className="relative h-[250px] cursor-pointer overflow-hidden rounded-2xl" style={{ background: GRADS[1] }}>
          <AnimatePresence>
            {burst > 0 && (
              <motion.div key={burst} className="pointer-events-none absolute inset-0 flex items-center justify-center" initial={{ opacity: 1 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <motion.div initial={{ scale: 0, rotate: -14, opacity: 1 }} animate={{ scale: [0, 1.25, 1, 1, 0.9], rotate: [-14, 6, 0, 0, 0], opacity: [1, 1, 1, 1, 0], y: [0, 0, 0, 0, -16] }} transition={{ duration: 0.9, times: [0, 0.22, 0.38, 0.72, 1], ease: "easeOut" }}>
                  <Heart size={96} fill="#fff" stroke="none" style={{ filter: "drop-shadow(0 6px 18px rgba(255,45,85,.55))" }} />
                </motion.div>
                {parts.map((p, i) => (
                  <motion.span key={i} className="absolute rounded-full" style={{ width: p.s, height: p.s, background: p.c }} initial={{ x: 0, y: 0, scale: 0, opacity: 1 }} animate={{ x: Math.cos(p.a) * p.d, y: Math.sin(p.a) * p.d - 14, scale: [0, 1, 0.6], opacity: [1, 1, 0] }} transition={{ duration: 0.7 + (i % 3) * 0.08, ease: [0.05, 0.7, 0.1, 1], delay: 0.05 }} />
                ))}
              </motion.div>
            )}
          </AnimatePresence>
          <div className="absolute bottom-3 left-3 rounded-full bg-black/30 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur">Double-tap me</div>
        </div>
        <div className="mt-3 flex items-center gap-2">
          <motion.button whileTap={{ scale: 0.85 }} onClick={() => like(false)} animate={liked ? { scale: [1, 1.35, 1] } : { scale: 1 }} transition={liked ? { duration: 0.34, times: [0, 0.4, 1], ease: ["easeOut", "easeInOut"] } : SP.tap} className="p-1">
            <Heart size={26} fill={liked ? "#ff2d55" : "transparent"} stroke={liked ? "#ff2d55" : "#111"} style={{ transition: "fill .14s, stroke .14s" }} />
          </motion.button>
          <Ticker value={n} dir={liked ? 1 : -1} className="text-[15px] font-semibold" />
        </div>
      </div>
    </Phone>
  );
}

export function D_ticker() {
  const [n, setN] = useState(998);
  const [d, setD] = useState<1 | -1>(1);
  return (
    <Phone>
      <div className="flex h-full flex-col items-center justify-center gap-6">
        <div className="text-[11px] font-semibold uppercase tracking-widest text-neutral-400">Reactions</div>
        <Ticker value={n.toLocaleString()} dir={d} className="text-[56px] font-bold leading-none" />
        <div className="flex gap-2">
          <Btn onClick={() => { setD(-1); setN((x) => Math.max(0, x - 1)); }}>− 1</Btn>
          <Btn tone="acc" onClick={() => { setD(1); setN((x) => x + 1); }}>+ 1</Btn>
          <Btn onClick={() => { setD(1); setN((x) => x + 25); }}>+ 25</Btn>
        </div>
        <p className="px-8 text-center text-[11.5px] leading-snug text-neutral-400">Only the digits that change slide. Up when the number grows, down when it shrinks. 220 ms, SP.snappy.</p>
      </div>
    </Phone>
  );
}

type Act = { icon: typeof Heart; color: string; label: string };
const MODES: Record<string, { right?: Act; left?: Act; row: string }> = {
  Post: { right: { icon: Heart, color: "#ff2d55", label: "Like" }, left: { icon: Bookmark, color: "#007aff", label: "Save" }, row: "Ada: Library is open till midnight 📚" },
  Chat: { right: { icon: Reply, color: "#00875a", label: "Reply" }, row: "See you at 4pm in LT2?" },
  Inbox: { right: { icon: VolumeX, color: "#ff9500", label: "Mute" }, left: { icon: Trash2, color: "#ff3b30", label: "Delete" }, row: "CS 301 · Group" },
};
export function D_swipe_row() {
  const [mode, setMode] = useState<keyof typeof MODES>("Post");
  const [log, setLog] = useState("Swipe the row");
  const cfg = MODES[mode];
  const x = useMotionValue(0);
  const rs = useTransform(x, [0, GESTURE.swipeReveal, GESTURE.swipeCommit, GESTURE.swipeCommit + 30], [0.4, 0.7, 1.25, 1.1]);
  const ro = useTransform(x, [0, GESTURE.swipeReveal], [0, 1]);
  const ls = useTransform(x, [0, -GESTURE.swipeReveal, -GESTURE.swipeCommit, -GESTURE.swipeCommit - 30], [0.4, 0.7, 1.25, 1.1]);
  const lo = useTransform(x, [0, -GESTURE.swipeReveal], [0, 1]);
  const Ri = cfg.right?.icon, Li = cfg.left?.icon;
  return (
    <div className="space-y-3">
      <Phone>
        <div className="px-4 pt-12">
          <div className="relative overflow-hidden rounded-2xl">
            {cfg.right && Ri && <div className="absolute inset-0 flex items-center pl-5" style={{ background: cfg.right.color }}><motion.div style={{ scale: rs, opacity: ro }} className="text-white"><Ri size={26} fill={Ri === Heart ? "#fff" : "none"} /></motion.div></div>}
            {cfg.left && Li && <div className="absolute inset-0 flex items-center justify-end pr-5" style={{ background: cfg.left.color }}><motion.div style={{ scale: ls, opacity: lo }} className="text-white"><Li size={26} /></motion.div></div>}
            <motion.div
              drag="x"
              dragConstraints={{ left: cfg.left ? -140 : 0, right: cfg.right ? 140 : 0 }}
              dragElastic={0.18}
              dragSnapToOrigin
              dragTransition={{ bounceStiffness: 600, bounceDamping: 40 }}
              style={{ x }}
              onDragEnd={(_, i) => {
                const v = x.get();
                if (v >= GESTURE.swipeCommit && cfg.right) setLog(`${cfg.right.label} ✓ (armed at ${GESTURE.swipeCommit}px, haptic medium)`);
                else if (v <= -GESTURE.swipeCommit && cfg.left) setLog(`${cfg.left.label} ✓`);
                else setLog(Math.abs(i.velocity.x) > GESTURE.swipeVelocity ? "Flick would commit" : "Cancelled, springs back");
              }}
              className="relative flex items-center gap-3 bg-white p-4 text-[14px] shadow-sm ring-1 ring-black/5"
            >
              <div className="h-10 w-10 shrink-0 rounded-full" style={{ background: GRADS[2] }} />
              <div className="font-medium">{cfg.row}</div>
            </motion.div>
          </div>
          <motion.p key={log} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="mt-3 text-center text-[12px] font-medium text-neutral-500">{log}</motion.p>
          <Hint>Icon scales .4 → 1.25 at {GESTURE.swipeCommit}px (armed), 1.1 after. Row rubber-bands past 140px.</Hint>
        </div>
      </Phone>
      <div className="flex justify-center gap-2">
        {Object.keys(MODES).map((m) => <Btn key={m} tone={m === mode ? "dark" : "neutral"} onClick={() => { setMode(m as keyof typeof MODES); setLog("Swipe the row"); }}>{m}</Btn>)}
      </div>
      <div className="hidden"><Archive /></div>
    </div>
  );
}

const EMOJI = ["❤️", "😂", "🔥", "😮", "👏", "🙏"];
export function D_reactions() {
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const [land, setLand] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const down = () => { timer.current = setTimeout(() => setOpen(true), GESTURE.longPressMs); };
  const up = () => { if (timer.current) clearTimeout(timer.current); };
  const choose = (e: string) => { setPicked(e); setLand((l) => l + 1); setOpen(false); };
  return (
    <Phone>
      <motion.div className="absolute inset-0 z-10 bg-black/35 backdrop-blur-[3px]" initial={false} animate={{ opacity: open ? 1 : 0 }} style={{ pointerEvents: open ? "auto" : "none" }} transition={{ duration: DUR.base }} onClick={() => setOpen(false)} />
      <div className="relative z-20 px-4 pt-24">
        <div className="relative inline-block">
        <AnimatePresence>
          {open && (
            <motion.div initial="h" animate="s" exit="h" variants={{ h: { opacity: 0, scale: 0.7, y: 14 }, s: { opacity: 1, scale: 1, y: 0, transition: { ...SP.bouncy, staggerChildren: 0.024 } } }} style={{ transformOrigin: "20% 100%" }} className="absolute -top-14 left-0 z-30 flex gap-1 rounded-full bg-white px-2 py-1.5 shadow-xl ring-1 ring-black/5">
              {EMOJI.map((e) => (
                <motion.button key={e} variants={{ h: { scale: 0, y: 10 }, s: { scale: 1, y: 0 } }} whileHover={{ scale: 1.5, y: -8 }} whileTap={{ scale: 1.2 }} transition={SP.bouncy} onClick={() => choose(e)} className="text-[24px] leading-none">{e}</motion.button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
        <motion.div onPointerDown={down} onPointerUp={up} onPointerLeave={up} animate={{ scale: open ? 1.03 : 1 }} transition={SP.snappy} className="relative max-w-[220px] cursor-pointer rounded-2xl rounded-bl-md bg-neutral-100 px-4 py-3 text-[14px]">
          Are we still meeting at the library?
          <AnimatePresence>
            {picked && (
              <motion.span key={land} initial={{ scale: 2.4, y: -40, opacity: 0 }} animate={{ scale: 1, y: 0, opacity: 1 }} transition={SP.bouncy} className="absolute -bottom-3 right-2 rounded-full bg-white px-1.5 py-0.5 text-[15px] shadow ring-1 ring-black/5">{picked}</motion.span>
            )}
          </AnimatePresence>
          {picked && Array.from({ length: 5 }).map((_, i) => (
            <motion.span key={`${land}-${i}`} initial={{ y: 0, x: 0, opacity: 1, scale: 0.6 }} animate={{ y: -70 - i * 12, x: (i - 2) * 14, opacity: 0, scale: 1 }} transition={{ duration: 0.9, delay: i * 0.05, ease: "easeOut" }} className="pointer-events-none absolute bottom-0 right-6 text-[14px]">{picked}</motion.span>
          ))}
        </motion.div>
        </div>
        <p className="mt-10 text-center text-[11.5px] text-neutral-400">Press and hold the bubble for {GESTURE.longPressMs} ms</p>
        <div className="mt-2 text-center"><Btn onClick={() => setOpen(true)}>or open the tray</Btn></div>
      </div>
    </Phone>
  );
}

const RAD = ["Save", "Cutout", "Note", "Share", "Report"];
const RAD_E = ["🔖", "✂️", "📝", "↗️", "🚩"];
export function D_radial() {
  const box = useRef<HTMLDivElement>(null);
  const [c, setC] = useState<{ x: number; y: number } | null>(null);
  const [act, setAct] = useState(-1);
  const [res, setRes] = useState("Long-press the video");
  const t = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pos = (i: number) => { const a = (-160 + i * 35) * (Math.PI / 180); return { x: Math.cos(a) * 78, y: Math.sin(a) * 78 }; };
  const rel = (e: React.PointerEvent) => { const r = box.current!.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  return (
    <Phone dark>
      <div ref={box} className="absolute inset-0" style={{ background: GRADS[2], touchAction: "none" }}
        onPointerDown={(e) => { const p = rel(e); (e.target as Element).setPointerCapture?.(e.pointerId); t.current = setTimeout(() => setC({ x: Math.min(250, Math.max(50, p.x)), y: Math.max(150, p.y) }), GESTURE.radialPressMs); }}
        onPointerMove={(e) => { if (!c) return; const p = rel(e); let best = -1, bd = 40; RAD.forEach((_, i) => { const o = pos(i); const d = Math.hypot(c.x + o.x - p.x, c.y + o.y - p.y); if (d < bd) { bd = d; best = i; } }); setAct(best); }}
        onPointerUp={() => { if (t.current) clearTimeout(t.current); if (c) setRes(act >= 0 ? `${RAD[act]} ✓` : "Cancelled"); setC(null); setAct(-1); }}>
        <motion.div className="pointer-events-none absolute inset-0 bg-black" animate={{ opacity: c ? 0.35 : 0 }} transition={{ duration: DUR.base }} />
        <div className="pointer-events-none absolute inset-x-0 bottom-8 text-center text-[13px] font-semibold text-white/90">{res}</div>
        <AnimatePresence>
          {c && (
            <motion.div className="pointer-events-none absolute" style={{ left: c.x, top: c.y }} initial="h" animate="s" exit="h" variants={{ h: { opacity: 0 }, s: { opacity: 1, transition: { staggerChildren: 0.03 } } }}>
              <motion.div variants={{ h: { scale: 0 }, s: { scale: 1 } }} transition={SP.snappy} className="absolute -left-5 -top-5 h-10 w-10 rounded-full bg-white/30 backdrop-blur" />
              {RAD.map((r, i) => { const o = pos(i); const on = act === i; return (
                <motion.div key={r} variants={{ h: { x: 0, y: 0, scale: 0 }, s: { x: o.x, y: o.y, scale: 1 } }} animate={on ? { x: o.x, y: o.y, scale: 1.35 } : undefined} transition={SP.bouncy} className="absolute -left-[22px] -top-[22px] flex h-11 w-11 items-center justify-center rounded-full bg-white text-[11px] font-bold text-neutral-800 shadow-lg">
                  {RAD_E[i]}
                </motion.div>); })}
              <AnimatePresence mode="wait">
                {act >= 0 && <motion.div key={act} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.12 }} className="absolute -top-[122px] left-0 -translate-x-1/2 whitespace-nowrap rounded-full bg-white px-3 py-1 text-[12px] font-bold text-neutral-900">{RAD[act]}</motion.div>}
              </AnimatePresence>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </Phone>
  );
}

export function D_dots_scrub() {
  const [i, setI] = useState(0);
  const dots = useRef<HTMLDivElement>(null);
  const n = 5;
  const at = (clientX: number) => { const r = dots.current!.getBoundingClientRect(); setI(Math.max(0, Math.min(n - 1, Math.round(((clientX - r.left) / r.width) * (n - 1))))); };
  return (
    <Phone>
      <div className="px-4 pt-10">
        <div className="relative h-[240px] overflow-hidden rounded-2xl">
          <motion.div className="flex h-full" animate={{ x: `${-i * 100}%` }} transition={SP.smooth}>
            {Array.from({ length: n }).map((_, k) => (
              <div key={k} className="flex h-full w-full shrink-0 items-center justify-center text-[40px] font-bold text-white/90" style={{ background: GRADS[k % 5] }}>{k + 1}</div>
            ))}
          </motion.div>
        </div>
        <div ref={dots} className="mx-auto mt-4 flex w-[140px] cursor-ew-resize justify-between py-3" style={{ touchAction: "none" }} onPointerDown={(e) => { (e.target as Element).setPointerCapture?.(e.pointerId); at(e.clientX); }} onPointerMove={(e) => e.buttons && at(e.clientX)}>
          {Array.from({ length: n }).map((_, k) => (
            <motion.span key={k} animate={{ scale: k === i ? 1.5 : 1, backgroundColor: k === i ? "#00875a" : "#d1d5db" }} transition={SP.snappy} className="h-1.5 w-1.5 rounded-full" />
          ))}
        </div>
        <Hint>Press and slide across the dots. Images follow in sync (SP.smooth), active dot scales 1.5.</Hint>
      </div>
    </Phone>
  );
}

export function D_poll() {
  const [vote, setVote] = useState<number | null>(null);
  const base = [42, 31, 18, 9];
  const opts = ["Library", "Cafeteria", "Hostel", "Faculty lawn"];
  const votes = base.map((v, i) => v + (vote === i ? 1 : 0));
  const tot = votes.reduce((a, b) => a + b, 0);
  return (
    <Phone>
      <div className="space-y-2.5 px-4 pt-12">
        <div className="text-[17px] font-bold">Best place to study?</div>
        {opts.map((o, i) => {
          const pct = Math.round((votes[i] / tot) * 100);
          return (
            <motion.button key={o} whileTap={{ scale: vote === null ? 0.98 : 1 }} transition={SP.tap} onClick={() => vote === null && setVote(i)} className="relative block h-11 w-full overflow-hidden rounded-xl bg-neutral-100 text-left">
              <motion.div className="absolute inset-y-0 left-0 rounded-xl" initial={false} animate={{ width: vote === null ? "0%" : `${pct}%`, backgroundColor: vote === i ? "rgba(0,135,90,.35)" : "rgba(120,120,128,.2)" }} transition={SP.smooth} />
              <div className="relative flex h-full items-center justify-between px-3.5 text-[14px] font-semibold">
                <span className="flex items-center gap-1.5">{o}{vote === i && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={SP.bouncy}><Check size={15} className="text-[#00875a]" /></motion.span>}</span>
                {vote !== null && <Count to={pct} suffix="%" ms={600} />}
              </div>
            </motion.button>
          );
        })}
        <div className="flex items-center justify-between text-[12px] text-neutral-400"><span>{vote === null ? `${tot} votes` : <><Count to={tot} ms={500} /> votes</>}</span><button className="font-semibold text-[#00875a]" onClick={() => setVote(null)}>Reset</button></div>
      </div>
    </Phone>
  );
}

export function D_follow_tether() {
  const [st, setSt] = useState<"idle" | "busy" | "on">("idle");
  const click = () => {
    if (st === "idle") { setSt("on"); }
    else if (st === "on") setSt("idle");
  };
  const on = st === "on";
  return (
    <Phone>
      <div className="flex h-full flex-col items-center justify-center gap-7">
        <div className="relative h-[90px] w-[240px]">
          <svg viewBox="0 0 240 90" className="absolute inset-0 h-full w-full" fill="none">
            <path d="M42 45 C90 -10 150 100 198 45" stroke="rgba(120,120,128,.25)" strokeWidth="3" strokeLinecap="round" strokeDasharray="1 7" />
            <motion.path d="M42 45 C90 -10 150 100 198 45" stroke="#00875a" strokeWidth="4" strokeLinecap="round" initial={false} animate={{ pathLength: on ? 1 : 0, opacity: on ? 1 : 0 }} transition={{ duration: 0.42, ease: [0.2, 0, 0, 1] }} />
          </svg>
          <div className="absolute left-0 top-[18px] h-[54px] w-[54px] rounded-full ring-4 ring-white" style={{ background: GRADS[0] }} />
          <motion.div className="absolute right-0 top-[18px] h-[54px] w-[54px] rounded-full ring-4 ring-white" style={{ background: GRADS[3] }} animate={on ? { scale: [1, 1.14, 1] } : { scale: 1 }} transition={{ duration: 0.4, delay: 0.34 }} />
        </div>
        <motion.button layout whileTap={{ scale: 0.96 }} onClick={click} transition={SP.snappy} className="flex items-center justify-center gap-1.5 rounded-full py-2.5 text-[14px] font-semibold" style={{ width: on ? 150 : 120, background: on ? "rgba(0,135,90,.12)" : "#00875a", color: on ? "#00875a" : "#fff" }}>
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span key={st} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.14 }} className="flex items-center gap-1.5">
              {st === "busy" ? <Loader2 size={15} className="animate-spin" /> : on ? <><Check size={15} /> Connected</> : "Connect"}
            </motion.span>
          </AnimatePresence>
        </motion.button>
        <p className="px-8 text-center text-[11.5px] leading-snug text-neutral-400">Optimistic: the state flips on tap. The tether draws 420 ms, the far avatar nods once at 340 ms.</p>
      </div>
    </Phone>
  );
}

/* tiny helpers kept in the file so the examples are copy-paste complete */
export const _animate = animate;
