import type { ReactNode } from "react";
import {
  BarChart3,
  BookOpen,
  CalendarPlus,
  Compass,
  Ghost,
  HelpCircle,
  Home as HomeIcon,
  Image as ImageIcon,
  Lock,
  Megaphone,
  MessageCircle,
  Pencil,
  Plus,
  UserRound,
} from "lucide-react";
import { Sheet } from "./ui";

export type RedesignTab = "home" | "chats" | "campus" | "me";

function TabBtn({
  active,
  label,
  badge,
  onClick,
  children,
}: {
  active: boolean;
  label: string;
  badge?: number;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="press flex flex-col items-center gap-0.5 py-1"
      aria-label={label}
      aria-current={active ? "page" : undefined}
    >
      <span
        className={`relative flex h-8 w-14 items-center justify-center rounded-full transition-all duration-300 ${
          active ? "bg-brand-soft text-brand" : "text-mute"
        }`}
      >
        <span key={String(active)} className={active ? "anim-pop" : ""}>
          {children}
        </span>
        {badge ? (
          <span className="absolute top-0 right-2.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-coral px-1 text-[11px] font-bold text-white ring-2 ring-surface">
            {badge}
          </span>
        ) : null}
      </span>
      <span className={`text-xs font-bold ${active ? "text-brand" : "text-mute"}`}>{label}</span>
    </button>
  );
}

export function BottomNav({
  tab,
  onTab,
  onCreate,
  unreadChats = 0,
  campusBadge = 0,
}: {
  tab: RedesignTab;
  onTab: (t: RedesignTab) => void;
  onCreate: () => void;
  unreadChats?: number;
  campusBadge?: number;
}) {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line/80 bg-surface/95 px-3 pt-2 pb-[max(14px,env(safe-area-inset-bottom))]">
      <div className="mx-auto grid max-w-md grid-cols-5 items-center">
        <TabBtn active={tab === "home"} label="Home" onClick={() => onTab("home")}>
          <HomeIcon size={23} strokeWidth={tab === "home" ? 2.6 : 2} />
        </TabBtn>
        <TabBtn active={tab === "chats"} label="Chats" badge={unreadChats} onClick={() => onTab("chats")}>
          <MessageCircle size={23} strokeWidth={tab === "chats" ? 2.6 : 2} />
        </TabBtn>
        <button
          type="button"
          onClick={onCreate}
          className="press mx-auto flex h-12 w-14 items-center justify-center rounded-[18px] bg-hi text-night shadow-[0_6px_16px_-4px_rgba(255,210,63,0.7)]"
          aria-label="Create"
        >
          <Plus size={26} strokeWidth={3} />
        </button>
        <TabBtn active={tab === "campus"} label="Campus" badge={campusBadge} onClick={() => onTab("campus")}>
          <Compass size={23} strokeWidth={tab === "campus" ? 2.6 : 2} />
        </TabBtn>
        <TabBtn active={tab === "me"} label="Me" onClick={() => onTab("me")}>
          <UserRound size={23} strokeWidth={tab === "me" ? 2.6 : 2} />
        </TabBtn>
      </div>
    </nav>
  );
}

function Group({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="mb-4">
      <div className="pb-2 text-xs font-bold tracking-wider text-mute uppercase">{label}</div>
      <div className="grid grid-cols-2 gap-2.5">{children}</div>
    </div>
  );
}

function Tile({
  icon,
  bg,
  t,
  s,
  onClick,
  locked,
}: {
  icon: ReactNode;
  bg: string;
  t: string;
  s: string;
  onClick: () => void;
  locked?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`press flex items-center gap-3 rounded-2xl bg-surface2 p-3 text-left ${locked ? "opacity-70" : ""}`}
    >
      <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] text-white ${bg}`}>
        {icon}
      </span>
      <span className="min-w-0 leading-tight">
        <span className="flex items-center gap-1 text-[15px] font-bold text-ink">
          {t}
          {locked && <Lock size={11} className="text-mute" />}
        </span>
        <span className="block truncate text-xs text-mute">{s}</span>
      </span>
    </button>
  );
}

export function CreateSheet({
  open,
  onClose,
  canPostNotice = false,
  onAction,
}: {
  open: boolean;
  onClose: () => void;
  canPostNotice?: boolean;
  onAction: (action: "post" | "moment" | "gist" | "poll" | "event" | "ask" | "notes" | "notice") => void;
}) {
  return (
    <Sheet open={open} onClose={onClose} title="Create">
      <div className="px-5 pb-2">
        <Group label="Social">
          <Tile onClick={() => { onClose(); onAction("post"); }} icon={<Pencil size={20} />} bg="bg-brand" t="Post" s="Text, photo" />
          <Tile onClick={() => { onClose(); onAction("moment"); }} icon={<ImageIcon size={20} />} bg="bg-coral" t="Moment" s="Gone in 24h" />
          <Tile onClick={() => { onClose(); onAction("gist"); }} icon={<Ghost size={20} />} bg="bg-night" t="Gist" s="Anonymous" />
          <Tile onClick={() => { onClose(); onAction("poll"); }} icon={<BarChart3 size={20} />} bg="bg-sky" t="Poll" s="Ask everyone" />
          <Tile onClick={() => { onClose(); onAction("event"); }} icon={<CalendarPlus size={20} />} bg="bg-[#e4569b]" t="Event" s="RSVPs & reminders" />
        </Group>
        <Group label="Academic">
          <Tile onClick={() => { onClose(); onAction("ask"); }} icon={<HelpCircle size={20} />} bg="bg-hi !text-night" t="Ask the class" s="Q&A for a course" />
          <Tile onClick={() => { onClose(); onAction("notes"); }} icon={<BookOpen size={20} />} bg="bg-brand-deep" t="Upload notes" s="Past questions" />
          <Tile
            locked={!canPostNotice}
            onClick={() => { onClose(); onAction("notice"); }}
            icon={<Megaphone size={20} />}
            bg="bg-mute"
            t="Notice"
            s="Class reps & staff"
          />
        </Group>
      </div>
    </Sheet>
  );
}
