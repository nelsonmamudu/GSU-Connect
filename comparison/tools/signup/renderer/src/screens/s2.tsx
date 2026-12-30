import type { ReactNode } from "react";
import type { ScreenDef } from "../types";
import { cn } from "../utils/cn";
import { PEOPLE } from "../data";
import { ActionSheet, Avatar, Back, Badge, Banner, Btn, Chip, CircleBtn, Group, Hero, I, Keyboard, NavBar, Page, Photo, Row, Seg, Sheet, Skel, Tap, Text, Toast, Toggle, Verified, LargeTitle } from "../kit";
import { ChatRow, Empty, HomeHeader, PostCard, PulseCard, Rings, TodayCard } from "../blocks";

/* ---------- reusable bases ---------- */
function Feed({ tab = 0, top, children }: { tab?: number; top?: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex h-full flex-col">
      <HomeHeader tab={tab} />
      <div className="relative min-h-0 flex-1 overflow-hidden">
        {top}
        {children}
      </div>
    </div>
  );
}
const ForYou = () => (
  <Feed tab={0}>
    <Rings />
    <div className="pb-2 pt-1"><TodayCard compact /></div>
    <PostCard who={0} time="38m" text="Convocation rehearsal was chaotic but I’m so proud of this class. 🎓✨" photo={0} likes="1.2k" comments="84" liked />
    <PulseCard hot text="Whoever keeps playing Burna Boy at the library 3rd floor, we love you. Please keep going." dept="Law" />
  </Feed>
);

const Media = ({ children }: { children?: ReactNode }) => <>{children}</>;
const Pad = ({ children }: { children: ReactNode }) => <div className="px-4">{children}</div>;

const reasons = ["Harassment or bullying", "Hate or discrimination", "Nudity or sexual content", "Misinformation", "Self-harm or suicide", "Spam or scam", "Something else"];

export const s2: ScreenDef[] = [
  /* ===================== HOME ===================== */
  {
    id: "home-foryou",
    flow: "home",
    title: "Home · For You",
    desc: "The daily destination. People first: rings row (Moments + gold official notices), a slim Today card, then a mixed feed of posts, sponsored deals and anonymous posts (which look completely different from normal posts).",
    notes: ["Avatar (top-left) → My profile.", "Bell (top-right) → Notifications. Magnifier → Search.", "Tap a ring → Moments viewer (gold ring → Notice story).", "Today card → Campus Today.", "Double-tap photo → like burst. Long-press heart → reaction picker.", "Tap post body → Post detail. ⋯ → Post menu."],
    render: () => <Page tab="home"><ForYou /></Page>,
  },
  {
    id: "home-following",
    flow: "home",
    title: "Home · Connections",
    desc: "Chronological posts from your connections. No algorithm, no anonymous posts. Lightweight and calm.",
    notes: ["Swipe horizontally or tap tab to switch between For You / Connections / Campus."],
    render: () => (
      <Page tab="home">
        <Feed tab={1}>
          <Rings />
          <PostCard who={2} time="1h" text="Clinical posting week 2. Tired but grateful. 🏥" photo={7} likes="312" comments="19" />
          <PostCard who={3} time="3h" text="Who’s going to the Economics Week quiz on Saturday?" likes="48" comments="12" /><PostCard own who={1} time="5h" text="Shipping my first mobile app this weekend 💻" likes="64" comments="7" />
        </Feed>
      </Page>
    ),
  },
  {
    id: "home-campus",
    flow: "home",
    title: "Home · Campus tab",
    desc: "Official and class content in one calm stream: verified notices, class group updates, deadlines. Utility dressed as content.",
    notes: ["Notice card → Notice detail.", "Class update → Class group chat.", "Gold ring = verified office."],
    render: () => (
      <Page tab="home">
        <Feed tab={2}>
          <div className="px-4 pt-3">
            <div className="rounded-[24px] border border-gold/50 bg-gold/10 p-4">
              <div className="flex items-center gap-2"><Avatar n={3} size={36} ring="gold" office /><div className="flex-1"><div className="flex items-center gap-1 text-[15px] font-semibold">Registry <Verified gold /></div><div className="text-[12px] text-l2">Official notice · 2m ago</div></div><Badge tone="gold">Important</Badge></div>
              <Tap to="notice-detail" className="mt-2.5 text-[16px] font-semibold leading-snug">First semester examination timetable 2025/2026 is now available.</Tap>
              <div className="mt-1 text-[14px] leading-snug text-l2">Examinations begin Monday 12 January. Check your department board…</div>
              <div className="mt-3 flex items-center gap-4 text-[13px] font-semibold text-l2"><span className="flex items-center gap-1"><I.Eye size={15} /> 3.4k</span><span className="flex items-center gap-1"><I.Heart size={15} /> 212</span><span className="ml-auto text-acc">Read notice</span></div>
            </div>
            <div className="mt-3 flex items-center gap-3 rounded-[22px] bg-fill p-3.5">
              <div className="flex h-11 w-11 items-center justify-center rounded-[14px] bg-blue text-white"><I.Users size={22} /></div>
              <div className="flex-1"><div className="text-[15px] font-semibold">CSC 301 · Class group</div><div className="text-[13px] text-l2">Dr. Abdullahi: Assignment 2 due Friday</div></div>
              <Badge tone="red">2</Badge>
            </div>
            <div className="mt-3 flex items-center gap-3 rounded-[22px] bg-fill p-3.5">
              <div className="flex h-11 w-11 items-center justify-center rounded-[14px] bg-orange text-white"><I.CalendarClock size={22} /></div>
              <div className="flex-1"><div className="text-[15px] font-semibold">Deadline · Bursary clearance</div><div className="text-[13px] text-l2">Closes in 2 days</div></div>
              <I.ChevronRight size={18} className="text-l3" />
            </div>
          </div>
        </Feed>
      </Page>
    ),
  },
  {
    id: "home-loading",
    flow: "home",
    title: "Home · Loading skeleton",
    state: "Loading",
    desc: "Skeleton shimmer in the exact shape of content. No spinners; first paint under 1 s from cache.",
    render: () => (
      <Page tab="home">
        <Feed tab={0}>
          <div className="flex gap-3.5 px-4 py-2">{Array.from({ length: 5 }).map((_, i) => <div key={i} className="flex flex-col items-center gap-1.5"><Skel className="h-[64px] w-[64px] rounded-full" /><Skel className="h-2.5 w-10" /></div>)}</div>
          {[0, 1].map((i) => (
            <div key={i} className="space-y-3 border-b border-sep px-4 py-3"><div className="flex items-center gap-3"><Skel className="h-10 w-10 rounded-full" /><div className="space-y-1.5"><Skel className="h-3 w-32" /><Skel className="h-2.5 w-20" /></div></div><Skel className="h-3 w-full" /><Skel className="h-3 w-4/5" />{i === 0 && <Skel className="h-[260px] w-full rounded-[22px]" />}</div>
          ))}
        </Feed>
      </Page>
    ),
  },
  {
    id: "home-refresh",
    flow: "home",
    title: "Home · Pull to refresh",
    state: "Gesture",
    desc: "Pull-down reveals the GSU mark that spins while loading, then a light haptic on release.",
    notes: ["Pull > 80 pt triggers refresh. Haptic: light tick at threshold."],
    render: () => (
      <Page tab="home">
        <Feed tab={0} top={<div className="flex h-[64px] items-center justify-center gap-2 text-[14px] font-semibold text-l2"><I.RefreshCw size={18} className="text-acc" /> Updating the gist…</div>}>
          <Rings />
          <PostCard who={0} time="38m" text="Convocation rehearsal was chaotic but I’m so proud of this class. 🎓✨" photo={0} likes="1.2k" liked />
        </Feed>
      </Page>
    ),
  },
  {
    id: "home-newposts",
    flow: "home",
    title: "Home · New posts pill",
    state: "Live",
    desc: "A floating pill appears when fresh content arrives so the feed never jumps under the thumb.",
    notes: ["Tap pill → scrolls to top and refreshes with a spring."],
    render: () => (
      <Page tab="home">
        <ForYou />
        <Tap className="absolute left-1/2 top-[132px] z-20 flex -translate-x-1/2 items-center gap-2 rounded-full bg-acc py-2 pl-2 pr-4 text-[14px] font-semibold text-white shadow-xl dark:text-black">
          <div className="flex -space-x-2"><Avatar n={3} size={22} /><Avatar n={4} size={22} /></div><I.ArrowUp size={15} strokeWidth={3} /> 12 new
        </Tap>
      </Page>
    ),
  },
  {
    id: "home-reactions",
    flow: "home",
    title: "Reaction picker (long-press)",
    state: "Gesture",
    desc: "Long-press the heart for five campus reactions. Haptic tick as the finger slides across; selected emoji scales 1.4×.",
    notes: ["Slide and release to react. Slide off to cancel.", "Counts update optimistically."],
    render: () => (
      <Page tab="home" overlay={
        <div className="absolute inset-0 z-[45] bg-black/35">
          <div className="absolute bottom-[318px] left-4 flex items-center gap-1 rounded-full bg-card px-3 py-2 shadow-2xl">
            {["🔥", "😂", "😭", "💀", "👏", "❤️"].map((e, i) => <Tap key={e} to="home-foryou" className={cn("text-[32px] transition", i === 0 && "-translate-y-2 scale-125")}>{e}</Tap>)}
          </div>
        </div>}>
        <ForYou />
      </Page>
    ),
  },
  {
    id: "home-like-burst",
    flow: "home",
    title: "Double-tap like burst",
    state: "Gesture",
    desc: "Double-tap a photo for a heart burst with particles and a medium haptic.",
    render: () => (
      <Page tab="home">
        <Feed tab={0}>
          <PostCard who={0} time="38m" text="Convocation rehearsal was chaotic but I’m so proud of this class. 🎓✨" photo={0} likes="1.2k" liked />
          <div className="pointer-events-none absolute left-1/2 top-[250px] -translate-x-1/2">
            <I.Heart size={120} className="text-white drop-shadow-2xl" fill="currentColor" style={{ filter: "drop-shadow(0 10px 20px rgba(255,45,85,0.6))", color: "#ff2d55" }} />
            {["-top-4 left-2", "top-2 -right-4", "-bottom-2 left-0", "top-6 -left-6"].map((c, i) => <I.Heart key={i} size={18} className={cn("absolute text-pink", c)} fill="currentColor" />)}
          </div>
        </Feed>
      </Page>
    ),
  },
  {
    id: "post-menu",
    flow: "home",
    title: "Post menu (⋯)",
    state: "Action sheet",
    desc: "Native action sheet. Destructive actions in red; Report is always one tap away.",
    notes: ["Report → Report reasons.", "Mute / Not interested trains the feed.", "Own post shows Edit / Delete instead."],
    render: () => (
      <Page tab="home" overlay={<ActionSheet title="Amina Bello’s post" actions={[{ t: "Save post", icon: I.Bookmark }, { t: "Copy link", icon: I.Link }, { t: "Not interested", icon: I.EyeOff }, { t: "Mute Amina", icon: I.BellOff }, { t: "Report…", icon: I.Flag, danger: true, to: "report-reasons" }, { t: "Block Amina", icon: I.Ban, danger: true, to: "block-confirm" }]} />}>
        <ForYou />
      </Page>
    ),
  },
  {
    id: "share-sheet",
    flow: "home",
    title: "Share sheet",
    state: "Sheet",
    desc: "Send inside GSU Connect first (recent chats), then WhatsApp / Status / copy link. Optimised for Nigerian share habits.",
    notes: ["Tap a person to send as a chat card.", "WhatsApp Status shares a branded image card."],
    render: () => (
      <Page tab="home" overlay={
        <Sheet title="Share" h={450} close>
          <div className="no-scrollbar flex gap-4 overflow-hidden px-5 pt-1">{PEOPLE.slice(2, 7).map((p) => <div key={p.handle} className="flex w-[64px] shrink-0 flex-col items-center"><Avatar n={p.n} size={58} /><div className="mt-1 w-full truncate text-center text-[12px]">{p.name.split(" ")[0]}</div></div>)}</div>
          <div className="mx-5 mt-4 h-px bg-sep" />
          <div className="mt-4 grid grid-cols-4 gap-y-4 px-4">
            {[["WhatsApp", "#25D366", I.MessageCircle], ["Status", "#25D366", I.CircleDashed], ["Instagram", "#E1306C", I.Camera], ["X", "#000", I.AtSign], ["Copy link", "#8e8e93", I.Link], ["Save image", "#007aff", I.Download], ["QR code", "#5856d6", I.QrCode], ["More", "#8e8e93", I.Ellipsis]].map(([t, c, Ic]) => { const C = Ic as typeof I.Home; return <div key={t as string} className="flex flex-col items-center gap-1.5"><div className="flex h-[54px] w-[54px] items-center justify-center rounded-full text-white" style={{ background: c as string }}><C size={26} /></div><div className="text-[12px]">{t as string}</div></div>; })}
          </div>
        </Sheet>}>
        <ForYou />
      </Page>
    ),
  },
  {
    id: "report-reasons",
    flow: "home",
    title: "Report · choose reason",
    desc: "Short, human report flow. Reports go to peer moderators first, then admins. Reporter stays anonymous.",
    notes: ["Select a reason → Details & submit.", "Self-harm shows support resources immediately."],
    render: () => (
      <Page tab="home" overlay={
        <Sheet title="Report post" h={610} close>
          <div className="px-5 pb-2 text-[14px] text-l2">Why are you reporting this? Your report is anonymous.</div>
          <div className="mx-4 overflow-hidden rounded-[22px] bg-card">{reasons.map((r) => <Row key={r} title={r} chev to="report-details" />)}</div>
        </Sheet>}>
        <ForYou />
      </Page>
    ),
  },
  {
    id: "report-done",
    flow: "home",
    title: "Report submitted",
    state: "Success",
    desc: "Closes the loop: what happens next, with quick Mute/Block follow-ups.",
    render: () => (
      <Page overlay={<Sheet h={470} grabber={false}><div className="flex h-full flex-col items-center px-6 pt-10 text-center"><div className="flex h-[72px] w-[72px] items-center justify-center rounded-full bg-accsoft text-acc"><I.ShieldCheck size={38} /></div><div className="mt-4 text-[24px] font-bold tracking-[-0.02em]">Thanks for looking out</div><div className="mt-1.5 text-[15px] leading-snug text-l2">Student moderators will review this within 24 hours. You’ll get an update in Notifications.</div><div className="mt-6 w-full space-y-2.5"><Btn v="gray" icon={I.BellOff} to="home-foryou">Mute Amina</Btn><Btn v="danger" icon={I.Ban} to="block-confirm">Block Amina</Btn><Btn to="home-foryou">Done</Btn></div></div></Sheet>}>
        <ForYou />
      </Page>
    ),
  },
  {
    id: "block-confirm",
    flow: "home",
    title: "Block confirmation",
    state: "Alert",
    desc: "Clear consequences in one sentence. Reversible from Settings.",
    render: () => (
      <Page tab="home" overlay={<div className="absolute inset-0 z-[45] flex items-center justify-center bg-black/40"><div className="w-[290px] overflow-hidden rounded-[30px] bg-bar text-center backdrop-blur-xl"><div className="px-5 pb-5 pt-6"><div className="text-[17px] font-semibold">Block Amina?</div><div className="mt-1 text-[14px] leading-snug">She won’t be able to message you or see your posts. She isn’t told.</div></div><div className="flex"><Tap back className="flex h-[48px] flex-1 items-center justify-center border-t border-sep text-[17px] text-acc">Cancel</Tap><Tap to="home-foryou" className="flex h-[48px] flex-1 items-center justify-center border-l border-t border-sep text-[17px] font-semibold text-red">Block</Tap></div></div></div>}>
        <ForYou />
      </Page>
    ),
  },
  {
    id: "home-offline",
    flow: "home",
    title: "Home · Offline",
    state: "Offline",
    desc: "Cached feed stays readable. A quiet banner explains what will sync. Likes and posts queue and send automatically.",
    notes: ["Queued actions show a clock glyph, then a tick on sync."],
    render: () => (
      <Page tab="home">
        <Feed tab={0}>
          <div className="pt-2"><Banner icon={I.WifiOff}>You’re offline. Showing saved posts. Likes will send later.</Banner></div>
          <PostCard who={2} time="1h" text="Clinical posting week 2. Tired but grateful. 🏥" photo={7} likes="312" comments="19" />
          <div className="flex items-center gap-2 px-4 py-2 text-[13px] text-l2"><I.Clock size={14} /> 1 post waiting to send</div>
        </Feed>
      </Page>
    ),
  },
  {
    id: "home-poll",
    flow: "home",
    title: "Feed · Poll post (This or That)",
    desc: "One-tap vote with live animated bars. Results appear after voting.",
    notes: ["Tap an option → bar fills and percentage counts up. Haptic: light."],
    render: () => (
      <Page tab="home">
        <Feed tab={0}>
          <PostCard who={3} time="20m" text="Be honest: which is the real GSU breakfast? 👇" likes="402" comments="91" poll={
            <div className="mt-3 space-y-2">
              {[["Akara & pap", 64, true], ["Bread & egg", 36, false]].map(([t, v, on]) => (
                <div key={t as string} className="relative h-[48px] overflow-hidden rounded-[16px] bg-fill"><div className={cn("absolute inset-y-0 left-0", on ? "bg-accsoft" : "bg-fill2")} style={{ width: `${v}%` }} /><div className="relative flex h-full items-center justify-between px-4 text-[16px]"><span className={cn("flex items-center gap-2", on && "font-semibold")}>{on && <I.CircleCheck size={18} className="text-acc" />}{t as string}</span><span className="font-semibold">{v as number}%</span></div></div>
              ))}
              <div className="px-1 text-[13px] text-l2">1,204 votes · 6h left</div>
            </div>} />
          <PostCard who={4} time="1h" text="Quick one: where is the best place to print on campus?" likes="62" comments="40" />
        </Feed>
      </Page>
    ),
  },
  {
    id: "home-sponsored",
    flow: "home",
    title: "Feed · Sponsored Campus Deal",
    desc: "Local businesses promote inside the feed, always labelled and geofenced to campus. Never mimics a student post.",
    notes: ["Tap card → Partner detail.", "‘Why am I seeing this?’ opens an explainer."],
    render: () => (
      <Page tab="home">
        <Feed tab={0}>
          <div className="px-4 pt-3">
            <div className="overflow-hidden rounded-[24px] bg-card shadow-[0_1px_0_var(--sep),0_0_0_1px_var(--sep)]">
              <Photo n={5} className="h-[230px]"><div className="absolute left-3 top-3 rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-white">Sponsored · Campus Deal</div></Photo>
              <div className="p-4"><div className="text-[19px] font-bold tracking-[-0.02em]">Mama Put · 15% off for GSU students</div><div className="mt-1 text-[14px] text-l2">Show your GSU Connect profile at the counter. Valid until Friday.</div><div className="mt-3 flex items-center justify-between"><div className="flex items-center gap-1.5 text-[13px] text-l2"><I.MapPin size={14} /> 300 m from Main Gate</div><Btn size="sm" full={false}>Get deal</Btn></div></div>
            </div>
          </div>
          <PostCard who={5} time="2h" text="Anyone heading to Gombe Town tomorrow? Let’s share a ride." likes="22" comments="14" />
        </Feed>
      </Page>
    ),
  },
  {
    id: "home-empty-following",
    flow: "home",
    title: "Connections · Empty",
    state: "Empty",
    desc: "Humour instead of ‘No data’. A single CTA to fix it.",
    render: () => (
      <Page tab="home">
        <Feed tab={1}>
          <Empty icon={I.UsersRound} title="It’s quiet here… too quiet" sub="Connect with a few people from your department and this page will wake up." cta="Find people" to="explore-people" />
        </Feed>
      </Page>
    ),
  },

  /* ===================== POSTS & COMMENTS ===================== */
  {
    id: "post-detail",
    flow: "post",
    title: "Post detail",
    desc: "Full post with engagement summary, reaction faces and threaded comments entry.",
    notes: ["Back chevron → Home.", "Reactions count → Who reacted.", "Comment field → keyboard + reply.", "Avatar / name → Profile."],
    render: () => (
      <Page>
        <NavBar left={<Back label="Home" />} title="Post" right={<I.Ellipsis size={24} />} />
        <div className="px-4 pt-2">
          <div className="flex items-center gap-3"><Tap to="profile-other"><Avatar n={0} size={44} ring="moment" /></Tap><div className="flex-1"><div className="flex items-center gap-1 text-[16px] font-semibold">Amina Bello <Verified /></div><div className="text-[13px] text-l2">Mass Communication · 300L · 38m</div></div><Btn size="sm" full={false} v="tint">Connected</Btn></div>
          <div className="mt-3 text-[18px] leading-snug">Convocation rehearsal was chaotic but I’m so proud of this class. 🎓✨ <Tap to="home-hashtag" className="inline text-acc">#GSU2025</Tap></div>
          <Tap to="photo-fullscreen"><Photo n={0} className="mt-3 aspect-[4/4.2] w-full rounded-[24px]" /></Tap>
          <Tap to="reactions-list" className="mt-3 flex items-center gap-2 text-[14px]"><div className="flex -space-x-2">{[3, 4, 5].map((n) => <Avatar key={n} n={n} size={24} className="rounded-full ring-2 ring-bg" />)}</div><span className="text-l2"><b className="text-label">Sani</b> and 1,199 others reacted</span></Tap>
          <div className="mt-3 flex items-center justify-between border-y border-sep py-2.5 text-l2"><div className="flex gap-6"><span className="flex items-center gap-1.5 text-pink"><I.Heart size={24} fill="currentColor" /> 1.2k</span><Tap to="comments-sheet" className="flex items-center gap-1.5"><I.MessageCircle size={24} /> 84</Tap><span className="flex items-center gap-1.5"><I.Repeat2 size={24} /> 31</span></div><div className="flex gap-4"><Tap to="share-sheet"><I.Send size={22} /></Tap><I.Bookmark size={22} /></div></div>
          <div className="mt-3 text-[15px] font-semibold">Top comments</div>
          {[[3, "Sani", "Congratulations Amina!! Mass Comm we move 🔥", "12m", "48"], [4, "Zainab", "The group photo goes crazy", "20m", "21"]].map(([n, nm, t, tm, l]) => (
            <div key={nm as string} className="mt-3 flex gap-3"><Avatar n={n as number} size={34} /><div className="flex-1"><div className="rounded-[18px] bg-fill px-3.5 py-2"><div className="text-[14px] font-semibold">{nm as string}</div><div className="text-[15px] leading-snug">{t as string}</div></div><div className="mt-1 flex gap-4 px-2 text-[12px] font-semibold text-l2"><span>{tm as string}</span><span>Like · {l as string}</span><span>Reply</span></div></div></div>
          ))}
        </div>
        <Tap to="comment-typing" className="absolute inset-x-0 bottom-0 flex items-center gap-3 border-t border-sep bg-bar px-4 pb-[34px] pt-3"><Avatar n={1} size={34} /><div className="flex h-[42px] flex-1 items-center rounded-full bg-fill px-4 text-[16px] text-l3">Add a comment…</div></Tap>
      </Page>
    ),
  },
  {
    id: "comments-sheet",
    flow: "post",
    title: "Comments sheet",
    state: "Sheet",
    desc: "Instagram-style half sheet over the post so context is never lost. Drag up for full height.",
    notes: ["Drag handle → expand.", "Swipe a comment left → Reply / Report.", "Composer → keyboard."],
    render: () => (
      <Page tab="home" overlay={
        <Sheet title="84 comments" h={620}>
          <div className="space-y-4 px-5 pt-1">
            {[[3, "Sani", "Congratulations Amina!! Mass Comm we move 🔥", "12m", "48"], [4, "Zainab", "The group photo goes crazy", "20m", "21"], [5, "Chidi", "Where did you get that gown fitted? 😂", "31m", "9"], [6, "Blessing", "Proud of you ❤️", "40m", "4"]].map(([n, nm, t, tm, l]) => (
              <div key={nm as string} className="flex gap-3"><Avatar n={n as number} size={36} /><div className="flex-1"><div className="text-[13px] text-l2"><b className="text-label">{nm as string}</b> · {tm as string}</div><div className="text-[15px] leading-snug">{t as string}</div><Tap to="comment-thread" className="mt-1 text-[12px] font-semibold text-l2">Reply · View 3 replies</Tap></div><div className="flex flex-col items-center text-l2"><I.Heart size={18} /><span className="text-[11px]">{l as string}</span></div></div>
            ))}
          </div>
          <Tap to="comment-typing" className="absolute inset-x-0 bottom-0 flex items-center gap-3 border-t border-sep bg-bg px-4 pb-6 pt-3"><Avatar n={1} size={34} /><div className="flex h-[42px] flex-1 items-center rounded-full bg-fill px-4 text-[16px] text-l3">Add a comment…</div></Tap>
        </Sheet>}>
        <ForYou />
      </Page>
    ),
  },
  {
    id: "comment-typing",
    flow: "post",
    title: "Comment composer · replying",
    state: "Keyboard",
    desc: "Replying shows context chip with cancel. Emoji quick-bar above keyboard.",
    notes: ["Send arrow enables once text exists.", "Optimistic insert with silent retry."],
    render: () => (
      <Page keyboard overlay={<Keyboard suggestions={["Congrats", "Thank you", "🔥"]} />}>
        <NavBar left={<Back label="Post" />} title="Comments" />
        <div className="space-y-4 px-5 pt-3">
          <div className="flex gap-3"><Avatar n={3} size={36} /><div><div className="text-[13px] text-l2"><b className="text-label">Sani</b> · 12m</div><div className="text-[15px]">Congratulations Amina!! Mass Comm we move 🔥</div></div></div>
        </div>
        <div className="absolute inset-x-0 bottom-[322px] z-10 border-t border-sep bg-bar">
          <div className="flex items-center justify-between px-4 py-2 text-[13px] text-l2"><span>Replying to <b className="text-label">Sani</b></span><I.X size={16} /></div>
          <div className="flex items-center gap-3 px-4 pb-3"><Avatar n={1} size={34} /><div className="flex h-[42px] flex-1 items-center rounded-full bg-fill px-4 text-[16px]">Mass Comm forever 🙌<span className="ml-px h-5 w-[2px] bg-acc" /></div><div className="flex h-9 w-9 items-center justify-center rounded-full bg-acc text-white dark:text-black"><I.ArrowUp size={20} strokeWidth={3} /></div></div>
        </div>
      </Page>
    ),
  },
  {
    id: "comment-thread",
    flow: "post",
    title: "Comment thread",
    desc: "Threaded replies, one level deep, with the original comment pinned on top.",
    render: () => (
      <Page>
        <NavBar left={<Back label="" />} title="Replies" />
        <div className="px-5 pt-3">
          <div className="flex gap-3 border-b border-sep pb-4"><Avatar n={3} size={40} /><div><div className="text-[13px] text-l2"><b className="text-label">Sani</b> · 12m</div><div className="text-[16px] leading-snug">Congratulations Amina!! Mass Comm we move 🔥</div></div></div>
          {[[0, "Amina", "Thank you Sani 🥹 see you at the party"], [4, "Zainab", "Wait is there a party??"], [3, "Sani", "Saturday, Faculty hall. DM me"]].map(([n, nm, t]) => (
            <div key={t as string} className="ml-8 mt-4 flex gap-3"><Avatar n={n as number} size={32} /><div><div className="text-[13px] text-l2"><b className="text-label">{nm as string}</b> · 8m</div><div className="text-[15px] leading-snug">{t as string}</div></div></div>
          ))}
        </div>
      </Page>
    ),
  },
  {
    id: "reactions-list",
    flow: "post",
    title: "Who reacted",
    state: "Sheet",
    desc: "Segmented by reaction type. Connect button inline.",
    render: () => (
      <Page overlay={
        <Sheet title="1.2k reactions" h={600} close>
          <div className="no-scrollbar flex gap-2 overflow-hidden px-4 pb-3">{[["All", "1.2k"], ["❤️", "812"], ["🔥", "264"], ["😂", "98"], ["👏", "32"]].map(([e, c], i) => <Chip key={e} on={i === 0}>{e} {c}</Chip>)}</div>
          <div className="px-5">{PEOPLE.slice(0, 6).map((p, i) => <div key={p.handle} className="flex items-center gap-3 py-2.5"><div className="relative"><Avatar n={p.n} size={46} /><span className="absolute -bottom-1 -right-1 text-[15px]">{["❤️", "🔥", "😂", "❤️", "👏", "🔥"][i]}</span></div><div className="flex-1"><div className="text-[16px] font-semibold">{p.name}</div><div className="text-[13px] text-l2">{p.dept}</div></div><Btn size="sm" full={false} v={i % 2 ? "gray" : "fill"}>{i % 2 ? "Connected" : "Connect"}</Btn></div>)}</div>
        </Sheet>}>
        <ForYou />
      </Page>
    ),
  },

  /* ===================== ANONYMOUS ===================== */
  {
    id: "pulse-feed",
    flow: "pulse",
    title: "Anonymous · feed",
    desc: "The anonymous campus feed. Department filter chips, Hot/New toggle and a floating ‘Say something’ capsule. Indigo identity separates it from named content.",
    notes: ["Chips filter by department.", "Hot / New / Near you segment.", "‘Say something’ → Anonymous composer.", "Info icon → Anonymity explainer."],
    render: () => (
      <Page tab="explore">
        <div className="flex h-full flex-col">
          <LargeTitle sub="Whole campus · no names" right={<><CircleBtn icon={I.TrendingUp} to="pulse-trending" /><CircleBtn icon={I.Info} to="pulse-explainer" /></>}>Anonymous</LargeTitle>
          <div className="no-scrollbar flex gap-2 overflow-hidden px-4 pb-2"><Chip on>All campus</Chip><Chip>Computer Science</Chip><Chip>Law</Chip><Chip>Nursing</Chip></div>
          <div className="px-4 pb-1"><Seg items={["Hot", "New", "Near you"]} /></div>
          <div className="min-h-0 flex-1 overflow-hidden">
            <PulseCard hot text="Lowkey the cafeteria jollof on Thursdays is the reason I come to school." dept="Law" time="3m" fire="402" laugh="211" />
            <PulseCard text="Lecturer said ‘this will not come out’ and then it came out. Why do they do this to us 😭" dept="Computer Science" time="12m" fire="88" laugh="301" skull="120" />
            <PulseCard text="Unpopular opinion: 8am classes should be illegal." dept="Nursing" time="25m" />
          </div>
          <Tap to="pulse-compose" className="absolute bottom-[104px] right-4 z-20 flex items-center gap-2 rounded-full bg-gradient-to-br from-indigo to-purple px-5 py-3.5 text-[16px] font-semibold text-white shadow-[0_14px_26px_-8px_rgba(88,86,214,0.7)]"><I.Ghost size={20} /> Say something</Tap>
        </div>
      </Page>
    ),
  },
  {
    id: "pulse-detail",
    flow: "pulse",
    title: "Anonymous · post detail",
    desc: "Full anonymous post with reactions and anonymous comments (behind a server flag). Commenters are numbered per-thread, never identifiable.",
    notes: ["Comment as ‘Anon #3’ — a per-thread alias.", "⋯ → Report. Management cannot see authors."],
    render: () => (
      <Page>
        <NavBar left={<Back label="Anonymous" />} title="Gist" right={<I.Ellipsis size={24} />} />
        <div className="px-4 pt-2">
          <div className="flex items-center gap-3"><Avatar anon size={44} /><div><div className="text-[16px] font-semibold">Anonymous</div><div className="text-[13px] text-l2">Law · 3m</div></div><Badge tone="pink" className="ml-auto">🔥 Hot</Badge></div>
          <div className="mt-3 text-[20px] leading-snug tracking-[-0.01em]">Lowkey the cafeteria jollof on Thursdays is the reason I come to school.</div>
          <div className="mt-4 flex gap-2">{[["🔥", "402"], ["😂", "211"], ["💀", "41"], ["👏", "18"]].map(([e, c]) => <div key={e} className="flex h-[36px] items-center gap-1.5 rounded-full bg-fill px-3.5 text-[15px] font-semibold">{e} {c}</div>)}</div>
          <div className="mt-5 border-t border-sep pt-3 text-[15px] font-semibold">36 anonymous comments</div>
          {[["Anon #1", "Thursday jollof gang 🙌"], ["Anon #2", "Bro it’s the smokey one for me"], ["Anon #3 · you", "I will never admit I queued twice"]].map(([a, t]) => (
            <div key={a} className="mt-3 flex gap-3"><Avatar anon size={32} /><div className="rounded-[18px] bg-fill px-3.5 py-2"><div className="text-[12px] font-semibold text-indigo">{a}</div><div className="text-[15px]">{t}</div></div></div>
          ))}
        </div>
        <div className="absolute inset-x-0 bottom-0 flex items-center gap-3 border-t border-sep bg-bar px-4 pb-[34px] pt-3"><Avatar anon size={34} /><div className="flex h-[42px] flex-1 items-center rounded-full bg-fill px-4 text-[16px] text-l3">Comment anonymously…</div></div>
      </Page>
    ),
  },
  {
    id: "pulse-compose",
    flow: "pulse",
    title: "Anonymous · compose",
    state: "Keyboard",
    desc: "Fast text-first composer. Posting anonymously is the default here, with a clear identity pill and character ring.",
    notes: ["Post enabled with text. Auto-filter runs before publish.", "Add poll / voice / photo from toolbar.", "Under-18 accounts see a disabled state."],
    render: () => (
      <Page keyboard overlay={<Keyboard suggestions={["jollof", "exam", "lecturer"]} />}>
        <NavBar left={<Text back className="text-[17px]">Cancel</Text>} title="New gist" right={<Btn size="sm" full={false}>Post</Btn>} />
        <div className="flex gap-3 px-4 pt-3"><Avatar anon size={44} /><div className="flex-1"><Tap to="pulse-explainer" className="flex w-fit items-center gap-1.5 rounded-full bg-indigo/15 px-3 py-1 text-[13px] font-bold text-indigo"><I.Lock size={13} /> Anonymous · Law</Tap><div className="mt-3 text-[20px] leading-snug">Honest question: does anybody actually read the course outline?<span className="ml-px inline-block h-6 w-[2px] translate-y-[5px] bg-acc" /></div></div></div>
        <div className="absolute inset-x-0 bottom-[322px] flex items-center justify-between border-t border-sep bg-bar px-4 py-2.5"><div className="flex gap-5 text-acc"><I.Image size={24} /><I.ChartNoAxesColumn size={24} /><I.Mic size={24} /><I.Hash size={24} /></div><div className="flex items-center gap-2 text-[13px] text-l2">212<svg width="22" height="22" viewBox="0 0 22 22"><circle cx="11" cy="11" r="9" stroke="var(--fill2)" strokeWidth="3" fill="none" /><circle cx="11" cy="11" r="9" stroke="var(--acc)" strokeWidth="3" fill="none" strokeDasharray="57" strokeDashoffset="20" transform="rotate(-90 11 11)" /></svg></div></div>
      </Page>
    ),
  },
  {
    id: "pulse-explainer",
    flow: "pulse",
    title: "How anonymity works",
    state: "Sheet",
    desc: "The trust screen. Three plain promises plus the moderation path. Linked from every anonymous surface.",
    notes: ["Learn more → full safety page."],
    render: () => (
      <Page tab="explore" overlay={
        <Sheet h={640} close>
          <div className="px-6 pt-2 text-center"><div className="mx-auto flex h-[84px] w-[84px] items-center justify-center rounded-[26px] bg-gradient-to-br from-indigo to-purple text-white"><I.Ghost size={44} /></div><div className="mt-4 text-[26px] font-bold tracking-[-0.03em]">Anonymous, really</div></div>
          <div className="mt-5 space-y-4 px-6">
            {[[I.EyeOff, "Hidden from everyone", "Students, lecturers and management cannot see who posted, and nobody on the GSU Connect team can browse it. Only a recorded safety or legal check, approved by two people, can look."], [I.Building2, "Management sees trends only", "School leaders get aggregate topics and volume. Never names."], [I.Gavel, "Rules still apply", "Harassment and threats are removed. Repeat offenders lose their account."]].map(([Ic, t, s]) => { const C = Ic as typeof I.Home; return <div key={t as string} className="flex gap-3.5"><C size={26} className="mt-0.5 shrink-0 text-indigo" /><div><div className="text-[16px] font-semibold">{t as string}</div><div className="text-[14px] leading-snug text-l2">{s as string}</div></div></div>; })}
          </div>
          <div className="absolute inset-x-5 bottom-4"><Btn v="fill" back>Got it</Btn></div>
        </Sheet>}>
        <Page tab="explore"><div /></Page>
      </Page>
    ),
  },
  {
    id: "pulse-trending",
    flow: "pulse",
    title: "Anonymous · trending topics",
    desc: "What the campus is talking about right now, ranked, with department and volume. Aggregate view mirrors management’s sentiment dashboard.",
    notes: ["Tap a topic → filtered Anonymous feed."],
    render: () => (
      <Page tab="explore">
        <LargeTitle sub="Updated just now">Trending</LargeTitle>
        <div className="mt-1 px-4"><Seg items={["Campus", "My dept", "Hostels"]} /></div>
        <div className="mt-2 px-4">
          {[["1", "Exam timetable", "12.4k gists", "up"], ["2", "Hostel water", "8.1k gists", "up"], ["3", "Thursday jollof", "5.7k gists", "up"], ["4", "Convocation 2025", "4.2k gists", "flat"], ["5", "Transport fares", "3.1k gists", "down"], ["6", "Faculty Week", "2.6k gists", "up"]].map(([r, t, c, d]) => (
            <Tap key={t} to="pulse-feed" className="flex items-center gap-4 border-b border-sep py-3.5"><div className="w-6 text-[20px] font-bold text-l3">{r}</div><div className="flex-1"><div className="text-[17px] font-semibold">#{t.replace(" ", "")}</div><div className="text-[13px] text-l2">{c}</div></div>{d === "up" ? <I.TrendingUp size={20} className="text-acc" /> : d === "down" ? <I.TrendingDown size={20} className="text-red" /> : <I.Minus size={20} className="text-l2" />}</Tap>
          ))}
        </div>
      </Page>
    ),
  },
  {
    id: "pulse-hidden",
    flow: "pulse",
    title: "Anonymous · sensitive content hidden",
    state: "Safety",
    desc: "Auto-filtered or heavily reported content is blurred with a one-tap reveal. Self-harm content shows support resources instead.",
    notes: ["Show anyway reveals locally. Report → reasons."],
    render: () => (
      <Page tab="explore">
        <LargeTitle>Anonymous</LargeTitle>
        <PulseCard blur text="This content may include language that other students reported as hurtful or graphic." />
        <div className="mx-4 mt-3 rounded-[22px] bg-blue/10 p-4"><div className="flex items-center gap-2 text-[15px] font-semibold text-blue"><I.HeartPulse size={19} /> Need someone to talk to?</div><div className="mt-1 text-[14px] leading-snug text-l2">GSU counselling and a free helpline are one tap away. You’re not alone.</div><div className="mt-3"><Btn size="sm" full={false} v="tint">See support options</Btn></div></div>
      </Page>
    ),
  },
  {
    id: "pulse-voice",
    flow: "pulse",
    title: "Anonymous · voice gist",
    desc: "Voice notes in Anonymous are pitch-shifted to protect identity. Waveform player inside the card.",
    notes: ["Play/pause toggles. Speed 1× / 1.5× / 2×."],
    render: () => (
      <Page tab="explore">
        <LargeTitle>Anonymous</LargeTitle>
        <div className="px-4 py-3">
          <div className="flex items-center gap-3"><Avatar anon size={38} /><div><div className="text-[15px] font-semibold">Anonymous</div><div className="text-[13px] text-l2">Economics · 6m · Voice-masked</div></div></div>
          <div className="mt-3 flex items-center gap-3 rounded-[22px] bg-indigo/10 p-3"><div className="flex h-11 w-11 items-center justify-center rounded-full bg-indigo text-white"><I.Play size={20} fill="currentColor" /></div><div className="flex flex-1 items-center gap-[3px]">{Array.from({ length: 34 }).map((_, i) => <div key={i} className={cn("w-[3px] rounded-full", i < 14 ? "bg-indigo" : "bg-indigo/30")} style={{ height: 6 + Math.abs(Math.sin(i * 1.3)) * 24 }} />)}</div><span className="text-[13px] font-semibold text-indigo">0:42</span></div>
        </div>
      </Page>
    ),
  },
];

// referenced to keep tree-shaken helpers used
export const _unused = [Media, Pad, Group, Hero, Photo, ChatRow, Toast, Toggle, Text, Banner, Skel];
