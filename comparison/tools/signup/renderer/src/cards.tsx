"use client";
import { useContext, useMemo, useState, type CSSProperties, type ReactNode } from "react";
import QRCode from "qrcode";
import { cn } from "./utils/cn";
import { Avatar, Badge, Btn, Face, I, NavCtx, Photo, Tap, Verified } from "./kit";
import { Logo } from "./blocks";

/* ------------------------------------------------------------------ */
/* Anonymous post card — deliberately NOT like a normal post.           */
/* Always dark indigo, no avatar, no name row, mask watermark.          */
/* ------------------------------------------------------------------ */
export function AnonCard({
  text,
  dept = "Law",
  time = "12m",
  fire = "214",
  laugh = "98",
  skull = "41",
  comments = "36",
  to = "pulse-detail",
  hot,
  blur,
  compact,
}: {
  text: string;
  dept?: string;
  time?: string;
  fire?: string;
  laugh?: string;
  skull?: string;
  comments?: string;
  to?: string;
  hot?: boolean;
  blur?: boolean;
  compact?: boolean;
}) {
  return (
    <div className="px-3 py-2.5">
      <Tap
        to={to}
        className="relative block overflow-hidden rounded-[28px] text-white shadow-[0_18px_34px_-18px_rgba(60,40,160,0.75)]"
        style={{ background: "linear-gradient(150deg,#14112f 0%,#271e6b 55%,#4b2fb8 100%)" }}
      >
        <div className="pointer-events-none absolute inset-0 opacity-70" style={{ backgroundImage: "radial-gradient(rgba(255,255,255,0.10) 1px, transparent 1.2px)", backgroundSize: "14px 14px" }} />
        <I.VenetianMask size={190} strokeWidth={1} className="pointer-events-none absolute -bottom-10 -right-10 rotate-[-14deg] text-white/[0.07]" />
        <div className="relative p-[18px]">
          <div className="flex items-center gap-2">
            <span className="flex items-center gap-1.5 rounded-full bg-white/14 py-[5px] pl-2 pr-3 text-[10.5px] font-bold uppercase tracking-[0.16em] text-white/90 ring-1 ring-white/15">
              <I.VenetianMask size={14} strokeWidth={2.2} /> Anonymous
            </span>
            {hot && <span className="rounded-full bg-pink/90 px-2 py-[3px] text-[10.5px] font-bold uppercase tracking-wide">🔥 Hot</span>}
            <span className="ml-auto text-[12.5px] text-white/65">{dept} · {time}</span>
            <I.Ellipsis size={20} className="text-white/60" />
          </div>
          <div className={cn("relative mt-4", blur && "select-none blur-[7px]")}>
            <span className="absolute -left-1 -top-5 select-none text-[56px] font-black leading-none text-white/15">“</span>
            <div className={cn("relative font-semibold leading-[1.28] tracking-[-0.02em]", compact ? "text-[18px]" : "text-[21px]")}>{text}</div>
          </div>
          {blur && (
            <div className="-mt-[74px] mb-8 flex flex-col items-center rounded-[18px] bg-black/55 py-3 text-center backdrop-blur-sm">
              <I.EyeOff size={20} className="text-white/80" />
              <div className="mt-1 text-[14px] font-semibold">Hidden: may be sensitive</div>
              <div className="text-[12.5px] text-[#a9a2ff]">Show anyway</div>
            </div>
          )}
          <div className="mt-5 flex items-center gap-2">
            {[["🔥", fire], ["😂", laugh], ["💀", skull]].map(([e, c]) => (
              <div key={e} className="flex h-[32px] items-center gap-1.5 rounded-full bg-white/12 px-3 text-[14px] font-semibold ring-1 ring-white/10">{e} {c}</div>
            ))}
            <div className="ml-auto flex items-center gap-1 text-[14px] font-semibold text-white/80"><I.MessageCircle size={18} /> {comments}</div>
          </div>
          <div className="mt-3.5 flex items-center gap-1.5 border-t border-white/10 pt-3 text-[11.5px] text-white/55">
            <I.LockKeyhole size={12} /> Hidden from students · disappears in 7 days
          </div>
        </div>
      </Tap>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Sponsored card (feed)                                                */
/* ------------------------------------------------------------------ */
export function SponsorCard({ compact }: { compact?: boolean }) {
  return (
    <div className="px-4 py-3">
      <div className="overflow-hidden rounded-[26px] bg-card shadow-[0_0_0_1px_var(--sep)]">
        <div className="flex items-center gap-2.5 px-4 pt-3.5">
          <div className="flex h-[38px] w-[38px] items-center justify-center rounded-[12px] bg-gradient-to-br from-[#ff9f0a] to-[#ff453a] text-[18px]">🍲</div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1 text-[15px] font-semibold">Mama Put Kitchen <Verified size={14} gold /></div>
            <div className="text-[12px] text-l2">Sponsored · Campus partner</div>
          </div>
          <Tap to="sponsor-why" className="p-1 text-l2"><I.Ellipsis size={21} /></Tap>
        </div>
        <Tap to="deal-detail">
          <Photo n={5} className={cn("mt-3 w-full", compact ? "h-[150px]" : "h-[210px]")}>
            <div className="absolute bottom-3 left-3 rounded-full bg-black/60 px-3 py-1 text-[13px] font-bold text-white backdrop-blur">15% off · students</div>
          </Photo>
        </Tap>
        <div className="flex items-center gap-3 p-4">
          <div className="min-w-0 flex-1">
            <div className="truncate text-[16px] font-bold tracking-[-0.02em]">Jollof Thursday is back</div>
            <div className="flex items-center gap-1 text-[13px] text-l2"><I.MapPin size={13} /> 300 m from Main Gate · till Fri</div>
          </div>
          <Btn size="sm" full={false} to="deal-detail">Get deal</Btn>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Real QR code (SVG)                                                   */
/* ------------------------------------------------------------------ */
export function Qr({ value, size = 160, fg = "#0b1f17", bg = "#ffffff", rounded = true }: { value: string; size?: number; fg?: string; bg?: string; rounded?: boolean }) {
  const { n, cells } = useMemo(() => {
    const m = QRCode.create(value, { errorCorrectionLevel: "H" }).modules;
    const out: [number, number][] = [];
    for (let r = 0; r < m.size; r++) for (let c = 0; c < m.size; c++) if (m.get(r, c)) out.push([r, c]);
    return { n: m.size, cells: out };
  }, [value]);
  const q = 2;
  const mid = n / 2;
  const hole = 6; // reserved for logo
  return (
    <svg width={size} height={size} viewBox={`${-q} ${-q} ${n + q * 2} ${n + q * 2}`} shapeRendering="crispEdges" aria-label="QR code">
      <rect x={-q} y={-q} width={n + q * 2} height={n + q * 2} fill={bg} />
      {cells.map(([r, c]) => {
        if (Math.abs(r + 0.5 - mid) < hole / 2 + 0.5 && Math.abs(c + 0.5 - mid) < hole / 2 + 0.5) return null;
        return <rect key={`${r}-${c}`} x={c} y={r} width={1.02} height={1.02} rx={rounded ? 0.28 : 0} fill={fg} />;
      })}
      <rect x={mid - 3} y={mid - 3} width={6} height={6} rx={1.6} fill="#00875a" />
      <circle cx={mid - 0.8} cy={mid} r={1.35} fill="#fff" />
      <circle cx={mid + 0.8} cy={mid} r={1.35} fill="none" stroke="#fff" strokeWidth={0.5} />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Connect Card — portrait member ID that flips to a QR back             */
/* ------------------------------------------------------------------ */
const foil: CSSProperties = { background: "conic-gradient(from 200deg at 50% 50%, #ffe9a8, #ffb4e0, #a9d6ff, #a8ffd9, #ffe9a8)" };

function Front({ name = "Ibrahim Musa", handle = "ibro_m", dept = "Computer Science", lvl = "200L", n = 1 }: { name?: string; handle?: string; dept?: string; lvl?: string; n?: number }) {
  return (
    <div className="absolute inset-0 overflow-hidden rounded-[30px] bg-brand-glow text-white">
      {/* concentric brand rings */}
      <svg className="absolute -right-24 -top-24 opacity-[0.16]" width="360" height="360" viewBox="0 0 64 64" fill="none"><circle cx="25" cy="32" r="16" fill="#fff" /><circle cx="40" cy="32" r="16" stroke="#fff" strokeWidth="5" /></svg>
      <div className="absolute inset-0" style={{ background: "linear-gradient(115deg, transparent 38%, rgba(255,255,255,0.16) 50%, transparent 62%)" }} />
      <div className="absolute inset-[1px] rounded-[29px] ring-1 ring-inset ring-white/25" />
      <div className="relative flex h-full flex-col p-[22px]">
        <div className="flex items-center gap-2.5">
          <Logo size={34} />
          <div className="leading-tight"><div className="text-[15px] font-bold tracking-[-0.02em]">GSU Connect</div><div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/70">Member card</div></div>
          <div className="ml-auto h-[26px] w-[40px] rounded-[7px] opacity-90" style={foil} />
        </div>
        <div className="mt-5 flex justify-center">
          <div className="rounded-[34px] bg-white/20 p-[5px] ring-1 ring-white/30">
            <Face n={n} size={150} className="!rounded-[29px]" />
          </div>
        </div>
        <div className="mt-4 text-center">
          <div className="flex items-center justify-center gap-1.5 text-[26px] font-bold leading-tight tracking-[-0.03em]">{name}<I.BadgeCheck size={22} fill="#fff" stroke="#00875a" strokeWidth={2} /></div>
          <div className="text-[15px] text-white/80">@{handle}</div>
          <div className="mx-auto mt-3 inline-flex items-center gap-1.5 rounded-full bg-black/20 px-3.5 py-1.5 text-[13px] font-semibold">{dept} · {lvl}</div>
        </div>
        <div className="mt-auto flex items-end justify-between">
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/60">Member since</div>
            <div className="text-[15px] font-semibold">Oct 2023</div>
          </div>
          <div className="text-right">
            <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/60">ID</div>
            <div className="font-mono text-[14px] font-semibold tracking-wide">GSU/21/CSC/1042</div>
          </div>
        </div>
        <div className="mt-3 flex items-center justify-center gap-1.5 text-[11.5px] text-white/70"><I.RefreshCw size={12} /> Tap the card to flip</div>
      </div>
    </div>
  );
}

function Back({ handle = "ibro_m" }: { handle?: string }) {
  return (
    <div className="absolute inset-0 overflow-hidden rounded-[30px] bg-[#0c1511] text-white">
      <div className="absolute inset-0" style={{ background: "radial-gradient(120% 70% at 50% 0%, rgba(23,201,138,0.28), transparent 60%)" }} />
      <div className="absolute inset-[1px] rounded-[29px] ring-1 ring-inset ring-white/15" />
      <div className="relative flex h-full flex-col items-center p-[22px]">
        <div className="mt-1 h-[34px] w-full rounded-[8px] opacity-90" style={{ ...foil, filter: "saturate(0.9)" }} />
        <div className="mt-5 text-center">
          <div className="text-[19px] font-bold tracking-[-0.02em]">Scan to connect</div>
          <div className="text-[13px] text-white/60">Point any GSU Connect camera at this code</div>
        </div>
        <div className="mt-4 rounded-[26px] bg-white p-3.5 shadow-[0_18px_40px_-14px_rgba(0,0,0,0.7)]">
          <Qr value={`https://gsuconnect.app/c/${handle}`} size={196} />
        </div>
        <div className="mt-4 flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1.5 text-[14px] font-semibold"><I.AtSign size={14} />{handle}</div>
        <div className="mt-auto w-full">
          <div className="flex items-center justify-between text-[11.5px] text-white/55"><span className="flex items-center gap-1"><I.ShieldCheck size={13} /> Verified GSU student</span><span>Code can be reset</span></div>
          <div className="mt-2.5 flex h-[22px] items-center gap-[2px] overflow-hidden opacity-60">{Array.from({ length: 58 }).map((_, i) => <span key={i} className="h-full bg-white" style={{ width: [1, 2, 1, 3, 1, 1, 2][i % 7] }} />)}</div>
        </div>
      </div>
    </div>
  );
}

export function ConnectCard({ side = "front", flippable, tilt = 0, className }: { side?: "front" | "back"; flippable?: boolean; tilt?: number; className?: string }) {
  const { proto } = useContext(NavCtx);
  const [flipped, setFlipped] = useState(side === "back");
  const live = !!flippable && proto;
  return (
    <div
      className={cn("relative mx-auto h-[468px] w-[308px]", live && "cursor-pointer", className)}
      style={{ perspective: 1400, transform: `rotate(${tilt}deg)` }}
      onClick={live ? (e) => { e.stopPropagation(); setFlipped((f) => !f); } : undefined}
    >
      <div className="absolute inset-0 rounded-[30px] shadow-[0_40px_70px_-24px_rgba(0,70,45,0.65)]" />
      {live ? (
        <div className="absolute inset-0 transition-transform duration-[800ms] ease-[cubic-bezier(.3,1.2,.4,1)]" style={{ transformStyle: "preserve-3d", transform: `rotateY(${flipped ? 180 : 0}deg)` }}>
          <div className="absolute inset-0" style={{ backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden" }}><Front /></div>
          <div className="absolute inset-0" style={{ backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden", transform: "rotateY(180deg)" }}><Back /></div>
        </div>
      ) : side === "front" ? (
        <Front />
      ) : (
        <Back />
      )}
    </div>
  );
}

/* little helpers reused by the new screens */
export function Tag({ children, tone = "gray" }: { children: ReactNode; tone?: "acc" | "gold" | "red" | "indigo" | "gray" | "blue" | "pink" }) {
  return <Badge tone={tone}>{children}</Badge>;
}
export { Avatar };
