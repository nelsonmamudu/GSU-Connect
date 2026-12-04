import { useState } from "react";
import { FileText, Paperclip, Pin, Plus, Search, Send, VolumeX } from "lucide-react";
import { Avatar, BackBar, Chip, useToast } from "./ui";

export type RedesignMsg = {
  id: string;
  from: string; // "me" or author name
  fromTone?: number;
  text?: string;
  time: string;
  react?: string;
  reply?: string;
  file?: { name: string; meta: string };
};

export type RedesignThread = {
  id: string;
  name: string;
  kind: "class" | "dept" | "club" | "dm";
  sub?: string;
  last: string;
  lastBy?: string;
  time: string;
  unread: number;
  pinned?: boolean;
  muted?: boolean;
  online?: boolean;
  tone?: number;
  avatar?: string | null;
  messages: RedesignMsg[];
};

export function RedesignChatList({
  threads,
  onOpen,
  onNew,
}: {
  threads: RedesignThread[];
  onOpen: (id: string) => void;
  onNew: () => void;
}) {
  const [filter, setFilter] = useState<"All" | "Unread" | "Classes" | "DMs">("All");
  const [q, setQ] = useState("");

  const list = threads.filter((t) => {
    if (q.trim() && !t.name.toLowerCase().includes(q.toLowerCase()) && !t.last.toLowerCase().includes(q.toLowerCase())) {
      return false;
    }
    if (filter === "Unread") return t.unread > 0;
    if (filter === "Classes") return t.kind === "class" || t.kind === "dept";
    if (filter === "DMs") return t.kind === "dm";
    return true;
  });

  const unreadCount = threads.filter((t) => t.unread > 0).length;

  return (
    <div className="noscroll h-full overflow-y-auto bg-bg pb-28">
      <div className="sticky top-0 z-20 bg-bg/95 px-4 pt-3 pb-2">
        <div className="flex items-center justify-between">
          <h1 className="font-display text-[28px] font-extrabold tracking-tight text-ink">Chats</h1>
          <button
            type="button"
            onClick={onNew}
            className="press flex h-10 w-10 items-center justify-center rounded-full bg-brand text-on-brand"
            aria-label="New chat"
          >
            <Plus size={20} strokeWidth={2.5} />
          </button>
        </div>

        <div className="mt-2.5 flex h-11 items-center gap-2 rounded-2xl bg-surface px-3.5 ring-1 ring-line">
          <Search size={17} className="text-mute" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search classes, people, messages…"
            className="w-full bg-transparent text-sm text-ink outline-none placeholder:text-mute"
          />
        </div>

        <div className="noscroll -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1">
          <Chip active={filter === "All"} onClick={() => setFilter("All")}>
            All
          </Chip>
          <Chip active={filter === "Unread"} onClick={() => setFilter("Unread")} count={unreadCount}>
            Unread
          </Chip>
          <Chip active={filter === "Classes"} onClick={() => setFilter("Classes")}>
            Classes
          </Chip>
          <Chip active={filter === "DMs"} onClick={() => setFilter("DMs")}>
            DMs
          </Chip>
        </div>
      </div>

      <div className="divide-y divide-line/60 px-2 pt-1">
        {list.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <div className="text-4xl">💬</div>
            <div className="mt-2 font-display text-lg font-bold text-ink">No chats here</div>
            <p className="mt-1 text-sm text-mute">Start a conversation with a classmate or study group.</p>
          </div>
        ) : (
          list.map((t, i) => (
            <button
              type="button"
              key={t.id}
              onClick={() => onOpen(t.id)}
              className="press flex w-full items-center gap-3 rounded-2xl px-2.5 py-3 text-left hover:bg-surface"
            >
              <Avatar name={t.name} src={t.avatar} tone={t.tone ?? i} size="md" online={t.online} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="truncate text-[15px] font-bold text-ink">{t.name}</span>
                  {t.pinned && <Pin size={12} className="shrink-0 text-brand" />}
                  {t.muted && <VolumeX size={12} className="shrink-0 text-mute" />}
                  <span className={`ml-auto shrink-0 text-xs ${t.unread > 0 ? "font-bold text-brand" : "text-mute"}`}>
                    {t.time}
                  </span>
                </div>
                <div className="mt-0.5 flex items-center gap-2">
                  <p className={`min-w-0 flex-1 truncate text-[13.5px] ${t.unread > 0 ? "font-semibold text-ink" : "text-mute"}`}>
                    {t.lastBy ? `${t.lastBy}: ` : ""}
                    {t.last}
                  </p>
                  {t.unread > 0 && (
                    <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-brand px-1.5 text-[11px] font-bold text-on-brand">
                      {t.unread}
                    </span>
                  )}
                </div>
              </div>
            </button>
          ))
        )}
      </div>
    </div>
  );
}

export function RedesignChatThread({
  thread,
  onBack,
  onSend,
}: {
  thread: RedesignThread;
  onBack: () => void;
  onSend: (text: string) => void;
}) {
  const [text, setText] = useState("");
  const toast = useToast();

  const submit = () => {
    const clean = text.trim();
    if (!clean) return;
    onSend(clean);
    setText("");
  };

  return (
    <div className="anim-slide fixed inset-0 z-50 flex flex-col bg-bg">
      <BackBar title={thread.name} sub={thread.sub} onBack={onBack} />

      <div className="noscroll flex-1 space-y-3 overflow-y-auto px-4 py-3">
        {thread.messages.map((m) => {
          const isMe = m.from === "me";
          return (
            <div key={m.id} className={`flex flex-col ${isMe ? "items-end" : "items-start"}`}>
              {!isMe && thread.kind !== "dm" && (
                <span className="mb-1 px-1 text-[11px] font-bold text-mute">{m.from}</span>
              )}
              <div
                className={`relative max-w-[82%] rounded-2xl px-3.5 py-2.5 text-[14.5px] leading-snug ${
                  isMe
                    ? "rounded-br-sm bg-brand text-on-brand"
                    : "rounded-bl-sm bg-surface text-ink ring-1 ring-line"
                }`}
              >
                {m.reply && (
                  <div
                    className={`mb-2 rounded-xl border-l-2 px-2.5 py-1.5 text-xs ${
                      isMe ? "border-white/60 bg-black/15 text-white/90" : "border-brand bg-surface2 text-mute"
                    }`}
                  >
                    {m.reply}
                  </div>
                )}
                {m.file && (
                  <button
                    type="button"
                    onClick={() => toast(`Opening ${m.file?.name}`, "📄")}
                    className={`mb-2 flex w-full items-center gap-2.5 rounded-xl p-2.5 text-left ${
                      isMe ? "bg-black/15" : "bg-surface2"
                    }`}
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-coral text-white">
                      <FileText size={18} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-bold">{m.file.name}</span>
                      <span className={`block text-[11px] ${isMe ? "text-white/75" : "text-mute"}`}>{m.file.meta}</span>
                    </span>
                  </button>
                )}
                {m.text && <p>{m.text}</p>}
                <div className={`mt-1 text-right text-[10px] ${isMe ? "text-white/75" : "text-mute"}`}>{m.time}</div>
                {m.react && (
                  <span className="absolute -right-1 -bottom-2 rounded-full bg-surface px-1.5 py-0.5 text-xs shadow-card ring-1 ring-line">
                    {m.react}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="border-t border-line bg-surface px-3 pt-2 pb-[max(12px,env(safe-area-inset-bottom))]">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => toast("Attach file or photo", "📎")}
            className="press flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface2 text-mute"
            aria-label="Attach"
          >
            <Paperclip size={18} />
          </button>
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                submit();
              }
            }}
            placeholder="Message…"
            className="h-10 flex-1 rounded-full bg-surface2 px-4 text-sm text-ink outline-none placeholder:text-mute"
          />
          <button
            type="button"
            onClick={submit}
            disabled={!text.trim()}
            className="press flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand text-on-brand disabled:opacity-40"
            aria-label="Send"
          >
            <Send size={17} />
          </button>
        </div>
      </div>
    </div>
  );
}
