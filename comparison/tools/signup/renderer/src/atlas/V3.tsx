import { useMemo, useState } from "react";
import { cn } from "../utils/cn";
import { I } from "../kit";
import { NO, SCREENS, LEGACY_COUNT } from "../screens";
import { CATALOGUE, SECTIONS } from "../catalogue";
import { pad } from "./exporter";

/** refs for screens built with helpers that don't carry one, and for older screens that were rewired or fixed in v3 */
const EXTRA_REFS: Record<string, string> = {
  "su-under16": "A7", "su-vouch-wait": "A15", "su-vouch-declined": "A15", "su-staff-email": "A14", "su-staff-email-expired": "A14",
  "su-failed": "A17", "pw-expired": "A22", "pw-done": "A22", "acct-expired": "A23",
  "report-reasons": "B13", "su-proof": "A9", "chat-new": "H27", "chat-requests": "H5", "notif-types": "M2", "settings-notifs": "N-notif",
    "streak-milestones": "G11", "clash-hub": "G4", "send-file-loc": "H19", "notices-search": "I8", "focus-states": "I23", "office-student-page": "I27 I28", "checkin-states": "J2", "attendance-export": "J9 J10",
  "profile-moments-tab": "L2", "chat-report": "L8", "verify-request": "L17", "settings-devices": "N1", "data-saver-choices": "N7", "ambassador-codes": "N11", "settings-mistakes": "N20 N21 N22",
  "lib-forms": "O3", "lib-errors": "O9", "lib-layouts": "O11", "login-lookup": "Q3", "outside-safety-icons": "Q5 Q6", "explore-states": "F8", "profile-about": "L12", "admin-schools": "Q8",
  "checkin-lecturer-code": "J-code", "home-hashtag": "B23", "pulse-explainer": "C-promise", "onb-2": "C-promise",
};
const SHARED: Record<string, [string, string[]]> = {
  A27: ["Done in v2.1", ["setup-courses"]], A28: ["Done in v2.1", ["setup-courses"]],
  B12: ["Done in v2.1", ["report-details"]], B17: ["Done in v2.1", ["sponsor-why"]], B20: ["Done in v2.1", ["get-help"]],
  D1: ["Done in v2.1", ["create-menu"]], E7: ["Done in v2.1", ["settings-muted"]],
};

const ANSWERS: { n: number; t: string; d: string; to?: string }[] = [
  { n: 1, t: "Nothing leads nowhere now", d: "The audit that your agent ran found 402 controls that did nothing and 36 screens nobody could reach. Every control now does one of three things: opens a screen, shows a short message (like ‘Link copied’), or changes itself (tabs, chips, switches). In the prototype viewer tap anything. The few left are display-only rows, now drawn as plain text, not buttons.", to: "post-menu" },
  { n: 2, t: "The other end of every feature", d: "Offices (student side: help, complaint, lost and found), appeals, strikes, my reports, verification, class radar, notice submissions, lecturer office hours and answering questions, class-rep approvals and posting, moderator voting, management concerns and surveys. Each has the student screen and the staff screen.", to: "office-student-page" },
  { n: 3, t: "How Clips work", d: "Clips are short vertical videos (15, 30 or 60 s) in a full-screen feed you swipe up through. They differ from Moments (a photo or video that vanishes after 24 hours and sits in the rings on Home) and from posts (stay on your profile and in the feed). To make one: Create › Clip › hold to record (up to 60 s in pieces) › pick a sound, speed and effects › review, trim and choose a cover › add caption, topics and who can watch › post. Others can like, comment, save and ‘Use this sound’ to make their own. Where they appear: the Clips tab (For you and Connected) and your profile’s Clips tab. Offices can post Clips too, marked official.", to: "clips-how" },
  { n: 4, t: "Face ID: what it is for", d: "You sign in once and the app stays signed in. Face ID (fingerprint on Android) is App Lock: it protects the phone you’re signed in on, if someone borrows it. It locks the app after the time you choose and protects anonymous posts and chats. It only appears at sign-in on a phone where App Lock is on and the session has ended. It is offered once after the first sign-in and is always optional.", to: "applock-why" },
  { n: 5, t: "No more asking for your department twice", d: "Department and level come from sign-up. Fill my feed step 1 now confirms them read-only and asks for what is new: your courses and your hostel. Wrong department? A ‘Wrong?’ link opens Correct my details.", to: "setup-courses" },
  { n: 6, t: "Connect, everywhere", d: "Wording is Connect, Connected and Connect back. One tap connects one-way; if they connect back it is mutual and you can chat without a request. Private accounts say Requested. Topics and departments are followed, which is why the hashtag page says Follow.", to: "connect-states" },
  { n: 7, t: "Anonymous posts in For You look different", d: "They are dark indigo cards with a mask label, no face and no name; they appear in For You (never in Connections), at most one in six items. Photo, poll and voice versions exist.", to: "home-foryou-anon" },
  { n: 8, t: "Where sponsors go", d: "A full Partner portal: sign-up, deal builder, preview, payment, review, results and in-store redemption, plus the student side (sponsored card, ‘Why am I seeing this?’, deal page, deal used or ended) and the admin review, billing and rejection reasons.", to: "sponsor-home" },
  { n: 9, t: "Pulse is Anonymous", d: "Replaced everywhere, including screens, notes, flow names and the explainer.", to: "pulse-feed" },
  { n: 10, t: "Library is the Study Library", d: "Files only: course notes, past questions, slides and books uploaded by students and lecturers. Nothing depends on the school’s own library.", to: "library-home" },
  { n: 11, t: "Rides are trips out of GSU", d: "Finding people going the same way (Gombe Town, the motor park, the airport) and splitting the fare. No shuttle, no in-school rides, no errands, no payment in the app.", to: "rides-home" },
  { n: 12, t: "My Connect Card flips", d: "A member card with your photo, name, department and ID. Tap it and it turns over to the QR code. In the prototype viewer the flip really animates. You can also reset the code.", to: "profile-qr" },
  { n: 13, t: "Two more home-screen widgets", d: "Next class and Daily Drop streak, shown with the existing ones in the widget gallery.", to: "widget-gallery" },
  { n: 14, t: "Messages are never limited", d: "The daily limit applies only to nudges (reactions, streaks, Clash). Messages arrive instantly with no cap; per chat you can choose All, Mentions only or Mute.", to: "settings-notifs" },
  { n: 15, t: "Admin console: what was added", d: "Data requests, safety filters, push campaigns, school settings (for FUK Connect), second-person anonymous check, appeals and verification, file review, reject reasons, content studio, support threads, scoped faculty admins, and a computer layout.", to: "admin-data-requests" },
  { n: 16, t: "Your agent’s list", d: "All 318 lines are in the coverage table below. Each shows the screens that close it or says plainly what is left. Suggestions that would make the app feel less world-class were ignored (for example turning shared looks into 30 repeated screens).", to: undefined },
];

const DECISIONS: [string, string, string][] = [
  ["Is a connection one-way or two-way?", "One-way, with ‘Connect back’. When both connect it is mutual and chat needs no request. Two numbers on a profile: Connected with you and You connect with. Private account = request.", "connect-states"],
  ["Invite code form", "One format: 8 characters (letters and digits), shown as two groups, asked once and optional at the invite step. The examples on 23, 103 and 257 are placeholders.", "su-invite-bad"],
  ["Paid and later features", "Hidden at launch behind switches: Market, Rides, calls, anonymous comments, Plus, paid tickets, live rooms, Wrapped and Partner deals. All are drawn so they can be switched on.", "admin-flags"],
  ["Who is an ‘Applicant’", "Someone not yet admitted gets a limited account: public posts and admissions messages only.", "su-applicant"],
  ["Who may create an event or offer a trip", "Trips: any verified student. Events: verified people, class reps, clubs and offices. Everyone else can attend and ask an organiser.", "event-create-2"],
  ["Class radar", "Kept and drawn. It is live in the app today.", "class-radar"],
  ["Matric number form", "GSU/21/CSC/1042 is the shape in the screens. Each school sets its own patterns in School settings, so UG25/QAT/9101 is also accepted.", "su-id-format"],
  ["Handles", "3 to 20 letters, numbers, dot or underscore; changeable once every 30 days; public link gsuconnect.app/u/handle.", "su-handle-taken"],
  ["Exam seat number", "Comes from the exam office’s upload, matched by matric number. Until then the row says ‘Seat not assigned yet’.", "timetable-exams"],
  ["Drawn but not in the plan or app", "Yes: close friends, 24-hour edit, hashtag pages, voice mask, device list, Near you (off by default), campus map, Wallet pass, card styles, 30-day recovery. Later: video calls. No: saving other people’s Moments.", "close-friends"],
];

const IDEAS: [string, string][] = [
  ["Schedule a post", "Later"], ["GIFs", "Later"], ["Who can reply", "Later"], ["Post insights", "Later (creators)"], ["Quote a story", "No"], ["Remix a Clip", "Later"], ["Live video", "No"], ["Status note", "Later"], ["Chat folders", "Later"], ["Lock one chat", "Later"], ["Disappearing messages", "Later"], ["Chat wallpaper", "No"], ["Clear / export chat", "Clear yes · export later"], ["Translate", "Later"], ["Edit photo before sending", "Yes (drawn)"], ["Select several messages", "Yes"], ["Join group by link or QR", "Yes (drawn)"], ["Public groups", "No at launch"], ["Call links", "No"], ["Find friends from contacts", "Later"], ["More than one account", "Later"], ["Use on a computer by QR", "Later"], ["Time-spent reminder", "Later"], ["Choose what my feed shows", "Yes (drawn)"], ["Hide words", "Later"],
];

const jump = (id: string) => document.getElementById(`s-${id}`)?.scrollIntoView({ behavior: "smooth", block: "center" });

export function V3() {
  const [open, setOpen] = useState<string | null>("A");
  const { byRef, newCount } = useMemo(() => {
    const m = new Map<string, string[]>();
    let nc = 0;
    for (const s of SCREENS) {
      if ((NO.get(s.id) ?? 0) > LEGACY_COUNT) nc++;
      const refs = [s.ref, EXTRA_REFS[s.id]].filter(Boolean).join(" ").split(/\s+/).filter(Boolean);
      for (const r of refs) m.set(r, [...(m.get(r) ?? []), s.id]);
    }
    return { byRef: m, newCount: nc };
  }, []);
  const rows = CATALOGUE.map((c) => ({ ...c, ids: byRef.get(c.id) ?? [], shared: SHARED[c.id] }));
  const done = rows.filter((r) => r.ids.length || r.shared).length;

  return (
    <section id="v3" className="scroll-mt-28">
      <div className="rounded-[32px] bg-gradient-to-br from-[#0b1f17] to-[#00613f] p-8 text-white md:p-10">
        <div className="flex items-center gap-2 text-[13px] font-bold uppercase tracking-wider text-emerald-300"><I.Sparkles size={16} /> Version 3 · built from your 16 corrections and your agent’s second-check list</div>
        <h2 className="mt-2 text-[34px] font-bold leading-tight tracking-[-0.03em] md:text-[44px]">{SCREENS.length} screens. {newCount} are new. Every tap goes somewhere.</h2>
        <p className="mt-2 max-w-3xl text-[16px] leading-snug text-white/80">Screens 1 to {LEGACY_COUNT} keep their numbers so your build team’s list still points to the right place. New screens are numbered {LEGACY_COUNT + 1} and up and carry a violet tag with the list lines they close. Open any screen and press <b>H</b> to see its tap targets, or use the arrow keys to walk through the app.</p>
        <div className="mt-5 flex flex-wrap gap-3 text-[14px] font-semibold">
          <a href="#answers" className="rounded-full bg-white px-4 py-2 text-black">Your 16 answers</a>
          <a href="#decisions" className="rounded-full bg-white/15 px-4 py-2">Decisions</a>
          <a href="#coverage" className="rounded-full bg-white/15 px-4 py-2">Coverage of the 318 lines · {done} closed</a>
        </div>
      </div>

      <h3 id="answers" className="mt-12 scroll-mt-28 text-[26px] font-bold tracking-[-0.03em]">Your 16 corrections, answered</h3>
      <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {ANSWERS.map((a) => (
          <button key={a.n} onClick={() => a.to && jump(a.to)} className={cn("rounded-[24px] border border-black/5 bg-white p-6 text-left shadow-sm transition", a.to && "hover:-translate-y-0.5 hover:shadow-md")}>
            <div className="flex items-center gap-2"><span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-700 text-[13px] font-bold text-white">{a.n}</span><div className="text-[17px] font-semibold tracking-[-0.02em]">{a.t}</div></div>
            <p className="mt-2 text-[14px] leading-snug text-neutral-600">{a.d}</p>
            {a.to && <div className="mt-3 text-[12px] font-bold text-emerald-700">Jump to the screen →</div>}
          </button>
        ))}
      </div>

      <h3 id="decisions" className="mt-14 scroll-mt-28 text-[26px] font-bold tracking-[-0.03em]">Decisions made for you</h3>
      <p className="mt-1 max-w-3xl text-[14.5px] text-neutral-600">Your agent asked ten open questions. Where nothing was decided, I chose the option that fits the Terms and the app as it is today. Change any of them and the screens named on the right are the ones to touch.</p>
      <div className="mt-4 overflow-hidden rounded-[24px] border border-black/5 bg-white">
        {DECISIONS.map(([q, a, id], i) => (
          <button key={q} onClick={() => jump(id)} className={cn("grid w-full gap-1 px-6 py-4 text-left hover:bg-emerald-50 md:grid-cols-[260px_1fr_auto] md:gap-6", i && "border-t border-black/5")}>
            <div className="text-[15px] font-semibold">{q}</div><div className="text-[14px] leading-snug text-neutral-600">{a}</div><div className="text-[12px] font-bold text-emerald-700">#{pad(NO.get(id) ?? 0)} →</div>
          </button>
        ))}
      </div>
      <h4 className="mt-8 text-[18px] font-semibold">Extra ideas from the six big apps</h4>
      <div className="mt-3 flex flex-wrap gap-2">{IDEAS.map(([t, v]) => <span key={t} className={cn("rounded-full px-3 py-1.5 text-[13px] font-medium ring-1", v.startsWith("Yes") ? "bg-emerald-50 text-emerald-800 ring-emerald-200" : v.startsWith("No") ? "bg-neutral-100 text-neutral-500 ring-black/5" : "bg-amber-50 text-amber-800 ring-amber-200")}>{t} · {v}</span>)}</div>

      <h3 id="coverage" className="mt-14 scroll-mt-28 text-[26px] font-bold tracking-[-0.03em]">Coverage of the agent’s 318 lines</h3>
      <p className="mt-1 max-w-3xl text-[14.5px] text-neutral-600">Each line shows the screen numbers that close it (tap to jump). Grey ‘next pass’ lines have no dedicated screen yet; they should look like the screen named in the note or be drawn next. Part 2 (loading, empty, error, offline) is closed with shared looks in the State libraries.</p>
      <div className="mt-4 space-y-3">
        {Object.entries(SECTIONS).map(([k, name]) => {
          const list = rows.filter((r) => r.s === k);
          const d = list.filter((r) => r.ids.length || r.shared).length;
          return (
            <div key={k} className="overflow-hidden rounded-[22px] border border-black/5 bg-white">
              <button onClick={() => setOpen(open === k ? null : k)} className="flex w-full items-center gap-3 px-5 py-4 text-left">
                <span className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-emerald-700 text-[14px] font-bold text-white">{k}</span>
                <span className="flex-1 text-[16px] font-semibold">{name}</span>
                <span className="text-[13px] text-neutral-500">{d} / {list.length}</span>
                <div className="hidden h-1.5 w-28 overflow-hidden rounded-full bg-neutral-100 md:block"><div className="h-full bg-emerald-600" style={{ width: `${(d / list.length) * 100}%` }} /></div>
                <I.ChevronDown size={18} className={cn("transition", open === k && "rotate-180")} />
              </button>
              {open === k && (
                <div className="border-t border-black/5">
                  {list.map((r) => (
                    <div key={r.id} className="grid items-start gap-2 border-b border-black/5 px-5 py-2.5 last:border-b-0 md:grid-cols-[56px_1fr_auto]">
                      <div className="text-[12px] font-bold text-neutral-400">{r.id}</div>
                      <div className="text-[14px]">{r.t} {r.f && <span className="ml-1 rounded-full bg-neutral-100 px-2 py-0.5 text-[11px] font-semibold uppercase text-neutral-500">{r.f}</span>}</div>
                      <div className="flex flex-wrap justify-end gap-1.5">
                        {r.ids.length === 0 && !r.shared && <span className="rounded-full bg-neutral-100 px-2.5 py-1 text-[12px] font-semibold text-neutral-500">next pass · same look as nearest screen</span>}
                        {r.shared && <span className="rounded-full bg-sky-50 px-2.5 py-1 text-[12px] font-semibold text-sky-800">{r.shared[0]}</span>}
                        {[...r.ids, ...(r.shared?.[1] ?? [])].map((id) => <button key={id} onClick={() => jump(id)} className="rounded-full bg-emerald-50 px-2.5 py-1 text-[12px] font-bold text-emerald-800 hover:bg-emerald-100">#{pad(NO.get(id) ?? 0)}</button>)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
