import { useEffect, useRef, useState } from "react";
import { AnimatePresence, LayoutGroup, animate, motion, useMotionValue, useScroll, useTransform } from "motion/react";
import { Bell, ChevronLeft, Home, MessageCircle, Plus, Search, Compass, GraduationCap } from "lucide-react";
import { DUR, EASE, GESTURE, SP } from "../motion/tokens";
import { Btn, GRADS, Phone, ReplayBtn, TetherMark, useReplay } from "./kit";

export function D_press() {
  const [on, setOn] = useState(true);
  const [chips, setChips] = useState<number[]>([0]);
  return (
    <Phone>
      <div className="space-y-4 p-5 pt-10">
        <motion.button whileTap={{ scale: GESTURE.pressScale }} transition={SP.tap} className="w-full rounded-2xl bg-[#00875a] py-3.5 text-[15px] font-semibold text-white">
          Primary button · scale .97
        </motion.button>
        <motion.div whileTap={{ backgroundColor: "rgba(120,120,128,0.18)" }} transition={{ duration: DUR.instant }} className="rounded-xl bg-white px-4 py-3 text-[14px] ring-1 ring-black/10">
          List row · tint only, no scale
        </motion.div>
        <div className="flex items-center justify-between rounded-xl bg-neutral-50 px-4 py-3 text-[14px]">
          Toggle · knob uses SP.tap
          <button onClick={() => setOn(!on)} aria-pressed={on} className="flex h-8 w-14 rounded-full p-1" style={{ background: on ? "#00875a" : "#d1d1d6", justifyContent: on ? "flex-end" : "flex-start", transition: "background .14s" }}>
            <motion.span layout transition={SP.tap} className="block h-6 w-6 rounded-full bg-white shadow" />
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          {["Computer Sci", "Law", "Medicine", "Arts"].map((c, i) => {
            const sel = chips.includes(i);
            return (
              <motion.button key={c} whileTap={{ scale: GESTURE.pressScaleSmall }} animate={{ scale: 1 }} transition={SP.snappy} onClick={() => setChips(sel ? chips.filter((x) => x !== i) : [...chips, i])} className="rounded-full px-3.5 py-1.5 text-[13px] font-semibold" style={{ background: sel ? "#00875a" : "rgba(120,120,128,.14)", color: sel ? "#fff" : "#111", transition: "background .14s, color .14s" }}>
                {c}
              </motion.button>
            );
          })}
        </div>
      </div>
    </Phone>
  );
}

export function D_push() {
  const [open, setOpen] = useState(false);
  const t = { duration: 0.34, ease: EASE.ios };
  return (
    <Phone>
      <motion.div className="absolute inset-0 bg-neutral-50 p-4 pt-10" animate={{ x: open ? "-30%" : 0 }} transition={t}>
        <div className="mb-3 text-[22px] font-bold">Inbox</div>
        {["Welcome to GSU", "Timetable updated", "Library hours"].map((s) => (
          <motion.button key={s} whileTap={{ backgroundColor: "rgba(120,120,128,.16)" }} onClick={() => setOpen(true)} className="mb-2 block w-full rounded-xl bg-white p-3 text-left text-[14px] shadow-sm">
            {s}
          </motion.button>
        ))}
        <motion.div className="pointer-events-none absolute inset-0 bg-black" animate={{ opacity: open ? 0.12 : 0 }} transition={t} />
      </motion.div>
      <motion.div className="absolute inset-0 bg-white p-4 pt-10 shadow-[-8px_0_24px_rgba(0,0,0,.12)]" initial={false} animate={{ x: open ? 0 : "100%" }} transition={t}>
        <button onClick={() => setOpen(false)} className="mb-3 flex items-center text-[15px] font-medium text-[#00875a]"><ChevronLeft size={20} /> Back</button>
        <div className="text-[22px] font-bold">Detail</div>
        <p className="mt-2 text-[13px] leading-relaxed text-neutral-500">Incoming slides 100% → 0. Outgoing moves −30% and dims 12%. 340 ms, iOS curve. Back is the exact reverse and can be driven by the finger from the left edge.</p>
      </motion.div>
    </Phone>
  );
}

export function D_flow_step() {
  const [i, setI] = useState(0);
  const [dir, setDir] = useState(1);
  const steps = ["Your ID", "Verify email", "Pick department", "Done"];
  const go = (d: number) => { setDir(d); setI((x) => Math.min(3, Math.max(0, x + d))); };
  return (
    <Phone>
      <div className="px-5 pt-10">
        <div className="h-1.5 overflow-hidden rounded-full bg-neutral-100">
          <motion.div className="h-full rounded-full bg-[#00875a]" animate={{ width: `${((i + 1) / 4) * 100}%` }} transition={{ duration: 0.32, ease: EASE.standard }} />
        </div>
        <div className="mt-1 text-[11px] font-semibold uppercase tracking-wider text-neutral-400">Step {i + 1} of 4</div>
      </div>
      <div className="relative mt-4 h-[220px] overflow-hidden">
        <AnimatePresence initial={false} custom={dir} mode="popLayout">
          <motion.div key={i} custom={dir} variants={{ in: (d: number) => ({ x: `${d * 24}%`, opacity: 0 }), on: { x: 0, opacity: 1 }, out: (d: number) => ({ x: `${-d * 24}%`, opacity: 0 }) }} initial="in" animate="on" exit="out" transition={{ duration: 0.28, ease: EASE.standard }} className="absolute inset-x-5">
            <div className="text-[26px] font-bold leading-tight">{steps[i]}</div>
            <div className="mt-3 h-11 rounded-xl bg-neutral-100" />
            <div className="mt-2 h-11 rounded-xl bg-neutral-100" />
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="absolute inset-x-5 bottom-6 flex gap-2">
        <Btn onClick={() => go(-1)} className="flex-1 py-3">Back</Btn>
        <Btn onClick={() => go(1)} tone="acc" className="flex-1 py-3">Next</Btn>
      </div>
    </Phone>
  );
}

export function D_modal() {
  const [open, setOpen] = useState(false);
  return (
    <Phone>
      <div className="p-5 pt-12">
        <div className="text-[22px] font-bold">Settings</div>
        <motion.button whileTap={{ scale: 0.97 }} transition={SP.tap} onClick={() => setOpen(true)} className="mt-4 w-full rounded-xl bg-red-50 py-3 text-[15px] font-semibold text-red-600">Sign out</motion.button>
      </div>
      <AnimatePresence>
        {open && (
          <>
            <motion.div key="s" className="absolute inset-0 bg-black" initial={{ opacity: 0 }} animate={{ opacity: 0.4 }} exit={{ opacity: 0 }} transition={{ duration: DUR.base }} onClick={() => setOpen(false)} />
            <motion.div key="d" className="absolute left-6 right-6 top-1/3 rounded-2xl bg-white p-5 text-center shadow-2xl" initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.97, transition: { duration: 0.16 } }} transition={SP.snappy}>
              <div className="text-[16px] font-bold">Sign out of GSU Connect?</div>
              <div className="mt-1 text-[13px] text-neutral-500">You can sign back in any time.</div>
              <div className="mt-4 flex gap-2">
                <Btn onClick={() => setOpen(false)} className="flex-1 py-2.5">Cancel</Btn>
                <Btn onClick={() => setOpen(false)} tone="dark" className="flex-1 py-2.5">Sign out</Btn>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </Phone>
  );
}

export function D_sheet() {
  const H = 400 - 0; // phone inner height ≈ 426
  const sheetH = 372;
  const MED = 190; // y offset of the medium detent
  const [y, setY] = useState<number>(sheetH + 20); // closed
  const [open, setOpen] = useState(false);
  const ym = useMotionValue(sheetH + 20);
  const scrim = useTransform(ym, [0, sheetH], [0.35, 0]);
  const go = (to: number) => { setY(to); animate(ym, to, SP.smooth); };
  return (
    <Phone h={H + 26}>
      <div className="p-5 pt-12">
        <div className="text-[22px] font-bold">Post</div>
        <div className="mt-3 h-40 rounded-2xl" style={{ background: GRADS[0] }} />
        <Btn tone="acc" onClick={() => { setOpen(true); go(MED); }} className="mt-4 w-full py-3">Open comments</Btn>
        <p className="mt-3 text-[11px] text-neutral-400">Drag the sheet: up = large detent, down past 35% or flick = dismiss.</p>
      </div>
      <motion.div className="pointer-events-none absolute inset-0 bg-black" style={{ opacity: scrim }} />
      {open && <div className="absolute inset-0" onClick={() => { go(sheetH + 20); setOpen(false); }} />}
      <motion.div
        className="absolute inset-x-0 bottom-0 rounded-t-[22px] bg-white shadow-[0_-8px_30px_rgba(0,0,0,.18)]"
        style={{ height: sheetH, y: ym, top: "auto" }}
        drag="y"
        dragConstraints={{ top: 0, bottom: sheetH }}
        dragElastic={{ top: 0.08, bottom: 0.2 }}
        onDragEnd={(_, info) => {
          const cur = ym.get();
          const closeAt = y === 0 ? sheetH * GESTURE.sheetDismissFrac + 80 : MED + sheetH * 0.2;
          if (info.velocity.y > GESTURE.sheetDismissVelocity || cur > closeAt) { go(sheetH + 20); setOpen(false); }
          else if (info.velocity.y < -300 || cur < MED / 2) go(0);
          else go(MED);
        }}
      >
        <div className="mx-auto mt-2 h-1 w-9 rounded-full bg-neutral-300" />
        <div className="px-5 pt-3 text-[15px] font-bold">Comments</div>
        {["Congrats! 🎉", "Where is this?", "See you at the library"].map((c) => (
          <div key={c} className="mx-5 mt-3 flex gap-2.5"><div className="h-7 w-7 rounded-full bg-neutral-200" /><div className="rounded-2xl bg-neutral-100 px-3 py-2 text-[13px]">{c}</div></div>
        ))}
      </motion.div>
    </Phone>
  );
}

export function D_morph() {
  const [sel, setSel] = useState<number | null>(null);
  return (
    <Phone>
      <LayoutGroup>
        <div className="p-4 pt-10">
          <div className="mb-3 text-[22px] font-bold">Market</div>
          <div className="grid grid-cols-2 gap-3">
            {[0, 1, 2, 3].map((i) => (
              <motion.button key={i} layoutId={`card-${i}`} onClick={() => setSel(i)} className="aspect-square" style={{ background: GRADS[i], borderRadius: 18 }} transition={{ duration: 0.36, ease: EASE.ios }} />
            ))}
          </div>
        </div>
        <AnimatePresence>
          {sel !== null && (
            <motion.div className="absolute inset-0 z-40 bg-white" initial={{ opacity: 1 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { delay: 0.3 } }}>
              <motion.div layoutId={`card-${sel}`} className="h-[260px] w-full" style={{ background: GRADS[sel], borderRadius: 0 }} transition={{ duration: 0.36, ease: EASE.ios }} />
              <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0, transition: { delay: 0.18 } }} exit={{ opacity: 0 }} className="p-5">
                <div className="text-[20px] font-bold">Listing #{sel + 1}</div>
                <p className="mt-1 text-[13px] text-neutral-500">The photo is the shared element. Text arrives 180 ms later so the eye follows the photo first.</p>
                <Btn onClick={() => setSel(null)} tone="dark" className="mt-4">Close</Btn>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </LayoutGroup>
    </Phone>
  );
}

export function D_toast() {
  const [list, setList] = useState<{ id: number; text: string; act?: boolean }[]>([]);
  const n = useRef(0);
  const push = (text: string, act?: boolean) => {
    const id = ++n.current;
    setList((l) => [...l.slice(-1), { id, text, act }]);
    setTimeout(() => setList((l) => l.filter((x) => x.id !== id)), act ? 6000 : GESTURE.toastMs);
  };
  return (
    <Phone>
      <div className="space-y-2 p-5 pt-12">
        <div className="text-[22px] font-bold">Toasts</div>
        <Btn onClick={() => push("Link copied")} className="w-full py-3">Copy link</Btn>
        <Btn onClick={() => push("Saved to Bookmarks", true)} tone="acc" className="w-full py-3">Bookmark (with action)</Btn>
      </div>
      <div className="absolute inset-x-4 bottom-20 flex flex-col gap-2">
        <AnimatePresence>
          {list.map((t) => (
            <motion.div key={t.id} layout initial={{ y: 40, opacity: 0, scale: 0.96 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.96, y: 10, transition: { duration: 0.18 } }} transition={SP.snappy} drag="x" dragSnapToOrigin onDragEnd={(_, i) => Math.abs(i.offset.x) > 80 && setList((l) => l.filter((x) => x.id !== t.id))} className="flex items-center justify-between rounded-2xl bg-neutral-900 px-4 py-3 text-[13.5px] font-medium text-white shadow-lg">
              {t.text}
              {t.act && <span className="font-bold text-[#2bd68c]">Add to folder</span>}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </Phone>
  );
}

export function D_skeleton() {
  const [k, replay] = useReplay();
  const [ready, setReady] = useState(false);
  useEffect(() => { setReady(false); const t = setTimeout(() => setReady(true), 1400); return () => clearTimeout(t); }, [k]);
  const rows = [0, 1, 2, 3, 4, 5];
  return (
    <div className="space-y-3">
      <Phone>
        <div className="space-y-3 p-4 pt-10">
          <div className="text-[22px] font-bold">Notices</div>
          <AnimatePresence mode="wait" initial={false}>
            {!ready ? (
              <motion.div key="sk" exit={{ opacity: 0, transition: { duration: 0.12 } }} className="space-y-3">
                {rows.map((r) => (
                  <div key={r} className="flex gap-3"><div className="gsu-skel h-11 w-11 rounded-full" /><div className="flex-1 space-y-2 pt-1"><div className="gsu-skel h-3 w-3/4 rounded" /><div className="gsu-skel h-3 w-1/2 rounded" /></div></div>
                ))}
              </motion.div>
            ) : (
              <motion.div key="ct" initial="h" animate="s" variants={{ h: {}, s: { transition: { staggerChildren: 0.04 } } }} className="space-y-3">
                {rows.map((r) => (
                  <motion.div key={r} variants={{ h: { opacity: 0, y: 8 }, s: { opacity: 1, y: 0, transition: { duration: DUR.base, ease: EASE.enter } } }} className="flex gap-3"><div className="h-11 w-11 rounded-full" style={{ background: GRADS[r % 5] }} /><div className="flex-1 pt-0.5"><div className="text-[14px] font-semibold">Notice title {r + 1}</div><div className="text-[12.5px] text-neutral-500">Registrar · 2h ago</div></div></motion.div>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </Phone>
      <div className="text-center"><ReplayBtn onClick={replay} /></div>
    </div>
  );
}

export function D_tabs() {
  const [t, setT] = useState(0);
  const [b, setB] = useState(0);
  const tabs = ["For You", "Connections", "Campus"];
  const icons = [Home, Compass, Plus, MessageCircle, GraduationCap];
  return (
    <Phone>
      <div className="px-4 pt-10">
        <LayoutGroup id="tabs">
          <div className="flex gap-1 rounded-full bg-neutral-100 p-1">
            {tabs.map((x, i) => (
              <button key={x} onClick={() => setT(i)} className="relative flex-1 rounded-full py-1.5 text-[12.5px] font-semibold">
                {t === i && <motion.span layoutId="pill" transition={SP.snappy} className="absolute inset-0 rounded-full bg-white shadow-sm" />}
                <span className="relative" style={{ color: t === i ? "#00875a" : "#6b7280", transition: "color .14s" }}>{x}</span>
              </button>
            ))}
          </div>
        </LayoutGroup>
        <div className="relative mt-4 h-40 overflow-hidden">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div key={t} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: DUR.base, ease: EASE.standard }} className="rounded-2xl p-4 text-[14px] font-semibold text-white" style={{ background: GRADS[t], height: 150 }}>
              {tabs[t]} feed
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
      <div className="absolute inset-x-0 bottom-0 flex items-center justify-around border-t border-black/5 bg-white/95 px-2 pb-5 pt-2">
        {icons.map((Ic, i) => (
          <motion.button key={i} onClick={() => i !== 2 && setB(i)} whileTap={{ scale: 0.88 }} animate={{ scale: b === i ? [1, 1.22, 1] : 1, rotate: i === 2 ? 0 : 0 }} transition={b === i ? { duration: 0.32, times: [0, 0.4, 1] } : SP.tap} className={i === 2 ? "flex h-10 w-10 items-center justify-center rounded-2xl bg-[#00875a] text-white" : "p-2"} style={{ color: i === 2 ? "#fff" : b === i ? "#00875a" : "#9ca3af" }}>
            <Ic size={i === 2 ? 22 : 24} strokeWidth={b === i ? 2.6 : 2} />
          </motion.button>
        ))}
      </div>
    </Phone>
  );
}

export function D_pull() {
  const [mode, setMode] = useState<"down" | "up">("down");
  const y = useMotionValue(0);
  const [busy, setBusy] = useState(false);
  const [armed, setArmed] = useState(false);
  const prog = useTransform(y, (v) => Math.min(1, Math.abs(v) / GESTURE.pullTrigger));
  const upOpacity = useTransform(y, [0, -GESTURE.pullTrigger], [0, 1]);
  const upScale = useTransform(y, [0, -GESTURE.pullTrigger], [0.4, 1]);
  const dir = mode === "down" ? 1 : -1;
  useEffect(() => { y.set(0); setBusy(false); setArmed(false); }, [mode, y]);
  return (
    <div className="space-y-3">
      <Phone>
        <div className="absolute inset-x-0 top-9 flex h-[90px] items-start justify-center pt-3" style={{ opacity: mode === "down" ? 1 : 0 }}>
          <motion.div animate={busy ? { rotate: 360 } : { rotate: 0 }} transition={busy ? { repeat: Infinity, duration: 0.9, ease: "linear" } : { duration: 0 }}>
            <TetherMark progress={prog} size={56} stroke={6} />
          </motion.div>
        </div>
        <motion.div className="absolute inset-x-0 bottom-0 z-0 flex h-[90px] items-end justify-center pb-4" style={{ opacity: mode === "up" ? upOpacity : 0, scale: upScale }}>
          <div className="flex items-center gap-2 rounded-full bg-[#00875a] px-3 py-1.5 text-[12px] font-semibold text-white"><ChevronLeft className="rotate-90" size={14} />{armed ? "Release for next channel" : "Pull for next channel"}</div>
        </motion.div>
        <motion.div
          className="absolute inset-0 z-10 bg-white pt-9 shadow-[0_0_0_1px_rgba(0,0,0,.04)]"
          style={{ y, touchAction: "none" }}
          onPan={(_, i) => {
            if (busy) return;
            const raw = i.offset.y * dir;
            const v = raw > 0 ? Math.min(GESTURE.pullMax, raw * GESTURE.pullResistance) : 0;
            y.set(v * dir);
            setArmed(v >= GESTURE.pullTrigger);
          }}
          onPanEnd={() => {
            if (Math.abs(y.get()) >= GESTURE.pullTrigger && mode === "down") {
              setBusy(true);
              animate(y, 56, SP.smooth);
              setTimeout(() => { animate(y, 0, SP.smooth); setBusy(false); }, 1300);
            } else if (Math.abs(y.get()) >= GESTURE.pullTrigger) {
              animate(y, 0, SP.smooth);
            } else animate(y, 0, SP.rubber);
            setArmed(false);
          }}
        >
          <div className="px-4">
            <div className="mb-3 text-[22px] font-bold">Feed</div>
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="mb-3 h-20 rounded-2xl" style={{ background: GRADS[i], opacity: 0.9 }} />
            ))}
          </div>
        </motion.div>
      </Phone>
      <div className="flex justify-center gap-2">
        <Btn onClick={() => setMode("down")} tone={mode === "down" ? "dark" : "neutral"}>Pull down: refresh</Btn>
        <Btn onClick={() => setMode("up")} tone={mode === "up" ? "dark" : "neutral"}>Pull up: jump</Btn>
      </div>
      <p className="text-center text-[12px] text-neutral-500">Drag the feed {mode === "down" ? "down" : "up"} with mouse or finger.</p>
    </div>
  );
}

export function D_collapse() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollY } = useScroll({ container: ref });
  const h = useTransform(scrollY, [0, 90], [130, 56], { clamp: true });
  const size = useTransform(scrollY, [0, 90], [30, 17], { clamp: true });
  const sub = useTransform(scrollY, [0, 50], [1, 0], { clamp: true });
  const bg = useTransform(scrollY, [0, 90], ["rgba(255,255,255,0)", "rgba(255,255,255,.96)"]);
  const line = useTransform(scrollY, [60, 90], [0, 1]);
  return (
    <Phone>
      <motion.div className="absolute inset-x-0 top-0 z-20 flex flex-col justify-end px-5 pb-3" style={{ height: h, backgroundColor: bg }}>
        <motion.div style={{ fontSize: size }} className="font-bold leading-none">Today</motion.div>
        <motion.div style={{ opacity: sub }} className="mt-1 text-[13px] text-neutral-500">Tue 14 · 3 classes · 1 deadline</motion.div>
        <motion.div style={{ opacity: line }} className="absolute inset-x-0 bottom-0 h-px bg-black/10" />
      </motion.div>
      <div ref={ref} className="no-scrollbar absolute inset-0 overflow-y-auto px-4 pt-[140px] pb-10">
        {Array.from({ length: 10 }).map((_, i) => (
          <div key={i} className="mb-3 h-20 rounded-2xl" style={{ background: GRADS[i % 5], opacity: 0.85 }} />
        ))}
      </div>
      <div className="pointer-events-none absolute right-4 top-3 z-30 flex gap-3 text-neutral-700"><Search size={18} /><Bell size={18} /></div>
    </Phone>
  );
}
