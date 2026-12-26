import type { ScreenDef } from "../types";
import { cn } from "../utils/cn";
import { Alert, Avatar, Back, Badge, Banner, Btn, Chip, CircleBtn, Group, Hero, I, LargeTitle, NavBar, Page, Photo, Progress, Row, Seg, Sheet, Tap, Toast, Toggle, Verified } from "../kit";
import { Bubble } from "../blocks";
import { ConnectCard } from "../cards";
import { Foot } from "./common";
import { Chk, Sec, Stat2, formScreen, listScreen, resultScreen, sheetScreen } from "./helpers";

/* small route map used by the ride screens */
const RouteMap = ({ h = 190 }: { h?: number }) => (
  <div className="relative overflow-hidden rounded-[24px] bg-[#e7efe5] dark:bg-[#12201a]" style={{ height: h }}>
    <svg viewBox="0 0 360 200" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
      <path d="M-10 150 L370 110" stroke="#fff" strokeWidth="14" opacity="0.9" /><path d="M120 -10 L160 210" stroke="#fff" strokeWidth="12" opacity="0.9" /><path d="M260 -10 L230 210" stroke="#fff" strokeWidth="10" opacity="0.8" />
      <path d="M50 160 C 130 150, 170 90, 310 50" stroke="#007aff" strokeWidth="5" fill="none" strokeLinecap="round" strokeDasharray="1 11" />
      <circle cx="50" cy="160" r="9" fill="#00875a" stroke="#fff" strokeWidth="4" /><circle cx="310" cy="50" r="11" fill="#ff3b30" stroke="#fff" strokeWidth="4" />
    </svg>
    <div className="absolute bottom-2 left-3 rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-black shadow">GSU Main Gate</div>
    <div className="absolute right-3 top-2 rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-black shadow">Gombe Town · 14 km</div>
  </div>
);

const trips = [
  [5, "Chidi O.", "Gombe Town · Jeddah Plaza", "Sat · 9:00 AM", "₦800", "2 of 4 seats", "Taxi"],
  [3, "Sani G.", "Bus Park (Gombe Motor Park)", "Today · 4:30 PM", "₦600", "1 of 3 seats", "Keke"],
  [2, "Hauwa Y.", "Gombe Airport", "Fri · 6:00 AM", "₦2,500", "3 of 4 seats", "Car"],
] as const;

const TripCard = ({ t, to = "rides-request" }: { t: (typeof trips)[number]; to?: string }) => (
  <Tap to={to} className="rounded-[22px] bg-fill p-3.5">
    <div className="flex items-center gap-3">
      <Avatar n={t[0]} size={42} />
      <div className="min-w-0 flex-1"><div className="flex items-center gap-1 text-[15px] font-semibold">{t[1]} <Verified size={13} /></div><div className="text-[12.5px] text-l2">{t[6]} · {t[5]}</div></div>
      <div className="text-right"><div className="text-[19px] font-bold tracking-tight">{t[4]}</div><div className="text-[11px] text-l2">per person</div></div>
    </div>
    <div className="mt-3 flex items-center gap-2.5 text-[14px]"><div className="flex flex-col items-center"><div className="h-2 w-2 rounded-full bg-acc" /><div className="h-4 w-[2px] bg-sep" /><div className="h-2 w-2 rounded-sm bg-red" /></div><div className="flex-1 leading-[1.3]"><div className="text-l2">GSU Main Gate</div><div className="font-semibold">{t[2]}</div></div><div className="text-[13px] font-semibold text-l2">{t[3]}</div></div>
  </Tap>
);

export const s9: ScreenDef[] = [];

/* ------------------------------------------------------------------ */
/* Overrides                                                            */
/* ------------------------------------------------------------------ */
export const overrides9: ScreenDef[] = [
  {
    id: "rides-home",
    flow: "market",
    title: "Ride share · Find a trip",
    desc: "For trips that leave GSU — Gombe Town, the motor park, the airport, home for the weekend. Find people going the same way and split the fare. There are no rides inside the campus.",
    notes: ["Destination chips filter trips.", "Trip card → Trip details.", "Offer a trip → Offer form.", "Tabs: Find · My trips · Requests.", "Always starts at a GSU gate; the app never arranges rides within campus."],
    render: () => (
      <Page tab="explore">
        <LargeTitle right={<CircleBtn icon={I.Plus} to="rides-offer" tone="acc" />}>Ride share</LargeTitle>
        <div className="px-4"><Seg items={["Find", "My trips", "Requests"]} /></div>
        <Tap to="rides-where" className="mx-4 mt-3 flex h-[44px] items-center gap-2.5 rounded-[14px] bg-fill px-3.5 text-[16px] text-l2"><I.Search size={18} />Where to?</Tap>
        <div className="mx-4 mt-3 flex items-center gap-3 rounded-[18px] bg-accsoft p-3 text-[13px] leading-snug"><I.Route size={20} className="shrink-0 text-acc" /><span>Going out of GSU? Travel with other students and split the cost. <b>Trips start at a campus gate.</b></span></div>
        <div className="no-scrollbar mt-3 flex gap-2 overflow-hidden px-4">{["Anywhere", "Gombe Town", "Motor park", "Airport", "Other city"].map((c, i) => <Chip key={c} on={i === 0}>{c}</Chip>)}</div>
        <div className="mt-3 space-y-2.5 px-4">{trips.map((t) => <TripCard key={t[1]} t={t} />)}</div>
        <Tap to="rides-empty" className="mx-4 mt-3 flex items-center gap-2 text-[14px] font-semibold text-acc"><I.BellPlus size={16} /> Notify me when someone goes to Kano</Tap>
      </Page>
    ),
  },
  {
    id: "rides-request",
    flow: "market",
    title: "Trip details",
    desc: "Everything needed to decide: route, meeting gate and time, who is going, how the fare is split and the safety rules. Joining sends a request to the organiser.",
    notes: ["Request to join → Request sent.", "Split fare ⓘ → Fare split sheet.", "Organiser profile → Profile.", "Report → Report reasons.", "Meeting point → Campus map."],
    render: () => (
      <Page>
        <NavBar left={<Back label="" />} title="Trip to Gombe Town" right={<CircleBtn icon={I.Flag} to="report-reasons" size={32} />} />
        <div className="px-4"><RouteMap /></div>
        <div className="mx-4 mt-3 flex items-center gap-3"><Avatar n={5} size={46} /><div className="flex-1"><div className="flex items-center gap-1 text-[16px] font-semibold">Chidi Okafor <Verified size={14} /></div><div className="text-[13px] text-l2">Organiser · 12 trips · 4.9 ★</div></div><Tap to="profile-other"><I.ChevronRight size={20} className="text-l3" /></Tap></div>
        <Group><Row icon={I.Clock} color="#007aff" title="Saturday, 9:00 AM" sub="Leaves on time. Wait max 10 min." /><Row icon={I.MapPin} color="#00875a" title="Meet at GSU Main Gate" sub="Beside the security post" chev to="campus-map" /><Row icon={I.Car} color="#ff9500" title="Taxi · 4 seats" sub="2 booked · 2 left" /></Group>
        <Group><Tap to="rides-split"><Row icon={I.Split} color="#af52de" title="Fare ≈ ₦800 each" sub="₦3,200 ÷ 4 people · pay the driver directly" chev /></Tap></Group>
        <div className="mx-5 mt-3 text-[12.5px] leading-snug text-l2">GSU Connect doesn’t handle payments. Agree the price in the trip chat and pay the driver directly.</div>
        <Foot><Btn to="rides-requested">Request to join</Btn></Foot>
      </Page>
    ),
  },
  {
    id: "rides-tracking",
    flow: "market",
    title: "Trip · confirmed",
    desc: "Once accepted: the trip chat, meeting gate and a ‘share my trip’ button for safety. On the day it turns into live meeting-point help.",
    notes: ["Open trip chat → Trip group chat.", "Share trip → Share with a trusted contact.", "I’m at the gate → tells the group.", "Leave trip → Leave confirmation."],
    render: () => (
      <Page tab="explore">
        <NavBar left={<Back label="" />} title="Saturday · 9:00 AM" right={<Badge>Confirmed</Badge>} />
        <div className="px-4"><RouteMap h={170} /></div>
        <div className="mx-4 mt-3 flex items-center justify-between rounded-[22px] bg-fill p-3.5"><div className="flex -space-x-2">{[5, 3, 0, 1].map((n) => <Avatar key={n} n={n} size={38} className="rounded-full ring-2 ring-bg" />)}</div><div className="text-right"><div className="text-[15px] font-semibold">4 travelling</div><div className="text-[12.5px] text-l2">Leaves in 1 day 3 h</div></div></div>
        <Group><Row icon={I.MessagesSquare} color="#34c759" title="Trip chat" sub="Chidi: Please be at the gate by 8:50" right={<Badge tone="red">2</Badge>} chev to="rides-chat" /><Row icon={I.ShieldCheck} color="#ff9500" title="Share trip with a trusted contact" chev to="rides-safety" /><Row icon={I.Split} color="#af52de" title="Split the fare" chev to="rides-split" /><Row icon={I.Star} color="#f5a300" title="Rate this trip" sub="After you arrive" chev to="rides-rate" /></Group>
        <Foot><Btn icon={I.MapPin}>I’m at the gate</Btn><Btn v="danger" to="rides-leave">Leave trip</Btn></Foot>
      </Page>
    ),
  },
  {
    id: "profile-qr",
    flow: "profile",
    title: "My Connect Card · front",
    desc: "Your member card, drawn like a premium ID: photo, name, handle, department and level, member-since and matric number, with a holographic foil chip. It is a real 3-D card: tap it and it flips over to reveal your QR code. Other students scan the QR to connect with you in person.",
    notes: ["Tap the card → flips 180° with a spring (800 ms) and a light haptic.", "Swipe left/right on the card also flips it.", "Add to Apple Wallet / Google Wallet → Wallet pass.", "Share card → Share sheet (image of the front only; the QR is never shared as an image unless you choose to).", "Scan someone → Scan a QR code.", "Customise → Card styles."],
    render: () => (
      <Page>
        <div className="absolute inset-0 bg-gradient-to-b from-[#e6f6ee] via-bg to-bg dark:from-[#0a2218]" />
        <NavBar left={<Back label="" />} title="Connect Card" right={<CircleBtn icon={I.Palette} to="card-styles" size={34} />} />
        <div className="mt-3"><ConnectCard side="front" flippable /></div>
        <Tap to="profile-qr-back" className="mt-4 flex flex-col items-center gap-2"><div className="flex gap-1.5"><div className="h-[6px] w-[18px] rounded-full bg-label" /><div className="h-[6px] w-[6px] rounded-full bg-l3" /></div><div className="text-[13px] font-semibold text-l2">Tap the card to see the QR side</div></Tap>
        <Tap to="connect-card-reset" className="mt-2 text-center text-[13px] font-semibold text-acc">Reset my QR code</Tap>
        <Foot><div className="flex gap-2.5"><Btn v="gray" icon={I.Wallet} to="card-wallet">Wallet</Btn><Btn v="gray" icon={I.Share} to="share-sheet">Share</Btn></div><Btn icon={I.ScanLine} to="qr-scan">Scan someone’s card</Btn></Foot>
      </Page>
    ),
  },
];

/* ------------------------------------------------------------------ */
/* New screens                                                          */
/* ------------------------------------------------------------------ */
export const s9new: ScreenDef[] = [
  /* ---------- Ride share ---------- */
  formScreen({
    id: "rides-offer",
    flow: "market",
    after: "rides-home",
    title: "Ride share · Offer a trip",
    desc: "The organiser’s side. Someone already going out of town (own car, or booking a taxi) posts it so others can join and share the cost. The same form works for ‘I need a group to share a taxi’.",
    notes: ["From is fixed to a GSU gate (Main Gate / Back Gate / Hostel Gate).", "Cost: Split equally (default) or Fixed price per seat.", "Publish → Trip live; requests arrive in Requests."],
    navTitle: "Offer a trip",
    fields: [
      { label: "From", value: "GSU Main Gate", icon: I.MapPin, right: <I.ChevronsUpDown size={18} className="text-l2" /> },
      { label: "To", value: "Gombe Town · Jeddah Plaza", icon: I.Flag },
      { label: "When", value: "Sat 20 Dec · 9:00 AM", icon: I.CalendarClock },
      { label: "Seats for others", value: "3", icon: I.Users },
      { label: "Total cost to split", value: "₦3,200", icon: I.Split, hint: "Each person pays ₦800 if 4 travel." },
    ],
    cta: "Publish trip",
    to: "rides-published",
  }),
  resultScreen({
    id: "rides-published",
    flow: "market",
    after: "rides-offer",
    title: "Trip published",
    state: "Success",
    desc: "Confirms the trip is visible to students. Requests will notify the organiser.",
    icon: I.CircleCheck,
    head: "Your trip is live",
    sub: "We’ll notify you when someone asks to join.",
    primary: { t: "View join requests", to: "rides-inbox" },
    secondary: { t: "Share to my class group", to: "share-sheet" },
  }),
  {
    id: "rides-inbox",
    flow: "market",
    after: "rides-published",
    title: "Ride share · Join requests",
    desc: "The organiser’s inbox: each request shows trust signals (verified, trips taken, rating) and one-tap Accept or Decline.",
    notes: ["Accept → traveller joins the trip chat.", "Decline → optional reason.", "Profile peek → Profile."],
    render: () => (
      <Page tab="explore">
        <NavBar left={<Back label="" />} title="Requests · 2" />
        <div className="space-y-3 px-4">{[[0, "Amina Bello", "Verified · 3 trips · 5.0 ★", "Can I bring a small bag?"], [4, "Zainab Aliyu", "Verified · first trip", "Going to the same hospital."]].map(([n, t, s, m]) => (
          <div key={t as string} className="rounded-[22px] bg-fill p-3.5"><div className="flex items-center gap-3"><Avatar n={n as number} size={44} /><div className="flex-1"><div className="text-[16px] font-semibold">{t as string}</div><div className="text-[12.5px] text-l2">{s as string}</div></div></div><div className="mt-2 rounded-[14px] bg-bg px-3 py-2 text-[14px]">“{m as string}”</div><div className="mt-3 flex gap-2.5"><Btn v="gray" size="md">Decline</Btn><Btn size="md" to="rides-chat">Accept</Btn></div></div>
        ))}</div>
      </Page>
    ),
  },
  resultScreen({
    id: "rides-requested",
    flow: "market",
    after: "rides-request",
    title: "Request sent",
    state: "Waiting",
    desc: "The traveller waits for the organiser. Usually answered in minutes; auto-expires 2 hours before departure.",
    icon: I.Send,
    tone: "blue",
    head: "Request sent to Chidi",
    sub: "You’ll get a notification as soon as he answers. You can cancel any time.",
    primary: { t: "Back to trips", to: "rides-home" },
    secondary: { t: "Cancel request", to: "rides-leave", v: "danger" },
  }),
  {
    id: "rides-chat",
    flow: "market",
    after: "rides-tracking",
    title: "Trip chat",
    desc: "A small group chat created per trip. Pinned message holds time, gate and fare. Closes 24 hours after the trip.",
    notes: ["Pinned banner → Trip details.", "Location pin button shares a live location for 30 min.", "Everyone can mute or leave."],
    render: () => (
      <Page>
        <NavBar left={<Back label="" />} title="Gombe Town · Sat" sub="4 travelling" right={<CircleBtn icon={I.Info} to="rides-tracking" size={32} />} />
        <Tap to="rides-tracking" className="mx-4 flex items-center gap-2 rounded-[14px] bg-accsoft px-3 py-2 text-[13px] font-semibold text-acc"><I.Pin size={14} /> Sat 9:00 AM · Main Gate · ₦800 each</Tap>
        <div className="mt-3 space-y-2 px-3"><div className="text-center text-[12px] text-l2">Trip group created</div><Bubble time="8:12">Hi all, I’ll book the taxi at 8:45.</Bubble><Bubble me time="8:14" ticks>Perfect. I’ll be at the gate by 8:50.</Bubble><Bubble time="8:20">Please carry exact change for the split 🙏</Bubble></div>
        <div className="absolute inset-x-3 bottom-[34px] flex items-center gap-2"><CircleBtn icon={I.MapPin} size={40} to="rides-safety" /><div className="flex h-[44px] flex-1 items-center rounded-full bg-fill px-4 text-[16px] text-l3">Message</div><CircleBtn icon={I.ArrowUp} tone="acc" size={40} /></div>
      </Page>
    ),
  },
  sheetScreen({
    id: "rides-split",
    flow: "market",
    after: "rides-chat",
    title: "Split the fare",
    desc: "A tiny calculator so nobody argues. It never moves money; each traveller pays the driver and ticks ‘paid’.",
    notes: ["Total cost is editable by the organiser.", "Each person marks themselves paid; the organiser can tick for others.", "Copy summary → clipboard for the chat."],
    bg: <Page><NavBar left={<Back label="" />} title="Trip details" /></Page>,
    h: 560,
    sheetTitle: "Split the fare",
    content: (
      <div className="px-5">
        <div className="rounded-[22px] bg-fill p-4 text-center"><div className="text-[13px] text-l2">Total ₦3,200 ÷ 4</div><div className="text-[44px] font-black leading-none tracking-[-0.04em]">₦800</div><div className="text-[13px] text-l2">each</div></div>
        <div className="mt-3 overflow-hidden rounded-[20px] bg-fill">{[[5, "Chidi (organiser)", true], [0, "Amina", true], [4, "Zainab", false], [1, "You", false]].map(([n, t, p]) => <div key={t as string} className="flex items-center gap-3 border-t border-sep px-4 py-2.5 first:border-0"><Avatar n={n as number} size={34} /><div className="flex-1 text-[16px]">{t as string}</div><Badge tone={p ? "acc" : "gray"}>{p ? "Paid" : "Pending"}</Badge></div>)}</div>
        <div className="mt-3 flex items-center gap-2 text-[12.5px] text-l2"><I.Info size={14} /> GSU Connect doesn’t hold money. Pay the driver directly.</div>
        <div className="mt-3"><Btn>Mark myself as paid</Btn></div>
      </div>
    ),
  }),
  sheetScreen({
    id: "rides-safety",
    flow: "market",
    after: "rides-split",
    title: "Trip safety",
    desc: "Send your trip details to someone you trust before you leave, and get one-tap help if something feels wrong.",
    notes: ["Share trip → system share sheet with a tracking link valid until the trip ends.", "Emergency → call campus security or the police.", "Report a problem → Report reasons."],
    bg: <Page><NavBar left={<Back label="" />} title="Trip" /></Page>,
    h: 540,
    sheetTitle: "Stay safe",
    content: (
      <div className="px-5">
        <div className="flex items-center gap-3 rounded-[20px] bg-fill p-3.5"><I.ShieldCheck size={26} className="text-acc" /><div className="text-[14px] leading-snug">Everyone on this trip is a verified GSU student. Driver details are shared in the trip chat.</div></div>
        <div className="mt-3 space-y-2.5"><Btn icon={I.Share} to="share-sheet">Share trip with a trusted contact</Btn><Btn v="gray" icon={I.MapPinned}>Share live location (30 min)</Btn><Btn v="danger" icon={I.Phone}>Call campus security</Btn><Btn v="plain" to="report-reasons">Report a problem</Btn></div>
      </div>
    ),
  }),
  {
    id: "rides-leave",
    flow: "market",
    after: "rides-safety",
    title: "Leave this trip?",
    state: "Alert",
    desc: "Confirmation with a late-cancel note so organisers are not left stranded.",
    notes: ["Leave → trip removed, organiser notified.", "Within 3 h of departure the organiser sees ‘late cancel’."],
    render: () => (
      <Page overlay={<Alert title="Leave this trip?" msg="Chidi will be told you’re no longer coming. Leaving within 3 hours of departure is shown to organisers as a late cancel." actions={[{ t: "Stay", to: "rides-tracking" }, { t: "Leave trip", danger: true, bold: true, to: "rides-home" }]} />}>
        <NavBar left={<Back label="" />} title="Trip" />
      </Page>
    ),
  },
  {
    id: "rides-rate",
    flow: "market",
    after: "rides-leave",
    title: "How was the trip?",
    desc: "Short, kind feedback after a trip. Only the organiser and co-travellers see it; it builds the trust numbers on profiles.",
    notes: ["Thumbs up/down per person.", "Report a problem → Report reasons.", "Done → Ride share."],
    render: () => (
      <Page>
        <NavBar left={<Back label="" />} title="Rate your trip" />
        <div className="mt-2 text-center text-[15px] text-l2">Gombe Town · Sat 9:00 AM</div>
        <div className="mx-4 mt-4 space-y-2.5">{[[5, "Chidi"], [0, "Amina"], [4, "Zainab"]].map(([n, t]) => <div key={t as string} className="flex items-center gap-3 rounded-[20px] bg-fill p-3"><Avatar n={n as number} size={44} /><div className="flex-1 text-[16px] font-semibold">{t as string}</div><CircleBtn icon={I.ThumbsUp} tone="acc" size={40} /><CircleBtn icon={I.ThumbsDown} size={40} /></div>)}</div>
        <Foot><Btn to="rides-home">Done</Btn><Btn v="plain" to="report-reasons">Report a problem</Btn></Foot>
      </Page>
    ),
  },
  {
    id: "rides-empty",
    flow: "market",
    after: "rides-rate",
    title: "Ride share · no trips yet",
    state: "Empty",
    desc: "When nobody is going where you want. Offers a trip alert and a quick offer button.",
    notes: ["Notify me → Alert saved toast.", "Offer a trip → Offer form."],
    render: () => (
      <Page tab="explore">
        <LargeTitle>Ride share</LargeTitle>
        <div className="mt-16 flex flex-col items-center px-8 text-center"><div className="flex h-20 w-20 items-center justify-center rounded-full bg-fill"><I.Route size={38} className="text-l2" /></div><div className="mt-4 text-[22px] font-bold">No trips to Kano yet</div><div className="mt-1 text-[15px] text-l2">Be the first, or get a notification when someone posts one.</div><div className="mt-6 w-full space-y-2.5"><Btn to="rides-offer">Offer a trip</Btn><Btn v="gray" icon={I.BellPlus}>Notify me</Btn></div></div>
        <Toast className="!top-auto bottom-[120px]">Alert saved · Kano</Toast>
      </Page>
    ),
  },

  /* ---------- Connect Card ---------- */
  {
    id: "profile-qr-back",
    flow: "profile",
    after: "profile-qr",
    title: "My Connect Card · back (QR)",
    desc: "The flipped side. A real, scannable QR code (with the GSU Connect mark in the centre) on a white tile, your handle, a ‘Verified GSU student’ line and a barcode-style foil strip. Screen brightness rises automatically while the back is showing.",
    notes: ["Tap again → flips back to the front.", "‘Code can be reset’ → Reset code confirmation (invalidates old printed copies).", "Scanning opens the Connect flow on the other person’s phone."],
    render: () => (
      <Page dark>
        <div className="absolute inset-0 bg-gradient-to-b from-[#06281c] via-bg to-bg" />
        <NavBar left={<Back label="" />} title="Connect Card" right={<CircleBtn icon={I.Palette} to="card-styles" size={34} />} />
        <div className="mt-3"><ConnectCard side="back" flippable /></div>
        <div className="mt-4 flex justify-center gap-1.5"><div className="h-[6px] w-[6px] rounded-full bg-l3" /><div className="h-[6px] w-[18px] rounded-full bg-label" /></div>
        <Foot><Btn icon={I.ScanLine} to="qr-scan">Scan someone’s card</Btn><Btn v="plain" to="profile-qr">Flip back</Btn></Foot>
      </Page>
    ),
  },
  {
    id: "card-scanned",
    flow: "profile",
    after: "profile-qr-back",
    title: "After scanning a card",
    desc: "The receiving side of the Connect Card: scan someone’s code and their mini profile appears with a Connect button — no need to search for them.",
    notes: ["Connect → request sent (private) or connected instantly (public).", "Message → New chat.", "Done → closes."],
    render: () => (
      <Page overlay={<Sheet h={470} close><div className="flex flex-col items-center px-6 pt-2"><Avatar n={0} size={84} /><div className="mt-3 flex items-center gap-1 text-[24px] font-bold">Amina Bello <Verified size={18} /></div><div className="text-[15px] text-l2">@amina.b · Mass Communication · 300L</div><div className="mt-2 text-[13px] text-l2">3 mutual connections · Sani, Zainab +1</div><div className="mt-5 w-full space-y-2.5"><Btn icon={I.UserPlus} to="profile-other">Connect</Btn><Btn v="gray" icon={I.MessageCircle} to="chat-new">Message</Btn></div></div></Sheet>}>
        <div className="absolute inset-0 top-[54px] bg-black"><div className="absolute left-1/2 top-[230px] h-[230px] w-[230px] -translate-x-1/2 rounded-[30px] border-[3px] border-acc" /></div>
      </Page>
    ),
  },
  {
    id: "card-styles",
    flow: "profile",
    after: "card-scanned",
    title: "Card styles",
    desc: "Choose how your card looks. Emerald is the default; Midnight, Sunrise and Gold unlock with Plus or Verified.",
    notes: ["Tap a style → live preview.", "Locked → Plus.", "Save → returns to the card."],
    render: () => (
      <Page>
        <NavBar left={<Back label="" />} title="Card style" right={<Tap back className="text-[17px] font-semibold text-acc">Save</Tap>} />
        <div className="scale-[0.62] origin-top -mb-[170px]"><ConnectCard side="front" /></div>
        <div className="mt-2 grid grid-cols-4 gap-3 px-5">{[["Emerald", "from-[#17c98a] to-[#02402c]", false], ["Midnight", "from-[#3b2a8f] to-[#0b0820]", true], ["Sunrise", "from-[#ff9f0a] to-[#ff2d55]", true], ["Gold", "from-[#ffd45c] to-[#a86a00]", true]].map(([t, g, lock], i) => <div key={t as string} className="text-center"><div className={cn("relative mx-auto h-[64px] w-[48px] rounded-[10px] bg-gradient-to-br", g as string, i === 0 && "ring-2 ring-acc ring-offset-2 ring-offset-bg")}>{lock ? <I.Lock size={14} className="absolute right-1 top-1 text-white" /> : null}</div><div className="mt-1 text-[12px]">{t as string}</div></div>)}</div>
        <Foot><Btn to="plus-sheet">Unlock with Plus</Btn></Foot>
      </Page>
    ),
  },
  sheetScreen({
    id: "card-wallet",
    flow: "profile",
    after: "card-styles",
    title: "Add to Wallet",
    desc: "Adds the Connect Card as an Apple Wallet / Google Wallet pass so it is one swipe away without opening the app. The pass shows the QR on the back.",
    notes: ["Add → system Wallet sheet.", "The pass updates automatically if you change your photo or handle."],
    bg: <Page><NavBar left={<Back label="" />} title="Connect Card" /></Page>,
    h: 400,
    sheetTitle: "Add to Wallet",
    content: <div className="px-5 text-center"><div className="mx-auto h-[110px] w-[180px] rounded-[16px] bg-brand-glow" /><div className="mt-3 text-[14px] text-l2">Keep your Connect Card in Wallet. Show it at events and scan to connect.</div><div className="mt-4 space-y-2.5"><Btn>Add to Apple Wallet</Btn><Btn v="gray">Add to Google Wallet</Btn></div></div>,
  }),

  /* ---------- Widgets ---------- */
  {
    id: "widget-more",
    flow: "notifs",
    after: "widget",
    title: "Home-screen widgets · 2 new",
    desc: "Two more widgets: Chats (unread messages from your favourite people, tap to open that chat) and Clash scoreboard (your department’s rank and live gap). Plus a Check-in widget that lights up only when your class check-in window is open.",
    notes: ["Chats widget → opens that chat.", "Clash widget → Clash hub.", "Check-in widget (appears only when live) → Check-in.", "All widgets refresh at least every 15 minutes and on every push."],
    render: () => (
      <Page full>
        <div className="absolute inset-0 bg-gradient-to-b from-[#bfe8d6] via-[#cfe3f7] to-[#e8dcf5] dark:from-[#0b2a20] dark:via-[#0a1d33] dark:to-[#1a1033]" />
        <div className="absolute inset-x-5 top-[84px] grid grid-cols-2 gap-4">
          <div className="aspect-square rounded-[28px] bg-card p-3.5 shadow-lg"><div className="flex items-center justify-between"><div className="text-[11px] font-bold uppercase tracking-wider text-l2">Chats</div><span className="rounded-full bg-red px-2 text-[11px] font-bold text-white">7</span></div><div className="mt-2 space-y-2">{[[0, "Amina", "See you at 4!"], [3, "CSC 301", "Assignment 2…"], [4, "Zainab", "Voice note"]].map(([n, t, m]) => <div key={t as string} className="flex items-center gap-2"><Avatar n={n as number} size={26} /><div className="min-w-0 leading-tight"><div className="truncate text-[12px] font-semibold">{t as string}</div><div className="truncate text-[11px] text-l2">{m as string}</div></div></div>)}</div></div>
          <div className="aspect-square rounded-[28px] bg-gradient-to-br from-[#ff2d55] to-[#ff7a45] p-4 text-white shadow-lg"><I.ScanQrCode size={32} /><div className="mt-2 text-[22px] font-bold leading-tight tracking-[-0.03em]">Check in now</div><div className="mt-1 text-[13px] text-white/90">CSC 301 · LT2<br />closes in 8 min</div></div>
          <div className="col-span-2 rounded-[28px] bg-gradient-to-br from-[#1b1464] to-[#5856d6] p-4 text-white shadow-lg"><div className="flex items-center justify-between"><div className="text-[11px] font-bold uppercase tracking-wider text-white/70">Campus Clash</div><div className="text-[12px] font-semibold text-white/80">Ends in 2d</div></div><div className="mt-3 space-y-2">{[["1", "Computer Science", 0.86, true], ["2", "Law", 0.78, false], ["3", "Medicine", 0.6, false]].map(([r, t, v, me]) => <div key={t as string} className="flex items-center gap-2 text-[13px]"><span className="w-3 font-bold">{r as string}</span><span className="w-[110px] truncate font-semibold">{t as string}</span><div className="h-[8px] flex-1 rounded-full bg-white/20"><div className={cn("h-full rounded-full", me ? "bg-[#2bd68c]" : "bg-white/70")} style={{ width: `${(v as number) * 100}%` }} /></div></div>)}</div></div>
        </div>
      </Page>
    ),
  },
  listScreen({
    id: "widget-gallery",
    flow: "notifs",
    after: "widget-more",
    title: "Widget gallery & settings",
    desc: "Where users learn about widgets. Lists all five with sizes and a preview, and explains how to add one. Lives in Settings → Appearance → Widgets.",
    notes: ["Tap a widget → how to add it (long-press the home screen → +).", "Toggle ‘Show message previews on widgets’ off for privacy."],
    navTitle: "Widgets",
    groups: [
      { header: "Available widgets", rows: [{ icon: I.CalendarClock, color: "#007aff", title: "Next class", sub: "Small · Medium", chev: true, to: "widget" }, { icon: I.Flame, color: "#ff9500", title: "Streak", sub: "Small", chev: true, to: "widget" }, { icon: I.Brain, color: "#5856d6", title: "Daily Drop", sub: "Medium", chev: true, to: "widget" }, { icon: I.MessageCircle, color: "#34c759", title: "Chats", sub: "Small · Medium · New", chev: true, to: "widget-more" }, { icon: I.Trophy, color: "#f5a300", title: "Campus Clash", sub: "Medium · New", chev: true, to: "widget-more" }] },
      { header: "Privacy", rows: [{ title: "Show message previews on widgets", right: <Toggle on={false} /> }] },
    ],
  }),

  /* ---------- Notification settings (messages are never throttled) ---------- */
  {
    id: "settings-notifs",
    flow: "settings",
    title: "Notification settings",
    desc: "Built around messaging. Chats are never capped or delayed. The ‘3 a day’ limit only applies to low-priority nudges (reactions, streaks, Clash, Daily Drop). Class reminders, official notices and check-in alerts are always allowed.",
    notes: ["Messages: always instant. No daily limit exists for chats.", "Smart bundling: very busy groups send one summary (‘23 new in CSC 301’) instead of 23 pushes.", "Per-chat settings → Chat notifications.", "Quiet hours → pick times, days and allowed people.", "Digest limit slider affects only the ‘Nudges’ group."],
    render: () => (
      <Page>
        <NavBar left={<Back label="Settings" />} title="Notifications" />
        <Group header="Messages · never limited" footer="Chats arrive the moment they’re sent. No daily cap."><Row icon={I.MessageCircle} color="#34c759" title="Message notifications" right={<Toggle />} /><Row icon={I.Eye} color="#007aff" title="Show previews" right="When unlocked" chev /><Row icon={I.AtSign} color="#ff9500" title="Mentions & replies" sub="Always instant, even in muted groups" right={<Toggle />} /><Row icon={I.Layers} color="#5856d6" title="Bundle busy groups" sub="One summary when a group has 10+ messages in 5 min" right={<Toggle />} /><Row icon={I.BellRing} color="#af52de" title="Per-chat settings" chev to="settings-notifs-chats" /><Row icon={I.Smartphone} color="#8e8e93" title="Preview on lock screen" chev to="lockscreen" /></Group>
        <Group header="Always on" footer="Important things are never held back."><Row icon={I.CalendarClock} color="#007aff" title="Class reminders" right={<Toggle />} /><Row icon={I.Megaphone} color="#f5a300" title="Official notices" right={<Toggle />} /><Row icon={I.ScanQrCode} color="#ff2d55" title="Check-in is open" right={<Toggle />} /></Group>
        <Group header="Nudges · limited"><div className="p-4"><div className="flex justify-between text-[16px]"><span>Max nudges per day</span><b className="text-acc">3</b></div><div className="relative mt-4 h-[6px] rounded-full bg-fill2"><div className="absolute inset-y-0 left-0 w-[30%] rounded-full bg-acc" /><div className="absolute left-[30%] top-1/2 h-[28px] w-[28px] -translate-y-1/2 rounded-full bg-white shadow-lg" /></div><div className="mt-2 text-[12.5px] text-l2">Reactions, streaks, Clash, Daily Drop and suggestions. Messages are not included.</div></div></Group>
        <Group><Row icon={I.Moon} color="#5856d6" title="Quiet hours" right="10 PM – 7 AM" chev to="settings-quiet" /></Group>
      </Page>
    ),
  },
  {
    id: "settings-notifs-chats",
    flow: "settings",
    after: "settings-notifs",
    title: "Chat notifications",
    desc: "Per-conversation control for people who are in dozens of groups: All messages, Mentions only, or Muted (8 hours, 1 week, always).",
    notes: ["Tap a chat → choose All / Mentions only / Muted.", "Search finds a chat quickly.", "Muted chats show a bell-slash in the inbox."],
    render: () => (
      <Page>
        <NavBar left={<Back label="" />} title="Chat notifications" />
        <div className="px-4"><div className="flex h-[40px] items-center gap-2 rounded-full bg-fill px-4 text-[16px] text-l2"><I.Search size={17} /> Search chats</div></div>
        <Group>{[["CSC 301 · Class group", "Mentions only", "bg-orange"], ["Hostel A Crew", "Muted · 1 week", "bg-l3"], ["Amina Bello", "All messages", "bg-green"], ["Gist Squad", "Muted · always", "bg-l3"], ["Dr. Abdullahi", "All messages", "bg-green"]].map(([t, s, c]) => <Row key={t} title={t} sub={s} right={<span className={cn("h-2.5 w-2.5 rounded-full", c)} />} chev />)}</Group>
      </Page>
    ),
  },
  {
    id: "settings-quiet",
    flow: "settings",
    after: "settings-notifs-chats",
    title: "Quiet hours",
    desc: "Set the times and days, then choose who can still reach you. Messages from allowed people, calls and class check-in alerts break through; everything else waits.",
    notes: ["Start/End open a time wheel.", "Days: tap to include/exclude.", "Allow: Close friends · Calls · Check-in alerts · Emergency broadcasts (always)."],
    render: () => (
      <Page>
        <NavBar left={<Back label="" />} title="Quiet hours" />
        <Group><Row icon={I.Moon} color="#5856d6" title="Quiet hours" right={<Toggle />} /><Row title="Start" right="10:00 PM" chev /><Row title="End" right="7:00 AM" chev /></Group>
        <div className="mt-4 flex justify-center gap-2 px-5">{["M", "T", "W", "T", "F", "S", "S"].map((d, i) => <div key={i} className={cn("flex h-[40px] w-[40px] items-center justify-center rounded-full text-[14px] font-bold", i < 5 ? "bg-acc text-white dark:text-black" : "bg-fill")}>{d}</div>)}</div>
        <Group header="Still reach me" footer="Emergency broadcasts from the university always get through."><Row title="Close friends" right={<Toggle />} /><Row title="Calls" right={<Toggle />} /><Row title="Class check-in alerts" right={<Toggle on={false} />} /></Group>
      </Page>
    ),
  },

  /* ---------- App lock / Face ID ---------- */
  {
    id: "applock-offer",
    flow: "auth",
    after: "faceid",
    title: "Protect with Face ID (offer)",
    desc: "Shown once, right after the first successful sign-in. Explains plainly what Face ID is for here: you stay signed in, Face ID just stops anyone else who picks up your phone.",
    notes: ["Use Face ID → system prompt, then App Lock is on.", "Not now → Home. It can be turned on later in Settings → Privacy & security.", "Appears once per device; never repeats if dismissed twice."],
    render: () => (
      <Page>
        <div className="mt-20"><Hero icon={I.ScanFace} title="Lock GSU Connect with Face ID" sub="You’ll stay signed in. Face ID simply keeps your chats and anonymous posts private if someone borrows your phone." /></div>
        <div className="mx-5 mt-8 space-y-3 rounded-[24px] bg-fill p-4">{[[I.LockKeyhole, "Asks only after you leave the app for a while"], [I.KeyRound, "Also guards password changes and account deletion"], [I.ShieldCheck, "Your face never leaves your phone"]].map(([Ic, t], i) => { const C = Ic as typeof I.Home; return <div key={i} className="flex items-center gap-3 text-[15px]"><C size={20} className="text-acc" />{t as string}</div>; })}</div>
        <Foot><Btn icon={I.ScanFace} to="home-foryou">Use Face ID</Btn><Btn v="plain" to="home-foryou">Not now</Btn></Foot>
      </Page>
    ),
  },
  {
    id: "settings-applock",
    flow: "settings",
    after: "settings-privacy",
    title: "App Lock (Face ID / fingerprint)",
    desc: "The answer to ‘why Face ID if I stay signed in?’. Signing in proves who you are once. App Lock protects the phone you are signed in on. It locks the app after the time you pick and re-checks Face ID before sensitive actions.",
    notes: ["Toggle → system Face ID prompt to confirm.", "Require: Immediately · 1 min · 5 min · 15 min · 1 hour.", "‘Also ask before’ lists the sensitive actions.", "Hide in app switcher blurs the preview.", "On Android this row says ‘Fingerprint’ and uses the fingerprint prompt."],
    render: () => (
      <Page>
        <NavBar left={<Back label="Privacy" />} title="App Lock" />
        <Group footer="You stay signed in. App Lock only protects this phone. If Face ID fails three times you can use your phone’s passcode."><Row icon={I.ScanFace} color="#00875a" title="Use Face ID" right={<Toggle />} /></Group>
        <Group header="Require Face ID"><Row title="Immediately" right={<Chk on={false} />} /><Row title="After 1 minute" right={<Chk />} /><Row title="After 5 minutes" right={<Chk on={false} />} /><Row title="After 1 hour" right={<Chk on={false} />} /></Group>
        <Group header="Also ask before"><Row title="Changing my password" right={<Toggle />} /><Row title="Deleting my account" right={<Toggle />} /><Row title="Opening Blocked & Muted lists" right={<Toggle on={false} />} /></Group>
        <Group><Row title="Hide preview in app switcher" right={<Toggle />} /><Row title="Preview the lock screen" chev to="applock-locked" /><Row title="See the Android version" chev to="android-fingerprint" /></Group>
      </Page>
    ),
  },
  {
    id: "applock-locked",
    flow: "auth",
    after: "applock-offer",
    title: "App locked",
    state: "Locked",
    desc: "What you see when you come back after the lock time. Face ID runs automatically; the button is only a fallback.",
    notes: ["Face ID success → straight to where you were.", "Use passcode → device passcode.", "Sign out → Sign out alert (for lost phones)."],
    render: () => (
      <Page full dark lightStatus>
        <div className="bg-brand-glow absolute inset-0" />
        <div className="absolute inset-0 flex flex-col items-center justify-center px-8 text-center text-white"><div className="flex h-[96px] w-[96px] items-center justify-center rounded-[28px] bg-white/18 ring-1 ring-white/30"><I.LockKeyhole size={44} /></div><div className="mt-5 text-[26px] font-bold tracking-[-0.03em]">GSU Connect is locked</div><div className="mt-1 text-[16px] text-white/80">Look at your phone to unlock</div><div className="mt-10"><I.ScanFace size={72} strokeWidth={1.2} /></div></div>
        <div className="absolute inset-x-8 bottom-[60px] space-y-2.5"><Btn v="white" to="home-foryou">Try Face ID again</Btn><Btn v="plain" to="signin" className="!text-white/80">Use passcode</Btn></div>
      </Page>
    ),
  },

  /* ---------- Clips explained ---------- */
  {
    id: "clips-intro",
    flow: "moments",
    after: "clips-viewer",
    title: "What are Clips? (first time)",
    desc: "A one-time explainer. Clips are short vertical videos (up to 60 s) you swipe through, like TikTok or Reels, but made by students and offices at GSU. They live in their own full-screen feed, separate from posts (permanent) and Moments (24 hours).",
    notes: ["Watch Clips → Clips viewer.", "Make a Clip → Record a Clip.", "Explainer appears once; ‘What are Clips?’ stays in the ⓘ on the Clips screen.", "Where to find Clips: Explore → Clips, a profile’s Clips tab, and hashtag pages."],
    render: () => (
      <Page overlay={<Sheet h={600} close><div className="px-5"><div className="text-center text-[26px] font-bold tracking-[-0.03em]">Meet Clips</div><div className="mt-1 text-center text-[15px] text-l2">Short campus videos you can swipe through.</div><div className="mt-5 space-y-4">{[[I.PlayCircle, "#ff2d55", "Watch", "Swipe up for the next Clip. Double-tap to like. Sound on by default."], [I.Video, "#007aff", "Make", "Record 15, 30 or 60 seconds. Add captions, music and a cover."], [I.Compass, "#34c759", "Be found", "Clips show in Explore, your profile’s Clips tab and department pages, even to people you aren’t connected to."]].map(([Ic, c, t, s]) => { const C = Ic as typeof I.Home; return <div key={t as string} className="flex gap-3"><div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] text-white" style={{ background: c as string }}><C size={22} /></div><div><div className="text-[16px] font-semibold">{t as string}</div><div className="text-[14px] leading-snug text-l2">{s as string}</div></div></div>; })}</div><div className="mt-5 flex items-start gap-2 rounded-[16px] bg-fill p-3 text-[13px] leading-snug"><I.Info size={16} className="mt-0.5 shrink-0" /><span><b>Clip vs Moment vs Post?</b> A Clip is a polished video that stays. A Moment disappears in 24 h. A Post is a photo or text in the feed.</span></div><div className="mt-4 space-y-2.5"><Btn to="clips-viewer">Watch Clips</Btn><Btn v="gray" to="clips-create">Make a Clip</Btn></div></div></Sheet>}>
        <div className="absolute inset-0 bg-black" />
      </Page>
    ),
  },
  {
    id: "clips-create",
    flow: "moments",
    after: "clips-intro",
    title: "Record a Clip",
    dark: true,
    desc: "Camera tuned for video: length 15/30/60 s, speed, timer, effects and music. Hold to record or tap for hands-free. Can import from the gallery.",
    notes: ["Length chips 15 / 30 / 60.", "Red button: tap to start/stop, hold for hold-to-record.", "Music → Music picker. Gallery → Gallery picker.", "Next → Edit & post."],
    render: () => (
      <Page dark full>
        <Photo n={4} className="absolute inset-0" />
        <div className="absolute inset-x-0 top-[62px] flex justify-between px-4"><CircleBtn icon={I.X} to="create-discard" tone="glass" /><div className="flex items-center gap-1.5 rounded-full bg-black/40 px-4 py-2 text-[14px] font-semibold text-white"><I.Music size={15} /> Add sound</div><CircleBtn icon={I.RefreshCw} tone="glass" /></div>
        <div className="absolute right-4 top-[140px] space-y-3">{[I.Timer, I.Gauge, I.Sparkles, I.Zap].map((Ic, i) => <CircleBtn key={i} icon={Ic} tone="glass" />)}</div>
        <div className="absolute inset-x-0 bottom-[120px] flex justify-center gap-3">{["15s", "30s", "60s"].map((t, i) => <span key={t} className={cn("rounded-full px-4 py-1.5 text-[14px] font-semibold", i === 1 ? "bg-white text-black" : "bg-black/40 text-white")}>{t}</span>)}</div>
        <div className="absolute inset-x-0 bottom-[34px] flex items-center justify-around px-8"><CircleBtn icon={I.Image} to="create-gallery" tone="glass" size={46} /><Tap to="clips-publish" className="flex h-[78px] w-[78px] items-center justify-center rounded-full border-[5px] border-white"><div className="h-[56px] w-[56px] rounded-full bg-red" /></Tap><div className="w-[46px]" /></div>
      </Page>
    ),
  },
  formScreen({
    id: "clips-publish",
    flow: "moments",
    after: "clips-create",
    title: "Post a Clip",
    desc: "Cover frame, caption, hashtags, audience and two switches (allow comments, allow others to use my sound). Choose Everyone, Connections or Department.",
    notes: ["Cover → pick a frame.", "Audience → Audience sheet.", "Post → uploading → Clips viewer with your Clip on top."],
    navTitle: "New Clip",
    fields: [
      { label: "Caption", value: "POV: you found a seat in the library during exams 😭📚" },
      { label: "Topics", value: "#ExamSeason #GSU", icon: I.Hash },
      { label: "Who can watch", value: "Everyone", icon: I.Globe, right: <I.ChevronsUpDown size={18} className="text-l2" /> },
    ],
    extra: <Group><Row title="Allow comments" right={<Toggle />} /><Row title="Others can use my sound" right={<Toggle />} /></Group>,
    cta: "Post Clip",
    to: "create-uploading",
  }),
  {
    id: "profile-clips",
    flow: "profile",
    after: "profile-me",
    title: "Profile · Clips tab",
    desc: "A person’s Clips in a 3-column grid with view counts. Tapping opens the Clips viewer on that Clip.",
    notes: ["Tabs: Posts · Moments · Clips.", "Clip → Clips viewer.", "Pinned Clips show first."],
    render: () => (
      <Page tab="home">
        <NavBar left={<Back label="" />} title="@ibro_m" />
        <div className="flex flex-col items-center"><Avatar n={1} size={74} /><div className="mt-2 text-[20px] font-bold">Ibrahim Musa</div></div>
        <div className="mt-3 px-4"><Seg items={["Posts", "Moments", "Clips"]} active={2} /></div>
        <div className="mt-3 grid grid-cols-3 gap-[3px] px-[3px]">{[4, 6, 9, 2, 11, 7].map((n, i) => <Tap key={i} to="clips-viewer"><Photo n={n} className="aspect-[3/4]"><div className="absolute bottom-1.5 left-1.5 flex items-center gap-1 text-[12px] font-bold text-white drop-shadow"><I.Play size={12} fill="currentColor" /> {["12k", "3.4k", "980", "21k", "640", "1.2k"][i]}</div></Photo></Tap>)}</div>
      </Page>
    ),
  },
  sheetScreen({
    id: "content-types",
    flow: "create",
    after: "create-menu",
    title: "Which one should I use?",
    desc: "A tiny help sheet that ends the confusion between Post, Moment, Clip and Anonymous post.",
    notes: ["Reached from ‘Not sure?’ in the Create menu.", "Each row opens that composer."],
    bg: <Page dark full><div className="absolute inset-0 bg-black" /></Page>,
    h: 640,
    sheetTitle: "What’s the difference?",
    content: (
      <div className="px-5">{[[I.Image, "#007aff", "Post", "Photo or text that stays on your profile and feed.", "create-camera"], [I.CircleDashed, "#00875a", "Moment", "A photo or video that disappears after 24 hours.", "create-camera"], [I.Clapperboard, "#ff2d55", "Clip", "Short vertical video (up to 60 s) that can reach everyone on campus.", "clips-create"], [I.VenetianMask, "#5856d6", "Anonymous post", "Text, voice or poll with no name. Disappears in 7 days.", "pulse-compose"]].map(([Ic, c, t, s, to]) => { const C = Ic as typeof I.Home; return <Tap key={t as string} to={to as string} className="flex items-center gap-3 border-b border-sep py-3.5 last:border-0"><div className="flex h-11 w-11 items-center justify-center rounded-[14px] text-white" style={{ background: c as string }}><C size={22} /></div><div className="flex-1"><div className="text-[17px] font-semibold">{t as string}</div><div className="text-[13px] leading-snug text-l2">{s as string}</div></div><I.ChevronRight size={18} className="text-l3" /></Tap>; })}</div>
    ),
  }),

  /* ---------- Create menu and the missing starting points ---------- */
  {
    id: "create-menu",
    flow: "create",
    title: "Create menu (+)",
    desc: "The + button opens this sheet over the camera. Camera stays one tap away, but groups, events, notices and files finally have a starting point. Role-only items (Notice) appear only for class reps, lecturers and offices.",
    notes: ["Camera → Camera.", "Clip → Record a Clip.", "Text · Poll · Voice → their composers.", "Anonymous post → Anonymous composer.", "Group → New group. Event → Create event. Notice (staff) → Post a notice. Share a file → Upload to Study Library.", "Not sure? → Which one should I use?"],
    render: () => (
      <Page overlay={<Sheet h={700} close title="Create"><div className="grid grid-cols-3 gap-3 px-5">{[[I.Camera, "#007aff", "Camera", "create-camera"], [I.Clapperboard, "#ff2d55", "Clip", "clips-create"], [I.Type, "#ff9500", "Text", "create-text"], [I.ChartBar, "#34c759", "Poll", "create-poll"], [I.Mic, "#af52de", "Voice", "create-voice"], [I.VenetianMask, "#5856d6", "Anonymous", "pulse-compose"], [I.Laugh, "#ff9f0a", "Meme", "meme-templates"]].map(([Ic, c, t, to]) => { const C = Ic as typeof I.Home; return <Tap key={t as string} to={to as string} className="flex flex-col items-center gap-2 rounded-[22px] bg-fill py-4"><div className="flex h-12 w-12 items-center justify-center rounded-[16px] text-white" style={{ background: c as string }}><C size={24} /></div><div className="text-[14px] font-semibold">{t as string}</div></Tap>; })}</div><Group header="Start something"><Row icon={I.Users} color="#00875a" title="New group" chev to="group-new" /><Row icon={I.CalendarPlus} color="#ff2d55" title="Create an event" chev to="event-create" /><Row icon={I.FileUp} color="#ff9500" title="Share a file" sub="Study Library" chev to="library-upload" /><Row icon={I.Megaphone} color="#f5a300" title="Post a notice" sub="Class reps & staff" chev to="notice-create" /></Group><Tap to="content-types" className="mt-3 text-center text-[14px] font-semibold text-acc">Not sure which to use?</Tap></Sheet>}>
        <div className="absolute inset-0 bg-black" />
      </Page>
    ),
  },
  formScreen({
    id: "group-new",
    flow: "chats",
    after: "chat-new",
    title: "New group",
    desc: "Name, photo and members. Choose Open (anyone from your department can join by link) or Invite-only. Creator becomes admin.",
    notes: ["Add members → People picker.", "Create → Group chat.", "Class groups are created automatically for each course."],
    navTitle: "New group",
    fields: [
      { label: "Group name", value: "Hostel A Crew", icon: I.Users },
      { label: "Who can join", value: "Invite only", right: <I.ChevronsUpDown size={18} className="text-l2" /> },
      { label: "Members", value: "Amina, Sani, Zainab +2", icon: I.UserPlus },
    ],
    cta: "Create group",
    to: "chat-group",
  }),
  formScreen({
    id: "event-create",
    flow: "market",
    after: "event-ticket",
    title: "Create an event",
    desc: "For societies, departments and students. Free events use ‘I’m going’; paid tickets come later.",
    notes: ["Cover photo, name, place, time.", "Visibility: Campus / Department / Invite-only.", "Publish → Event detail with share link."],
    navTitle: "New event",
    fields: [
      { label: "Event name", value: "CS Week Hackathon" },
      { label: "When", value: "Sat 10 Jan · 10:00 AM", icon: I.CalendarClock },
      { label: "Where", value: "LT2, Science Block", icon: I.MapPin },
      { label: "Who can see it", value: "Whole campus", right: <I.ChevronsUpDown size={18} className="text-l2" /> },
    ],
    cta: "Publish event",
    to: "event-detail",
  }),
  formScreen({
    id: "notice-create",
    flow: "staff",
    after: "office-post",
    title: "Post a notice (who gets it)",
    desc: "Audience, expiry and preview for official notices. Class reps reach their class; offices reach the school, a faculty, a department or a level.",
    notes: ["Audience picker shows the exact count before sending.", "Expires: 1 day · 1 week · until I remove it.", "Send → Notice detail. Pin, push or silent."],
    navTitle: "New notice",
    fields: [
      { label: "Title", value: "Bursary clearance closes Friday" },
      { label: "Send to", value: "Faculty of Science · 400L (1,284 students)", icon: I.Users },
      { label: "Expires", value: "In 3 days", icon: I.Clock },
    ],
    extra: <Group><Row title="Send a push notification" right={<Toggle />} /><Row title="Pin to top of Campus" right={<Toggle on={false} />} /></Group>,
    cta: "Send notice",
    to: "notice-detail",
  }),
];
export { Banner, Chip, Progress, Seg, Sec, Stat2, Verified, listScreen, resultScreen };
