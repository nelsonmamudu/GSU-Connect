import type { ReactNode } from "react";
import type { ScreenDef } from "../types";
import { cn } from "../utils/cn";
import { PEOPLE } from "../data";
import { Alert, Avatar, Back, Badge, Btn, Chip, CircleBtn, Group, Hero, I, NavBar, Page, Photo, Row, Seg, Sheet, Tap, Toggle, Verified, type Icon } from "../kit";
import { Foot } from "./common";
import { Chk, Stat2, formScreen, listScreen, resultScreen } from "./helpers";
import { Qr, SponsorCard } from "../cards";

const Tile = ({ icon: Ic, c, t, s, to, n }: { icon: Icon; c: string; t: string; s?: string; to?: string; n?: string }) => (
  <Tap to={to} className="rounded-[22px] bg-fill p-3.5">
    <div className="flex items-center justify-between"><div className="flex h-9 w-9 items-center justify-center rounded-[11px] text-white" style={{ background: c }}><Ic size={19} /></div>{n && <Badge tone="red">{n}</Badge>}</div>
    <div className="mt-2.5 text-[15px] font-semibold leading-tight">{t}</div>
    {s && <div className="text-[12px] text-l2">{s}</div>}
  </Tap>
);

const adminList = (o: { id: string; title: string; desc: string; notes?: string[]; after?: string; top?: ReactNode; rows: { t: string; s?: string; r?: ReactNode; to?: string; icon?: Icon; c?: string }[]; seg?: string[]; cta?: string; to?: string; state?: string; header?: string }): ScreenDef =>
  listScreen({
    id: o.id,
    flow: "admin",
    after: o.after,
    title: o.title,
    desc: o.desc,
    notes: o.notes,
    state: o.state,
    navTitle: o.title.replace(/^Admin · /, ""),
    tab: "campus",
    top: (
      <>
        {o.seg && <div className="mb-1 px-4"><Seg items={o.seg} /></div>}
        {o.top}
      </>
    ),
    groups: [{ header: o.header, rows: o.rows.map((r) => ({ icon: r.icon, color: r.c, title: r.t, sub: r.s, right: r.r, chev: true, to: r.to })) }],
    cta: o.cta,
    to: o.to,
  });

export const overrides10: ScreenDef[] = [
  {
    id: "admin-dashboard",
    flow: "admin",
    title: "Admin · dashboard",
    desc: "Founder/admin console, phone-friendly (and mirrored on the web console). Four live numbers, then every tool grouped by job: People, Safety, Business, Content and Platform. Faculty, department and school admins see only the tiles for their own area.",
    notes: ["Number tiles → the list behind them.", "Every tile opens its tool; role decides which tiles exist.", "Red badges = needs a human today.", "Web console (desktop) shows the same tiles as a sidebar."],
    render: () => (
      <Page tab="campus">
        <NavBar left={<Back label="" />} title="Admin console" right={<Badge tone="red">Founder</Badge>} />
        <div className="grid grid-cols-4 gap-2 px-4">
          {[["Approvals", "12", "text-orange", "admin-approvals"], ["Reports", "7", "text-red", "admin-moderation"], ["Active", "3.4k", "text-acc", "mgmt-insights"], ["Uptime", "99.98%", "text-blue", "admin-health"]].map(([t, v, c, to]) => (
            <Tap key={t} to={to} className="rounded-[16px] bg-fill px-2.5 py-2"><div className="text-[11px] text-l2">{t}</div><div className={cn("text-[20px] font-bold tracking-[-0.03em]", c)}>{v}</div></Tap>
          ))}
        </div>
        <div className="px-5 pb-1.5 pt-4 text-[13px] font-bold uppercase tracking-wider text-l2">People & safety</div>
        <div className="grid grid-cols-3 gap-2.5 px-4">
          <Tile icon={I.UserCheck} c="#ff9500" t="Approvals" n="12" to="admin-approvals" /><Tile icon={I.Users} c="#007aff" t="Users" to="admin-users" /><Tile icon={I.ShieldAlert} c="#ff3b30" t="Moderation" n="7" to="admin-moderation" />
          <Tile icon={I.Scale} c="#8e8e93" t="Appeals" n="3" to="admin-appeals" /><Tile icon={I.KeyRound} c="#5856d6" t="Roles" to="admin-roles" /><Tile icon={I.VenetianMask} c="#5856d6" t="Anon reveal" to="admin-anon-reveal" />
          <Tile icon={I.ClipboardList} c="#007aff" t="Sign-ups" n="212" to="admin-signups" /><Tile icon={I.MessageSquareWarning} c="#ff2d55" t="Comments" n="18" to="admin-comments" /><Tile icon={I.UsersRound} c="#5856d6" t="Groups" n="3" to="admin-groups" />
        </div>
        <div className="px-5 pb-1.5 pt-4 text-[13px] font-bold uppercase tracking-wider text-l2">Business & content</div>
        <div className="grid grid-cols-3 gap-2.5 px-4">
          <Tile icon={I.Store} c="#f5a300" t="Partners & ads" n="4" to="admin-partners" /><Tile icon={I.LibraryBig} c="#ff9500" t="Study Library" n="9" to="admin-library" /><Tile icon={I.Sparkles} c="#af52de" t="Content studio" to="admin-content" />
        </div>
        <div className="px-5 pb-1.5 pt-4 text-[13px] font-bold uppercase tracking-wider text-l2">Platform</div>
        <div className="grid grid-cols-3 gap-2.5 px-4">
          <Tile icon={I.ToggleRight} c="#5856d6" t="Feature flags" to="admin-flags" /><Tile icon={I.Building2} c="#19a7b8" t="Departments" to="admin-departments" /><Tile icon={I.Ticket} c="#34c759" t="Invite codes" to="admin-invites" />
          <Tile icon={I.LifeBuoy} c="#007aff" t="Support" n="5" to="admin-support" /><Tile icon={I.Siren} c="#ff3b30" t="Broadcast" to="mgmt-broadcast" /><Tile icon={I.ScrollText} c="#8e8e93" t="Audit log" to="admin-audit" /><Tile icon={I.ShieldCheck} c="#34c759" t="Security" to="admin-security" />
          <Tile icon={I.FileDown} c="#19a7b8" t="Data requests" n="2" to="admin-data-requests" /><Tile icon={I.TextCursorInput} c="#ff9500" t="Blocked words" to="admin-keywords" /><Tile icon={I.BellRing} c="#f5a300" t="Campaigns" to="admin-campaigns" /><Tile icon={I.School} c="#0b6b4a" t="School settings" to="admin-schools" />
        </div>
      </Page>
    ),
  },
];

export const s10: ScreenDef[] = [
  adminList({ id: "admin-users", after: "admin-dashboard", title: "Admin · Users", desc: "Search every account by name, matric or phone. Filter by role or status. Tap a person for the full record.", notes: ["Search bar and filters (Role · Status · Department).", "Row → User record."], seg: ["All", "Students", "Staff", "Blocked"], rows: PEOPLE.slice(0, 6).map((p, i) => ({ t: p.name, s: `GSU/21/${p.dept.slice(0, 3).toUpperCase()}/10${i}2 · ${p.lvl}`, r: i === 0 ? <Badge tone="acc">Class rep</Badge> : i === 3 ? <Badge tone="red">Blocked</Badge> : undefined, to: "admin-user-detail" })) }),
  {
    id: "admin-user-detail",
    flow: "admin",
    after: "admin-users",
    title: "Admin · User record",
    desc: "Everything about one person: identity, role, strikes, devices, recent reports. Actions are grouped and every action asks for a reason that goes into the audit log.",
    notes: ["Change role → Roles picker.", "Reset password → email link.", "Suspend → confirm with reason + duration.", "End account → destructive confirm + 2-step."],
    render: () => (
      <Page tab="campus">
        <NavBar left={<Back label="" />} title="User" />
        <div className="flex flex-col items-center"><Avatar n={3} size={76} /><div className="mt-2 text-[22px] font-bold">Sani Garba</div><div className="text-[14px] text-l2">Economics · 300L · GSU/21/ECO/1032</div></div>
        <div className="mt-3 flex gap-2.5 px-4"><Stat2 l="Strikes" v="1" c="text-orange" /><Stat2 l="Reports" v="3" /><Stat2 l="Devices" v="2" /></div>
        <Group><Row title="Role" right="Student" chev to="admin-roles" /><Row title="Status" right={<Badge tone="acc">Active</Badge>} /><Row title="Joined" right="Oct 2023" /></Group>
        <Group><Row icon={I.KeyRound} color="#007aff" title="Send password reset" chev /><Row icon={I.Ban} color="#ff9500" title="Suspend account" chev /><Row icon={I.Trash2} color="#ff3b30" title="End account" danger chev /></Group>
      </Page>
    ),
  },
  {
    id: "admin-roles",
    flow: "admin",
    after: "admin-user-detail",
    title: "Admin · Roles & access",
    desc: "A readable permissions matrix. Smaller admins (faculty, department, school) only ever see their own area. Temporary access can be given for a set time and then ends by itself.",
    notes: ["Tap a role → who has it, edit permissions.", "‘Give access for a time’ → pick person, role and end date.", "Every change is audited."],
    render: () => (
      <Page tab="campus">
        <NavBar left={<Back label="" />} title="Roles & access" />
        <div className="mx-4 overflow-hidden rounded-[22px] bg-card text-[12.5px]">
          <div className="grid grid-cols-[1.4fr_repeat(4,1fr)] bg-fill px-3 py-2 font-bold text-l2"><span>Role</span><span className="text-center">Posts</span><span className="text-center">Users</span><span className="text-center">Reports</span><span className="text-center">Anon</span></div>
          {[["Founder", 1, 1, 1, 2], ["Admin", 1, 1, 1, 0], ["Faculty admin", 1, 1, 0, 0], ["Moderator", 0, 0, 1, 0], ["Class rep", 1, 0, 0, 0], ["Lecturer", 1, 0, 0, 0], ["Office", 1, 0, 0, 0]].map(([r, ...c]) => (
            <div key={r as string} className="grid grid-cols-[1.4fr_repeat(4,1fr)] items-center border-t border-sep px-3 py-2.5"><span className="font-semibold">{r as string}</span>{c.map((v, i) => <span key={i} className="flex justify-center">{v === 0 ? <I.Minus size={14} className="text-l3" /> : v === 2 ? <I.ShieldCheck size={15} className="text-orange" /> : <I.Check size={15} className="text-acc" />}</span>)}</div>
          ))}
        </div>
        <div className="mx-5 mt-2 text-[12px] text-l2"><I.ShieldCheck size={12} className="mr-1 inline text-orange" />Anon = may request an anonymous-author reveal (needs 2 approvers).</div>
        <Group><Row icon={I.Timer} color="#5856d6" title="Give access for a time" chev /><Row icon={I.Users} color="#007aff" title="People with extra access" right="4" chev /></Group>
      </Page>
    ),
  },
  adminList({ id: "admin-partners", after: "admin-flags", title: "Admin · Partners & ads", desc: "Where sponsored deals and new partner businesses are approved. Nothing reaches a student until a human approves it. Includes refunds for rejected deals.", notes: ["Row → Review a deal.", "Partners tab: business verification (CAC, shop photo).", "Billing tab: payments and refunds."], seg: ["Deals", "Partners", "Billing"], rows: [{ t: "Jollof Thursday · 15% off", s: "Mama Put Kitchen · ₦6,000 · 40 min ago", r: <Badge tone="gold">Review</Badge>, to: "admin-ad-review" }, { t: "Weekend Combo ₦1,500", s: "Mama Put Kitchen · scheduled Sat", r: <Badge tone="blue">Approved</Badge>, to: "admin-ad-review" }, { t: "Free binding on projects", s: "Print & Copy Hub · ₦3,000", r: <Badge tone="gold">Review</Badge>, to: "admin-ad-review" }, { t: "Glow Salon · New partner", s: "Business verification · CAC attached", r: <Badge tone="gold">Review</Badge>, to: "admin-ad-review" }] }),
  {
    id: "admin-ad-review",
    flow: "admin",
    after: "admin-partners",
    title: "Admin · Review a deal",
    desc: "Moderator view of a partner’s deal exactly as students will see it, with a checklist and ready-made rejection reasons.",
    notes: ["Approve → goes live at the scheduled time.", "Reject → choose a reason; partner is refunded automatically.", "Ask for changes → message to partner."],
    render: () => (
      <Page>
        <NavBar left={<Back label="" />} title="Review deal" />
        <div className="rounded-[26px] bg-fill py-1"><SponsorCard compact /></div>
        <Group header="Checklist"><Row title="Business is verified" right={<Chk />} /><Row title="Price and dates are clear" right={<Chk />} /><Row title="No misleading claims" right={<Chk on={false} />} /><Row title="Not about alcohol, betting or loans" right={<Chk />} /></Group>
        <Foot><div className="flex gap-2.5"><Btn v="danger">Reject</Btn><Btn to="admin-partners">Approve</Btn></div><Btn v="gray">Ask for changes</Btn></Foot>
      </Page>
    ),
  },
  adminList({ id: "admin-library", after: "admin-ad-review", title: "Admin · Study Library review", desc: "Uploads waiting for review (auto-scanned first). Class reps can clear their own course; admins handle the rest.", notes: ["Open → preview file.", "Approve · Reject (copyright / wrong course / exam leak) · Mark lecturer-checked."], seg: ["Waiting", "Reported", "Removed"], rows: [{ t: "MTH 201 cheat-sheet", s: "Ibrahim M. · 1 MB · auto-scan clean", r: <Badge tone="gold">Review</Badge> }, { t: "BIO 101 textbook.pdf", s: "Chidi O. · 48 MB · possible copyright", r: <Badge tone="red">Flagged</Badge> }, { t: "PHY 102 past questions", s: "Hauwa Y. · 6 MB", r: <Badge tone="gold">Review</Badge> }] }),
  {
    id: "admin-content",
    flow: "admin",
    after: "admin-library",
    title: "Admin · Content studio",
    desc: "Someone has to write Clash, Daily Drop and Spotlight every day and week. This is that desk: a calendar of what’s scheduled, drafts, and a simple composer.",
    notes: ["Tabs: Clash · Daily Drop · Spotlight.", "+ → composer with preview.", "Anything without content for tomorrow is flagged red at 6 PM."],
    render: () => (
      <Page tab="campus">
        <NavBar left={<Back label="" />} title="Content studio" right={<CircleBtn icon={I.Plus} tone="acc" size={32} />} />
        <div className="px-4"><Seg items={["Clash", "Daily Drop", "Spotlight"]} active={1} /></div>
        <Group header="This week">{[["Mon", "Gombe Trivia #40", true], ["Tue", "Gombe Trivia #41", true], ["Wed", "Gombe Trivia #42", true], ["Thu", "Draft: Campus slang quiz", false], ["Fri", "Nothing scheduled", false]].map(([d, t, ok]) => <Row key={d as string} title={t as string} right={<span className={cn("text-[13px] font-semibold", ok ? "text-acc" : "text-red")}>{d as string}</span>} chev />)}</Group>
      </Page>
    ),
  },
  {
    id: "admin-anon-reveal",
    flow: "admin",
    after: "admin-content",
    title: "Admin · Anonymous author request",
    desc: "The honest version of the anonymity promise: nobody can browse who wrote anonymous posts. A reveal can be requested only for safety or legal reasons, needs a written reason, a second approver, is time-limited and is permanently recorded. The Terms and the ‘How anonymity works’ screen say exactly this.",
    notes: ["Request → reason is mandatory (threat, self-harm, legal order).", "Second approver gets a push; reveal only after both approve.", "The reveal is logged in the Audit log with both names.", "Students are told this rule in the Anonymous explainer."],
    render: () => (
      <Page>
        <NavBar left={<Back label="" />} title="Reveal request" />
        <div className="mx-4 rounded-[22px] bg-indigo/12 p-4 text-[14px] leading-snug"><I.VenetianMask size={20} className="mb-1 text-indigo" />“I’ll make Prof. X regret…” · Anonymous post · Law · 2h ago</div>
        <Group header="Reason (required)"><Row title="Threat to someone’s safety" right={<Chk />} /><Row title="Self-harm risk" right={<Chk on={false} />} /><Row title="Legal order" right={<Chk on={false} />} /></Group>
        <Group header="Approval"><Row avatar={<Avatar n={0} size={32} />} title="You · Founder" right={<Badge tone="acc">Requested</Badge>} /><Row avatar={<Avatar n={3} size={32} />} title="Second approver" right={<Badge tone="gold">Waiting</Badge>} /></Group>
        <Foot><Btn>Send for second approval</Btn></Foot>
      </Page>
    ),
  },
  adminList({ id: "admin-appeals", after: "admin-anon-reveal", title: "Admin · Appeals", desc: "Students who disagree with a removal, strike or rejection. A different moderator than the original decides.", notes: ["Row → original post + the student’s message.", "Uphold · Overturn · Ask for more info."], rows: [{ t: "Post removed · harassment", s: "Sani G. · ‘It was a joke between friends’", r: <Badge tone="gold">New</Badge> }, { t: "Strike 1", s: "Blessing E. · ‘Wrong account’", r: <Badge tone="gold">New</Badge> }, { t: "Sign-up rejected", s: "Applicant · ‘My ID was blurry’", r: <Badge tone="blue">Info sent</Badge> }] }),
  adminList({ id: "admin-departments", after: "admin-appeals", title: "Admin · Departments & courses", desc: "The single catalogue that feeds sign-up, ‘Fill my feed’, timetables and Study Library. Add, edit or retire a department or course.", notes: ["Faculty → departments → levels → courses.", "Retire hides it from new sign-ups but keeps history."], rows: [{ t: "Faculty of Science", s: "9 departments", r: "142 courses" }, { t: "Faculty of Law", s: "1 department", r: "38 courses" }, { t: "Faculty of Management", s: "5 departments", r: "96 courses" }], cta: "Add department" }),
  adminList({ id: "admin-invites", after: "admin-departments", title: "Admin · Invite codes", desc: "Class reps and ambassadors make codes; admins see who made what, how many are left and who joined. Stop a code instantly.", notes: ["Code → who joined.", "Stop code → confirm."], rows: [{ t: "CSC200-8H3KQ2PA", s: "Amina B. · 41 of 60 used", r: <Badge>Active</Badge> }, { t: "LAW100-X7M4TD9Z", s: "Zainab A. · 60 of 60 used", r: <Badge tone="gray">Used up</Badge> }, { t: "NUR400-2PQW8LJC", s: "Hauwa Y. · stopped", r: <Badge tone="red">Stopped</Badge> }] }),
  adminList({ id: "admin-support", after: "admin-invites", title: "Admin · Support inbox", desc: "Questions and bug reports from Help & feedback. Tagged by topic, assignable, with canned replies.", notes: ["Assign → teammate.", "Reply → canned answers.", "Bug → attaches device and version."], seg: ["Open", "Mine", "Closed"], rows: [{ t: "I can’t check in to class", s: "Blessing E. · iOS 18 · 12m", r: <Badge tone="red">Urgent</Badge> }, { t: "Wrong department on my profile", s: "Chidi O. · 1h" }, { t: "Bug: voice note stuck at 0:00", s: "Amina B. · Android 14 · 3h" }] }),
  {
    id: "admin-health",
    flow: "admin",
    after: "admin-support",
    title: "Admin · App health",
    desc: "Crashes, slow screens and which app versions are in use. Includes the switches for maintenance mode and force-update.",
    notes: ["Crash row → stack summary.", "Force update below version → Update required screen.", "Maintenance mode → Maintenance screen for everyone."],
    render: () => (
      <Page tab="campus">
        <NavBar left={<Back label="" />} title="App health" />
        <div className="flex gap-2.5 px-4"><Stat2 l="Crash-free" v="99.7%" c="text-acc" /><Stat2 l="p95 load" v="1.4 s" /></div>
        <Group header="Versions in use"><Row title="2.4.0 · iOS" right="61%" /><Row title="2.4.0 · Android" right="34%" /><Row title="2.3.x" right="5%" /></Group>
        <Group header="Switches"><Row title="Maintenance mode" right={<Toggle on={false} />} /><Row title="Force update below 2.3.0" right={<Toggle />} /></Group>
        <Group header="Top crash"><Row title="Voice note recorder" sub="Android 12 · 41 users" chev /></Group>
      </Page>
    ),
  },
  listScreen({ id: "admin-security", flow: "admin", after: "admin-health", title: "Admin · Two-step sign-in", desc: "Admins and management must use a second step. Shows the device they trust, active sessions and a way to sign out everywhere.", notes: ["Authenticator app or SMS code.", "Sessions → end one or all."], navTitle: "Two-step sign-in", tab: "campus", groups: [{ rows: [{ icon: I.ShieldCheck, color: "#34c759", title: "Two-step sign-in", right: <Toggle /> }, { icon: I.Smartphone, color: "#007aff", title: "Authenticator app", right: "Set up", chev: true }] }, { header: "Active sessions", rows: [{ title: "iPhone 15 · Gombe", sub: "This device", right: <Badge>Now</Badge> }, { title: "Chrome · Windows", sub: "2h ago", chev: true }] }] }),

  /* ---------- role tools ---------- */
  {
    id: "role-tools",
    flow: "staff",
    after: "lect-home",
    title: "My role tools (hub)",
    desc: "Where every staff role finds its tools. It appears in Profile and Settings only for people whose role needs it, so no one else sees a dead door. Fixes: the lecturer, office, management, moderator and admin screens now all have a way in.",
    notes: ["Profile → ‘Role tools’ row opens this.", "Class rep → Class rep home. Lecturer → Lecturer home. Office → Post a notice. Management → Campus insights. Moderator → Moderation. Admin → Admin console.", "A person with two roles sees both cards."],
    render: () => (
      <Page tab="campus">
        <NavBar left={<Back label="" />} title="Role tools" />
        <div className="space-y-3 px-4">
          {[[I.GraduationCap, "#007aff", "Class rep", "Approve classmates · post to class · attendance", "classrep-home"], [I.Presentation, "#f5a300", "Lecturer", "My classes · check-in · announcements · questions", "lect-home"], [I.Landmark, "#00875a", "Office", "Notices · requests · lost & found", "office-home"], [I.ChartLine, "#19a7b8", "Management", "Campus insights · emergency broadcast", "mgmt-insights"], [I.ShieldAlert, "#ff3b30", "Moderator", "Reports waiting for your vote", "mod-home"], [I.Settings2, "#5856d6", "Admin", "Full console", "admin-dashboard"]].map(([Ic, c, t, s, to]) => { const C = Ic as typeof I.Home; return <Tap key={t as string} to={to as string} className="flex items-center gap-3 rounded-[22px] bg-fill p-3.5"><div className="flex h-12 w-12 items-center justify-center rounded-[15px] text-white" style={{ background: c as string }}><C size={24} /></div><div className="flex-1"><div className="text-[17px] font-semibold">{t as string}</div><div className="text-[13px] leading-snug text-l2">{s as string}</div></div><I.ChevronRight size={18} className="text-l3" /></Tap>; })}
        </div>
      </Page>
    ),
  },
  {
    id: "classrep-home",
    flow: "staff",
    after: "role-tools",
    title: "Class rep home",
    desc: "One place for a class rep’s jobs: check classmates’ sign-ups, post to the class and see who read it, class attendance, invite codes and look after the class group.",
    notes: ["Approvals → pending classmates (approve/decline).", "Post to class → Post a notice (class only).", "Attendance → class attendance.", "Invite codes → make/stop codes.", "Group moderation → remove a message or pause someone for a time."],
    render: () => (
      <Page tab="campus">
        <NavBar left={<Back label="" />} title="CSC 200L · Class rep" />
        <div className="flex gap-2.5 px-4"><Stat2 l="Waiting" v="6" c="text-orange" /><Stat2 l="Class size" v="84" /></div>
        <Group><Row icon={I.UserCheck} color="#ff9500" title="Classmates waiting" right={<Badge tone="red">6</Badge>} chev to="admin-approvals" /><Row icon={I.Megaphone} color="#f5a300" title="Post to class" sub="See who read it" chev to="notice-create" /><Row icon={I.ClipboardList} color="#ff2d55" title="Class attendance" chev to="checkin-summary" /><Row icon={I.Ticket} color="#34c759" title="Invite codes" chev to="admin-invites" /><Row icon={I.ShieldAlert} color="#5856d6" title="Look after the class group" chev to="group-info" /></Group>
      </Page>
    ),
  },
  adminList({ id: "mod-home", after: "classrep-home", title: "Moderator home", desc: "Reports waiting for a vote. Moderators see the reported item but never anything about the author beyond what the decision needs. Two matching votes decide.", notes: ["Row → report with Remove / Dismiss / Remove + strike.", "What you can’t see: names behind anonymous posts."], rows: [{ t: "Harassment · Comment", s: "3 reports · 12m", r: <Badge tone="red">Vote</Badge> }, { t: "Nudity · Photo post", s: "2 reports · 40m", r: <Badge tone="red">Vote</Badge> }, { t: "Spam · Marketplace-style post", s: "6 reports · 1h", r: <Badge tone="gold">1 of 2</Badge> }], state: "Staff" }),
  adminList({ id: "lect-questions", after: "mod-home", title: "Lecturer · Student questions", desc: "The lecturer’s side of ‘Ask a question’ on a lecturer profile. Answer privately or turn an answer into an announcement for the whole class.", notes: ["Question → answer.", "Make public → posts as an announcement (anonymised)."], rows: [{ t: "Will Assignment 2 cover pointers?", s: "Ibrahim M. · CSC 201 · 20m", r: <Badge tone="gold">New</Badge> }, { t: "Can I book office hours Thursday?", s: "Zainab A. · 1h", r: <Badge tone="blue">Booking</Badge> }] }),
  {
    id: "lect-ask",
    flow: "staff",
    after: "lect-questions",
    title: "Ask a lecturer (student side)",
    desc: "A student asks a question from the lecturer’s profile or from class detail. Rate-limited to 3 open questions per student.",
    notes: ["Send → toast ‘Sent’; answer arrives as a notification.", "Book office hours → time slots."],
    render: () => (
      <Page overlay={<Sheet h={520} close title="Ask Dr. Abdullahi"><div className="px-5"><div className="min-h-[110px] rounded-[18px] bg-fill p-3.5 text-[16px]">Will Assignment 2 cover pointers? <span className="inline-block h-[18px] w-[2px] translate-y-[3px] bg-acc" /></div><div className="mt-3 flex items-center gap-2 text-[13px] text-l2"><I.Info size={14} /> Dr. Abdullahi usually replies within a day.</div><div className="mt-4 space-y-2.5"><Btn to="profile-lecturer">Send question</Btn><Btn v="gray" icon={I.CalendarClock}>Book office hours instead</Btn></div></div></Sheet>}>
        <NavBar left={<Back label="" />} title="Dr. Abdullahi" />
      </Page>
    ),
  },
  adminList({ id: "office-home", after: "lect-ask", title: "Office home", desc: "The Registry/Bursary/ICT desk: its channel, requests and complaints from students, lost & found and opening-hours notices.", notes: ["Requests → answer or close.", "New notice → who gets it."], seg: ["Requests", "Lost & found", "Notices"], rows: [{ t: "Transcript request", s: "Hauwa Y. · 2h", r: <Badge tone="gold">Open</Badge> }, { t: "Wrong result displayed", s: "Chidi O. · 5h", r: <Badge tone="gold">Open</Badge> }, { t: "Found: black wallet", s: "Faculty of Science · 1d", r: <Badge>Listed</Badge> }], cta: "New notice", to: "notice-create", state: "Staff" }),

  /* ---------- signup & safety gaps called out in the agent review ---------- */
  formScreen({ id: "su-email-code", flow: "auth", after: "su-email", title: "Email code", desc: "Six boxes, resend timer, wrong and expired states. The earlier note said ‘not shown’; it is now drawn.", notes: ["Auto-advance between boxes; paste fills all six.", "Resend after 30 s.", "Wrong → shake + message. Expired → ‘Send a new code’."], navTitle: "Verify email", head: "Enter the 6-digit code", sub: "We sent it to i•••••@gmail.com", extra: <div className="mt-6 flex justify-center gap-2.5 px-5">{["4", "8", "2", "", "", ""].map((d, i) => <div key={i} className={cn("flex h-[58px] w-[46px] items-center justify-center rounded-[14px] text-[26px] font-semibold", i === 3 ? "bg-card ring-2 ring-acc" : "bg-fill")}>{d}</div>)}</div>, cta: "Verify", to: "su-password" }),
  formScreen({ id: "su-proof", flow: "auth", after: "su-terms", title: "Proof you’re at GSU", desc: "Pick one: ID card photo, admission letter or a vouch from a verified colleague. Optional at sign-up (you can add it later) but it speeds up approval.", notes: ["ID card / Letter → camera or photo picker, retake, remove.", "Vouch → pick a person; they get a request to Confirm or Decline.", "Continue without proof → review takes longer."], navTitle: "Proof", head: "Show you’re one of us", sub: "Pick one. It’s only seen by reviewers and deleted after approval.", extra: <Group>{[[I.IdCard, "#007aff", "Student ID card photo"], [I.FileText, "#ff9500", "Admission letter"], [I.UserCheck, "#34c759", "A classmate vouches for me"]].map(([Ic, c, t], i) => <Row key={i} icon={Ic as Icon} color={c as string} title={t as string} chev to={i === 2 ? "vouch-request" : undefined} />)}</Group>, cta: "Continue", to: "su-invite", secondary: { t: "Continue without proof", to: "su-invite" } }),
  {
    id: "vouch-request",
    flow: "notifs",
    after: "notifs",
    title: "Vouch request (received)",
    desc: "The other end of ‘a classmate vouches for me’. The person asked sees who is asking, their details, and decides.",
    notes: ["Confirm → the applicant moves up the review queue.", "Decline → neutral message to the applicant.", "Report → if the person is a stranger."],
    render: () => (
      <Page overlay={<Sheet h={470} close><div className="flex flex-col items-center px-6 pt-1"><Avatar n={2} size={72} /><div className="mt-2 text-[22px] font-bold">Hauwa Yusuf</div><div className="text-[14px] text-l2">Nursing Science · 400L · applying to join</div><div className="mt-3 rounded-[16px] bg-fill p-3 text-center text-[14px] leading-snug">Do you know Hauwa as a GSU student? Vouching helps us approve her faster.</div><div className="mt-4 w-full space-y-2.5"><Btn to="notifs">Yes, vouch for her</Btn><Btn v="gray" to="notifs">I don’t know her</Btn></div></div></Sheet>}>
        <div className="absolute inset-0 bg-black" />
      </Page>
    ),
  },
  listScreen({ id: "settings-muted", flow: "settings", after: "settings-blocked", title: "Muted accounts", desc: "People can be muted from posts, Moments and profiles, but there was no list to undo it. Now there is.", notes: ["Unmute → toast.", "Empty → ‘Nobody muted’."], navTitle: "Muted", groups: [{ rows: [{ avatar: <Avatar n={3} size={38} />, title: "Sani Garba", sub: "Posts and Moments muted", right: <span className="text-[15px] text-acc">Unmute</span> }, { avatar: <Avatar n={4} size={38} />, title: "Zainab Aliyu", sub: "Moments muted", right: <span className="text-[15px] text-acc">Unmute</span> }] }] }),
  {
    id: "settings-download-data",
    flow: "settings",
    after: "settings-muted",
    title: "Download my data",
    state: "Request",
    desc: "A copy of your posts, chats you are in, profile and settings as a ZIP. Prepared in the background; a notification says when it’s ready.",
    notes: ["Request → ‘We’re preparing it’ (up to 24 h).", "Ready → Download link valid 7 days, asks for Face ID/password."],
    render: () => (
      <Page>
        <div className="mt-14"><Hero icon={I.FileArchive} tone="blue" title="Get a copy of your data" sub="Posts, profile, settings and your own messages in a ZIP file." /></div>
        <Group><Row title="Format" right="ZIP · JSON + media" /><Row title="Ready in" right="Up to 24 hours" /></Group>
        <Foot><Btn to="settings-account">Request my data</Btn></Foot>
      </Page>
    ),
  },
  {
    id: "terms-page",
    flow: "settings",
    after: "settings-about",
    title: "Terms, Privacy & Guidelines",
    desc: "The reading page opened from sign-up, Safety, About and Account paused. A table of contents sheet, readable type and a ‘Last updated’ date. The Terms state the anonymous-author rule exactly as the Admin reveal screen implements it.",
    notes: ["Contents → jumps to a section.", "Share → link to web version.", "New Terms → shown once as a ‘Please accept’ screen."],
    render: () => (
      <Page>
        <NavBar left={<Back label="" />} title="Terms of Service" right={<I.List size={20} className="text-acc" />} />
        <div className="px-6"><div className="text-[13px] text-l2">Last updated 1 December 2026</div><div className="mt-3 text-[24px] font-bold tracking-[-0.02em]">1. Anonymous posts</div><div className="mt-2 text-[16px] leading-[1.45] text-l2">Other students never see who wrote an anonymous post. GSU Connect staff cannot browse authors either. In a threat to safety or a legal order, two senior team members may approve a reveal, and every reveal is recorded.</div><div className="mt-5 text-[24px] font-bold tracking-[-0.02em]">2. Your account</div><div className="mt-2 text-[16px] leading-[1.45] text-l2">You must be 16 or older. Under-18 accounts are private by default…</div></div>
      </Page>
    ),
  },
  {
    id: "photo-fullscreen",
    flow: "post",
    after: "post-detail",
    title: "Photo full screen",
    dark: true,
    desc: "Pinch to zoom, swipe left/right through a multi-photo post, swipe down to close, tap for Save. Counter shows 2/3.",
    notes: ["Double-tap → zoom. Swipe down → close.", "Save → Photos (needs permission).", "Share → Share sheet."],
    render: () => (
      <Page dark full>
        <div className="absolute inset-0 bg-black" />
        <Photo n={7} className="absolute inset-x-0 top-[120px] h-[560px]" />
        <div className="absolute inset-x-0 top-[62px] flex items-center justify-between px-4"><CircleBtn icon={I.X} back tone="glass" /><span className="rounded-full bg-black/45 px-3 py-1 text-[13px] font-semibold text-white">2 / 3</span><CircleBtn icon={I.Download} tone="glass" /></div>
        <div className="absolute inset-x-0 bottom-[44px] flex justify-center gap-1.5">{[0, 1, 2].map((i) => <div key={i} className={cn("h-[6px] rounded-full", i === 1 ? "w-[18px] bg-white" : "w-[6px] bg-white/40")} />)}</div>
      </Page>
    ),
  },
  formScreen({ id: "report-details", flow: "post", after: "report-reasons", title: "Report · add details", desc: "After choosing a reason, add optional context and send. Self-harm reasons skip this and go straight to ‘Get help now’.", notes: ["Send → Report done.", "Self-harm → Get help now."], navTitle: "Report", head: "Anything else we should know?", sub: "Optional. Reports are confidential.", fields: [{ label: "Details", placeholder: "Tell us what happened", focus: true }], cta: "Send report", to: "report-done" }),
  {
    id: "get-help",
    flow: "settings",
    after: "settings-safety",
    title: "Get help now",
    desc: "Appears immediately when someone reports self-harm, searches for it, or taps ‘Support & counselling’. Warm tone, one-tap calls, no jargon.",
    notes: ["Call → opens phone dialler with the counselling line.", "Chat with a counsellor → opens the counselling office chat.", "Emergency → campus security."],
    render: () => (
      <Page>
        <NavBar left={<Back label="" />} title="Get help now" />
        <div className="mt-4"><Hero icon={I.HeartHandshake} tone="red" title="You’re not alone" sub="Talk to someone right now. It’s free and private." /></div>
        <Group><Row icon={I.Phone} color="#34c759" title="Call the counselling line" sub="Mon–Fri · 8 AM – 6 PM" chev /><Row icon={I.MessageCircle} color="#007aff" title="Chat with a counsellor" chev to="chat-new" /><Row icon={I.Siren} color="#ff3b30" title="Campus security (emergency)" chev /></Group>
      </Page>
    ),
  },
  {
    id: "event-going",
    flow: "market",
    after: "event-detail",
    title: "Event · I’m going",
    state: "Joined",
    desc: "Free events don’t need a ticket. ‘I’m going’ adds it to your calendar, shows friends going and opens the event group chat.",
    notes: ["Going / Interested / Can’t go.", "Group chat → Event group chat.", "Add to calendar → system sheet."],
    render: () => (
      <Page>
        <Photo n={10} className="h-[240px]"><div className="absolute inset-x-0 top-[54px] flex px-4"><CircleBtn icon={I.ChevronLeft} back tone="glass" /></div></Photo>
        <div className="-mt-6 rounded-t-[30px] bg-bg px-5 pt-5"><div className="text-[26px] font-bold tracking-[-0.03em]">CS Week Hackathon</div><div className="text-[14px] text-l2">Sat 10 Jan · 10:00 AM · LT2</div><div className="mt-4 flex items-center gap-3"><div className="flex -space-x-2">{[0, 2, 3].map((n) => <Avatar key={n} n={n} size={30} className="rounded-full ring-2 ring-bg" />)}</div><div className="text-[14px] text-l2">Amina, Sani and 41 going</div></div><div className="mt-4"><Seg items={["Going", "Interested", "Can’t go"]} /></div><Group className="!px-0"><Row icon={I.MessagesSquare} color="#34c759" title="Open event chat" chev to="chat-group" /><Row icon={I.CalendarPlus} color="#007aff" title="Add to calendar" chev /></Group></div>
      </Page>
    ),
  },
  {
    id: "notif-types",
    flow: "notifs",
    after: "notifs",
    title: "Notifications · other row types",
    desc: "Rows the first version never drew: connection request, group invitation, vouch request, class moved, event reminder, deadline, Daily Drop, report result, post removed, account approved.",
    notes: ["Connection request → Accept / Decline inline.", "Class moved → Class detail.", "Post removed → explanation + Appeal.", "Swipe left → dismiss. ‘Mark all read’ top-right."],
    render: () => (
      <Page tab="home">
        <NavBar left={<Back label="" />} title="Activity" right={<span className="text-[15px] text-acc">Mark all read</span>} />
        <div className="px-4">{[[I.UserPlus, "#00875a", "Zainab wants to connect with you", "Accept · Decline", "2m"], [I.CalendarClock, "#ff9500", "CSC 301 moved to LT5 · 10:00", "Class moved", "20m"], [I.UsersRound, "#007aff", "Amina invited you to ‘Hostel A Crew’", "Join · Ignore", "1h"], [I.Brain, "#5856d6", "Daily Drop is live", "Play now", "2h"], [I.ShieldAlert, "#ff3b30", "Your post was removed", "Why? · Appeal", "3h"], [I.BadgeCheck, "#34c759", "Your account is approved", "Welcome to GSU Connect", "1d"]].map(([Ic, c, t, s, tm], i) => { const C = Ic as typeof I.Home; return <div key={i} className="flex items-center gap-3 border-b border-sep py-3"><div className="flex h-11 w-11 items-center justify-center rounded-full text-white" style={{ background: c as string }}><C size={21} /></div><div className="min-w-0 flex-1"><div className="text-[15px] font-semibold leading-snug">{t as string}</div><div className="text-[13px] text-acc">{s as string}</div></div><span className="text-[12px] text-l2">{tm as string}</span></div>; })}</div>
      </Page>
    ),
  },

  /* ---------- Android ---------- */
  {
    id: "android-fingerprint",
    flow: "android",
    platform: "android",
    title: "Android · Fingerprint unlock",
    desc: "On Android the same App Lock uses the system BiometricPrompt (fingerprint or face), shown as a bottom sheet. Wording changes from ‘Face ID’ to ‘Fingerprint’.",
    notes: ["Success → back to where you were.", "Use PIN → device PIN.", "Back gesture on the lock screen exits the app."],
    render: () => (
      <Page overlay={<div className="absolute inset-0 z-[45] flex items-end bg-black/50"><div className="w-full rounded-t-[28px] bg-card px-6 pb-12 pt-6 text-center"><div className="text-[20px] font-semibold">Unlock GSU Connect</div><div className="mt-1 text-[14px] text-l2">Confirm your fingerprint to continue</div><div className="mx-auto mt-6 flex h-[72px] w-[72px] items-center justify-center rounded-full bg-accsoft"><I.Fingerprint size={42} className="text-acc" /></div><div className="mt-6 flex justify-between text-[15px] font-semibold text-acc"><Tap to="signin">Use PIN</Tap><Tap to="android-permission">Cancel</Tap></div></div></div>}>
        <div className="bg-brand-glow absolute inset-0" />
      </Page>
    ),
  },
  {
    id: "android-permission",
    flow: "android",
    platform: "android",
    title: "Android · Permission dialog",
    desc: "Material-style permission prompt with ‘While using the app’, ‘Only this time’ and ‘Don’t allow’. The pre-permission value screen is identical to iPhone.",
    notes: ["Don’t allow twice → ‘Open settings’ banner on the feature.", "Android 13+: notifications permission asked after the value screen."],
    render: () => (
      <Page overlay={<div className="absolute inset-0 z-[45] flex items-center justify-center bg-black/50 px-6"><div className="w-full rounded-[28px] bg-card p-6"><I.Camera size={28} className="text-acc" /><div className="mt-3 text-[19px] leading-snug">Allow GSU Connect to take pictures and record video?</div><div className="mt-5 space-y-2">{["While using the app", "Only this time", "Don’t allow"].map((t, i) => <Tap key={t} to="android-notifs" className={cn("rounded-full py-3 text-center text-[16px] font-semibold", i === 0 ? "bg-acc text-white dark:text-black" : "bg-fill text-acc")}>{t}</Tap>)}</div></div></div>}>
        <div className="bg-brand-glow absolute inset-0" />
      </Page>
    ),
  },
  {
    id: "android-notifs",
    flow: "android",
    platform: "android",
    title: "Android · Notification shade",
    desc: "How notifications look and group on Android: one expandable group for chats with inline Reply and Mark as read; separate channels for Class reminders, Notices and Nudges so the system settings match ours.",
    notes: ["Reply inline → sends without opening the app.", "Long-press → channel settings (Messages, Class, Notices, Nudges).", "Check-in alert has a ‘Check in’ action button."],
    render: () => (
      <Page full lightStatus>
        <div className="absolute inset-0 bg-gradient-to-b from-[#1c2b26] to-[#0b0f0e]" />
        <div className="absolute inset-x-3 top-[64px] space-y-2.5">
          <div className="rounded-[26px] bg-white/12 p-4 text-white backdrop-blur"><div className="flex items-center gap-2 text-[12px] text-white/70"><I.MessageCircle size={14} /> GSU Connect · 3 new messages</div>{[["Amina", "See you at 4!"], ["CSC 301", "Dr. A: Assignment 2 due Friday"]].map(([t, m]) => <div key={t} className="mt-2.5 text-[14px]"><b>{t}</b> {m}</div>)}<div className="mt-3 flex gap-5 text-[13px] font-semibold text-[#7be3b8]"><Tap to="android-update">Reply</Tap><span>Mark as read</span></div></div>
          <div className="rounded-[26px] bg-white/12 p-4 text-white backdrop-blur"><div className="flex items-center gap-2 text-[12px] text-white/70"><I.ScanQrCode size={14} /> Class check-in</div><div className="mt-1.5 text-[15px] font-semibold">CSC 301 is open · LT2</div><div className="mt-2 flex gap-5 text-[13px] font-semibold text-[#7be3b8]"><span>Check in</span><span>Snooze</span></div></div>
        </div>
      </Page>
    ),
  },
  resultScreen({ id: "android-update", flow: "android", platform: "android", title: "Android · Play Store update", state: "Optional", desc: "Optional in-app update (flexible update flow): downloads in the background, then a ‘Restart to update’ snackbar.", icon: I.Download, tone: "blue", head: "A new version is ready", sub: "Faster chats and Study Library offline mode.", primary: { t: "Update now", to: "home-foryou" }, secondary: { t: "Later", to: "home-foryou" } }),
];
export { Alert, Chip, Qr, Verified };
