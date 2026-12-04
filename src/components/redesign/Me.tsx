import { Award, ChevronRight, Flame, LogOut, Moon, Shield, Sun } from "lucide-react";
import { Avatar, RoleTag, SectionTitle } from "./ui";

export type RedesignBadge = {
  id: string;
  emoji: string;
  name: string;
  desc: string;
  got: boolean;
};

export function RedesignMe({
  name,
  sub,
  avatar,
  roleTag,
  streak = 7,
  badges,
  dark,
  onDark,
  isAdmin = false,
  onAdmin,
  onSignOut,
}: {
  name: string;
  sub: string;
  avatar?: string | null;
  roleTag?: string | null;
  streak?: number;
  badges: RedesignBadge[];
  dark: boolean;
  onDark: (v: boolean) => void;
  isAdmin?: boolean;
  onAdmin?: () => void;
  onSignOut: () => void;
}) {
  return (
    <div className="noscroll h-full overflow-y-auto bg-bg pb-28">
      <div className="px-4 pt-6 pb-4">
        <div className="flex items-center gap-4">
          <Avatar name={name} src={avatar} tone={0} size="xl" online />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate font-display text-[24px] font-extrabold tracking-tight text-ink">{name}</h1>
              <RoleTag tag={roleTag} />
            </div>
            <p className="mt-0.5 text-sm text-mute">{sub}</p>
            <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-hi-soft px-3 py-1 text-xs font-bold text-ink">
              <Flame size={14} className="anim-flame text-coral" />
              {streak}-day streak
            </div>
          </div>
        </div>
      </div>

      <SectionTitle>Badges</SectionTitle>
      <div className="grid grid-cols-3 gap-2.5 px-4">
        {badges.map((b) => (
          <div
            key={b.id}
            className={`flex flex-col items-center rounded-2xl p-3 text-center ring-1 ${
              b.got ? "bg-surface ring-line shadow-card" : "bg-surface2/60 opacity-55 ring-transparent"
            }`}
          >
            <span className="text-2xl">{b.emoji}</span>
            <span className="mt-1.5 text-xs font-bold text-ink">{b.name}</span>
          </div>
        ))}
      </div>

      <SectionTitle>Preferences</SectionTitle>
      <div className="space-y-2 px-4">
        <button
          type="button"
          onClick={() => onDark(!dark)}
          className="press flex w-full items-center gap-3 rounded-2xl bg-surface p-3.5 text-left ring-1 ring-line"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-surface2 text-ink">
            {dark ? <Moon size={18} /> : <Sun size={18} />}
          </span>
          <div className="flex-1">
            <div className="text-sm font-bold text-ink">Appearance</div>
            <div className="text-xs text-mute">{dark ? "Dark mode" : "Light mode"}</div>
          </div>
          <span
            className={`flex h-6 w-11 items-center rounded-full p-0.5 transition-colors ${
              dark ? "bg-brand" : "bg-line"
            }`}
          >
            <span
              className={`h-5 w-5 rounded-full bg-white shadow transition-transform ${
                dark ? "translate-x-5" : "translate-x-0"
              }`}
            />
          </span>
        </button>

        {isAdmin && onAdmin && (
          <button
            type="button"
            onClick={onAdmin}
            className="press flex w-full items-center gap-3 rounded-2xl bg-surface p-3.5 text-left ring-1 ring-line"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-soft text-brand">
              <Shield size={18} />
            </span>
            <div className="flex-1">
              <div className="text-sm font-bold text-ink">Admin & Moderation</div>
              <div className="text-xs text-mute">Review verifications & reports</div>
            </div>
            <ChevronRight size={18} className="text-mute" />
          </button>
        )}

        <button
          type="button"
          onClick={onSignOut}
          className="press flex w-full items-center gap-3 rounded-2xl bg-surface p-3.5 text-left ring-1 ring-line"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-coral-soft text-coral">
            <LogOut size={18} />
          </span>
          <div className="flex-1">
            <div className="text-sm font-bold text-coral">Sign out</div>
            <div className="text-xs text-mute">Switch account or exit</div>
          </div>
        </button>
      </div>
    </div>
  );
}
