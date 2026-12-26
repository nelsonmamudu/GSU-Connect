import type { ReactNode } from "react";
import { cn } from "./utils/cn";
import { PEOPLE } from "./data";
import { Avatar, Badge, CircleBtn, Photo, Tap, Verified, I } from "./kit";
import type { Icon } from "./kit";
import { AnonCard } from "./cards";

export function Logo({ size = 96, flat }: { size?: number; flat?: boolean }) {
  return (
    <div className={cn("flex items-center justify-center", flat ? "" : "bg-brand shadow-[0_20px_40px_-14px_rgba(0,135,90,0.7)]")} style={{ width: size, height: size, borderRadius: size * 0.27 }}>
      <svg width={size * 0.62} height={size * 0.62} viewBox="0 0 64 64" fill="none">
        <circle cx="25" cy="32" r="16" fill="#fff" fillOpacity="0.95" />
        <circle cx="40" cy="32" r="16" stroke="#fff" strokeWidth="5" />
        <circle cx="32.5" cy="32" r="4.5" fill="#00875a" />
      </svg>
    </div>
  );
}

export function Pill({ icon: Ic, children, tone }: { icon?: Icon; children: ReactNode; tone?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 text-[13px] font-semibold", tone)}>
      {Ic && <Ic size={15} />}
      {children}
    </span>
  );
}

/* ---------------- Feed post ---------------- */
export function PostCard({
  who = 0,
  time = "2h",
  text,
  photo,
  likes = "1.2k",
  comments = "84",
  shares = "31",
  liked,
  official,
  tag,
  poll,
  to = "post-detail",
  photoRatio = "aspect-[4/5]",
  own,
}: {
  who?: number;
  time?: string;
  text?: string;
  photo?: number;
  likes?: string;
  comments?: string;
  shares?: string;
  liked?: boolean;
  official?: string;
  tag?: string;
  poll?: ReactNode;
  to?: string;
  photoRatio?: string;
  own?: boolean;
}) {
  const p = PEOPLE[who];
  return (
    <div className="border-b border-sep px-4 pb-3 pt-3">
      <div className="flex items-center gap-3">
        <Avatar n={who} size={40} office={!!official} ring={official ? "gold" : undefined} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1 text-[15px] font-semibold">
            {official ?? p.name}
            {official && <Verified gold />}
          </div>
          <div className="truncate text-[13px] text-l2">
            {official ? "Official · " : <><Tap to="home-dept" className="inline text-label/80">{p.dept}</Tap>{` · ${p.lvl} · `}</>}
            {time}
          </div>
        </div>
        {tag && <Badge tone="blue">{tag}</Badge>}
        <Tap to={own ? "post-own-menu" : "post-menu"} className="p-1 text-l2">
          <I.Ellipsis size={22} />
        </Tap>
      </div>
      {text && (
        <Tap to={to} className="mt-2.5 text-[16px] leading-[1.38]">
          {text}
        </Tap>
      )}
      {poll}
      {photo !== undefined && (
        <Tap to={to}>
          <Photo n={photo} className={cn("mt-2.5 w-full overflow-hidden rounded-[22px]", photoRatio)} />
        </Tap>
      )}
      <div className="mt-2.5 flex items-center justify-between text-l2">
        <div className="flex items-center gap-5">
          <Tap to="home-reactions">
            <Pill icon={undefined} tone={liked ? "text-pink" : ""}>
              <I.Heart size={22} fill={liked ? "currentColor" : "none"} strokeWidth={2} />
              {likes}
            </Pill>
          </Tap>
          <Tap to="comments-sheet">
            <Pill>
              <I.MessageCircle size={22} strokeWidth={2} />
              {comments}
            </Pill>
          </Tap>
          <Tap to="share-sheet">
            <Pill>
              <I.Repeat2 size={22} strokeWidth={2} />
              {shares}
            </Pill>
          </Tap>
        </div>
        <div className="flex items-center gap-4">
          <Tap to="share-sheet">
            <I.Send size={21} strokeWidth={2} />
          </Tap>
          <I.Bookmark size={21} strokeWidth={2} />
        </div>
      </div>
    </div>
  );
}

/* ---------------- Anonymous card (see cards.tsx) ---------------- */
export function PulseCard(props: { text: string; dept?: string; time?: string; fire?: string; laugh?: string; skull?: string; comments?: string; to?: string; hot?: boolean; blur?: boolean }) {
  return <AnonCard {...props} />;
}

/* ---------------- Stories / Moments row ---------------- */
export function Rings() {
  const items: { l: string; n?: number; ring?: "moment" | "gold" | "seen" | "live"; me?: boolean; anon?: boolean }[] = [
    { l: "Your moment", n: 1, me: true },
    { l: "Registry", n: 3, ring: "gold" },
    { l: "Amina", n: 0, ring: "moment" },
    { l: "Hauwa", n: 2, ring: "moment" },
    { l: "Sani", n: 3, ring: "live" },
    { l: "Zainab", n: 4, ring: "seen" },
  ];
  return (
    <div className="no-scrollbar flex gap-3.5 overflow-hidden px-4 py-2">
      {items.map((it) => (
        <Tap key={it.l} to={it.ring === "gold" ? "notice-story" : it.me ? "moments-mine" : "moments-viewer"} className="flex w-[68px] shrink-0 flex-col items-center">
          <Avatar
            n={it.n}
            size={58}
            ring={it.ring}
            office={it.ring === "gold"}
            badge={it.me ? <Tap to="create-menu" className="absolute bottom-0 right-0 flex h-[22px] w-[22px] items-center justify-center rounded-full border-2 border-bg bg-acc text-white"><I.Plus size={13} strokeWidth={3.5} /></Tap> : undefined}
          />
          <div className={cn("mt-1 w-full truncate text-center text-[12px]", it.ring === "seen" ? "text-l2" : "")}>{it.l}</div>
        </Tap>
      ))}
    </div>
  );
}

/* ---------------- Today strip ---------------- */
export function TodayCard({ compact }: { compact?: boolean }) {
  return (
    <Tap to="campus-today" className="mx-4 overflow-hidden rounded-[24px] bg-brand-glow p-4 text-white">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-wider text-white/80">
          <I.CalendarClock size={14} /> Today · Thu 18 Dec
        </div>
        <div className="flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-1 text-[12px] font-bold">
          <I.Flame size={13} fill="currentColor" /> 14
        </div>
      </div>
      <div className="mt-2 text-[22px] font-bold leading-tight tracking-[-0.02em]">CSC 301 · Operating Systems</div>
      <div className="mt-0.5 text-[14px] text-white/85">Starts in 40 min · LT2 · Dr. Abdullahi</div>
      {!compact && (
        <div className="mt-3 flex items-center gap-2">
          <Tap to="campus-map" className="flex-1 rounded-full bg-white/20 py-2 text-center text-[13px] font-semibold">Directions</Tap>
          <div className="flex-1 rounded-full bg-white py-2 text-center text-[13px] font-bold text-[#00613f]">Check in</div>
        </div>
      )}
    </Tap>
  );
}

/* ---------------- Chat ---------------- */
export function ChatRow({ who, name, msg, time, unread, online, ticks, to = "chat-thread", ring, muted, typing, pinned }: { who?: number; name?: string; msg: string; time: string; unread?: number; online?: boolean; ticks?: "sent" | "read" | "delivered"; to?: string; ring?: "moment"; muted?: boolean; typing?: boolean; pinned?: boolean }) {
  const p = who !== undefined ? PEOPLE[who] : undefined;
  return (
    <Tap to={to} className="flex items-center gap-3 px-4 py-2.5">
      <Avatar n={who ?? 0} size={54} ring={ring} badge={online ? <div className="absolute bottom-[1px] right-[1px] h-[15px] w-[15px] rounded-full border-[2.5px] border-bg bg-green" /> : undefined} />
      <div className="min-w-0 flex-1 border-b border-sep pb-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1 truncate text-[17px] font-semibold">
            {name ?? p?.name}
            {muted && <I.BellOff size={13} className="text-l2" />}
          </div>
          <div className={cn("text-[13px]", unread ? "font-semibold text-acc" : "text-l2")}>{time}</div>
        </div>
        <div className="mt-0.5 flex items-center justify-between gap-3">
          <div className={cn("flex items-center gap-1 truncate text-[15px]", typing ? "font-semibold text-acc" : "text-l2")}>
            {ticks && <I.CheckCheck size={16} className={ticks === "read" ? "text-blue" : "text-l2"} />}
            {typing ? "typing…" : msg}
          </div>
          {unread ? <div className="flex h-[22px] min-w-[22px] items-center justify-center rounded-full bg-acc px-1.5 text-[12px] font-bold text-white dark:text-black">{unread}</div> : pinned ? <I.Pin size={15} className="text-l3" /> : null}
        </div>
      </div>
    </Tap>
  );
}

export function Bubble({ me, children, time, ticks, reply, react, w }: { me?: boolean; children?: ReactNode; time?: string; ticks?: boolean; reply?: string; react?: string; w?: string }) {
  return (
    <Tap to={me ? "chat-menu" : "chat-reply"} className={cn("flex px-4", me ? "justify-end" : "justify-start")}>
      <div className={cn("relative max-w-[76%] rounded-[22px] px-3.5 py-2 text-[16px] leading-snug", me ? "rounded-br-[6px] bg-acc text-white dark:text-black" : "rounded-bl-[6px] bg-fill", w)}>
        {reply && (
          <div className={cn("mb-1.5 rounded-[10px] border-l-[3px] px-2 py-1 text-[13px]", me ? "border-white/80 bg-white/20 dark:border-black/60 dark:bg-black/10" : "border-acc bg-black/5")}>{reply}</div>
        )}
        {children}
        {time && (
          <span className={cn("ml-2 inline-flex items-center gap-0.5 align-bottom text-[11px]", me ? "text-white/75 dark:text-black/60" : "text-l2")}>
            {time}
            {ticks && <I.CheckCheck size={14} />}
          </span>
        )}
        {react && <div className={cn("absolute -bottom-3 rounded-full border-2 border-bg bg-card px-1.5 text-[13px] shadow", me ? "left-2" : "right-2")}>{react}</div>}
      </div>
    </Tap>
  );
}

/* ---------------- Section scaffolding ---------------- */
export function HomeHeader({ tab = 0, search = true }: { tab?: number; search?: boolean }) {
  return (
    <div className="bg-bar">
      <div className="flex h-[48px] items-center justify-between px-4">
        <Tap to="profile-me">
          <Avatar n={1} size={32} />
        </Tap>
        <div className="flex items-center gap-1.5 text-[19px] font-bold tracking-[-0.03em]">
          <Logo size={22} /> GSU Connect
        </div>
        <div className="flex items-center gap-2">
          {search && <CircleBtn icon={I.Search} to="search-recent" size={34} />}
          <CircleBtn icon={I.Bell} to="notifs" dot size={34} />
        </div>
      </div>
      <div className="flex px-4">
        {[
          ["For You", "home-foryou"],
          ["Connections", "home-following"],
          ["Campus", "home-campus"],
        ].map(([t, to], i) => (
          <Tap key={t} to={to} className="relative flex-1 pb-2.5 pt-1.5 text-center text-[15px] font-semibold">
            <span className={i === tab ? "text-label" : "text-l2"}>{t}</span>
            {i === tab && <span className="absolute inset-x-6 bottom-0 h-[3px] rounded-full bg-acc" />}
          </Tap>
        ))}
      </div>
      <div className="h-px bg-sep" />
    </div>
  );
}

export function Stat({ v, l }: { v: string; l: string }) {
  return (
    <div className="text-center">
      <div className="text-[20px] font-bold tracking-[-0.02em]">{v}</div>
      <div className="text-[13px] text-l2">{l}</div>
    </div>
  );
}

export function Empty({ icon: Ic, title, sub, cta, to }: { icon: Icon; title: string; sub: string; cta?: string; to?: string }) {
  return (
    <div className="flex h-full flex-col items-center justify-center px-10 pb-24 text-center">
      <div className="flex h-[88px] w-[88px] items-center justify-center rounded-full bg-fill text-l2">
        <Ic size={40} strokeWidth={1.6} />
      </div>
      <div className="mt-5 text-[22px] font-bold tracking-[-0.02em]">{title}</div>
      <div className="mt-1.5 text-[16px] leading-snug text-l2">{sub}</div>
      {cta && (
        <Tap to={to} className="mt-6 rounded-full bg-acc px-6 py-3 text-[16px] font-semibold text-white dark:text-black">
          {cta}
        </Tap>
      )}
    </div>
  );
}
