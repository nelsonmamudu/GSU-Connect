import { cn } from "../utils/cn";
import { Avatar, Badge, Btn, Chip, Group, I, Row, Seg, Toggle, Verified, Field } from "../kit";
import { Logo } from "../blocks";
import { BY_ID, FLOWS, NO, SCREENS } from "../screens";

const swatches: [string, string, string][] = [
  ["Background", "--bg", "Screens, sheets"],
  ["Grouped", "--bg2", "Inset-grouped lists"],
  ["Card", "--card", "Cards, sheets, rows"],
  ["Label", "--label", "Primary text"],
  ["Secondary", "--l2", "Secondary text"],
  ["Fill", "--fill", "Inputs, chips"],
  ["Emerald (brand)", "--acc", "Primary action, active tab"],
  ["Gold seal", "--gold", "Verified offices, premium"],
  ["Pink", "--pink", "Likes, streak warmth"],
  ["Indigo", "--indigo", "Anonymous / anonymous"],
  ["Blue", "--blue", "Links, info, read ticks"],
  ["Orange", "--orange", "Streak flame, warnings"],
  ["Red", "--red", "Destructive, live"],
  ["Teal", "--teal", "Utility accents"],
];

const type: [string, string, string, string][] = [
  ["Large Title", "34 / 41", "Bold", "Tab roots: Chats, Today"],
  ["Title 1", "28 / 34", "Bold", "Hero headings"],
  ["Title 2", "22 / 28", "Bold", "Section heads"],
  ["Headline", "17 / 22", "Semibold", "Names, rows"],
  ["Body", "17 / 22", "Regular", "Post text, chat"],
  ["Callout", "16 / 21", "Regular", "Descriptions"],
  ["Subhead", "15 / 20", "Regular", "Meta, captions"],
  ["Footnote", "13 / 18", "Regular", "Timestamps, helper"],
  ["Caption", "11–12", "Semibold", "Badges, tab labels"],
];

const principles: [string, string][] = [
  ["People first, tools second", "The first screen after login is faces and posts. Utility arrives as cards (Today, gold-ring notices) so students meet it without choosing it."],
  ["Apple-grade clarity", "Large titles, inset-grouped lists, floating glass tab capsule, SF-style type, generous 44 pt targets and calm white space. Nothing decorative that doesn’t explain."],
  ["Thumb zone", "All primary actions live in the bottom 40%: floating tab capsule, sheets from below, reply fields and the Create button within reach."],
  ["Alive, never noisy", "Haptics on like, streak and check-in. Springs of 280 ms. Confetti only for real milestones. Reduce-motion honoured."],
  ["Trust is a feature", "Anonymity is explained in plain words, reports are one tap, and the independence line is always visible."],
  ["Works on 3G", "Skeletons, optimistic UI, offline shell, data saver, tap-to-load photos. A blank screen is a bug."],
];

const tabs: { tab: string; to: string; ids: string[] }[] = [
  { tab: "Home", to: "home-foryou", ids: ["home-foryou", "home-following", "home-campus", "post-detail", "home-hashtag", "home-dept", "home-pending", "comments-sheet", "moments-viewer", "notice-story", "notifs", "profile-me", "settings-home"] },
  { tab: "Explore", to: "explore-home", ids: ["explore-home", "search-focus", "search-results", "pulse-feed", "clips-viewer", "clash-hub", "market-home", "rides-home", "events-home", "explore-people"] },
  { tab: "Create (+)", to: "create-menu", ids: ["create-menu", "create-camera", "clips-create", "create-video", "create-text", "create-poll", "create-voice", "create-gallery", "create-captured", "create-share", "pulse-compose"] },
  { tab: "Chats", to: "chats-list", ids: ["chats-list", "chat-new", "chat-requests", "chat-thread", "chat-group", "chat-course", "chat-call"] },
  { tab: "Campus", to: "campus-today", ids: ["campus-today", "timetable-day", "notices-list", "pq-list", "gpa-calc", "library-home", "library-upload", "checkin-student", "focus-timer", "deals-list", "campus-map"] },
];

const journeys: [string, string[]][] = [
  ["First run → first scroll", ["splash", "onb-1", "onb-2", "onb-3", "auth-welcome", "su-role", "su-id", "su-details", "su-email", "su-password", "su-terms", "su-pending", "su-approved", "setup-courses", "setup-interests", "setup-follow", "setup-done", "home-foryou"]],
  ["Morning loop", ["lockscreen", "campus-today", "timetable-day", "class-detail", "checkin-student", "checkin-success", "chat-course"]],
  ["Post a Moment", ["home-foryou", "create-camera", "perm-camera", "create-captured", "create-posted", "moments-mine"]],
  ["Sponsor a deal", ["deals-list", "sponsor-onboard", "sponsor-submitted", "sponsor-home", "sponsor-create", "sponsor-preview", "sponsor-pay", "sponsor-paid", "admin-partners", "admin-ad-review", "home-sponsored", "deal-detail", "sponsor-redeem"]],
  ["Share a ride out of GSU", ["rides-home", "rides-request", "rides-requested", "rides-inbox", "rides-tracking", "rides-chat", "rides-split", "rides-safety", "rides-rate"]],
  ["Connect in person", ["profile-me", "profile-qr", "profile-qr-back", "qr-scan", "card-scanned", "card-styles", "card-wallet"]],
  ["Lock the app", ["signin", "applock-offer", "settings-applock", "applock-locked", "faceid", "android-fingerprint"]],
  ["Say something anonymously", ["pulse-feed", "pulse-compose", "pulse-explainer", "pulse-detail", "report-reasons", "report-done"]],
  ["Streak & Daily Drop", ["drop-intro", "drop-play", "drop-result", "streak-detail", "streak-milestone", "share-sheet"]],
  ["Lecturer takes attendance", ["lect-home", "checkin-lecturer-start", "checkin-lecturer-code", "checkin-projector", "checkin-roster", "checkin-summary"]],
  ["Buy something safely", ["explore-home", "market-home", "market-listing", "chat-thread", "market-sell"]],
];

export function jump(id: string) {
  document.getElementById(`s-${id}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
}

function Panel({ dark, children, title }: { dark?: boolean; children: React.ReactNode; title: string }) {
  return (
    <div className={cn("gc rounded-[28px] border border-black/10 p-6", dark && "dark")} style={{ background: "var(--bg2)" }}>
      <div className="mb-4 text-[13px] font-semibold uppercase tracking-wider text-l2">{title}</div>
      {children}
    </div>
  );
}

export function Foundations() {
  return (
    <section id="foundations" className="scroll-mt-28">
      <div className="mb-10 overflow-hidden rounded-[36px] bg-gradient-to-br from-[#02402c] via-[#00875a] to-[#17c98a] p-8 text-white md:p-12">
        <div className="flex items-center gap-4"><Logo size={64} /><div className="text-[14px] font-semibold uppercase tracking-[0.2em] text-white/80">Design Atlas · v2.1</div></div>
        <h1 className="mt-6 max-w-3xl text-[44px] font-bold leading-[1.02] tracking-[-0.04em] md:text-[64px]">GSU Connect, redesigned to battle the top social apps.</h1>
        <p className="mt-5 max-w-2xl text-[19px] leading-snug text-white/85">Every screen, state, gesture and flow of the app in an Apple-grade iOS language: {SCREENS.length} screens, {FLOWS.length} flows, light and dark. Click any screen to walk the clickable prototype, or export the lot as PNGs, a PDF book and a written spec.</p>
        <div className="mt-8 flex flex-wrap gap-3 text-[14px] font-semibold">
          {["Clickable prototype", "Light & dark", "Hotspot overlay", "PNG ZIP · PDF · Spec.md", "Every state: loading, empty, error, offline"].map((t) => <span key={t} className="rounded-full bg-white/15 px-4 py-2">{t}</span>)}
        </div>
      </div>

      

      <h2 className="mb-4 mt-14 text-[30px] font-bold tracking-[-0.03em]">Design principles</h2>
      <div className="grid gap-4 md:grid-cols-3">{principles.map(([t, d], i) => <div key={t} className="rounded-[24px] border border-black/5 bg-white p-6 shadow-sm"><div className="text-[13px] font-bold text-[#00875a]">0{i + 1}</div><div className="mt-1 text-[19px] font-semibold tracking-[-0.02em]">{t}</div><p className="mt-2 text-[15px] leading-snug text-neutral-600">{d}</p></div>)}</div>

      <h2 className="mb-4 mt-14 text-[30px] font-bold tracking-[-0.03em]">Colour system</h2>
      <p className="mb-5 max-w-3xl text-[16px] text-neutral-600">Semantic tokens that flip between light and true-black dark. One emerald brand accent on a neutral Apple canvas; gold is reserved for verified offices, indigo for anonymity, so colour always carries meaning.</p>
      <div className="grid gap-5 lg:grid-cols-2">
        {[false, true].map((d) => (
          <Panel key={String(d)} dark={d} title={d ? "Dark" : "Light"}>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{swatches.map(([n, v, u]) => <div key={v}><div className="h-[56px] rounded-[14px] border border-black/10" style={{ background: `var(${v})` }} /><div className="mt-1.5 text-[13px] font-semibold text-label">{n}</div><div className="text-[11px] text-l2">{v.replace("--", "")} · {u}</div></div>)}</div>
            <div className="mt-4 grid grid-cols-5 gap-2">{["bg-ring-moment", "bg-ring-gold", "bg-ring-pulse", "bg-ring-live", "bg-brand"].map((c) => <div key={c} className={cn("h-[34px] rounded-full", c)} />)}</div>
            <div className="mt-1.5 grid grid-cols-5 gap-2 text-center text-[10px] text-l2"><span>Moment ring</span><span>Official ring</span><span>Anonymous ring</span><span>Live ring</span><span>Brand</span></div>
          </Panel>
        ))}
      </div>

      <h2 className="mb-4 mt-14 text-[30px] font-bold tracking-[-0.03em]">Type, shape & spacing</h2>
      <div className="grid gap-5 lg:grid-cols-2">
        <Panel title="Type scale · SF Pro / Inter fallback">
          <div className="gc space-y-2.5">{type.map(([n, s, w, u], i) => <div key={n} className="flex items-baseline justify-between gap-3 border-b border-sep pb-2"><div className="font-semibold text-label" style={{ fontSize: [34, 28, 22, 17, 17, 16, 15, 13, 12][i], fontWeight: w === "Bold" ? 700 : w === "Semibold" ? 600 : 400, letterSpacing: i < 3 ? "-0.03em" : "-0.01em" }}>{n}</div><div className="text-right text-[12px] text-l2">{s} · {w}<br />{u}</div></div>)}</div>
        </Panel>
        <Panel title="Shape, spacing & motion">
          <div className="gc grid grid-cols-2 gap-3 text-[13px]">
            {[["Radius · cards", "22 pt"], ["Radius · sheets", "40 pt, floating 8 pt inset"], ["Radius · buttons", "Full pill, 52 / 44 / 32 pt"], ["Radius · media", "22 pt, avatars 50%"], ["Spacing", "4-pt grid: 4 8 12 16 24 32"], ["Touch target", "44 pt minimum"], ["Tab bar", "66 pt glass capsule, 14 pt inset"], ["Elevation", "Hairline + soft tinted shadow"], ["Springs", "Tap 280 ms · sheet 420 ms · fade 180 ms"], ["Haptics", "Light like · Medium streak · Heavy milestone"], ["Icons", "SF-style 1.9–2.4 pt stroke, filled when active"], ["Reduced motion", "Fades only, no confetti"]].map(([a, b]) => <div key={a} className="rounded-[16px] bg-card p-3"><div className="font-semibold text-label">{a}</div><div className="text-l2">{b}</div></div>)}
          </div>
        </Panel>
      </div>

      <h2 className="mb-4 mt-14 text-[30px] font-bold tracking-[-0.03em]">Component library</h2>
      <div className="grid gap-5 lg:grid-cols-2">
        {[false, true].map((d) => (
          <Panel key={String(d)} dark={d} title={`${d ? "Dark" : "Light"} · specimens`}>
            <div className="space-y-4 text-label">
              <div className="space-y-2"><Btn>Primary button</Btn><div className="flex gap-2"><Btn v="tint" size="md">Tint</Btn><Btn v="gray" size="md">Gray</Btn><Btn v="danger" size="md">Destructive</Btn></div></div>
              <div className="flex flex-wrap gap-2"><Chip on>Selected</Chip><Chip>Chip</Chip><Chip icon={I.Flame}>With icon</Chip><Badge>Verified</Badge><Badge tone="gold">Official</Badge><Badge tone="indigo">Anon</Badge><Badge tone="red">Live</Badge></div>
              <Seg items={["For You", "Connections", "Campus"]} />
              <div className="flex items-center gap-5"><Toggle /><Toggle on={false} /><div className="flex items-center gap-1 text-[15px] font-semibold">Name <Verified /> <Verified gold /></div></div>
              <div className="flex items-end gap-4"><Avatar n={0} size={52} ring="moment" /><Avatar n={3} size={52} ring="gold" office /><Avatar n={2} size={52} ring="live" /><Avatar anon size={52} ring="pulse" /><Avatar n={4} size={52} ring="seen" /></div>
              <Field label="Input · focus" value="GSU/21/CSC/1042" focus />
              <Group className="!mt-0 !px-0"><Row icon={I.Bell} color="#ff3b30" title="Grouped row" sub="With subtitle" right="Value" chev /><Row icon={I.Moon} color="#5856d6" title="Toggle row" right={<Toggle />} /></Group>
            </div>
          </Panel>
        ))}
      </div>

      <h2 className="mb-2 mt-14 text-[30px] font-bold tracking-[-0.03em]">Navigation map</h2>
      <p className="mb-5 max-w-3xl text-[16px] text-neutral-600">Five-tab floating capsule: Home, Explore, Create, Chats, Campus. Profile opens from the avatar, notifications from the bell. Tap any chip to jump to that screen.</p>
      <div className="grid gap-4 md:grid-cols-5">
        {tabs.map((t) => (
          <div key={t.tab} className="rounded-[24px] border border-black/5 bg-white p-4 shadow-sm">
            <div className="mb-3 flex items-center gap-2 text-[16px] font-bold"><span className="h-2.5 w-2.5 rounded-full bg-[#00875a]" />{t.tab}</div>
            <div className="flex flex-col gap-1.5">{t.ids.map((id) => <button key={id} onClick={() => jump(id)} className="rounded-[10px] bg-neutral-100 px-2.5 py-1.5 text-left text-[12px] font-medium text-neutral-700 hover:bg-emerald-50 hover:text-emerald-800">#{String(NO.get(id) ?? 0).padStart(3, "0")} {BY_ID.get(id)?.title ?? id}</button>)}</div>
          </div>
        ))}
      </div>

      <h2 className="mb-2 mt-14 text-[30px] font-bold tracking-[-0.03em]">Key user journeys</h2>
      <p className="mb-5 max-w-3xl text-[16px] text-neutral-600">The seven paths that matter most, as ordered screen sequences. Every step is a real screen below.</p>
      <div className="space-y-4">
        {journeys.map(([name, ids]) => (
          <div key={name} className="rounded-[24px] border border-black/5 bg-white p-5 shadow-sm">
            <div className="mb-3 text-[17px] font-bold tracking-[-0.02em]">{name}</div>
            <div className="flex flex-wrap items-center gap-1.5">{ids.map((id, i) => <span key={id} className="flex items-center gap-1.5"><button onClick={() => jump(id)} className="rounded-full bg-emerald-50 px-3 py-1.5 text-[12px] font-semibold text-emerald-800 hover:bg-emerald-100">{BY_ID.get(id)?.title ?? id}</button>{i < ids.length - 1 && <I.ChevronRight size={14} className="text-neutral-400" />}</span>)}</div>
          </div>
        ))}
      </div>
    </section>
  );
}
