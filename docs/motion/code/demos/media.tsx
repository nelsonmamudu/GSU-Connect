import { useEffect, useRef, useState } from "react";
import { AnimatePresence, Reorder, animate, motion, useMotionValue, useTransform, type AnimationPlaybackControls } from "motion/react";
import { Camera, Volume2, VolumeX } from "lucide-react";
import { COLOR, DUR, GESTURE, SP } from "../motion/tokens";
import { Btn, GRADS, Phone, ReplayBtn, useReplay } from "./kit";

export function D_story() {
  const N = 4;
  const [idx, setIdx] = useState(0);
  const p = useMotionValue(0);
  const ctl = useRef<AnimationPlaybackControls | null>(null);
  const dy = useMotionValue(0);
  const scale = useTransform(dy, [0, 160], [1, 0.88]);
  const radius = useTransform(dy, [0, 120], [0, 28]);
  useEffect(() => {
    p.set(0);
    ctl.current = animate(p, 1, { duration: 3, ease: "linear", onComplete: () => setIdx((i) => (i + 1) % N) });
    return () => ctl.current?.stop();
  }, [idx, p]);
  return (
    <Phone dark>
      <motion.div className="absolute inset-0 overflow-hidden" style={{ y: dy, scale, borderRadius: radius, touchAction: "none" }}
        drag="y" dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: 0.6 }}
        onDragEnd={(_, i) => { if (i.offset.y > GESTURE.viewerDismiss) { setIdx(0); } animate(dy, 0, SP.smooth); }}>
        <AnimatePresence initial={false}>
          <motion.div key={idx} className="absolute inset-0" style={{ background: GRADS[idx] }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.09 }}>
            <div className="absolute inset-x-0 bottom-24 px-6 text-[26px] font-bold leading-tight text-white drop-shadow">Moment {idx + 1}<div className="mt-1 text-[14px] font-medium opacity-80">tap sides · hold to pause · drag down to close</div></div>
          </motion.div>
        </AnimatePresence>
        <div className="absolute inset-x-3 top-9 z-10 flex gap-1">
          {Array.from({ length: N }).map((_, i) => <Seg key={i} i={i} idx={idx} p={p} />)}
        </div>
        <div className="absolute inset-y-0 left-0 w-1/3" onClick={() => setIdx((i) => Math.max(0, i - 1))} />
        <div className="absolute inset-y-0 right-0 w-1/3" onClick={() => setIdx((i) => (i + 1) % N)} />
        <div className="absolute inset-x-1/3 inset-y-0" onPointerDown={() => ctl.current?.pause()} onPointerUp={() => ctl.current?.play()} onPointerLeave={() => ctl.current?.play()} />
      </motion.div>
    </Phone>
  );
}
function Seg({ i, idx, p }: { i: number; idx: number; p: ReturnType<typeof useMotionValue<number>> }) {
  const w = useTransform(p, (v) => (i < idx ? 1 : i === idx ? v : 0));
  return <div className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/35"><motion.div className="h-full origin-left rounded-full bg-white" style={{ scaleX: w }} /></div>;
}

export function D_ring() {
  const [seen, setSeen] = useState([false, false]);
  const [k, replay] = useReplay();
  const Av = ({ g }: { g: string }) => <div className="h-full w-full rounded-full border-[3px] border-white" style={{ background: g }} />;
  return (
    <div className="space-y-3">
      <Phone>
        <div className="flex items-start justify-around px-3 pt-14" key={k}>
          {/* unseen Moment ring */}
          <button onClick={() => setSeen([true, seen[1]])} className="relative h-[68px] w-[68px]">
            <motion.div className="absolute inset-0 rounded-full" style={{ background: "conic-gradient(#00875a, #34c759, #f5a300, #00875a)" }} animate={seen[0] ? { rotate: 0, opacity: 0.0 } : { rotate: 360 }} transition={seen[0] ? { duration: 0.28 } : { repeat: Infinity, duration: 6, ease: "linear" }} />
            <div className="absolute inset-0 rounded-full bg-neutral-300" style={{ opacity: seen[0] ? 1 : 0, transition: "opacity .28s" }} />
            <div className="absolute inset-[3px]"><Av g={GRADS[1]} /></div>
            <motion.div className="absolute inset-0 rounded-full border-2 border-[#00875a]" initial={false} animate={seen[0] ? { scale: [1, 1.35], opacity: [0.6, 0] } : { scale: 1, opacity: 0 }} transition={{ duration: 0.45 }} />
          </button>
          {/* gold notice ring */}
          <button onClick={() => setSeen([seen[0], true])} className="relative h-[68px] w-[68px]">
            <motion.div className="absolute inset-0 rounded-full" style={{ background: seen[1] ? "#d1d5db" : COLOR.gold, transition: "background .28s" }} />
            {!seen[1] && <motion.div className="absolute inset-0 rounded-full border-2" style={{ borderColor: COLOR.gold }} animate={{ scale: [1, 1.28], opacity: [0.55, 0] }} transition={{ repeat: Infinity, duration: 2.4, ease: "easeOut" }} />}
            <div className="absolute inset-[3px]"><Av g={GRADS[4]} /></div>
          </button>
        </div>
        <div className="mt-3 flex justify-around px-3 text-[11px] font-semibold text-neutral-500"><span>Moment (rotates 6 s)</span><span>Notice (pulses 2.4 s)</span></div>
        <p className="px-6 pt-10 text-center text-[11.5px] text-neutral-400">Tap a ring: it flips to “seen” grey over 280 ms with one expanding echo. Rings stop animating once seen.</p>
      </Phone>
      <div className="text-center"><ReplayBtn onClick={() => { setSeen([false, false]); replay(); }} label="Reset" /></div>
    </div>
  );
}

const CM = [["Ada", "This is so useful 🙌"], ["Kojo", "Where is the venue?"], ["Efua", "Count me in!!! See you all there at 4pm"], ["Sam", "🔥🔥🔥"]];
export function D_bubble_swap() {
  const [i, setI] = useState(0);
  const [mode, setMode] = useState<"slide" | "flip">("slide");
  useEffect(() => { const t = setInterval(() => setI((x) => (x + 1) % CM.length), 1900); return () => clearInterval(t); }, []);
  const [name, text] = CM[i];
  const Content = (
    <span className="flex items-center gap-2 whitespace-nowrap"><span className="h-6 w-6 rounded-full" style={{ background: GRADS[i] }} /><span className="text-[13px] font-semibold">{name}</span><span className="text-[13px]">{text}</span></span>
  );
  return (
    <div className="space-y-3">
      <Phone dark>
        <div className="absolute inset-0" style={{ background: GRADS[3] }} />
        <div className="absolute inset-x-0 bottom-24 flex justify-center" style={{ perspective: 600 }}>
          {mode === "slide" ? (
            <motion.div layout transition={SP.smooth} className="relative overflow-hidden rounded-full bg-black/45 px-3 py-2 text-white backdrop-blur" style={{ height: 40 }}>
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.div key={i} initial={{ y: 28, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -28, opacity: 0 }} transition={SP.smooth}>{Content}</motion.div>
              </AnimatePresence>
            </motion.div>
          ) : (
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={i} initial={{ rotateX: -90, opacity: 0 }} animate={{ rotateX: 0, opacity: 1 }} exit={{ rotateX: 90, opacity: 0 }} transition={{ duration: 0.22, ease: [0.2, 0, 0, 1] }} className="rounded-full bg-black/45 px-3 py-2 text-white backdrop-blur">{Content}</motion.div>
            </AnimatePresence>
          )}
        </div>
      </Phone>
      <div className="flex justify-center gap-2"><Btn tone={mode === "slide" ? "dark" : "neutral"} onClick={() => setMode("slide")}>Masked slide + width morph</Btn><Btn tone={mode === "flip" ? "dark" : "neutral"} onClick={() => setMode("flip")}>3D flip</Btn></div>
    </div>
  );
}

export function D_passflip() {
  const ry = useMotionValue(0);
  const tx = useMotionValue(0);
  const ty = useMotionValue(0);
  const shine = useTransform(ry, [-180, 0, 180], ["0% 50%", "100% 50%", "0% 50%"]);
  const flipTo = (to: number) => animate(ry, to, SP.smooth);
  const snap = () => { const v = ry.get(); flipTo(Math.round(v / 180) * 180); };
  const qr = Array.from({ length: 81 }, (_, i) => ((i * 7 + (i % 9) * 3) % 5 < 2 ? 1 : 0));
  return (
    <div className="space-y-3">
      <Phone dark>
        <div className="flex h-full items-center justify-center" style={{ perspective: 900 }}
          onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); tx.set(((e.clientY - r.top) / r.height - 0.5) * -14); ty.set(((e.clientX - r.left) / r.width - 0.5) * 14); }}
          onPointerLeave={() => { animate(tx, 0, SP.gentle); animate(ty, 0, SP.gentle); }}>
          <motion.div style={{ rotateX: tx, rotateY: ty, transformStyle: "preserve-3d" }}>
            <motion.div drag="x" dragConstraints={{ left: 0, right: 0 }} dragElastic={0} dragMomentum={false} onDrag={(_, i) => ry.set(ry.get() + i.delta.x * 1.1)} onDragEnd={snap} style={{ rotateY: ry, transformStyle: "preserve-3d", touchAction: "none" }} className="relative h-[290px] w-[196px] cursor-grab">
              <motion.div className="absolute inset-0 rounded-3xl p-5 text-white" style={{ backfaceVisibility: "hidden", background: "linear-gradient(135deg,#00875a,#19a7b8 60%,#5856d6)", backgroundSize: "220% 100%", backgroundPosition: shine }}>
                <div className="text-[11px] font-bold uppercase tracking-widest opacity-80">GSU Connect</div>
                <div className="mt-24 text-[22px] font-bold leading-tight">Ada Mensah</div>
                <div className="text-[12px] opacity-80">Computer Science · L300</div>
              </motion.div>
              <div className="absolute inset-0 grid place-items-center rounded-3xl bg-white p-5" style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}>
                <div className="grid h-[132px] w-[132px] grid-cols-9 gap-[2px]">{qr.map((b, i) => <div key={i} className={b ? "bg-neutral-900" : "bg-transparent"} />)}</div>
              </div>
            </motion.div>
          </motion.div>
        </div>
        <p className="absolute inset-x-0 bottom-6 px-6 text-center text-[11.5px] text-white/60">Drag sideways to flip · tilt follows the pointer (±7°)</p>
      </Phone>
      <div className="text-center"><Btn onClick={() => flipTo(Math.round(ry.get() / 180) * 180 + 180)}>Flip</Btn></div>
    </div>
  );
}

export function D_clips() {
  const H = 426;
  const [i, setI] = useState(0);
  const [mute, setMute] = useState(true);
  const [pop, setPop] = useState(0);
  const y = useMotionValue(0);
  const go = (n: number) => { const t = Math.max(0, Math.min(3, n)); setI(t); animate(y, -t * H, SP.smooth); };
  return (
    <Phone dark>
      <motion.div style={{ y, touchAction: "none" }} drag="y" dragElastic={0.12} dragConstraints={{ top: -3 * H, bottom: 0 }} dragMomentum={false}
        onDragEnd={(_, info) => { const v = info.velocity.y; const off = -(y.get() + i * H); go(off > 90 || v < -500 ? i + 1 : off < -90 || v > 500 ? i - 1 : i); }}>
        {[0, 1, 2, 3].map((k) => (
          <div key={k} className="relative flex items-end p-5 pb-10" style={{ height: H, background: GRADS[k] }} onClick={() => { setMute((m) => !m); setPop((x) => x + 1); }}>
            <div className="text-[16px] font-bold drop-shadow">Clip {k + 1}<div className="text-[12px] font-medium opacity-80">@ada · swipe up for next</div></div>
          </div>
        ))}
      </motion.div>
      <AnimatePresence>
        {pop > 0 && (
          <motion.div key={pop} className="pointer-events-none absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white" initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 1.15, opacity: 0 }} transition={{ duration: 0.18 }} onAnimationComplete={() => setTimeout(() => setPop(0), 380)}>
            {mute ? <VolumeX size={26} /> : <Volume2 size={26} />}
          </motion.div>
        )}
      </AnimatePresence>
      <div className="absolute right-2.5 top-1/2 flex -translate-y-1/2 flex-col gap-1.5">
        {[0, 1, 2, 3].map((k) => <motion.span key={k} animate={{ height: k === i ? 18 : 6, opacity: k === i ? 1 : 0.5 }} transition={SP.snappy} className="w-1 rounded-full bg-white" />)}
      </div>
    </Phone>
  );
}

export function D_shutter() {
  const [shots, setShots] = useState(0);
  const [flash, setFlash] = useState(0);
  const [fly, setFly] = useState(0);
  const snap = () => { setFlash((f) => f + 1); setFly((f) => f + 1); };
  return (
    <Phone dark>
      <div className="absolute inset-0" style={{ background: "linear-gradient(160deg,#1f2a36,#0a0f14)" }}>
        <div className="absolute inset-x-6 top-16 h-[260px] rounded-2xl border border-white/10" style={{ background: GRADS[3], opacity: 0.55 }} />
      </div>
      <AnimatePresence>
        {flash > 0 && <motion.div key={flash} className="pointer-events-none absolute inset-0 z-30 bg-white" initial={{ opacity: 0.9 }} animate={{ opacity: 0 }} transition={{ duration: 0.22, ease: "easeOut" }} />}
      </AnimatePresence>
      <AnimatePresence>
        {fly > 0 && (
          <motion.div key={fly} className="absolute z-20 overflow-hidden" style={{ background: GRADS[3] }} initial={{ left: 0, top: 0, width: 286, height: 426, borderRadius: 0, opacity: 1 }} animate={{ left: 20, top: 352, width: 52, height: 52, borderRadius: 12, opacity: 1 }} transition={{ duration: 0.42, delay: 0.12, ease: [0.32, 0.72, 0, 1] }} onAnimationComplete={() => { setShots((s) => s + 1); }} />
        )}
      </AnimatePresence>
      <div className="absolute bottom-6 left-5 h-[52px] w-[52px] rounded-xl border border-dashed border-white/30" />
      {shots > 0 && <motion.div key={shots} initial={{ scale: 1.25 }} animate={{ scale: 1 }} transition={SP.bouncy} className="absolute bottom-[58px] left-[56px] z-30 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#00875a] px-1 text-[11px] font-bold">{shots}</motion.div>}
      <motion.button whileTap={{ scale: 0.9 }} transition={SP.tap} onClick={snap} className="absolute bottom-5 left-1/2 flex h-[64px] w-[64px] -translate-x-1/2 items-center justify-center rounded-full border-4 border-white"><span className="h-[48px] w-[48px] rounded-full bg-white" /></motion.button>
      <Camera className="absolute right-6 top-14 opacity-60" size={20} />
    </Phone>
  );
}

export function D_reorder() {
  const [items, setItems] = useState([0, 1, 2, 3]);
  return (
    <Phone>
      <div className="px-4 pt-12">
        <div className="mb-3 text-[17px] font-bold">Drag to arrange</div>
        <Reorder.Group axis="x" values={items} onReorder={setItems} className="flex gap-2">
          {items.map((it) => (
            <Reorder.Item key={it} value={it} whileDrag={{ scale: 1.08, zIndex: 20, boxShadow: "0 14px 30px rgba(0,0,0,.28)" }} transition={SP.snappy} className="flex h-[88px] flex-1 cursor-grab items-center justify-center rounded-xl text-[22px] font-bold text-white" style={{ background: GRADS[it] }}>
              {it + 1}
            </Reorder.Item>
          ))}
        </Reorder.Group>
        <p className="mt-4 text-[12px] leading-snug text-neutral-400">Lifted card: scale 1.08 + shadow. Neighbours slide aside on SP.snappy. Release settles.</p>
      </div>
    </Phone>
  );
}

export const _d = DUR;
