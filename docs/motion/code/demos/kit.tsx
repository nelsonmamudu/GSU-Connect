import { useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, animate, motion, type MotionValue } from "motion/react";
import { RotateCcw } from "lucide-react";
import { SP } from "../motion/tokens";

/** Phone-like stage used by every demo. 300 × 440. */
export function Phone({ children, dark, h = 440, className = "" }: { children: ReactNode; dark?: boolean; h?: number; className?: string }) {
  return (
    <div
      className={`relative mx-auto w-[300px] max-w-full overflow-hidden rounded-[34px] border-[7px] border-neutral-900 shadow-xl select-none ${dark ? "bg-black text-white" : "bg-white text-neutral-900"} ${className}`}
      style={{ height: h }}
    >
      <div className="pointer-events-none absolute left-1/2 top-1.5 z-50 h-[18px] w-[72px] -translate-x-1/2 rounded-full bg-black" />
      {children}
    </div>
  );
}

export function useReplay() {
  const [k, setK] = useState(0);
  return [k, () => setK((x) => x + 1)] as const;
}

export function Btn({ children, onClick, tone = "neutral", className = "" }: { children: ReactNode; onClick?: () => void; tone?: "neutral" | "acc" | "dark"; className?: string }) {
  const t = tone === "acc" ? "bg-[#00875a] text-white" : tone === "dark" ? "bg-neutral-900 text-white" : "bg-neutral-100 text-neutral-800";
  return (
    <motion.button whileTap={{ scale: 0.95 }} transition={SP.tap} onClick={onClick} className={`rounded-full px-3.5 py-1.5 text-[12.5px] font-semibold ${t} ${className}`}>
      {children}
    </motion.button>
  );
}

export function ReplayBtn({ onClick, label = "Replay" }: { onClick: () => void; label?: string }) {
  return (
    <Btn onClick={onClick} tone="dark" className="inline-flex items-center gap-1.5">
      <RotateCcw size={12} /> {label}
    </Btn>
  );
}

export function Hint({ children }: { children: ReactNode }) {
  return <p className="px-4 pt-10 text-center text-[11px] font-medium leading-snug text-neutral-400">{children}</p>;
}

/** Vertical digit ticker. Only the digits that change animate. */
export function Ticker({ value, className = "", dir = 1 }: { value: number | string; className?: string; dir?: 1 | -1 }) {
  const s = String(value);
  return (
    <span className={`inline-flex tabular-nums ${className}`} aria-label={s}>
      {s.split("").map((ch, i) => (
        <span key={s.length - i} className="relative inline-block h-[1.25em] overflow-hidden text-center align-bottom" style={{ minWidth: /\d/.test(ch) ? "0.62em" : undefined }}>
          <AnimatePresence initial={false} custom={dir} mode="popLayout">
            <motion.span
              key={ch}
              custom={dir}
              variants={{ in: (d: number) => ({ y: `${d * 100}%`, opacity: 0 }), on: { y: 0, opacity: 1 }, out: (d: number) => ({ y: `${-d * 100}%`, opacity: 0 }) }}
              initial="in"
              animate="on"
              exit="out"
              transition={SP.snappy}
              className="inline-block"
            >
              {ch}
            </motion.span>
          </AnimatePresence>
        </span>
      ))}
    </span>
  );
}

/** Counts a number up from 0 once (or whenever `to` changes). */
export function Count({ to, decimals = 0, ms = 700, suffix = "", className = "" }: { to: number; decimals?: number; ms?: number; suffix?: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const from = useRef(0);
  useEffect(() => {
    const c = animate(from.current, to, {
      duration: ms / 1000,
      ease: [0.2, 0, 0, 1],
      onUpdate: (v) => {
        from.current = v;
        if (ref.current) ref.current.textContent = v.toFixed(decimals) + suffix;
      },
    });
    return () => c.stop();
  }, [to, decimals, ms, suffix]);
  return <span ref={ref} className={`tabular-nums ${className}`}>{(0).toFixed(decimals)}{suffix}</span>;
}

/** The GSU "Tether Loop" brand mark, drawn with a single stroke. progress 0 → 1 */
export function TetherMark({ progress = 1, size = 64, stroke = 5, color = "#00875a", dots = true }: { progress?: number | MotionValue<number>; size?: number; stroke?: number; color?: string; dots?: boolean }) {
  return (
    <svg width={size} height={size * 0.62} viewBox="0 0 120 74" fill="none" aria-hidden>
      <motion.path
        d="M30 37 C30 12 56 12 60 37 C64 62 90 62 90 37 C90 12 64 12 60 37 C56 62 30 62 30 37 Z"
        stroke={color}
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ pathLength: progress as never }}
      />
      {dots && (
        <>
          <circle cx="30" cy="37" r={stroke * 0.9} fill={color} />
          <circle cx="90" cy="37" r={stroke * 0.9} fill="#f5a300" />
        </>
      )}
    </svg>
  );
}

export const GRADS = [
  "linear-gradient(135deg,#00875a,#34c759)",
  "linear-gradient(135deg,#ff2d55,#ff9500)",
  "linear-gradient(135deg,#5856d6,#af52de)",
  "linear-gradient(135deg,#007aff,#19a7b8)",
  "linear-gradient(135deg,#f5a300,#ff2d55)",
];
