import { createContext, useContext, type ReactNode } from "react";
import { ArrowLeft, BadgeCheck, X } from "lucide-react";

/* ───────── toast context ───────── */
export const ToastCtx = createContext<(msg: string, emoji?: string) => void>(() => {});
export const useToast = () => useContext(ToastCtx);

/* ───────── avatar ───────── */
const tones: [string, string][] = [
  ["#087a48", "#ffffff"],
  ["#ff5a4e", "#ffffff"],
  ["#2f7df6", "#ffffff"],
  ["#ffd23f", "#3a2f00"],
  ["#131d17", "#ffd23f"],
  ["#ff8a3d", "#ffffff"],
  ["#06603a", "#ffd23f"],
  ["#e4569b", "#ffffff"],
];
const sizes = { xs: 28, sm: 36, md: 44, lg: 56, xl: 88 } as const;

export function initials(name: string) {
  const parts = name.replace(/^(Dr\.|Prof\.)\s*/, "").trim().split(/\s+/);
  const first = parts[0]?.[0] ?? "G";
  const second = parts[1]?.[0] ?? "";
  return (first + second).toUpperCase();
}

export function Avatar({
  name,
  tone = 0,
  size = "md",
  online,
  src,
  className = "",
}: {
  name: string;
  tone?: number;
  size?: keyof typeof sizes;
  online?: boolean;
  src?: string | null;
  className?: string;
}) {
  const px = sizes[size];
  const [bg, fg] = tones[Math.abs(tone) % tones.length];
  return (
    <span className={`relative inline-flex shrink-0 ${className}`} style={{ width: px, height: px }}>
      {src ? (
        <img
          src={src}
          alt={name}
          className="h-full w-full rounded-full object-cover"
          loading="lazy"
        />
      ) : (
        <span
          className="flex h-full w-full items-center justify-center rounded-full font-display font-bold"
          style={{ background: bg, color: fg, fontSize: px * 0.38 }}
        >
          {initials(name)}
        </span>
      )}
      {online && (
        <span
          className="absolute -right-0.5 -bottom-0.5 rounded-full border-2 border-surface bg-brand"
          style={{ width: Math.max(10, px * 0.26), height: Math.max(10, px * 0.26) }}
        />
      )}
    </span>
  );
}

/* ───────── role tag ───────── */
export function RoleTag({ tag }: { tag?: string | null }) {
  if (!tag) return null;
  const style =
    tag === "Class Rep"
      ? "bg-hi-soft text-ink"
      : tag === "Lecturer"
        ? "bg-sky-soft text-sky"
        : tag === "Official"
          ? "bg-brand text-on-brand"
          : "bg-surface2 text-mute";
  return (
    <span className={`inline-flex items-center gap-0.5 rounded-md px-1.5 py-[1px] text-xs font-bold tracking-wide uppercase ${style}`}>
      {tag === "Official" && <BadgeCheck size={10} />}
      {tag}
    </span>
  );
}

/* ───────── chip ───────── */
export function Chip({
  active,
  children,
  onClick,
  count,
  className = "",
}: {
  active?: boolean;
  children: ReactNode;
  onClick?: () => void;
  count?: number;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`press inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full px-4 text-[13px] font-semibold transition-colors ${
        active ? "bg-ink text-bg" : "bg-surface text-ink ring-1 ring-line"
      } ${className}`}
    >
      {children}
      {count ? (
        <span className={`rounded-full px-1.5 text-xs font-bold ${active ? "bg-brand text-on-brand" : "bg-brand-soft text-brand"}`}>
          {count}
        </span>
      ) : null}
    </button>
  );
}

/* ───────── sheet ───────── */
export function Sheet({
  open,
  onClose,
  children,
  title,
  tall,
}: {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  title?: string;
  tall?: boolean;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end">
      <div className="anim-fade absolute inset-0 bg-black/50" onClick={onClose} />
      <div
        className={`anim-sheet relative mx-auto flex w-full max-w-lg flex-col rounded-t-[28px] bg-surface pb-6 shadow-pop ${
          tall ? "h-[88%]" : "max-h-[88%]"
        }`}
      >
        <div className="mx-auto mt-2.5 mb-1 h-1.5 w-10 shrink-0 rounded-full bg-line" />
        {title && (
          <div className="flex items-center justify-between px-5 pt-2 pb-3">
            <h3 className="font-display text-xl font-bold text-ink">{title}</h3>
            <button
              type="button"
              onClick={onClose}
              className="press flex h-8 w-8 items-center justify-center rounded-full bg-surface2 text-mute"
              aria-label="Close"
            >
              <X size={16} />
            </button>
          </div>
        )}
        <div className="noscroll min-h-0 flex-1 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

/* ───────── headers ───────── */
export function BackBar({
  title,
  onBack,
  right,
  sub,
}: {
  title: string;
  onBack: () => void;
  right?: ReactNode;
  sub?: string;
}) {
  return (
    <div className="sticky top-0 z-20 flex items-center gap-2 bg-bg/95 px-3 pt-2 pb-2">
      <button
        type="button"
        onClick={onBack}
        className="press flex h-10 w-10 items-center justify-center rounded-full bg-surface text-ink ring-1 ring-line"
        aria-label="Back"
      >
        <ArrowLeft size={18} />
      </button>
      <div className="min-w-0 flex-1">
        <div className="truncate font-display text-[17px] leading-tight font-bold text-ink">{title}</div>
        {sub && <div className="truncate text-xs text-mute">{sub}</div>}
      </div>
      {right}
    </div>
  );
}

export function SectionTitle({
  children,
  action,
  onAction,
}: {
  children: ReactNode;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <div className="flex items-baseline justify-between px-4 pt-6 pb-2.5">
      <h2 className="font-display text-[19px] font-bold tracking-tight text-ink">{children}</h2>
      {action && (
        <button type="button" onClick={onAction} className="text-[13px] font-semibold text-brand">
          {action}
        </button>
      )}
    </div>
  );
}

export function Logo({ size = 32 }: { size?: number }) {
  return (
    <span
      className="inline-flex items-center justify-center rounded-[10px] bg-brand text-on-brand"
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <svg width={size * 0.62} height={size * 0.62} viewBox="0 0 24 24" fill="none">
        <path d="M12 3 2 8l10 5 8.2-4.1V14h1.8V8L12 3Z" fill="currentColor" />
        <path d="M6 12.4v3.3c0 1.7 2.7 3.3 6 3.3s6-1.6 6-3.3v-3.3L12 15l-6-2.6Z" fill="#ffd23f" />
      </svg>
    </span>
  );
}
