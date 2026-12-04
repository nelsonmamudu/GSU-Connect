import { BookOpen, Calculator, Calendar, ChevronRight, Clock, Megaphone, Sparkles, Users } from "lucide-react";
import { SectionTitle, useToast } from "./ui";

export type CampusSubView = null | "timetable" | "pyq" | "gpa" | "notices" | "buddies";

export type RedesignClassItem = {
  code: string;
  title: string;
  start: string;
  end: string;
  venue: string;
  lecturer: string;
  tone: "brand" | "sky" | "hi" | "coral";
};

export type RedesignDeadline = {
  id: string;
  title: string;
  course: string;
  due: string;
  hot?: boolean;
};

const toneBar = {
  brand: "bg-brand",
  sky: "bg-sky",
  hi: "bg-hi",
  coral: "bg-coral",
};

export function RedesignCampusHub({
  seg,
  onSeg,
  onSub,
  todayClasses,
  deadlines,
  unreadNotices = 2,
}: {
  seg: "Study" | "Life";
  onSeg: (s: "Study" | "Life") => void;
  onSub: (s: CampusSubView) => void;
  todayClasses: RedesignClassItem[];
  deadlines: RedesignDeadline[];
  unreadNotices?: number;
}) {
  const toast = useToast();

  return (
    <div className="noscroll h-full overflow-y-auto bg-bg pb-28">
      <div className="sticky top-0 z-20 bg-bg/95 px-4 pt-3 pb-3">
        <div className="flex items-center justify-between">
          <h1 className="font-display text-[28px] font-extrabold tracking-tight text-ink">Campus</h1>
          <div className="flex rounded-full bg-surface p-1 ring-1 ring-line">
            {(["Study", "Life"] as const).map((s) => (
              <button
                type="button"
                key={s}
                onClick={() => onSeg(s)}
                className={`press rounded-full px-4 py-1.5 text-xs font-bold transition-colors ${
                  seg === s ? "bg-ink text-bg" : "text-mute"
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      </div>

      {seg === "Study" ? (
        <>
          {/* Quick tools grid */}
          <div className="grid grid-cols-2 gap-3 px-4 pt-1">
            <button
              type="button"
              onClick={() => onSub("timetable")}
              className="press flex flex-col items-start rounded-3xl bg-surface p-4 text-left shadow-card ring-1 ring-line"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-brand-soft text-brand">
                <Calendar size={20} />
              </span>
              <span className="mt-3 font-display text-[17px] font-bold text-ink">Timetable</span>
              <span className="text-xs text-mute">{todayClasses.length} classes today</span>
            </button>

            <button
              type="button"
              onClick={() => onSub("pyq")}
              className="press flex flex-col items-start rounded-3xl bg-surface p-4 text-left shadow-card ring-1 ring-line"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-sky-soft text-sky">
                <BookOpen size={20} />
              </span>
              <span className="mt-3 font-display text-[17px] font-bold text-ink">Library & PQs</span>
              <span className="text-xs text-mute">Past questions & notes</span>
            </button>

            <button
              type="button"
              onClick={() => onSub("gpa")}
              className="press flex flex-col items-start rounded-3xl bg-surface p-4 text-left shadow-card ring-1 ring-line"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-hi-soft text-ink">
                <Calculator size={20} />
              </span>
              <span className="mt-3 font-display text-[17px] font-bold text-ink">GPA Calc</span>
              <span className="text-xs text-mute">Simulate your CGPA</span>
            </button>

            <button
              type="button"
              onClick={() => onSub("notices")}
              className="press relative flex flex-col items-start rounded-3xl bg-surface p-4 text-left shadow-card ring-1 ring-line"
            >
              {unreadNotices > 0 && (
                <span className="absolute top-3.5 right-3.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-coral px-1.5 text-[11px] font-bold text-white">
                  {unreadNotices}
                </span>
              )}
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-coral-soft text-coral">
                <Megaphone size={20} />
              </span>
              <span className="mt-3 font-display text-[17px] font-bold text-ink">Notices</span>
              <span className="text-xs text-mute">Official & dept</span>
            </button>
          </div>

          <SectionTitle action="Full week" onAction={() => onSub("timetable")}>
            Today's classes
          </SectionTitle>
          <div className="space-y-2.5 px-4">
            {todayClasses.length === 0 ? (
              <div className="rounded-2xl bg-surface p-4 text-sm text-mute ring-1 ring-line">
                No classes scheduled today.
              </div>
            ) : (
              todayClasses.map((c) => (
                <div
                  key={c.code + c.start}
                  className="flex items-center gap-3 rounded-2xl bg-surface p-3.5 ring-1 ring-line"
                >
                  <span className={`h-10 w-1.5 shrink-0 rounded-full ${toneBar[c.tone]}`} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-brand">{c.code}</span>
                      <span className="text-xs text-mute">· {c.venue}</span>
                    </div>
                    <div className="truncate font-display text-[15px] font-bold text-ink">{c.title}</div>
                  </div>
                  <div className="text-right text-xs font-semibold text-mute">
                    <div>{c.start}</div>
                    <div>{c.end}</div>
                  </div>
                </div>
              ))
            )}
          </div>

          <SectionTitle>Deadlines</SectionTitle>
          <div className="space-y-2 px-4">
            {deadlines.map((d) => (
              <div
                key={d.id}
                className="flex items-center gap-3 rounded-2xl bg-surface p-3.5 ring-1 ring-line"
              >
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                    d.hot ? "bg-coral-soft text-coral" : "bg-surface2 text-mute"
                  }`}
                >
                  <Clock size={17} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-bold text-ink">{d.title}</div>
                  <div className="text-xs text-mute">
                    {d.course} · Due {d.due}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      ) : (
        <div className="space-y-4 px-4 pt-1">
          <button
            type="button"
            onClick={() => onSub("buddies")}
            className="press flex w-full items-center gap-4 rounded-3xl bg-brand p-5 text-left text-on-brand"
          >
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/15">
              <Users size={24} />
            </span>
            <div className="min-w-0 flex-1">
              <div className="font-display text-lg font-extrabold">Study Buddies</div>
              <div className="text-xs text-white/80">Match with classmates taking the same courses</div>
            </div>
            <ChevronRight size={20} />
          </button>

          <button
            type="button"
            onClick={() => toast("Clubs & societies directory", "🎭")}
            className="press flex w-full items-center gap-4 rounded-3xl bg-surface p-5 text-left ring-1 ring-line"
          >
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-hi-soft text-ink">
              <Sparkles size={24} />
            </span>
            <div className="min-w-0 flex-1">
              <div className="font-display text-lg font-extrabold text-ink">Clubs & Societies</div>
              <div className="text-xs text-mute">Debate, Tech, Press, Red Cross & more</div>
            </div>
            <ChevronRight size={20} className="text-mute" />
          </button>
        </div>
      )}
    </div>
  );
}
