import { useState } from "react";
import {
  ArrowBigUp,
  Bell,
  Bookmark,
  CalendarDays,
  ChevronRight,
  Ghost,
  Hash,
  MapPin,
  MessageCircle,
  Pin,
  Plus,
  Search,
  Send,
  ShieldCheck,
  X,
} from "lucide-react";
import { Avatar, Chip, Logo, RoleTag, useToast } from "./ui";

const EMOJIS = ["🔥", "😂", "💯", "📚", "❤️"];

export type RedesignMoment = {
  id: string;
  authorName: string;
  authorShort: string;
  authorAvatar?: string | null;
  authorTone?: number;
  seen?: boolean;
  kind: "photo" | "text";
  img?: string;
  text?: string;
  bg?: string;
  time: string;
};

export type RedesignPost = {
  id: string;
  authorName: string;
  authorAvatar?: string | null;
  authorTone?: number;
  authorTag?: string | null;
  authorOnline?: boolean;
  time: string;
  text: string;
  img?: string;
  scope: "Everyone" | "My class";
  scopeLabel?: string;
  reacts: Record<string, number>;
  mine?: string;
  comments: number;
  poll?: { q: string; options: { t: string; v: number }[]; voted?: number };
  event?: { title: string; when: string; where: string; going: number; img: string; rsvp?: boolean };
};

export type RedesignGist = {
  id: string;
  tag: string;
  text: string;
  up: number;
  comments: number;
  time: string;
  voted?: boolean;
};

/* ───────────── Moments rail ───────────── */
function MomentsRail({
  meName,
  meAvatar,
  moments,
  seen,
  onOpen,
  onAdd,
}: {
  meName: string;
  meAvatar?: string | null;
  moments: RedesignMoment[];
  seen: Set<string>;
  onOpen: (i: number) => void;
  onAdd: () => void;
}) {
  return (
    <div className="noscroll flex gap-3.5 overflow-x-auto px-4 pt-1 pb-3">
      <button
        type="button"
        onClick={onAdd}
        className="press flex w-[66px] shrink-0 flex-col items-center gap-1.5"
      >
        <span className="relative">
          <Avatar name={meName} src={meAvatar} tone={0} size="lg" />
          <span className="absolute -right-0.5 -bottom-0.5 flex h-5 w-5 items-center justify-center rounded-full border-2 border-bg bg-hi text-ink">
            <Plus size={12} strokeWidth={3} />
          </span>
        </span>
        <span className="text-xs font-semibold text-ink">Your moment</span>
      </button>
      {moments.map((m, i) => {
        const isSeen = seen.has(m.id) || !!m.seen;
        return (
          <button
            type="button"
            key={m.id}
            onClick={() => onOpen(i)}
            className="press flex w-[66px] shrink-0 flex-col items-center gap-1.5"
          >
            <span className={`rounded-full p-[2.5px] ${isSeen ? "ring-seen" : "ring-moment"}`}>
              <span className="block rounded-full border-[2.5px] border-bg">
                <Avatar name={m.authorName} src={m.authorAvatar} tone={m.authorTone ?? i + 1} size="lg" />
              </span>
            </span>
            <span className={`max-w-full truncate text-xs ${isSeen ? "font-medium text-mute" : "font-semibold text-ink"}`}>
              {m.authorShort}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/* ───────────── Moment viewer ───────────── */
export function MomentViewer({
  moments,
  index,
  onClose,
  onSeen,
  onNext,
}: {
  moments: RedesignMoment[];
  index: number;
  onClose: () => void;
  onSeen: (id: string) => void;
  onNext: (i: number) => void;
}) {
  const m = moments[index];
  const [key, setKey] = useState(0);
  if (!m) return null;

  return (
    <div className="anim-fade fixed inset-0 z-[60] flex flex-col bg-black text-white">
      <div
        className="absolute inset-0"
        style={
          m.kind === "photo" && m.img
            ? { backgroundImage: `url(${m.img})`, backgroundSize: "cover", backgroundPosition: "center" }
            : { background: m.bg ?? "linear-gradient(160deg,#087a48,#06603a)" }
        }
      />
      <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-transparent to-black/60" />
      <div className="relative flex gap-1 px-3 pt-12">
        {moments.map((x, i) => (
          <div key={x.id} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/30">
            {i < index && <div className="h-full w-full bg-white" />}
            {i === index && (
              <div
                key={`${key}-${index}`}
                className="h-full origin-left bg-white"
                style={{ animation: "grow 5s linear forwards" }}
                onAnimationEnd={() => {
                  onSeen(m.id);
                  if (index < moments.length - 1) onNext(index + 1);
                  else onClose();
                }}
              />
            )}
          </div>
        ))}
      </div>
      <style>{`@keyframes grow{from{transform:scaleX(0)}to{transform:scaleX(1)}}`}</style>
      <div className="relative flex items-center gap-2.5 px-4 pt-3">
        <Avatar name={m.authorName} src={m.authorAvatar} tone={m.authorTone ?? 1} size="sm" />
        <div className="flex-1 leading-tight">
          <div className="text-sm font-bold">{m.authorName}</div>
          <div className="text-xs text-white/70">{m.time} ago · disappears in 24h</div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="press flex h-9 w-9 items-center justify-center rounded-full bg-black/30"
          aria-label="Close"
        >
          <X size={18} />
        </button>
      </div>
      <div className="relative flex flex-1 items-center justify-center px-8">
        <p
          className={`text-center font-display font-extrabold tracking-tight drop-shadow ${
            m.kind === "text" ? "text-[30px] leading-[1.1]" : "mt-auto mb-8 text-xl"
          }`}
        >
          {m.text}
        </p>
      </div>
      <button
        type="button"
        aria-label="Previous"
        className="absolute top-28 bottom-28 left-0 w-1/3"
        onClick={() => {
          onSeen(m.id);
          setKey((k) => k + 1);
          if (index > 0) onNext(index - 1);
        }}
      />
      <button
        type="button"
        aria-label="Next"
        className="absolute top-28 right-0 bottom-28 w-2/3"
        onClick={() => {
          onSeen(m.id);
          if (index < moments.length - 1) onNext(index + 1);
          else onClose();
        }}
      />
      <div className="relative flex items-center gap-2 px-4 pb-8">
        <div className="flex h-11 flex-1 items-center rounded-full border border-white/40 px-4 text-sm text-white/80">
          Reply to {m.authorShort}…
        </div>
        {["🔥", "😂", "❤️"].map((e) => (
          <button key={e} type="button" className="press text-2xl" onClick={onClose}>
            {e}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ───────────── Post card ───────────── */
function PostCard({
  post,
  onReact,
  onComment,
  onShare,
}: {
  post: RedesignPost;
  onReact?: (postId: string, emoji: string | undefined) => void;
  onComment?: (postId: string) => void;
  onShare?: (postId: string) => void;
}) {
  const toast = useToast();
  const [mine, setMine] = useState<string | undefined>(post.mine);
  const [picker, setPicker] = useState(false);
  const [saved, setSaved] = useState(false);
  const [voted, setVoted] = useState<number | undefined>(post.poll?.voted);
  const [going, setGoing] = useState(!!post.event?.rsvp);

  const reacts = { ...post.reacts };
  if (mine) reacts[mine] = (reacts[mine] ?? 0) + 1;
  const total = Object.values(reacts).reduce((a, b) => a + b, 0);
  const top = Object.entries(reacts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3);

  const pollTotal = post.poll
    ? post.poll.options.reduce((a, o, i) => a + o.v + (voted === i ? 1 : 0), 0)
    : 0;

  return (
    <article className="anim-rise border-b border-line bg-surface px-4 pt-4 pb-3">
      <header className="flex items-center gap-3">
        <Avatar
          name={post.authorName}
          src={post.authorAvatar}
          tone={post.authorTone ?? 0}
          size="md"
          online={post.authorOnline}
        />
        <div className="min-w-0 flex-1 leading-tight">
          <div className="flex items-center gap-1.5">
            <span className="truncate text-[15px] font-bold text-ink">{post.authorName}</span>
            <RoleTag tag={post.authorTag} />
          </div>
          <div className="mt-0.5 flex items-center gap-1 truncate text-xs text-mute">
            <span>{post.time}</span>
            <span>·</span>
            <span className={`font-semibold ${post.scope === "My class" ? "text-brand" : ""}`}>
              {post.scopeLabel ?? (post.scope === "My class" ? "My class" : "Everyone")}
            </span>
          </div>
        </div>
      </header>

      <p className="mt-3 text-[15px] leading-[1.45] text-ink">{post.text}</p>

      {post.img && (
        <img src={post.img} alt="" className="mt-3 aspect-[4/3] w-full rounded-2xl object-cover" loading="lazy" />
      )}

      {post.poll && (
        <div className="mt-3 rounded-2xl bg-surface2 p-3.5">
          <div className="mb-2.5 font-display text-[16px] font-bold text-ink">{post.poll.q}</div>
          <div className="space-y-2">
            {post.poll.options.map((o, i) => {
              const v = o.v + (voted === i ? 1 : 0);
              const pct = pollTotal > 0 ? Math.round((v / pollTotal) * 100) : 0;
              const show = voted !== undefined;
              return (
                <button
                  type="button"
                  key={o.t}
                  onClick={() => {
                    if (voted === undefined) {
                      setVoted(i);
                      toast("Vote counted", "🗳️");
                    }
                  }}
                  className="press relative flex h-11 w-full items-center overflow-hidden rounded-xl bg-surface px-3.5 text-left text-sm font-semibold text-ink ring-1 ring-line"
                >
                  {show && (
                    <span
                      className={`absolute inset-y-0 left-0 transition-all duration-700 ${
                        voted === i ? "bg-brand/25" : "bg-line/70"
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  )}
                  <span className="relative flex-1">{o.t}</span>
                  {show && <span className="relative text-[13px] font-bold">{pct}%</span>}
                </button>
              );
            })}
          </div>
          <div className="mt-2 text-xs text-mute">{pollTotal.toLocaleString()} votes</div>
        </div>
      )}

      {post.event && (
        <div className="mt-3 overflow-hidden rounded-2xl ring-1 ring-line">
          <div className="relative">
            <img src={post.event.img} alt="" className="aspect-[16/9] w-full object-cover" loading="lazy" />
            <div className="absolute top-3 left-3 rounded-xl bg-surface px-2.5 py-1.5 text-center leading-none shadow-card">
              <div className="text-xs font-bold text-coral uppercase">Event</div>
              <div className="font-display text-xl font-extrabold text-ink">RSVP</div>
            </div>
          </div>
          <div className="p-3.5">
            <div className="font-display text-[17px] font-bold text-ink">{post.event.title}</div>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-mute">
              <span className="flex items-center gap-1">
                <CalendarDays size={13} />
                {post.event.when}
              </span>
              <span className="flex items-center gap-1">
                <MapPin size={13} />
                {post.event.where}
              </span>
            </div>
            <div className="mt-3 flex items-center justify-between gap-3">
              <span className="text-xs font-semibold text-mute">
                {post.event.going + (going ? 1 : 0)} going
              </span>
              <button
                type="button"
                onClick={() => {
                  setGoing(!going);
                  toast(going ? "RSVP removed" : "You're going!", "🎉");
                }}
                className={`press rounded-full px-4 py-2 text-xs font-bold ${
                  going ? "bg-brand-soft text-brand" : "bg-brand text-on-brand"
                }`}
              >
                {going ? "Going ✓" : "Count me in"}
              </button>
            </div>
          </div>
        </div>
      )}

      {total > 0 && (
        <div className="mt-3 flex items-center gap-2 text-xs text-mute">
          <span className="flex items-center gap-0.5">
            {top.map(([e]) => (
              <span key={e}>{e}</span>
            ))}
          </span>
          <span className="font-semibold">{total}</span>
          {post.comments > 0 && <span className="ml-auto">{post.comments} comments</span>}
        </div>
      )}

      <div className="relative mt-2 flex items-center gap-1 pt-1 text-mute">
        {picker && (
          <div className="anim-pop absolute -top-12 left-0 z-10 flex gap-1 rounded-full bg-surface px-2 py-1.5 shadow-pop ring-1 ring-line">
            {EMOJIS.map((e) => (
              <button
                type="button"
                key={e}
                className="press flex h-9 w-9 items-center justify-center rounded-full text-xl hover:bg-surface2"
                onClick={() => {
                  const next = e === mine ? undefined : e;
                  setMine(next);
                  setPicker(false);
                  onReact?.(post.id, next);
                }}
              >
                {e}
              </button>
            ))}
          </div>
        )}
        <button
          type="button"
          onClick={() => {
            if (mine) {
              setMine(undefined);
              onReact?.(post.id, undefined);
            } else {
              setPicker((v) => !v);
            }
          }}
          onContextMenu={(e) => {
            e.preventDefault();
            setPicker(true);
          }}
          className={`press flex h-10 items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold ${
            mine ? "bg-brand-soft text-ink" : "hover:bg-surface2"
          }`}
        >
          <span className="text-lg leading-none">{mine ?? "🔥"}</span>
          {mine ? "Reacted" : "React"}
        </button>
        <button
          type="button"
          onClick={() => (onComment ? onComment(post.id) : toast("Comments open here", "💬"))}
          className="press flex h-10 items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold hover:bg-surface2"
        >
          <MessageCircle size={18} /> Comment
        </button>
        <button
          type="button"
          onClick={() => (onShare ? onShare(post.id) : toast("Sent to your chats", "📨"))}
          className="press flex h-10 w-10 items-center justify-center rounded-full hover:bg-surface2"
          aria-label="Share"
        >
          <Send size={17} />
        </button>
        <button
          type="button"
          onClick={() => {
            setSaved(!saved);
            toast(saved ? "Removed from saved" : "Saved for later", "🔖");
          }}
          className={`press ml-auto flex h-10 w-10 items-center justify-center rounded-full hover:bg-surface2 ${
            saved ? "text-brand" : ""
          }`}
          aria-label="Save"
        >
          <Bookmark size={18} fill={saved ? "currentColor" : "none"} />
        </button>
      </div>
    </article>
  );
}

/* ───────────── Gist ───────────── */
const gistTags = ["All", "Confession", "Campus Gist", "Lecture Hall", "Off-Campus (Tumfure)", "Shoutout"];

function GistCard({ g }: { g: RedesignGist }) {
  const toast = useToast();
  const [up, setUp] = useState(!!g.voted);
  return (
    <article className="anim-rise relative overflow-hidden rounded-3xl bg-night p-4 text-white">
      <div className="relative flex items-center gap-2.5">
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-hi text-night">
          <Ghost size={18} />
        </span>
        <div className="leading-tight">
          <div className="text-sm font-bold">Anonymous</div>
          <div className="text-xs text-white/55">{g.time} ago · identity hidden</div>
        </div>
        <span className="ml-auto rounded-full bg-white/10 px-2.5 py-1 text-xs font-bold text-hi">{g.tag}</span>
      </div>
      <p className="relative mt-3.5 font-display text-[19px] leading-snug font-semibold tracking-tight">{g.text}</p>
      <div className="relative mt-4 flex items-center gap-2">
        <button
          type="button"
          onClick={() => setUp(!up)}
          className={`press flex h-9 items-center gap-1 rounded-full pr-3.5 pl-2.5 text-[13px] font-bold ${
            up ? "bg-hi text-night" : "bg-white/10 text-white"
          }`}
        >
          <ArrowBigUp size={20} fill={up ? "currentColor" : "none"} />
          {g.up + (up ? 1 : 0)}
        </button>
        <button
          type="button"
          onClick={() => toast("Thread opens as a sheet", "💬")}
          className="press flex h-9 items-center gap-1.5 rounded-full bg-white/10 px-3.5 text-[13px] font-bold"
        >
          <MessageCircle size={16} /> {g.comments}
        </button>
        <button
          type="button"
          onClick={() => toast("Reported. Moderators will review.", "🛡️")}
          className="press ml-auto text-[12px] font-semibold text-white/50"
        >
          Report
        </button>
      </div>
    </article>
  );
}

/* ───────────── Home ───────────── */
export function RedesignHome({
  meName,
  meShort,
  meAvatar,
  feed,
  gistList,
  moments,
  seen,
  pinnedNotice = "Course registration closes Friday 11:59pm",
  unreadNotifs = 0,
  pending = false,
  onOpenMoment,
  onCompose,
  onSearch,
  onNotifs,
  onGoNotices,
  onSegment,
}: {
  meName: string;
  meShort: string;
  meAvatar?: string | null;
  feed: RedesignPost[];
  gistList: RedesignGist[];
  moments: RedesignMoment[];
  seen: Set<string>;
  pinnedNotice?: string;
  unreadNotifs?: number;
  pending?: boolean;
  onOpenMoment: (i: number) => void;
  onCompose: (k: "post" | "gist" | "moment") => void;
  onSearch?: () => void;
  onNotifs: () => void;
  onGoNotices: () => void;
  onSegment?: (s: string) => void;
}) {
  const [seg, setSeg] = useState<"For you" | "My class" | "Gist">("For you");
  const [tag, setTag] = useState("All");
  const [banner, setBanner] = useState(true);
  const toast = useToast();

  const setSegment = (s: typeof seg) => {
    setSeg(s);
    onSegment?.(s);
  };

  const list = seg === "My class" ? feed.filter((p) => p.scope === "My class") : feed;

  return (
    <div className="noscroll h-full overflow-y-auto bg-bg pb-28">
      {/* top bar */}
      <div className="sticky top-0 z-20 bg-bg/95">
        <div className="flex items-center gap-2 px-4 pt-2 pb-2">
          <Logo size={34} />
          <span className="font-display text-[22px] font-extrabold tracking-tight text-ink">
            GSU<span className="text-brand">connect</span>
          </span>
          <div className="ml-auto flex gap-1.5">
            <button
              type="button"
              onClick={() => (onSearch ? onSearch() : toast("Search people, posts, courses, notes", "🔍"))}
              className="press flex h-10 w-10 items-center justify-center rounded-full bg-surface text-ink ring-1 ring-line"
              aria-label="Search"
            >
              <Search size={18} />
            </button>
            <button
              type="button"
              onClick={onNotifs}
              className="press relative flex h-10 w-10 items-center justify-center rounded-full bg-surface text-ink ring-1 ring-line"
              aria-label="Notifications"
            >
              <Bell size={18} />
              {unreadNotifs > 0 && (
                <span className="absolute top-1.5 right-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-coral px-1 text-[11px] font-bold text-white ring-2 ring-surface">
                  {unreadNotifs}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>

      {pending && banner && (
        <div className="anim-rise mx-4 mb-3 flex items-start gap-3 rounded-2xl bg-hi-soft p-3.5">
          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-hi text-night">
            <ShieldCheck size={17} />
          </span>
          <div className="flex-1 text-[13px] leading-snug text-ink">
            <div className="font-bold">Verification in progress</div>
            <div className="text-mute">
              Browse everything now. Posting and chatting unlock once a reviewer approves you, usually within a day.
            </div>
          </div>
          <button type="button" onClick={() => setBanner(false)} className="text-mute" aria-label="Dismiss">
            <X size={16} />
          </button>
        </div>
      )}

      {/* slim official strip */}
      <button
        type="button"
        onClick={onGoNotices}
        className="press mx-4 mb-3 flex w-[calc(100%-2rem)] items-center gap-2.5 rounded-2xl bg-brand-soft px-3.5 py-2.5 text-left"
      >
        <Pin size={15} className="shrink-0 text-brand" />
        <span className="min-w-0 flex-1 truncate text-[13px] font-semibold text-ink">{pinnedNotice}</span>
        <span className="flex items-center text-xs font-bold text-brand">
          Notices
          <ChevronRight size={14} />
        </span>
      </button>

      <MomentsRail
        meName={meName}
        meAvatar={meAvatar}
        moments={moments}
        seen={seen}
        onOpen={onOpenMoment}
        onAdd={() => onCompose("moment")}
      />

      {/* segmented */}
      <div className="sticky top-14 z-10 flex border-b border-line bg-bg/95 px-2">
        {(["For you", "My class", "Gist"] as const).map((s) => (
          <button
            type="button"
            key={s}
            onClick={() => setSegment(s)}
            className="relative flex-1 py-3 text-[14px] font-bold"
          >
            <span className={`flex items-center justify-center gap-1.5 ${seg === s ? "text-ink" : "text-mute"}`}>
              {s === "Gist" && <Ghost size={15} />}
              {s}
            </span>
            {seg === s && <span className="absolute inset-x-6 bottom-0 h-[3px] rounded-full bg-brand" />}
          </button>
        ))}
      </div>

      {seg !== "Gist" ? (
        <>
          <button
            type="button"
            onClick={() => onCompose("post")}
            className="flex w-full items-center gap-3 border-b border-line bg-surface px-4 py-3 text-left"
          >
            <Avatar name={meName} src={meAvatar} tone={0} size="sm" />
            <span className="flex-1 rounded-full bg-surface2 px-4 py-2.5 text-sm text-mute">
              What's happening on campus, {meShort}?
            </span>
          </button>
          {list.length === 0 && (
            <div className="px-8 py-16 text-center">
              <div className="text-5xl">🪑</div>
              <div className="mt-3 font-display text-lg font-bold text-ink">Quiet in the back row</div>
              <p className="mt-1 text-sm text-mute">Be the first to post to your class.</p>
            </div>
          )}
          {list.map((p) => (
            <PostCard key={p.id} post={p} />
          ))}
          <div className="px-4 py-8 text-center text-xs text-mute">You're all caught up 🎉</div>
        </>
      ) : (
        <div className="space-y-3 px-4 pt-4">
          <div className="flex items-start gap-3 rounded-2xl bg-night2 p-3.5 text-white">
            <Ghost size={20} className="mt-0.5 shrink-0 text-hi" />
            <div className="text-[13px] leading-snug text-white/80">
              <b className="text-white">Anonymous to other students.</b> Names are never shown. Moderators can look up
              an author only to act on a safety report. Keep it kind.
            </div>
          </div>
          <button
            type="button"
            onClick={() => onCompose("gist")}
            className="press flex h-12 w-full items-center gap-2 rounded-full bg-hi px-5 text-left text-sm font-bold text-night"
          >
            <Hash size={16} /> Whisper something to campus…
          </button>
          <div className="noscroll -mx-4 flex gap-2 overflow-x-auto px-4">
            {gistTags.map((t) => (
              <Chip key={t} active={tag === t} onClick={() => setTag(t)}>
                {t}
              </Chip>
            ))}
          </div>
          {gistList
            .filter((g) => tag === "All" || g.tag === tag)
            .map((g) => (
              <GistCard key={g.id} g={g} />
            ))}
        </div>
      )}
    </div>
  );
}
