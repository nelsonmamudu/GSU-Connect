import type { ScreenDef } from "../types";
import { cn } from "../utils/cn";
import { PEOPLE } from "../data";
import { ActionSheet, Avatar, Back, Badge, Btn, Chip, CircleBtn, Field, Group, Hero, I, LargeTitle, NavBar, Page, Photo, Progress, Row, Seg, Tap, Toggle, Verified } from "../kit";
import { PostCard, Rings, TodayCard } from "../blocks";
import { AnonCard, Qr, SponsorCard } from "../cards";
import { Foot } from "./common";
import { Chk, Feed2, Stat2, formScreen, listScreen, resultScreen, sheetScreen } from "./helpers";

const ForYou2 = () => (
  <Feed2 tab={0}>
    <Rings />
    <div className="pb-1"><TodayCard compact /></div>
    <PostCard who={0} time="38m" text="Convocation rehearsal was chaotic but I’m so proud of this class. 🎓✨" likes="1.2k" comments="84" liked />
    <AnonCard compact hot text="Whoever keeps playing Burna Boy at the library 3rd floor, we love you. Please keep going." dept="Law" />
    <SponsorCard compact />
  </Feed2>
);

/* ------------------------------------------------------------------ */
/* Overrides: same id replaces the older screen                         */
/* ------------------------------------------------------------------ */
export const overrides: ScreenDef[] = [
  {
    id: "home-foryou",
    flow: "home",
    title: "Home · For You",
    desc: "Everything on campus in one stream: posts from anyone, official notices, sponsored deals and anonymous posts. Anonymous posts are drawn completely differently (dark indigo card, mask label, no face, no name) so nobody ever mistakes one for a person’s post.",
    notes: [
      "Avatar (top-left) → My profile. Bell → Notifications. Magnifier → Search (recents).",
      "Your ring → My Moment (viewers). The small + on it → Create menu.",
      "Tap a ring → Moments viewer (gold ring → Notice story).",
      "Today card → Campus Today. ‘Directions’ → Campus map.",
      "Department name on a post → Department page. ⋯ → Post menu.",
      "Indigo ANONYMOUS card → Anonymous post detail. Reactions are emoji only, never names.",
      "Sponsored card → Deal detail. ⋯ on it → ‘Why am I seeing this?’.",
      "Rule: at most 1 anonymous post per 6 items and only in For You. Never in Connections. ‘Show fewer anonymous posts’ lives in Settings → Privacy.",
    ],
    render: () => (
      <Page tab="home">
        <ForYou2 />
      </Page>
    ),
  },
  {
    id: "home-sponsored",
    flow: "home",
    title: "Feed · Sponsored deal",
    desc: "Local partners promote inside the feed. Always labelled ‘Sponsored’, square-cornered like a card rather than a post, never uses a student’s avatar. Partners create these themselves in the Partner portal.",
    notes: ["Card → Deal detail.", "Get deal → Deal detail with the ‘show at counter’ code.", "⋯ → Why am I seeing this? (hide, report, see all deals).", "Partners buy and schedule these in Partner portal → Create deal."],
    render: () => (
      <Page tab="home">
        <Feed2 tab={0}>
          <SponsorCard />
          <PostCard who={5} time="2h" text="Anyone heading to Gombe Town tomorrow? Let’s share a ride." likes="22" comments="14" />
        </Feed2>
      </Page>
    ),
  },
  {
    id: "setup-courses",
    flow: "setup",
    title: "Fill my feed 1 · Your courses",
    desc: "Department and level were already given at sign-up, so we never ask again. This step starts from that answer and only asks what we do not know: which courses you actually take, and (optionally) your hostel for Clash.",
    notes: ["Department row is read-only and comes from sign-up. ‘Wrong?’ → Edit profile.", "Courses pre-ticked from your department + level. Untick any you don’t take.", "Hostel is optional and powers the Hostel tab in Clash and Trending.", "Continue → Interests. Skip → Home with the default feed."],
    render: () => (
      <Page>
        <NavBar right={<Tap to="home-foryou" className="text-[16px] text-l2">Skip</Tap>} />
        <div className="mt-1 flex gap-1.5 px-5">{[0, 1, 2, 3].map((i) => <div key={i} className={cn("h-[4px] flex-1 rounded-full", i === 0 ? "bg-acc" : "bg-fill2")} />)}</div>
        <div className="px-6 pt-5"><div className="text-[32px] font-bold leading-[1.1] tracking-[-0.03em]">Which courses do you take?</div><div className="mt-2 text-[16px] leading-snug text-l2">We pre-selected your usual courses. Your class groups and Past questions start from these.</div></div>
        <div className="mx-5 mt-4 flex items-center gap-3 rounded-[20px] bg-accsoft p-3.5">
          <Avatar n={1} size={40} />
          <div className="min-w-0 flex-1"><div className="text-[15px] font-semibold">Computer Science · 200L</div><div className="flex items-center gap-1 text-[12.5px] text-l2"><I.Lock size={11} /> From your sign-up</div></div>
          <Tap to="profile-edit" className="text-[14px] font-semibold text-acc">Wrong?</Tap>
        </div>
        <div className="mx-5 mt-3 overflow-hidden rounded-[22px] bg-card">
          {[["CSC 201", "Computer Programming II", true], ["CSC 203", "Discrete Structures", true], ["MTH 201", "Linear Algebra", true], ["STA 211", "Probability I", true], ["GST 212", "Entrepreneurship", true], ["PHY 201", "Electricity & Magnetism", false]].map(([c, n, on]) => (
            <div key={c as string} className="flex items-center gap-3 border-t border-sep px-4 py-2.5 first:border-t-0"><Chk on={on as boolean} /><div className="flex-1"><div className="text-[16px] font-semibold">{c as string}</div><div className="text-[13px] text-l2">{n as string}</div></div></div>
          ))}
        </div>
        <div className="px-6 pb-1.5 pt-4 text-[13px] font-semibold text-l2">Hostel (optional)</div>
        <div className="no-scrollbar flex gap-2 overflow-hidden px-5">{["Hostel A", "Hostel B", "Hostel C", "Off campus"].map((h, i) => <Chip key={h} on={i === 0}>{h}</Chip>)}</div>
        <Foot><Btn to="setup-interests">Continue</Btn></Foot>
      </Page>
    ),
  },
  {
    id: "deals-list",
    flow: "campus",
    title: "Campus Deals (partners)",
    desc: "Local partners near campus with student discounts. Distance, hours and a ‘show at counter’ code. Businesses can apply to appear here.",
    notes: ["Deal → Deal detail.", "‘Own a business near GSU?’ → Partner sign-up.", "Filters: Food · Printing · Beauty · Tech · Transport."],
    render: () => (
      <Page tab="campus">
        <NavBar left={<Back label="" />} title="Deals near you" />
        <div className="no-scrollbar flex gap-2 overflow-hidden px-4 pb-3">{["All", "Food", "Printing", "Beauty", "Tech"].map((c, i) => <Chip key={c} on={i === 0}>{c}</Chip>)}</div>
        <div className="space-y-3 px-4">
          {[[5, "Mama Put Kitchen", "15% off · 300m", "Food"], [8, "Print & Copy Hub", "Free binding · 150m", "Printing"], [7, "Glow Salon", "10% off · 1.1 km", "Beauty"]].map(([n, t, s, c]) => (
            <Tap key={t as string} to="deal-detail" className="flex gap-3 rounded-[22px] bg-fill p-2.5">
              <Photo n={n as number} className="h-[84px] w-[84px] rounded-[16px]" />
              <div className="flex-1 py-1"><Badge tone="blue">{c as string}</Badge><div className="mt-1 text-[16px] font-semibold">{t as string}</div><div className="text-[13px] text-l2">{s as string}</div></div>
            </Tap>
          ))}
        </div>
        <Tap to="sponsor-onboard" className="mx-4 mt-4 flex items-center gap-3 rounded-[22px] bg-ring-gold p-4 text-white">
          <I.Store size={26} /><div className="flex-1"><div className="text-[16px] font-bold">Own a business near GSU?</div><div className="text-[13px] text-white/85">Reach 12,000 students. Become a partner.</div></div><I.ChevronRight size={20} />
        </Tap>
      </Page>
    ),
  },
];

/* ------------------------------------------------------------------ */
/* New screens                                                          */
/* ------------------------------------------------------------------ */
const sponsorBg = (
  <Page tab="home">
    <Feed2 tab={0}>
      <SponsorCard compact />
    </Feed2>
  </Page>
);

export const s8: ScreenDef[] = [
  /* ---------- anonymous in the feed ---------- */
  {
    id: "home-foryou-anon",
    flow: "home",
    after: "home-foryou",
    title: "For You · anonymous post up close",
    desc: "The anonymous card next to a normal post, to show the contrast: indigo gradient, mask label, no avatar, no name row, large quote type, ‘disappears in 7 days’ footer. Tapping it opens the anonymous thread.",
    notes: ["Card → Anonymous post detail.", "Emoji pills react without revealing who you are.", "⋯ → Report, Hide, Show fewer anonymous posts.", "Sensitive posts are blurred with ‘Show anyway’ (see Anonymous · sensitive content)."],
    render: () => (
      <Page tab="home">
        <Feed2 tab={0}>
          <PostCard who={3} time="3h" text="Who’s going to the Economics Week quiz on Saturday?" likes="48" comments="12" />
          <AnonCard text="Nobody tells you that 300L is mostly pretending you read the slides. Respect to everyone who’s still showing up." dept="Economics" time="9m" fire="402" laugh="266" skull="88" comments="71" hot />
          <PostCard who={4} time="4h" text="Thank you to everyone who came for the debate rehearsal!" likes="97" comments="9" />
        </Feed2>
      </Page>
    ),
  },
  sheetScreen({
    id: "settings-anon-feed",
    flow: "settings",
    after: "settings-privacy",
    title: "Anonymous posts in my feed",
    desc: "Per-person control over how many anonymous posts appear in For You. Anonymous posts never appear in Connections.",
    notes: ["Choose Show / Fewer / None. Saved instantly.", "Reached from Settings → Privacy and from ⋯ on any anonymous card."],
    bg: <Page tab="home"><Feed2><AnonCard compact text="Whoever keeps playing Burna Boy at the library…" /></Feed2></Page>,
    h: 470,
    sheetTitle: "Anonymous posts in For You",
    content: (
      <div className="px-4">
        {[["Show", "About 1 in every 6 items", true], ["Fewer", "About 1 in every 15 items", false], ["None", "Hide them from For You. You can still open the Anonymous tab", false]].map(([t, s, on]) => (
          <div key={t as string} className="flex items-center gap-3 border-b border-sep py-3.5 last:border-0"><div className="flex-1"><div className="text-[17px] font-semibold">{t as string}</div><div className="text-[13px] text-l2">{s as string}</div></div><Chk on={on as boolean} /></div>
        ))}
        <div className="mt-4"><Btn to="settings-privacy">Done</Btn></div>
      </div>
    ),
  }),

  /* ---------- sponsors & partners ---------- */
  sheetScreen({
    id: "sponsor-why",
    flow: "partners",
    title: "Why am I seeing this?",
    desc: "Transparency sheet on every sponsored card. Explains the targeting in one sentence and offers hide, report or see more deals.",
    notes: ["Hide this ad → feed shows a short ‘Ad hidden · Undo’ line.", "Report this ad → Report details.", "See all deals → Deals near you.", "Targeting is only: on campus, department/hostel the partner chose."],
    bg: sponsorBg,
    h: 560,
    sheetTitle: "Why am I seeing this?",
    content: (
      <div className="px-5">
        <div className="flex items-center gap-3 rounded-[20px] bg-fill p-3.5"><div className="flex h-11 w-11 items-center justify-center rounded-[14px] bg-gradient-to-br from-[#ff9f0a] to-[#ff453a] text-[22px]">🍲</div><div className="flex-1"><div className="text-[16px] font-semibold">Mama Put Kitchen</div><div className="text-[13px] text-l2">Paid to reach students near the Main Gate</div></div></div>
        <div className="mt-4 space-y-3 text-[15px] leading-snug">
          {[[I.MapPin, "You’re on or near campus."], [I.GraduationCap, "The partner chose ‘All departments’."], [I.ShieldCheck, "Your name and chats are never shared with partners."]].map(([Ic, t], i) => { const C = Ic as typeof I.Home; return <div key={i} className="flex gap-3"><C size={20} className="mt-0.5 shrink-0 text-acc" />{t as string}</div>; })}
        </div>
        <div className="mt-5 space-y-2.5"><Btn v="gray" icon={I.EyeOff} to="home-foryou">Hide this ad</Btn><Btn v="gray" icon={I.Flag} to="report-reasons">Report this ad</Btn><Btn v="plain" to="deals-list">See all deals near me</Btn></div>
      </div>
    ),
  }),
  {
    id: "deal-detail",
    flow: "partners",
    title: "Deal detail",
    desc: "Partner page for one deal. The QR code is the student’s one-time redemption code; the partner scans it in the Partner app so deals are real and countable.",
    notes: ["Show at counter → code refreshes every 60 s.", "Directions → Campus map.", "Save → Saved deals.", "Report → Report details.", "Share → Share sheet."],
    render: () => (
      <Page>
        <Photo n={5} className="h-[260px]">
          <div className="absolute inset-x-0 top-[54px] flex justify-between px-4"><CircleBtn icon={I.ChevronLeft} back tone="glass" /><div className="flex gap-2"><CircleBtn icon={I.Share} to="share-sheet" tone="glass" /><CircleBtn icon={I.Bookmark} tone="glass" /></div></div>
        </Photo>
        <div className="-mt-6 rounded-t-[30px] bg-bg px-5 pt-5">
          <div className="flex items-center gap-2"><Badge tone="gold">Sponsored</Badge><Badge tone="blue">Food</Badge></div>
          <div className="mt-2 text-[26px] font-bold leading-tight tracking-[-0.03em]">Jollof Thursday · 15% off</div>
          <div className="mt-1 flex items-center gap-1 text-[14px] text-l2">Mama Put Kitchen <Verified size={13} gold /> · 300 m · open until 9 PM</div>
          <div className="mt-4 flex items-center gap-4 rounded-[24px] bg-fill p-4"><div className="rounded-[16px] bg-white p-2"><Qr value="gsuconnect://deal/mamaput/ibro_m/48213" size={104} /></div><div className="flex-1"><div className="text-[15px] font-bold">Show this at the counter</div><div className="mt-0.5 text-[13px] leading-snug text-l2">One use per student. Refreshes in 0:48.</div><div className="mt-2 font-mono text-[18px] font-bold tracking-widest">4821 3907</div></div></div>
          <Group className="!mt-4 !px-0"><Row icon={I.Clock} color="#007aff" title="Valid until Friday, 8 PM" /><Row icon={I.MapPin} color="#ff3b30" title="Directions" sub="Behind the Main Gate · 4 min walk" chev to="campus-map" /><Row icon={I.Flag} color="#8e8e93" title="Report this deal" chev to="report-reasons" /></Group>
        </div>
      </Page>
    ),
  },
  formScreen({
    id: "sponsor-onboard",
    flow: "partners",
    title: "Partner sign-up",
    desc: "Any business near GSU can apply. We verify the business before anything is shown to students. Takes about 3 minutes.",
    notes: ["Business details + owner phone. Category decides which filter chip it appears in.", "Upload a CAC certificate, shop photo or owner ID — any one.", "Submit → In review (usually under 24 h)."],
    navTitle: "Become a partner",
    head: "Tell us about your business",
    sub: "Students nearby will see your deals. You’ll never see their personal details.",
    fields: [
      { label: "Business name", value: "Mama Put Kitchen" },
      { label: "Category", value: "Food & drinks", right: <I.ChevronsUpDown size={18} className="text-l2" /> },
      { label: "Owner phone", value: "0803 555 0142", icon: I.Phone },
      { label: "Shop location", value: "Behind Main Gate, Gombe", icon: I.MapPin },
      { label: "Proof of business", placeholder: "Add CAC certificate, shop photo or ID", icon: I.Upload },
    ],
    cta: "Submit for review",
    to: "sponsor-submitted",
  }),
  {
    id: "sponsor-submitted",
    flow: "partners",
    title: "Partner · in review",
    state: "Waiting",
    desc: "Honest status screen with a three-step timeline. Push + email when it moves.",
    notes: ["Edit details → back to the form.", "Contact support → Help.", "When approved the partner lands on Partner home."],
    render: () => (
      <Page>
        <div className="mt-14"><Hero icon={I.Hourglass} tone="orange" title="We’re checking your business" sub="Most partners are approved within a day." /></div>
        <div className="mx-5 mt-8 space-y-0 rounded-[24px] bg-fill p-4">
          {[["Submitted", "Today, 9:41 AM", true], ["Review by GSU Connect team", "Usually < 24 h", false], ["You’re live", "Create your first deal", false]].map(([t, s, on], i) => (
            <div key={i} className="flex gap-3 py-2"><div className="flex flex-col items-center"><Chk on={on as boolean} />{i < 2 && <div className="mt-1 h-6 w-[2px] bg-sep" />}</div><div><div className="text-[16px] font-semibold">{t as string}</div><div className="text-[13px] text-l2">{s as string}</div></div></div>
          ))}
        </div>
        <Foot><Btn v="gray" to="sponsor-home">Preview Partner home</Btn><Btn v="plain" to="settings-help">Contact support</Btn></Foot>
      </Page>
    ),
  },
  {
    id: "sponsor-home",
    flow: "partners",
    title: "Partner home",
    desc: "The partner’s dashboard: reach, taps and redemptions this week, live and scheduled deals, and one big button to create a deal. Also available on the web.",
    notes: ["Create deal → Deal builder.", "A campaign row → Campaign results.", "Scan to redeem → Redeem scanner.", "Account → Billing & receipts."],
    render: () => (
      <Page tab="campus">
        <NavBar left={<Back label="" />} title="Partner portal" right={<Badge tone="acc">Mama Put</Badge>} />
        <div className="flex gap-2.5 px-4"><Stat2 l="Seen this week" v="8,420" /><Stat2 l="Redeemed" v="132" c="text-acc" /></div>
        <div className="mt-2.5 flex gap-2.5 px-4"><Stat2 l="Taps" v="611" /><Stat2 l="Spent" v="₦12,000" /></div>
        <div className="mx-4 mt-3 flex gap-2.5"><Btn icon={I.Plus} to="sponsor-create">Create deal</Btn><Btn v="gray" icon={I.ScanLine} to="sponsor-redeem">Redeem</Btn></div>
        <Group header="Deals"><Row title="Jollof Thursday · 15% off" sub="Live · ends Fri" right={<Badge tone="acc">Live</Badge>} chev to="sponsor-results" /><Row title="Weekend Combo ₦1,500" sub="Starts Sat" right={<Badge tone="blue">Scheduled</Badge>} chev to="sponsor-results" /><Row title="Exam week lunch" sub="Waiting for review" right={<Badge tone="gold">In review</Badge>} chev to="sponsor-submitted" /></Group>
        <Group><Row icon={I.Receipt} color="#8e8e93" title="Billing & receipts" chev to="sponsor-pay" /></Group>
      </Page>
    ),
  },
  formScreen({
    id: "sponsor-create",
    flow: "partners",
    title: "Deal builder",
    desc: "Four plain fields and an audience picker. The live preview at the bottom is exactly how the sponsored card will look in For You.",
    notes: ["Audience: Whole campus, Department, Hostel, Level.", "Budget slider shows estimated students reached.", "Preview → Preview & pay."],
    navTitle: "New deal",
    fields: [
      { label: "Headline", value: "Jollof Thursday · 15% off" },
      { label: "Offer", value: "15% off for GSU students", icon: I.Tag },
      { label: "Valid", value: "Thu 18 Dec – Fri 19 Dec", icon: I.CalendarRange },
      { label: "Audience", value: "Whole campus", icon: I.Users, right: <I.ChevronsUpDown size={18} className="text-l2" /> },
    ],
    extra: (
      <div className="mx-5 mt-5 rounded-[22px] bg-fill p-4"><div className="flex justify-between text-[15px] font-semibold"><span>Budget</span><span className="text-acc">₦6,000</span></div><Progress v={0.4} className="mt-3" /><div className="mt-2 text-[13px] text-l2">≈ 4,000 – 5,500 students will see this.</div></div>
    ),
    cta: "Preview",
    to: "sponsor-preview",
  }),
  {
    id: "sponsor-preview",
    flow: "partners",
    title: "Deal preview",
    desc: "What students will see, plus the moderation notes (no misleading claims, price shown clearly).",
    notes: ["Continue → Pay.", "Edit → Deal builder."],
    render: () => (
      <Page>
        <NavBar left={<Back label="" />} title="Preview" />
        <div className="mx-0 rounded-[26px] bg-fill py-2"><SponsorCard compact /></div>
        <Group header="Checks"><Row icon={I.CircleCheck} color="#34c759" title="Price and dates are clear" /><Row icon={I.CircleCheck} color="#34c759" title="No misleading claims" /><Row icon={I.Info} color="#007aff" title="Reviewed within 6 hours" /></Group>
        <Foot><Btn to="sponsor-pay">Continue · ₦6,000</Btn><Btn v="plain" back>Edit</Btn></Foot>
      </Page>
    ),
  },
  listScreen({
    id: "sponsor-pay",
    flow: "partners",
    title: "Pay for a deal",
    desc: "Simple summary with a bank-transfer or card choice. GSU Connect never touches the student’s money; partners pay GSU Connect only to be shown.",
    notes: ["Pay → processing → In review.", "Failed payment shows a red banner with Try again."],
    navTitle: "Payment",
    groups: [
      { header: "Summary", rows: [{ title: "Jollof Thursday · 2 days", right: "₦6,000" }, { title: "Service fee", right: "₦0" }, { title: "Total", right: <b className="text-label">₦6,000</b> }] },
      { header: "Pay with", rows: [{ icon: I.CreditCard, color: "#007aff", title: "Debit card", right: <Chk /> }, { icon: I.Landmark, color: "#34c759", title: "Bank transfer", right: <Chk on={false} /> }] },
    ],
    cta: "Pay ₦6,000",
    to: "sponsor-paid",
  }),
  resultScreen({
    id: "sponsor-paid",
    flow: "partners",
    title: "Deal sent for review",
    state: "Success",
    desc: "Payment received; deal now waiting for a quick moderation check. Refunded in full if rejected.",
    icon: I.PartyPopper,
    tone: "gold",
    head: "Deal submitted",
    sub: "We’ll review it within 6 hours and notify you the moment it goes live.",
    primary: { t: "Back to Partner home", to: "sponsor-home" },
    secondary: { t: "View receipt", to: "sponsor-results" },
  }),
  {
    id: "sponsor-results",
    flow: "partners",
    title: "Campaign results",
    desc: "A clean chart and four numbers. No student identities, only counts.",
    notes: ["Duplicate → Deal builder.", "Pause → confirm sheet."],
    render: () => (
      <Page tab="campus">
        <NavBar left={<Back label="" />} title="Jollof Thursday" />
        <div className="mx-4 rounded-[24px] bg-fill p-4"><div className="flex items-end gap-2">{[30, 45, 38, 70, 90, 60, 82].map((h, i) => <div key={i} className="flex-1 rounded-t-[8px] bg-acc" style={{ height: h }} />)}</div><div className="mt-2 flex justify-between text-[11px] text-l2">{["M", "T", "W", "T", "F", "S", "S"].map((d, i) => <span key={i}>{d}</span>)}</div></div>
        <div className="mt-3 flex gap-2.5 px-4"><Stat2 l="Seen" v="8,420" /><Stat2 l="Tapped" v="611" /></div>
        <div className="mt-2.5 flex gap-2.5 px-4"><Stat2 l="Redeemed" v="132" c="text-acc" /><Stat2 l="Cost / redeem" v="₦45" /></div>
        <Foot><div className="flex gap-2.5"><Btn v="gray" to="sponsor-create">Duplicate</Btn><Btn v="danger">Pause</Btn></div></Foot>
      </Page>
    ),
  },
  {
    id: "sponsor-redeem",
    flow: "partners",
    title: "Redeem a deal (partner scans)",
    dark: true,
    desc: "The partner points their phone at the student’s deal QR. Success shows a green tick and the discount to apply.",
    notes: ["Scan success → Redeemed.", "Already used → red state with the time it was used."],
    render: () => (
      <Page dark full>
        <div className="absolute inset-0 bg-black" />
        <div className="absolute inset-x-0 top-[70px] text-center text-[17px] font-semibold text-white">Scan student code</div>
        <div className="absolute left-1/2 top-[200px] h-[260px] w-[260px] -translate-x-1/2 rounded-[34px] border-[3px] border-white/80" />
        <div className="absolute inset-x-0 top-[490px] text-center text-[14px] text-white/70">Hold steady · works in low light</div>
        <div className="absolute inset-x-5 bottom-[60px] rounded-[26px] bg-bar p-4"><div className="flex items-center gap-3"><div className="flex h-12 w-12 items-center justify-center rounded-full bg-acc text-white"><I.Check size={26} strokeWidth={3} /></div><div className="flex-1"><div className="text-[17px] font-semibold">Valid · 15% off</div><div className="text-[13px] text-l2">Ibrahim M. · Jollof Thursday</div></div></div><div className="mt-3"><Btn to="sponsor-home">Apply discount</Btn></div></div>
      </Page>
    ),
  },

  /* ---------- Study Library ---------- */
  {
    id: "library-home",
    flow: "campus",
    title: "Study Library",
    desc: "Everything you study from, in one searchable place: course notes, past questions, slides and textbooks, assignments. Material is uploaded by students, class reps and lecturers; lecturer-checked files get a green tick. No physical-library system needed.",
    notes: ["Tabs: Notes · Past questions · Slides & books · Mine.", "Course chips filter to one course.", "File → Material detail. + → Upload.", "‘Past questions’ tab opens the full Past questions list.", "Search covers title, course code and uploader."],
    render: () => (
      <Page tab="campus">
        <LargeTitle right={<CircleBtn icon={I.FolderOpen} to="library-mine" />}>Study Library</LargeTitle>
        <div className="px-4"><div className="flex h-[40px] items-center gap-2 rounded-full bg-fill px-4 text-[16px] text-l2"><I.Search size={17} /> Search notes, courses, past questions</div></div>
        <div className="no-scrollbar mt-3 flex gap-2 overflow-hidden px-4">{["All courses", "CSC 201", "MTH 201", "STA 211", "GST 212"].map((c, i) => <Chip key={c} on={i === 0}>{c}</Chip>)}</div>
        <div className="mt-3 px-4"><Seg items={["Notes", "Past Qs", "Slides", "Books"]} /></div>
        <div className="mt-3 space-y-2.5 px-4">
          {[["CSC 201 · Arrays & Pointers", "Lecture notes · 24 pages", "Dr. Abdullahi", true, "1.2k"], ["MTH 201 · Eigenvalues summary", "Study guide · 9 pages", "Amina B. · class rep", false, "864"], ["STA 211 · 2023/24 exam", "Past question · with answers", "Hauwa Y.", false, "2.1k"], ["GST 212 · Pitch deck template", "Slides · 18 slides", "Entrepreneurship Dept", true, "640"]].map(([t, s, by, ver, d]) => (
            <Tap key={t as string} to="book-detail" className="flex items-center gap-3 rounded-[20px] bg-fill p-3">
              <div className="flex h-[52px] w-[44px] items-center justify-center rounded-[10px] bg-gradient-to-br from-[#ff9f0a] to-[#ff453a] text-white"><I.FileText size={22} /></div>
              <div className="min-w-0 flex-1"><div className="truncate text-[15px] font-semibold">{t as string}</div><div className="truncate text-[12.5px] text-l2">{s as string}</div><div className="flex items-center gap-1 text-[12px] text-l2">{by as string} {ver ? <Verified size={12} /> : null}</div></div>
              <div className="flex flex-col items-center text-[11px] text-l2"><I.ArrowDownToLine size={16} />{d as string}</div>
            </Tap>
          ))}
        </div>
        <Tap to="library-upload" className="absolute bottom-[110px] right-5 z-30 flex h-[54px] items-center gap-2 rounded-full bg-brand px-5 text-[16px] font-semibold text-white shadow-xl"><I.Upload size={20} /> Upload</Tap>
      </Page>
    ),
  },
  {
    id: "book-detail",
    flow: "campus",
    title: "Material detail",
    desc: "One file: preview of the first page, who uploaded it, whether a lecturer checked it, and the actions students actually want — Download for offline, Save, Share.",
    notes: ["Download → saves for offline (shown in Mine).", "Save → adds to a Saved collection.", "Share → Share sheet / class chat.", "⋯ → Report (wrong course, copyright, wrong answers).", "‘Ask uploader’ opens a chat request."],
    render: () => (
      <Page>
        <NavBar left={<Back label="" />} right={<CircleBtn icon={I.Ellipsis} to="report-reasons" size={34} />} />
        <div className="mx-auto flex h-[250px] w-[184px] flex-col rounded-[14px] bg-white p-4 text-black shadow-xl ring-1 ring-black/10"><div className="text-[11px] font-bold uppercase text-[#00875a]">CSC 201</div><div className="mt-1 text-[16px] font-bold leading-tight">Arrays & Pointers</div><div className="mt-3 space-y-1.5">{[90, 80, 95, 60, 85, 70, 88, 40].map((w, i) => <div key={i} className="h-[5px] rounded-full bg-black/12" style={{ width: `${w}%` }} />)}</div></div>
        <div className="px-6 pt-4 text-center"><div className="text-[22px] font-bold tracking-[-0.02em]">Arrays & Pointers</div><div className="mt-1 flex items-center justify-center gap-1 text-[14px] text-l2">Dr. Abdullahi <Verified size={13} /> · Lecturer-checked · PDF · 3.2 MB</div></div>
        <div className="mt-4 flex justify-center gap-6 text-center">{[["1.2k", "downloads"], ["4.8", "rating"], ["24", "pages"]].map(([v, l]) => <div key={l}><div className="text-[18px] font-bold">{v}</div><div className="text-[12px] text-l2">{l}</div></div>)}</div>
        <Group><Row icon={I.BookmarkPlus} color="#007aff" title="Save to collection" chev to="profile-saved" /><Row icon={I.Share} color="#34c759" title="Share to class chat" chev to="share-sheet" /><Row icon={I.MessageCircle} color="#ff9500" title="Ask uploader a question" chev to="chat-new" /></Group>
        <Foot><Btn icon={I.ArrowDownToLine} to="library-mine">Download · 3.2 MB</Btn></Foot>
      </Page>
    ),
  },
  formScreen({
    id: "library-upload",
    flow: "campus",
    after: "book-detail",
    title: "Upload study material",
    desc: "Share notes with your course. Five fields and a rule reminder. Uploads are scanned automatically and reviewed by the class rep or an admin before they appear.",
    notes: ["Choose file → system file picker.", "Type: Notes · Slides · Past question · Textbook · Assignment.", "Upload → Sent for review."],
    navTitle: "Upload",
    fields: [
      { label: "File", value: "CSC201_Pointers_notes.pdf", icon: I.FileText, right: <span className="text-[13px] text-acc">Change</span> },
      { label: "Course", value: "CSC 201 · Computer Programming II", icon: I.BookOpen },
      { label: "Type", value: "Lecture notes", right: <I.ChevronsUpDown size={18} className="text-l2" /> },
      { label: "Session", value: "2024/2025 · 1st semester" },
    ],
    extra: <div className="mx-5 mt-4 flex gap-2.5 rounded-[18px] bg-gold/12 p-3.5 text-[13px] leading-snug"><I.TriangleAlert size={18} className="shrink-0 text-gold" /><span>Only upload material you made or have permission to share. Don’t upload paid textbooks or exam leaks before the exam is done.</span></div>,
    cta: "Upload for review",
    to: "library-upload-done",
  }),
  resultScreen({
    id: "library-upload-done",
    flow: "campus",
    after: "library-upload",
    title: "Upload sent",
    state: "Success",
    desc: "Confirms it is in review and tells the student when it will be live.",
    icon: I.CloudUpload,
    head: "Thanks, it’s in review",
    sub: "Usually live within an hour. You’ll get a notification and +10 contributor points.",
    primary: { t: "See my uploads", to: "library-mine" },
    secondary: { t: "Back to Study Library", to: "library-home" },
  }),
  {
    id: "library-mine",
    flow: "campus",
    after: "library-upload-done",
    title: "My files",
    desc: "Everything you uploaded or downloaded in one place, with review status and offline availability.",
    notes: ["Tab: Uploads / Downloads.", "Upload row → Material detail (Edit, Delete).", "Swipe left → Remove from device."],
    render: () => (
      <Page tab="campus">
        <NavBar left={<Back label="" />} title="My files" />
        <div className="px-4"><Seg items={["Uploads", "Downloads"]} /></div>
        <Group header="Uploads">{[["Arrays & Pointers", "Live · 312 downloads", "acc", "Live"], ["MTH 201 cheat-sheet", "In review", "gold", "Review"], ["Old STA 211 paper", "Removed · duplicate", "red", "Removed"]].map(([t, s, tone, b]) => <Row key={t} icon={I.FileText} color="#ff9500" title={t} sub={s} right={<Badge tone={tone as "acc"}>{b}</Badge>} chev to="book-detail" />)}</Group>
        <Group header="Downloaded for offline"><Row icon={I.FileText} color="#007aff" title="Eigenvalues summary" sub="9 pages · 1.1 MB" right={<I.WifiOff size={16} />} chev to="book-detail" /></Group>
      </Page>
    ),
  },
];
export { Field, Foot, Hero, Toggle, ActionSheet, PEOPLE };
