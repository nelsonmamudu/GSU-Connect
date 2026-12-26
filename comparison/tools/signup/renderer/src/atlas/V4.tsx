import { cn } from "../utils/cn";
import { I } from "../kit";
import { BY_ID, NO, SCREENS } from "../screens";
import { screens as a } from "../screens/n09_create_fun";
import { screens as b } from "../screens/n10_market_events";
import { screens as c } from "../screens/n11_profile_staff";
import { WIRING } from "../wiring";
import { pad } from "./exporter";

const jump = (id: string) => document.getElementById(`s-${id}`)?.scrollIntoView({ behavior: "smooth", block: "center" });

/** Part 1: every open line of the architect’s “What is left” list, and the screens that now close it */
const PART1: [string, string, string, string[]][] = [
  ["D22", "Meme maker", "Later", ["meme-templates", "meme-edit"]],
  ["E13", "Tip a creator", "Later", ["tip-sheet", "tip-sent", "tip-failed"]],
  ["G15", "Live rooms: list, start, host tools, allowed to speak, ended, small bar after ‘Leave quietly’, three-dot menu", "Later", ["live-list", "live-start", "live-host", "live-speak-allowed", "live-ended", "live-minibar", "live-menu"]],
  ["G16", "Wrapped cards 3 to 5, and ‘not ready yet’", "Later", ["wrapped-3", "wrapped-4", "wrapped-5", "wrapped-not-ready"]],
  ["G17", "Sticker packs", "Later", ["sticker-packs", "sticker-pack-detail"]],
  ["H43", "Anonymous chat", "Later", ["anon-chat-start", "anon-chat-thread"]],
  ["K1", "Market results: search, one category, nothing found, loading", "Off at launch", ["market-search", "market-category", "market-nothing", "market-loading"]],
  ["K2", "After ‘Publish’: live, waiting, refused", "Off at launch", ["market-waiting", "market-live", "market-refused"]],
  ["K3", "My items: edit, mark as sold, remove, boost", "Off at launch", ["market-mine", "market-edit", "market-sold-sheet", "market-remove-confirm", "market-boost"]],
  ["K4", "Seller page, report an item, save an item", "Off at launch", ["seller-page", "market-report-item", "market-saved"]],
  ["K5", "Not allowed to sell: under 18, not yet Verified", "Off at launch", ["market-cant-18", "market-cant-unverified"]],
  ["K6", "Ride: type from and to, nobody near, accepted, arrived, pay, rate", "Off at launch", ["rides-where", "rides-nobody", "rides-accepted", "rides-arrived", "rides-pay", "rides-rate"]],
  ["K11", "Pay for a ticket: pay, failed, refund", "Later", ["ticket-pay", "ticket-pay-failed", "ticket-refund"]],
  ["K12", "My tickets: list, used, event cancelled", "Later", ["tickets-mine", "ticket-used", "event-cancelled"]],
  ["K13", "Event owner: guest list, scan at the door, edit, cancel", "Later", ["event-owner", "event-guests", "event-scan", "event-edit", "event-cancel-confirm"]],
  ["L12", "Profile About tab: courses and study details", "", ["profile-about"]],
  ["L15", "Theme preview and profile frames", "", ["theme-preview", "profile-frames"]],
  ["L16", "Plus: pay, paid, failed, manage, cancel", "Later", ["plus-pay", "plus-paid", "plus-failed", "plus-manage", "plus-cancel"]],
  ["M4", "Lock-screen actions: Check in and Snooze", "", ["lockscreen-actions", "lock-snoozed"]],
  ["P12", "Lecturer: mark answers and files as correct", "", ["lect-mark-correct", "lect-file-verify"]],
  ["P18", "Management: attendance trends", "", ["mgmt-attendance"]],
  ["P20", "Management: official channel", "", ["mgmt-channel", "mgmt-channel-sent"]],
  ["P26", "Admin: groups", "", ["admin-groups", "admin-group-open"]],
  ["P30", "Admin: sign-up list tools (search, sort, filter, reminder email, class invite link)", "", ["admin-signups", "admin-signup-filter", "admin-signup-remind"]],
  ["P35", "Admin: comment moderation", "Off at launch", ["admin-comments", "admin-comment-open"]],
];

/** Part 2: screens that existed but nothing opened, and the control that now opens each one */
const PART2: [string, string, string][] = [
  ["join-class-room", "chat-course", "The ⓘ button at the top right of a course chat"],
  ["official-channel", "notices-list", "‘Official channel’ chip on Notices"],
  ["chat-privacy", "chat-info", "‘Chat privacy’ row in chat info"],
  ["class-radar", "campus-today", "‘Class radar’ strip under the Today card"],
  ["call-list", "chats-list", "Phone button beside Edit and Compose"],
  ["office-student", "notices-list", "‘Offices’ chip on Notices"],
  ["attendance-mine", "checkin-student", "Chart icon at the top right of Class check-in"],
  ["profile-moments-tab", "profile-me", "Moments tab (second icon) on the profile"],
  ["profile-roles", "notice-detail", "Tapping the office name above a notice"],
  ["connect-card-reset", "profile-qr", "‘Reset my QR code’ under the Connect Card"],
  ["admin-data-requests", "admin-dashboard", "‘Data requests’ tile"],
  ["admin-keywords", "admin-dashboard", "‘Blocked words’ tile"],
  ["admin-campaigns", "admin-dashboard", "‘Campaigns’ tile"],
  ["admin-schools", "admin-dashboard", "‘School settings’ tile"],
  ["announce-sent", "lect-home", "‘Sent announcements’ row on the lecturer home"],
  ["mgmt-survey", "mgmt-insights", "‘Surveys’ tile on Campus insights"],
];

const CLAIMS: [string, string, string, string][] = [
  ["L12", "The About tab is closed", "It now exists: a real screen, reached from the About tab on every profile.", "profile-about"],
  ["3 · 128 · 139", "Anonymous posts are private", "The card no longer says “Nobody sees who wrote this”. It says “Hidden from students · disappears in 7 days”. The Welcome 2 screen was rewritten the same way: other students never see your name; lecturers and management can’t browse authors; a recorded safety or legal check, approved by two people, can look. Cards, onboarding, explainer and Terms now say one thing.", "onb-2"],
  ["87", "Reduce Motion is respected", "The feed video is a poster with a play button by default. Autoplay is an opt-in setting (Wi-Fi only) and is never used when Reduce Motion is on.", "post-video"],
];

const CHECKS: string[] = [
  "No catch-all taps remain in the wiring table (188 rules removed). Where a screen had a stray-tap rule, every control it covered is now named: by its label, or for icon-only controls by its icon, for example [Phone] or [Ellipsis]. A control that is not named does nothing by design. Result of the tap audit over all screens: 0 controls that do nothing, 0 catch-alls.",
  "Home: a tap on the feed opens the card you tapped and nothing else. Chats: a conversation opens its chat; only the search field opens search. Profile: each tab opens its own tab; a name opens that person. Office home: each card opens its own item.",
  "The ‘12 new’ posts pill scrolls to the top and shows a short message. It no longer opens the screen you are already on.",
  "Profile, notification and Connection pages no longer light up the Home tab; the tab bar highlights nothing on pages that are not one of the five tabs.",
  "Chat info showed Amina Bello with Sani Garba’s face. Fixed.",
  "Search, form and composer screens added in this round show the keyboard, as the older ones do.",
  "Every screen added in this round is built from one small kit (cards, steps, empty states, stories), so radii, spacing, type sizes and colours match the rest of the app.",
  "Wording sweep across all 667 screens for Pulse, Follow, shuttle and daily push caps: Anonymous is used everywhere, people are Connected (topics, departments and offices are Followed), rides always leave GSU, and the 3-a-day limit only ever applies to low-priority nudges, never to chats.",
];

const newIds = new Set([...a, ...b, ...c].map((s) => s.id).concat(["dept-menu"]));

const Chip2 = ({ id }: { id: string }) => {
  const s = BY_ID.get(id);
  if (!s) return null;
  return (
    <button onClick={() => jump(id)} className="rounded-full bg-emerald-50 px-2.5 py-1 text-left text-[12px] font-semibold text-emerald-800 hover:bg-emerald-100" title={s.title}>
      <span className="font-bold">#{pad(NO.get(id) ?? 0)}</span> {s.title.length > 34 ? s.title.slice(0, 33) + "…" : s.title}
    </button>
  );
};

export function V4() {
  const catchAlls = Object.values(WIRING).filter((r) => r.some(([m]) => m === "*")).length;
  return (
    <section id="v4" className="scroll-mt-28">
      <div className="rounded-[32px] bg-gradient-to-br from-[#00875a] via-[#006b47] to-[#02281d] p-8 text-white md:p-12">
        <div className="flex items-center gap-2 text-[13px] font-bold uppercase tracking-wider text-emerald-200"><I.Sparkles size={16} /> Version 4 · the last pass</div>
        <h2 className="mt-2 text-[34px] font-bold leading-tight tracking-[-0.03em] md:text-[46px]">Everything on “What is left” is now drawn.</h2>
        <p className="mt-2 max-w-3xl text-[16px] leading-snug text-white/85">{SCREENS.length} screens, {newIds.size} of them new in this round. All 25 open lines have screens (including the 17 marked Later and Off at launch), all 16 orphan screens have a way in, the one dead button works, {catchAlls} catch-all taps remain, and the three claims that did not hold now do. Then every screen was checked again for mixing and inconsistency.</p>
        <div className="mt-6 grid max-w-3xl grid-cols-2 gap-3 md:grid-cols-4">
          {[[String(newIds.size), "new screens"], ["25 / 25", "open lines closed"], ["16 / 16", "orphans reachable"], ["0", "controls that do nothing"]].map(([v, l]) => <div key={l} className="rounded-[20px] bg-white/10 p-4"><div className="text-[28px] font-bold tracking-[-0.03em]">{v}</div><div className="text-[13px] text-white/75">{l}</div></div>)}
        </div>
        <div className="mt-5 flex flex-wrap gap-3 text-[14px] font-semibold"><a href="#v4-p1" className="rounded-full bg-white px-4 py-2 text-black">Part 1 · lines</a><a href="#v4-p2" className="rounded-full bg-white/15 px-4 py-2">Part 2 · entry points</a><a href="#v4-p4" className="rounded-full bg-white/15 px-4 py-2">Parts 3 to 5</a><a href="#v4-p6" className="rounded-full bg-white/15 px-4 py-2">Consistency pass</a></div>
      </div>

      <div className="mt-6 rounded-[22px] border border-black/5 bg-white p-5 text-[14.5px] leading-snug text-neutral-700">
        <b>One rule for this round.</b> As asked, features marked Later and Off at launch are drawn in full. The tag only says when we build them. Clips stay as drawn; no change was requested.
      </div>

      <h3 id="v4-p1" className="mt-12 scroll-mt-28 text-[26px] font-bold tracking-[-0.03em]">Part 1 · The 25 lines that needed a screen</h3>
      <p className="mt-1 max-w-3xl text-[14.5px] text-neutral-600">Each line, the screens that close it (tap to jump). Screens from this round carry the violet “New” tag and the line they close.</p>
      <div className="mt-4 overflow-hidden rounded-[24px] border border-black/5 bg-white">
        {PART1.map(([id, t, tag, ids], i) => (
          <div key={id} className={cn("grid gap-2 px-5 py-3.5 md:grid-cols-[56px_1fr_auto] md:gap-4", i && "border-t border-black/5")}>
            <div className="text-[12px] font-bold text-neutral-400">{id}</div>
            <div className="text-[14.5px]">{t} {tag && <span className="ml-1 rounded-full bg-neutral-100 px-2 py-0.5 text-[11px] font-semibold uppercase text-neutral-500">{tag}</span>}</div>
            <div className="flex flex-wrap gap-1.5 md:max-w-[560px] md:justify-end">{ids.map((x) => <Chip2 key={x} id={x} />)}</div>
          </div>
        ))}
      </div>

      <h3 id="v4-p2" className="mt-12 scroll-mt-28 text-[26px] font-bold tracking-[-0.03em]">Part 2 · Screens nothing opened, and the way in</h3>
      <p className="mt-1 max-w-3xl text-[14.5px] text-neutral-600">Each of the 16 now has a visible control on a real screen. Left chip = the screen; right chip = where the control is.</p>
      <div className="mt-4 overflow-hidden rounded-[24px] border border-black/5 bg-white">
        {PART2.map(([sid, from, how], i) => (
          <div key={sid} className={cn("grid items-center gap-2 px-5 py-3 md:grid-cols-[1fr_1fr_1.2fr]", i && "border-t border-black/5")}>
            <div><Chip2 id={sid} /></div><div><Chip2 id={from} /></div><div className="text-[13.5px] text-neutral-600">{how}</div>
          </div>
        ))}
      </div>

      <h3 id="v4-p4" className="mt-12 scroll-mt-28 text-[26px] font-bold tracking-[-0.03em]">Parts 3, 4 and 5</h3>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <div className="rounded-[24px] border border-black/5 bg-white p-6"><div className="text-[12px] font-bold uppercase tracking-wider text-emerald-700">Part 3 · the one dead button</div><p className="mt-2 text-[14.5px] leading-snug text-neutral-700">The three-dot button on a department page now opens the department’s own menu: following, mute, share, rules and report. Heads of department and class reps get two extra rows.</p><div className="mt-3 flex gap-2"><Chip2 id="home-dept" /><Chip2 id="dept-menu" /></div></div>
        <div className="rounded-[24px] border border-black/5 bg-white p-6"><div className="text-[12px] font-bold uppercase tracking-wider text-emerald-700">Part 4 · catch-all taps</div><p className="mt-2 text-[14.5px] leading-snug text-neutral-700">There is no “any other tap” rule any more. The 188 screens that had one were rewritten so that each control is named, and anything not named does nothing, which is how code behaves. Where a tap was never meant to do anything it is plain text, not a button.</p></div>
      </div>
      <div className="mt-4 overflow-hidden rounded-[24px] border border-black/5 bg-white">
        {CLAIMS.map(([where, claim, fix, id], i) => (
          <div key={claim} className={cn("grid gap-2 px-5 py-4 md:grid-cols-[110px_220px_1fr_auto] md:gap-4", i && "border-t border-black/5")}>
            <div className="text-[12px] font-bold text-neutral-400">Part 5 · {where}</div><div className="text-[14.5px] font-semibold">{claim}</div><div className="text-[14px] leading-snug text-neutral-600">{fix}</div><div><Chip2 id={id} /></div>
          </div>
        ))}
      </div>

      <h3 id="v4-p6" className="mt-12 scroll-mt-28 text-[26px] font-bold tracking-[-0.03em]">Consistency pass · what was cleaned</h3>
      <p className="mt-1 max-w-3xl text-[14.5px] text-neutral-600">Every screen was opened again after the new ones were added, in light and dark, and compared against the same set of rules.</p>
      <ul className="mt-4 space-y-2">
        {CHECKS.map((t) => <li key={t} className="flex gap-3 rounded-[18px] border border-black/5 bg-white px-5 py-3.5 text-[14.5px] leading-snug text-neutral-700"><I.CircleCheck size={19} className="mt-0.5 shrink-0 text-emerald-600" />{t}</li>)}
      </ul>
    </section>
  );
}
