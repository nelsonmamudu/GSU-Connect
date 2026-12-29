import { useEffect, useRef, useState } from "react";
import { AnimatePresence, animate, motion, useMotionValue, useTransform } from "motion/react";
import { Check, CheckCheck, Mic, Phone as PhoneIcon, SendHorizonal, Trash2 } from "lucide-react";
import { SP } from "../motion/tokens";
import { Btn, GRADS, Phone } from "./kit";

type Msg = { id: number; t: string; st: "sent" | "delivered" | "read" };
export function D_send() {
  const [msgs, setMsgs] = useState<Msg[]>([{ id: 0, t: "Are we still on for 4pm?", st: "read" }]);
  const [v, setV] = useState("");
  const n = useRef(1);
  const end = useRef<HTMLDivElement>(null);
  const send = () => {
    const t = v.trim() || "On my way 🚶";
    const id = n.current++;
    setV("");
    setMsgs((m) => [...m, { id, t, st: "sent" }]);
    setTimeout(() => setMsgs((m) => m.map((x) => (x.id === id ? { ...x, st: "delivered" } : x))), 700);
    setTimeout(() => setMsgs((m) => m.map((x) => (x.id === id ? { ...x, st: "read" } : x))), 1800);
  };
  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [msgs.length]);
  return (
    <Phone>
      <div className="no-scrollbar absolute inset-x-0 bottom-[64px] top-10 overflow-y-auto px-3 pb-2">
        <div className="flex min-h-full flex-col justify-end gap-1.5 pt-2">
          <AnimatePresence initial={false}>
            {msgs.map((m) => (
              <motion.div key={m.id} layout="position" initial={{ opacity: 0, scale: 0.85, y: 14 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={SP.snappy} style={{ originX: 1, originY: 1 }} className="max-w-[78%] self-end rounded-2xl rounded-br-md bg-[#00875a] px-3 py-2 text-[14px] text-white">
                {m.t}
                <span className="ml-2 inline-flex translate-y-[3px] items-center">
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.span key={m.st} initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.14 }} style={{ color: m.st === "read" ? "#b6ffe0" : "rgba(255,255,255,.6)" }}>
                      {m.st === "sent" ? <Check size={14} /> : <CheckCheck size={14} />}
                    </motion.span>
                  </AnimatePresence>
                </span>
              </motion.div>
            ))}
          </AnimatePresence>
          <div ref={end} />
        </div>
      </div>
      <div className="absolute inset-x-0 bottom-0 flex items-center gap-2 border-t border-black/5 bg-white px-3 py-2.5">
        <input value={v} onChange={(e) => setV(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send()} placeholder="Message" className="h-10 flex-1 rounded-full bg-neutral-100 px-4 text-[14px] outline-none" />
        <motion.button whileTap={{ scale: 0.88 }} transition={SP.tap} onClick={send} className="flex h-10 w-10 items-center justify-center rounded-full bg-[#00875a] text-white"><SendHorizonal size={18} /></motion.button>
      </div>
    </Phone>
  );
}

export function D_typing() {
  return (
    <Phone>
      <div className="space-y-6 px-5 pt-14">
        <div>
          <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-neutral-400">Typing</div>
          <div className="inline-flex gap-1.5 rounded-2xl rounded-bl-md bg-neutral-100 px-4 py-3.5">
            {[0, 1, 2].map((i) => <span key={i} className="h-2 w-2 rounded-full bg-neutral-400" style={{ animation: "gsu-wave 1s ease-in-out infinite", animationDelay: `${i * 0.14}s` }} />)}
          </div>
        </div>
        <div>
          <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-neutral-400">Online now</div>
          <div className="flex items-center gap-3"><div className="relative h-12 w-12 rounded-full" style={{ background: GRADS[0] }}><span className="absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full border-2 border-white bg-[#34c759]" /><span className="absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full bg-[#34c759]" style={{ animation: "gsu-pulse-ring 2s ease-out infinite" }} /></div><div className="text-[14px] font-semibold">Kojo<div className="text-[12px] font-normal text-[#00875a]">online</div></div></div>
        </div>
        <div>
          <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-neutral-400">Calling…</div>
          <div className="relative mx-auto flex h-24 w-24 items-center justify-center">
            {[0, 1, 2].map((i) => <span key={i} className="absolute h-14 w-14 rounded-full bg-[#00875a]/40" style={{ animation: "gsu-pulse-ring 1.6s ease-out infinite", animationDelay: `${i * 0.5}s` }} />)}
            <div className="relative flex h-14 w-14 items-center justify-center rounded-full text-white" style={{ background: GRADS[2] }}><PhoneIcon size={22} /></div>
          </div>
        </div>
      </div>
    </Phone>
  );
}

export function D_voice() {
  const [rec, setRec] = useState(false);
  const [bars, setBars] = useState<number[]>(Array(26).fill(4));
  const [sec, setSec] = useState(0);
  const [msg, setMsg] = useState("Hold the mic");
  const x = useMotionValue(0);
  const hint = useTransform(x, [0, -80], [1, 0]);
  const iv = useRef<ReturnType<typeof setInterval> | null>(null);
  const start = () => { setRec(true); setSec(0); setMsg("Recording…"); iv.current = setInterval(() => { setBars((b) => [...b.slice(1), 4 + Math.random() * 26]); setSec((s) => s + 0.09); }, 90); };
  const stop = (cancel: boolean) => { if (iv.current) clearInterval(iv.current); setRec(false); setBars(Array(26).fill(4)); setMsg(cancel ? "Cancelled" : "Voice note sent ✓"); animate(x, 0, SP.snappy); };
  return (
    <Phone>
      <div className="absolute inset-x-0 top-24 text-center text-[13px] font-semibold text-neutral-500">{msg}</div>
      <div className="absolute inset-x-0 bottom-0 flex h-[70px] items-center gap-2 border-t border-black/5 bg-white px-3">
        <AnimatePresence mode="wait" initial={false}>
          {rec ? (
            <motion.div key="r" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} className="flex flex-1 items-center gap-2">
              <motion.span animate={{ opacity: [1, 0.3, 1] }} transition={{ repeat: Infinity, duration: 1 }} className="h-2.5 w-2.5 rounded-full bg-red-500" />
              <span className="w-9 text-[13px] font-semibold tabular-nums">{Math.floor(sec / 60)}:{String(Math.floor(sec % 60)).padStart(2, "0")}</span>
              <div className="flex h-8 flex-1 items-center gap-[2px] overflow-hidden">
                {bars.map((h, i) => <motion.span key={i} animate={{ height: h }} transition={{ duration: 0.09, ease: "linear" }} className="w-[3px] rounded-full bg-[#00875a]" />)}
              </div>
              <motion.span style={{ opacity: hint }} className="flex items-center gap-1 text-[11px] font-semibold text-neutral-400">‹ slide to cancel</motion.span>
            </motion.div>
          ) : (
            <motion.div key="i" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="h-10 flex-1 rounded-full bg-neutral-100 px-4 py-2.5 text-[14px] text-neutral-400">Message</motion.div>
          )}
        </AnimatePresence>
        <motion.button
          drag="x" dragConstraints={{ left: -160, right: 0 }} dragElastic={0.05} dragMomentum={false} style={{ x, touchAction: "none" }}
          animate={{ scale: rec ? 1.5 : 1 }} transition={SP.bouncy}
          onPointerDown={start}
          onDragEnd={() => stop(x.get() < -80)}
          onPointerUp={() => rec && Math.abs(x.get()) < 4 && stop(false)}
          className="relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#00875a] text-white">
          <Mic size={18} />
        </motion.button>
      </div>
      <Trash2 className="absolute bottom-6 left-4 text-red-400 opacity-0" size={0} />
      <Btn className="hidden">.</Btn>
    </Phone>
  );
}
