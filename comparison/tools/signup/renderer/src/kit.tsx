import { Children, createContext, isValidElement, useContext, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import * as L from "lucide-react";
import { cn } from "./utils/cn";
import { FACES, IMG, PHOTOS, type ImgKey } from "./data";
import { lookupWire } from "./wiring";

/* ------------------------------------------------------------------ */
/* Navigation context: lets every screen be clicked through            */
/* ------------------------------------------------------------------ */
export const NavCtx = createContext<{ go: (id: string) => void; back: () => void; proto: boolean }>({
  go: () => {},
  back: () => {},
  proto: false,
});

export type Icon = React.ComponentType<{ size?: number; className?: string; strokeWidth?: number; fill?: string; style?: CSSProperties }>;

/** which screen is being drawn (set once per screen so the wiring table can find it) */
export const ScreenCtx = createContext<string>("");
/** tiny in-device toast so prototype taps like "Copy link" give feedback */
export const SayCtx = createContext<(m: string) => void>(() => {});

export function textOf(n: ReactNode): string {
  if (n == null || typeof n === "boolean") return "";
  if (typeof n === "string" || typeof n === "number") return String(n);
  if (Array.isArray(n)) return n.map(textOf).join(" ");
  if (isValidElement(n)) {
    const p = n.props as { children?: ReactNode; title?: ReactNode; label?: ReactNode };
    const t = textOf(p.children as ReactNode);
    // icon-only controls are matched by icon name, e.g. "[Phone]", so wiring never needs a catch-all
    const dn = typeof n.type === "object" && n.type ? (n.type as { displayName?: string }).displayName : undefined;
    if (!t && dn) return `[${dn}]`;
    return t;
  }
  return "";
}

export function Tap({ to, back, act, info, children, className, style }: { to?: string; back?: boolean; act?: string; info?: boolean; children?: ReactNode; className?: string; style?: CSSProperties }) {
  const n = useContext(NavCtx);
  const sid = useContext(ScreenCtx);
  const say = useContext(SayCtx);
  let target = to;
  let msg = act;
  let local = false;
  let rule: string | undefined;
  if (!to && !back && !act) {
    const hit = lookupWire(sid, textOf(Children.toArray(children)));
    const w = hit?.[0];
    rule = hit?.[1];
    if (w === "~") local = true;
    else if (w?.startsWith("!")) msg = w.slice(1);
    else if (w) target = w;
  }
  const lbl = !to && !back && !act ? textOf(Children.toArray(children)).replace(/\s+/g, " ").trim().slice(0, 70) : undefined;
  const tag = target || (back ? "back" : msg ? "act" : local ? "state" : info ? undefined : "x");
  const live = !!(target || back || msg || local);
  return (
    <div
      data-tap={tag}
      data-act={msg}
      data-w={rule}
      data-l={lbl}
      style={style}
      onClick={(e) => {
        if (!n.proto) return;
        e.stopPropagation();
        if (back) n.back();
        else if (target) n.go(target);
        else if (msg) say(msg);
      }}
      className={cn(n.proto && live && "cursor-pointer active:opacity-60", className)}
    >
      {children}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Device + Page                                                       */
/* ------------------------------------------------------------------ */
export const PlatformCtx = createContext<"ios" | "android">("ios");

export function Device({ children, dark, platform }: { children: ReactNode; dark?: boolean; platform?: "android" }) {
  const an = platform === "android";
  const [msg, setMsg] = useState<string | null>(null);
  const t = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (t.current) clearTimeout(t.current); }, []);
  const say = (m: string) => {
    setMsg(m);
    if (t.current) clearTimeout(t.current);
    t.current = setTimeout(() => setMsg(null), 2200);
  };
  return (
    <SayCtx.Provider value={say}>
    <PlatformCtx.Provider value={an ? "android" : "ios"}>
      <div className={cn("inline-block bg-[#1d1d1f] p-[10px] shadow-[0_30px_60px_-20px_rgba(0,0,0,0.45),inset_0_0_0_2px_#3a3a3c]", an ? "rounded-[46px]" : "rounded-[64px]")}>
        <div className={cn("gc relative h-[844px] w-[390px] overflow-hidden bg-bg", an ? "rounded-[36px]" : "rounded-[54px]", dark && "dark")}>
          {children}
          {msg && (
            <div className="pointer-events-none absolute inset-x-5 bottom-[104px] z-[70] flex justify-center">
              <div className="flex items-center gap-2 rounded-full bg-[#1c1c1e]/95 px-4 py-2.5 text-[14px] font-semibold text-white shadow-2xl ring-1 ring-white/10"><L.CircleCheck size={17} className="text-[#2bd68c]" />{msg}</div>
            </div>
          )}
          {an ? <div className="absolute left-1/2 top-[14px] z-[60] h-[16px] w-[16px] -translate-x-1/2 rounded-full bg-black" /> : <div className="absolute left-1/2 top-[11px] z-[60] h-[34px] w-[122px] -translate-x-1/2 rounded-full bg-black" />}
        </div>
      </div>
    </PlatformCtx.Provider>
    </SayCtx.Provider>
  );
}

export function StatusBar({ light }: { light?: boolean }) {
  const plat = useContext(PlatformCtx);
  if (plat === "android")
    return (
      <div className={cn("absolute inset-x-0 top-0 z-50 flex h-[40px] items-center justify-between px-[26px] pt-[6px] text-[14px] font-medium", light ? "text-white" : "text-label")}>
        <span>9:41</span>
        <div className="flex items-center gap-[6px]"><L.Wifi size={15} strokeWidth={2.4} /><L.Signal size={15} strokeWidth={2.4} /><span className="text-[12px] font-semibold">86%</span><L.BatteryFull size={16} /></div>
      </div>
    );
  return (
    <div className={cn("absolute inset-x-0 top-0 z-50 flex h-[54px] items-center justify-between px-[34px] pt-[6px] text-[16px] font-semibold", light ? "text-white" : "text-label")}>
      <span>9:41</span>
      <div className="flex items-center gap-[6px]">
        <L.Signal size={16} strokeWidth={2.6} />
        <L.Wifi size={17} strokeWidth={2.6} />
        <svg width="27" height="13" viewBox="0 0 27 13" fill="none">
          <rect x="0.5" y="0.5" width="22" height="12" rx="3.8" stroke="currentColor" opacity="0.4" />
          <rect x="2" y="2" width="19" height="9" rx="2.5" fill="currentColor" />
          <path d="M24 4.5v4c.8-.3 1.5-1.1 1.5-2s-.7-1.7-1.5-2z" fill="currentColor" opacity="0.45" />
        </svg>
      </div>
    </div>
  );
}

const InPage = createContext(false);
export const TabCtx = createContext(false);

export function Page({
  children,
  tab,
  dark,
  full,
  overlay,
  className,
  lightStatus,
  keyboard,
}: {
  children?: ReactNode;
  tab?: "home" | "explore" | "chats" | "campus" | "create" | "none";
  dark?: boolean;
  full?: boolean;
  overlay?: ReactNode;
  className?: string;
  lightStatus?: boolean;
  keyboard?: boolean;
}) {
  const nested = useContext(InPage);
  const plat = useContext(PlatformCtx);
  if (nested)
    return (
      <>
        {children}
        {overlay}
      </>
    );
  return (
    <InPage.Provider value={true}>
    <TabCtx.Provider value={!!tab && !keyboard}>
    <div className={cn("absolute inset-0 bg-bg text-label", dark && "dark", className)}>
      <StatusBar light={lightStatus || (dark && !!full)} />
      <div className={cn("absolute inset-0 isolate overflow-hidden", !full && (plat === "android" ? "pt-[40px]" : "pt-[54px]"))}>{children}</div>
      {tab && !keyboard && <TabBar active={tab} />}
      {overlay}
      {!keyboard && <div className={cn("absolute bottom-[8px] left-1/2 z-[55] h-[5px] -translate-x-1/2 rounded-full", plat === "android" ? "w-[110px] opacity-70" : "w-[138px]", dark || lightStatus ? "bg-white" : "bg-label")} />}
    </div>
    </TabCtx.Provider>
    </InPage.Provider>
  );
}

/* ------------------------------------------------------------------ */
/* Tab bar (floating glass capsule)                                    */
/* ------------------------------------------------------------------ */
export function TabBar({ active }: { active: string }) {
  const items: { k: string; icon: Icon; label: string; to: string; badge?: string }[] = [
    { k: "home", icon: L.House, label: "Home", to: "home-foryou" },
    { k: "explore", icon: L.Compass, label: "Explore", to: "explore-home" },
    { k: "create", icon: L.Plus, label: "Create", to: "create-menu" },
    { k: "chats", icon: L.MessageCircle, label: "Chats", to: "chats-list", badge: "3" },
    { k: "campus", icon: L.GraduationCap, label: "Campus", to: "campus-today" },
  ];
  return (
    <div className="absolute inset-x-[14px] bottom-[24px] z-40 flex h-[66px] items-center justify-between rounded-full border border-sep bg-bar px-[8px] shadow-[0_12px_30px_-8px_rgba(0,0,0,0.25)] backdrop-blur-xl">
      {items.map((it) => {
        const on = it.k === active;
        const I = it.icon;
        if (it.k === "create")
          return (
            <Tap key={it.k} to={it.to} className="relative flex h-[50px] w-[62px] items-center justify-center rounded-full bg-brand text-white shadow-[0_6px_14px_-4px_rgba(0,135,90,0.6)]">
              <I size={26} strokeWidth={2.6} />
            </Tap>
          );
        return (
          <Tap key={it.k} to={it.to} className={cn("relative flex h-[52px] w-[62px] flex-col items-center justify-center gap-[2px] rounded-full", on ? "bg-fill text-acc" : "text-l2")}>
            <I size={23} strokeWidth={on ? 2.4 : 1.9} fill={on && (it.k === "home" || it.k === "chats") ? "currentColor" : "none"} />
            <span className="text-[10px] font-semibold">{it.label}</span>
            {it.badge && (
              <span className="absolute right-[10px] top-[3px] flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-red px-1 text-[10px] font-bold text-white">{it.badge}</span>
            )}
          </Tap>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Nav bars + titles                                                   */
/* ------------------------------------------------------------------ */
export function Back({ label = "Back", to }: { label?: string; to?: string }) {
  return (
    <Tap back={!to} to={to} className="flex items-center text-[17px] text-acc">
      <L.ChevronLeft size={28} strokeWidth={2.6} className="-ml-2" />
      <span className="-ml-0.5">{label}</span>
    </Tap>
  );
}

export function NavBar({ title, left, right, sub, border = false, className }: { title?: ReactNode; left?: ReactNode; right?: ReactNode; sub?: string; border?: boolean; className?: string }) {
  return (
    <div className={cn("relative flex h-[48px] shrink-0 items-center justify-between px-4", border && "border-b border-sep", className)}>
      <div className="z-10 flex min-w-[70px] items-center justify-start">{left}</div>
      <div className="pointer-events-none absolute inset-x-0 flex flex-col items-center text-center">
        <div className="pointer-events-auto text-[17px] font-semibold leading-tight">{title}</div>
        {sub && <div className="text-[12px] leading-tight text-l2">{sub}</div>}
      </div>
      <div className="z-10 flex min-w-[70px] items-center justify-end gap-3">{right}</div>
    </div>
  );
}

export function LargeTitle({ children, right, sub }: { children: ReactNode; right?: ReactNode; sub?: string }) {
  return (
    <div className="flex items-end justify-between px-5 pb-2 pt-1">
      <div>
        <div className="text-[34px] font-bold leading-[1.1] tracking-[-0.03em]">{children}</div>
        {sub && <div className="mt-0.5 text-[15px] text-l2">{sub}</div>}
      </div>
      <div className="flex items-center gap-2 pb-1">{right}</div>
    </div>
  );
}

export function CircleBtn({ icon: I, to, act, dot, size = 38, tone = "fill", back }: { act?: string; icon: Icon; to?: string; dot?: boolean; size?: number; tone?: "fill" | "glass" | "acc"; back?: boolean }) {
  return (
    <Tap
      to={to}
      act={act}
      back={back}
      style={{ width: size, height: size }}
      className={cn("relative flex shrink-0 items-center justify-center rounded-full", tone === "fill" && "bg-fill text-label", tone === "glass" && "bg-black/35 text-white", tone === "acc" && "bg-acc text-white")}
    >
      <I size={size * 0.5} strokeWidth={2.2} />
      {dot && <span className="absolute right-[8px] top-[8px] h-[9px] w-[9px] rounded-full border-2 border-bg bg-red" />}
    </Tap>
  );
}

export function Text({ children, to, back, className }: { children: ReactNode; to?: string; back?: boolean; className?: string }) {
  return (
    <Tap to={to} back={back} className={cn("text-[17px] text-acc", className)}>
      {children}
    </Tap>
  );
}

/* ------------------------------------------------------------------ */
/* Buttons / chips / controls                                          */
/* ------------------------------------------------------------------ */
export function Btn({ children, v = "fill", size = "lg", to, back, act, icon: I, full = true, className }: { act?: string; children?: ReactNode; v?: "fill" | "tint" | "gray" | "plain" | "danger" | "white" | "dangerFill"; size?: "lg" | "md" | "sm"; to?: string; back?: boolean; icon?: Icon; full?: boolean; className?: string }) {
  const sizes = { lg: "h-[52px] text-[17px] px-6", md: "h-[44px] text-[16px] px-5", sm: "h-[32px] text-[14px] px-4" };
  const vs = {
    fill: "bg-acc text-white dark:text-black",
    tint: "bg-accsoft text-acc",
    gray: "bg-fill text-label",
    plain: "text-acc",
    danger: "bg-fill text-red",
    dangerFill: "bg-red text-white",
    white: "bg-white text-black",
  };
  return (
    <Tap to={to} back={back} act={act} className={cn("flex items-center justify-center gap-2 rounded-full font-semibold", sizes[size], vs[v], full ? "w-full" : "w-fit shrink-0", className)}>
      {I && <I size={size === "sm" ? 15 : 20} strokeWidth={2.4} />}
      {children}
    </Tap>
  );
}

export function Chip({ children, on, icon: I, className, to }: { children: ReactNode; on?: boolean; icon?: Icon; className?: string; to?: string }) {
  const { proto } = useContext(NavCtx);
  const [o, setO] = useState(!!on);
  const cls = cn("flex h-[34px] shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[14px] font-semibold", o ? "bg-label text-bg" : "bg-fill text-label", className);
  const inner = (<>{I && <I size={15} strokeWidth={2.4} />}{children}</>);
  if (to) return <Tap to={to} className={cls}>{inner}</Tap>;
  return <div data-tap="state" onClick={proto ? (e) => { e.stopPropagation(); setO((x) => !x); } : undefined} className={cn(cls, proto && "cursor-pointer active:opacity-60")}>{inner}</div>;
}

export function Seg({ items, active = 0, className }: { items: string[]; active?: number; className?: string }) {
  const { proto } = useContext(NavCtx);
  const [a, setA] = useState(active);
  return (
    <div className={cn("flex h-[34px] rounded-full bg-fill p-[3px]", className)}>
      {items.map((t, i) => (
        <div key={t} data-tap="state" onClick={proto ? (e) => { e.stopPropagation(); setA(i); } : undefined} className={cn("flex flex-1 items-center justify-center rounded-full text-[13px] font-semibold transition", i === a ? "bg-card text-label shadow-sm" : "text-l2", proto && "cursor-pointer")}>
          {t}
        </div>
      ))}
    </div>
  );
}

export function Toggle({ on = true, color }: { on?: boolean; color?: string }) {
  const { proto } = useContext(NavCtx);
  const [o, setO] = useState(on);
  return (
    <div data-tap="state" onClick={proto ? (e) => { e.stopPropagation(); setO((x) => !x); } : undefined} className={cn("relative h-[31px] w-[51px] shrink-0 rounded-full transition-colors", o ? (color ? "" : "bg-green") : "bg-fill2", proto && "cursor-pointer")} style={o && color ? { background: color } : undefined}>
      <div className={cn("absolute top-[2px] h-[27px] w-[27px] rounded-full bg-white shadow transition-all", o ? "left-[22px]" : "left-[2px]")} />
    </div>
  );
}

export function Progress({ v, className, color = "bg-acc" }: { v: number; className?: string; color?: string }) {
  return (
    <div className={cn("h-[6px] overflow-hidden rounded-full bg-fill", className)}>
      <div className={cn("h-full rounded-full", color)} style={{ width: `${v * 100}%` }} />
    </div>
  );
}

export function Dots({ n, i }: { n: number; i: number }) {
  return (
    <div className="flex items-center justify-center gap-[6px]">
      {Array.from({ length: n }).map((_, k) => (
        <div key={k} className={cn("h-[7px] rounded-full transition-all", k === i ? "w-[20px] bg-acc" : "w-[7px] bg-l3")} />
      ))}
    </div>
  );
}

export function StepBar({ n, i }: { n: number; i: number }) {
  return (
    <div className="flex gap-1.5 px-5">
      {Array.from({ length: n }).map((_, k) => (
        <div key={k} className={cn("h-[4px] flex-1 rounded-full", k <= i ? "bg-acc" : "bg-fill2")} />
      ))}
    </div>
  );
}

export function Field({ label, value, placeholder, icon: I, focus, error, hint, secure, right }: { label?: string; value?: string; placeholder?: string; icon?: Icon; focus?: boolean; error?: string; hint?: string; secure?: boolean; right?: ReactNode }) {
  return (
    <div>
      {label && <div className="mb-1.5 px-1 text-[13px] font-semibold text-l2">{label}</div>}
      <div className={cn("flex h-[54px] items-center gap-3 rounded-[16px] bg-fill px-4 text-[17px]", focus && "bg-card ring-2 ring-acc", error && "bg-red/10 ring-2 ring-red")}>
        {I && <I size={20} className="text-l2" />}
        <div className="flex-1 truncate">
          {value ? <span>{secure ? "••••••••••" : value}</span> : <span className="text-l3">{placeholder}</span>}
          {focus && <span className="ml-px inline-block h-[22px] w-[2px] translate-y-[5px] bg-acc" />}
        </div>
        {right}
      </div>
      {error && (
        <div className="mt-1.5 flex items-center gap-1 px-1 text-[13px] text-red">
          <L.CircleAlert size={14} />
          {error}
        </div>
      )}
      {hint && !error && <div className="mt-1.5 px-1 text-[13px] text-l2">{hint}</div>}
    </div>
  );
}

export function Verified({ size = 15, gold }: { size?: number; gold?: boolean }) {
  return <L.BadgeCheck size={size} className={gold ? "text-gold" : "text-acc"} fill="currentColor" stroke="var(--bg)" strokeWidth={2} />;
}

export function Badge({ children, tone = "acc", className }: { children: ReactNode; tone?: "acc" | "gold" | "red" | "indigo" | "gray" | "blue" | "pink"; className?: string }) {
  const t = {
    acc: "bg-accsoft text-acc",
    gold: "bg-gold/20 text-gold",
    red: "bg-red/15 text-red",
    indigo: "bg-indigo/15 text-indigo",
    gray: "bg-fill text-l2",
    blue: "bg-blue/15 text-blue",
    pink: "bg-pink/15 text-pink",
  };
  return <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-[2px] text-[11px] font-bold uppercase tracking-wide", t[tone], className)}>{children}</span>;
}

/* ------------------------------------------------------------------ */
/* Grouped lists                                                       */
/* ------------------------------------------------------------------ */
export function Group({ children, header, footer, className }: { children: ReactNode; header?: string; footer?: string; className?: string }) {
  return (
    <div className={cn("mt-6 px-4", className)}>
      {header && <div className="px-4 pb-1.5 text-[13px] uppercase tracking-wide text-l2">{header}</div>}
      <div className="overflow-hidden rounded-[22px] bg-card">{children}</div>
      {footer && <div className="px-4 pt-1.5 text-[13px] leading-snug text-l2">{footer}</div>}
    </div>
  );
}

export function Row({ icon: I, color = "var(--acc)", title, sub, right, chev, to, act, danger, avatar, className }: { act?: string; icon?: Icon; color?: string; title: ReactNode; sub?: ReactNode; right?: ReactNode; chev?: boolean; to?: string; danger?: boolean; avatar?: ReactNode; className?: string }) {
  return (
    <Tap to={to} act={act} info={!to && !act && !chev} className={cn("flex min-h-[52px] items-center gap-3 border-t border-sep px-4 py-2 first:border-t-0", className)}>
      {I && (
        <div className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-[8px] text-white" style={{ background: color }}>
          <I size={18} strokeWidth={2.2} />
        </div>
      )}
      {avatar}
      <div className="min-w-0 flex-1">
        <div className={cn("truncate text-[17px]", danger && "text-red")}>{title}</div>
        {sub && <div className="truncate text-[13px] text-l2">{sub}</div>}
      </div>
      {right && <div className="flex items-center text-[17px] text-l2">{right}</div>}
      {chev && <L.ChevronRight size={18} className="-mr-1 text-l3" strokeWidth={2.6} />}
    </Tap>
  );
}

export function SectionHead({ children, action, to }: { children: ReactNode; action?: string; to?: string }) {
  return (
    <div className="flex items-baseline justify-between px-5 pb-2 pt-5">
      <div className="text-[22px] font-bold tracking-[-0.02em]">{children}</div>
      {action && (
        <Tap to={to} className="text-[15px] text-acc">
          {action}
        </Tap>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* People + images                                                     */
/* ------------------------------------------------------------------ */
export function Face({ n, size = 40, className }: { n: number; size?: number; className?: string }) {
  const f = FACES[n % FACES.length];
  return <div className={cn("shrink-0 rounded-full bg-fill", className)} style={{ width: size, height: size, backgroundImage: `url(${f.img})`, backgroundSize: f.size, backgroundPosition: f.pos, backgroundRepeat: "no-repeat" }} />;
}

export function Avatar({ n, size = 40, ring, anon, badge, className, label, office }: { n?: number; size?: number; ring?: "moment" | "gold" | "seen" | "live" | "pulse"; anon?: boolean; badge?: ReactNode; className?: string; label?: string; office?: boolean }) {
  const pad = ring ? Math.max(2.5, size * 0.045) : 0;
  const gap = ring ? Math.max(2, size * 0.04) : 0;
  const total = size + (pad + gap) * 2;
  const inner = office ? (
    <div className="flex items-center justify-center rounded-full bg-gradient-to-br from-[#0b6b4a] to-[#02402c] text-white" style={{ width: size, height: size }}>
      <L.Landmark size={size * 0.46} strokeWidth={2} />
    </div>
  ) : anon ? (
    <div className="flex items-center justify-center rounded-full bg-gradient-to-br from-indigo to-purple text-white" style={{ width: size, height: size }}>
      <L.Ghost size={size * 0.5} strokeWidth={2.2} />
    </div>
  ) : (
    <Face n={n ?? 0} size={size} />
  );
  return (
    <div className={cn("relative shrink-0", className)} style={{ width: total }}>
      <div className={cn("flex items-center justify-center rounded-full", ring && `bg-ring-${ring}`)} style={{ width: total, height: total, padding: pad }}>
        <div className={cn("flex items-center justify-center rounded-full", ring && "bg-bg")} style={{ padding: gap }}>
          {inner}
        </div>
      </div>
      {badge}
      {label && <div className="mt-1 w-full truncate text-center text-[12px] text-label">{label}</div>}
    </div>
  );
}

export function Photo({ n = 0, className, style, children, src }: { n?: number; className?: string; style?: CSSProperties; children?: ReactNode; src?: ImgKey }) {
  const url = src ? IMG[src] : PHOTOS[n % PHOTOS.length];
  return (
    <div className={cn("relative bg-cover bg-center", className)} style={{ backgroundImage: `url(${url})`, ...style }}>
      {children}
    </div>
  );
}

export function Skel({ className }: { className?: string }) {
  return <div className={cn("rounded-[8px] bg-fill", className)} style={{ backgroundImage: "linear-gradient(90deg, transparent, rgba(255,255,255,0.35), transparent)", backgroundSize: "200px 100%", backgroundRepeat: "no-repeat", backgroundPosition: "40px 0" }} />;
}

/* ------------------------------------------------------------------ */
/* Overlays                                                            */
/* ------------------------------------------------------------------ */
export function Sheet({ children, title, h, grabber = true, dim = 0.4, close, className, full }: { children: ReactNode; title?: string; h?: number | string; grabber?: boolean; dim?: number; close?: boolean; className?: string; full?: boolean }) {
  return (
    <div className="absolute inset-0 z-[45]">
      <Tap back className="absolute inset-0" style={{ background: `rgba(0,0,0,${dim})` }} />
      <div className={cn("absolute inset-x-[8px] bottom-[8px] flex flex-col overflow-hidden bg-bg text-label shadow-2xl", full ? "top-[50px] rounded-[40px]" : "rounded-[40px]", className)} style={{ height: h }}>
        {grabber && <div className="mx-auto mt-[8px] h-[5px] w-[38px] shrink-0 rounded-full bg-l3" />}
        {(title || close) && (
          <div className="relative flex h-[50px] shrink-0 items-center justify-center">
            <div className="text-[17px] font-semibold">{title}</div>
            {close && (
              <div className="absolute right-4">
                <CircleBtn icon={L.X} back size={32} />
              </div>
            )}
          </div>
        )}
        <div className="min-h-0 flex-1 overflow-hidden">{children}</div>
      </div>
    </div>
  );
}

export function ActionSheet({ title, actions, cancel = "Cancel" }: { title?: string; actions: { t: string; icon?: Icon; danger?: boolean; to?: string }[]; cancel?: string }) {
  return (
    <div className="absolute inset-0 z-[45]">
      <Tap back className="absolute inset-0 bg-black/40" />
      <div className="absolute inset-x-[10px] bottom-[26px] space-y-2">
        <div className="overflow-hidden rounded-[28px] bg-bar backdrop-blur-xl">
          {title && <div className="border-b border-sep py-3 text-center text-[13px] font-semibold text-l2">{title}</div>}
          {actions.map((a) => (
            <Tap key={a.t} to={a.to} className={cn("flex h-[56px] items-center justify-between border-t border-sep px-5 text-[19px] first:border-t-0", a.danger ? "text-red" : "text-acc")}>
              <span>{a.t}</span>
              {a.icon && <a.icon size={22} strokeWidth={2} />}
            </Tap>
          ))}
        </div>
        <Tap back className="flex h-[56px] items-center justify-center rounded-[28px] bg-card text-[19px] font-semibold text-acc">
          {cancel}
        </Tap>
      </div>
    </div>
  );
}

export function Alert({ title, msg, actions }: { title: string; msg?: string; actions: { t: string; bold?: boolean; danger?: boolean; to?: string }[] }) {
  return (
    <div className="absolute inset-0 z-[45] flex items-center justify-center bg-black/40">
      <div className="w-[290px] overflow-hidden rounded-[30px] bg-bar text-center backdrop-blur-xl">
        <div className="px-5 pb-5 pt-6">
          <div className="text-[17px] font-semibold">{title}</div>
          {msg && <div className="mt-1 text-[14px] leading-snug text-label">{msg}</div>}
        </div>
        <div className={cn(actions.length > 2 ? "" : "flex")}>
          {actions.map((a, i) => (
            <Tap key={a.t} to={a.to} back={!a.to} className={cn("flex h-[48px] flex-1 items-center justify-center border-t border-sep text-[17px]", i > 0 && actions.length <= 2 && "border-l", a.bold && "font-semibold", a.danger ? "text-red" : "text-acc")}>
              {a.t}
            </Tap>
          ))}
        </div>
      </div>
    </div>
  );
}

export function Toast({ icon: I = L.CircleCheck, children, tone = "acc", className }: { icon?: Icon; children: ReactNode; tone?: "acc" | "red" | "gold"; className?: string }) {
  const c = { acc: "text-acc", red: "text-red", gold: "text-gold" }[tone];
  return (
    <div className={cn("absolute inset-x-4 top-[58px] z-40 flex items-center gap-3 rounded-full border border-sep bg-bar px-4 py-3 shadow-xl backdrop-blur-xl", className)}>
      <I size={22} className={c} />
      <div className="text-[15px] font-semibold">{children}</div>
    </div>
  );
}

export function Banner({ icon: I = L.WifiOff, children, tone = "gray" }: { icon?: Icon; children: ReactNode; tone?: "gray" | "red" | "gold" | "acc" }) {
  const t = { gray: "bg-fill text-label", red: "bg-red/12 text-red", gold: "bg-gold/15 text-gold", acc: "bg-accsoft text-acc" }[tone];
  return (
    <div className={cn("mx-4 flex items-center gap-2 rounded-[14px] px-3 py-2.5 text-[14px] font-semibold", t)}>
      <I size={17} />
      <span className="flex-1">{children}</span>
    </div>
  );
}

/* iOS keyboard mock */
export function Keyboard({ mode = "abc", suggestions }: { mode?: "abc" | "num"; suggestions?: string[] }) {
  const rows = mode === "abc" ? ["qwertyuiop", "asdfghjkl", "zxcvbnm"] : ["1234567890", "-/:;()₦&@\"", ".,?!'"];
  const key = "flex h-[44px] items-center justify-center rounded-[8px] bg-card text-[22px] shadow-[0_1px_0_rgba(0,0,0,0.3)]";
  return (
    <div className="absolute inset-x-0 bottom-0 z-20 bg-fill2 pb-[30px] pt-[6px]" style={{ background: "color-mix(in srgb, var(--bg2) 55%, var(--l3))" }}>
      {suggestions && (
        <div className="mb-1.5 flex h-[38px] items-center divide-x divide-sep px-2 text-[16px]">
          {suggestions.map((s) => (
            <div key={s} className="flex-1 text-center">
              {s}
            </div>
          ))}
        </div>
      )}
      <div className="space-y-[11px] px-[3px]">
        {rows.map((r, i) => (
          <div key={r} className="flex justify-center gap-[6px]" style={{ paddingLeft: i === 1 ? 16 : 0, paddingRight: i === 1 ? 16 : 0 }}>
            {i === 2 && <div className={cn(key, "w-[42px] bg-fill2")}><L.ArrowBigUp size={20} /></div>}
            {r.split("").map((c) => (
              <div key={c} className={cn(key, "w-[34px]")}>{c}</div>
            ))}
            {i === 2 && <div className={cn(key, "w-[42px] bg-fill2")}><L.Delete size={20} /></div>}
          </div>
        ))}
        <div className="flex gap-[6px]">
          <div className={cn(key, "w-[44px] bg-fill2 text-[15px]")}>{mode === "abc" ? "123" : "ABC"}</div>
          <div className={cn(key, "flex-1 text-[16px]")}>space</div>
          <div className={cn(key, "w-[92px] bg-acc text-[16px] text-white")}>return</div>
        </div>
      </div>
      <div className="mt-2 flex justify-between px-7 text-l2">
        <L.Smile size={24} />
        <L.Mic size={24} />
      </div>
    </div>
  );
}

export function NumPad() {
  const k = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "⌫"];
  return (
    <div className="absolute inset-x-0 bottom-0 z-20 grid grid-cols-3 gap-[6px] bg-bg2 px-[6px] pb-[34px] pt-2" style={{ background: "color-mix(in srgb, var(--bg2) 55%, var(--l3))" }}>
      {k.map((x, i) => (
        <div key={i} className={cn("flex h-[52px] items-center justify-center rounded-[8px] text-[26px]", x && x !== "⌫" ? "bg-card shadow-[0_1px_0_rgba(0,0,0,0.3)]" : "")}>
          {x}
        </div>
      ))}
    </div>
  );
}

/* generic empty/illustration block */
export function Hero({ icon: I, title, sub, tone = "acc", children }: { icon: Icon; title: string; sub?: string; tone?: "acc" | "gold" | "red" | "indigo" | "blue" | "orange"; children?: ReactNode }) {
  const t = { acc: "from-[#2bd68c] to-[#00875a]", gold: "from-[#ffd45c] to-[#f5a300]", red: "from-[#ff6a5f] to-[#ff3b30]", indigo: "from-[#8b5cf6] to-[#5856d6]", blue: "from-[#38bdf8] to-[#007aff]", orange: "from-[#ffb340] to-[#ff7a00]" }[tone];
  return (
    <div className="flex flex-col items-center px-8 text-center">
      <div className={cn("flex h-[104px] w-[104px] items-center justify-center rounded-[32px] bg-gradient-to-br text-white shadow-[0_18px_30px_-12px_rgba(0,0,0,0.35)]", t)}>
        <I size={52} strokeWidth={1.8} />
      </div>
      <div className="mt-6 text-[26px] font-bold leading-tight tracking-[-0.02em]">{title}</div>
      {sub && <div className="mt-2 text-[16px] leading-snug text-l2">{sub}</div>}
      {children}
    </div>
  );
}

export const I = L;
