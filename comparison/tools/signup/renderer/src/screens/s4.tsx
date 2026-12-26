import type { ScreenDef } from "../types";
import { cn } from "../utils/cn";
import { PEOPLE } from "../data";
import { ActionSheet, Alert, Avatar, Back, Badge, Btn, Chip, CircleBtn, Group, Hero, I, Keyboard, NavBar, Page, Photo, Progress, Row, Seg, Sheet, Tap, Text, Verified, LargeTitle } from "../kit";
import { Bubble, ChatRow, Empty, Logo } from "../blocks";
import { Foot } from "./common";

const depts = [["Science", 2480, "acc"], ["Arts", 2210, "pink"], ["Law", 2105, "indigo"], ["Medicine", 1960, "red"], ["Engineering", 1740, "blue"], ["Social Sci.", 1530, "orange"]];

function ThreadBase({ children, sub = "online" }: { children?: React.ReactNode; sub?: string }) {
  return (
    <>
      <NavBar left={<Back label="" />} title={<Tap to="profile-other" className="flex items-center justify-center gap-2"><Avatar n={0} size={30} /> Amina Bello</Tap>} sub={sub} right={<><I.Video size={22} className="text-acc" /><Tap to="chat-call"><I.Phone size={21} className="text-acc" /></Tap></>} border />
      <div className="space-y-2 pt-3">{children}</div>
    </>
  );
}
const Composer = ({ text }: { text?: string }) => (
  <div className="absolute inset-x-0 bottom-0 flex items-end gap-2.5 bg-bar px-3 pb-[32px] pt-2">
    <Tap to="chat-attach" className="flex h-[40px] w-[40px] items-center justify-center rounded-full bg-fill"><I.Plus size={22} /></Tap>
    <div className="flex min-h-[40px] flex-1 items-center rounded-[20px] border border-sep px-4 text-[16px]">{text ?? <span className="text-l3">Message</span>}{text && <span className="ml-px h-5 w-[2px] bg-acc" />}<I.Smile size={22} className="ml-auto text-l2" /></div>
    {text ? <div className="flex h-[40px] w-[40px] items-center justify-center rounded-full bg-acc text-white dark:text-black"><I.ArrowUp size={22} strokeWidth={3} /></div> : <Tap to="chat-voice" className="flex h-[40px] w-[40px] items-center justify-center rounded-full bg-fill"><I.Mic size={21} /></Tap>}
  </div>
);
const Thread = () => (
  <ThreadBase>
    <div className="text-center text-[12px] text-l2">Today</div>
    <Bubble>Did you see the timetable?? 😭</Bubble>
    <Bubble me time="9:12" ticks>yes!! Thursday 8am for CSC 301</Bubble>
    <Bubble>Why do they hate us</Bubble>
    <Bubble me time="9:14" ticks react="😂">we study together tonight?</Bubble>
    <Bubble w="p-0 overflow-hidden"><Photo n={11} className="h-[170px] w-[220px]" /></Bubble>
  </ThreadBase>
);

export const s4: ScreenDef[] = [
  /* ===================== CLASH, DROP, STREAKS ===================== */
  {
    id: "clash-hub", flow: "fun", title: "Campus Clash · hub", desc: "Weekly department vs department battles: polls, trivia and photo contests. Team colours, live score bar, and your department’s rank.", notes: ["Vote for your team → +10 points, haptic.", "Leaderboard → Rankings.", "Join a challenge → Photo contest / Trivia."],
    render: () => (
      <Page tab="explore">
        <NavBar left={<Back label="" />} title="Campus Clash" right={<I.Share size={22} className="text-acc" />} />
        <div className="mx-4 overflow-hidden rounded-[28px] bg-gradient-to-br from-[#14104a] to-[#4b3bd6] p-5 text-white">
          <div className="text-center text-[12px] font-bold uppercase tracking-widest text-white/70">Week 3 · Ends in 2d 4h</div>
          <div className="mt-4 flex items-center justify-between"><div className="text-center"><div className="mx-auto flex h-[64px] w-[64px] items-center justify-center rounded-full bg-acc text-[26px] font-black text-white dark:text-black">S</div><div className="mt-1.5 text-[17px] font-bold">Science</div><div className="text-[13px] text-white/70">2,480 pts</div></div><div className="text-[20px] font-black text-white/50">VS</div><div className="text-center"><div className="mx-auto flex h-[64px] w-[64px] items-center justify-center rounded-full bg-pink text-[26px] font-black text-white">A</div><div className="mt-1.5 text-[17px] font-bold">Arts</div><div className="text-[13px] text-white/70">2,210 pts</div></div></div>
          <div className="mt-4 flex h-[12px] overflow-hidden rounded-full"><div className="w-[53%] bg-acc" /><div className="flex-1 bg-pink" /></div>
          <div className="mt-4"><Btn v="white" to="clash-leaderboard" icon={I.Trophy}>Vote for Science</Btn></div>
        </div>
        <div className="px-5 pt-5 text-[22px] font-bold tracking-[-0.02em]">This week’s challenges</div>
        <div className="mt-2 space-y-2.5 px-4">
          {[[I.ChartNoAxesColumn, "Hot take poll", "Which faculty throws better parties?", "+10", "#5856d6", "clash-leaderboard"], [I.Camera, "Photo contest", "Best faculty-week outfit", "+50", "#ff2d55", "clash-photo"], [I.Brain, "Trivia: Gombe edition", "10 questions · 3 min", "+30", "#ff9500", "drop-play"]].map(([Ic, t, s, p, c, to]) => { const C = Ic as typeof I.Home; return <Tap key={t as string} to={to as string} className="flex items-center gap-3 rounded-[22px] bg-fill p-3.5"><div className="flex h-12 w-12 items-center justify-center rounded-[16px] text-white" style={{ background: c as string }}><C size={24} /></div><div className="flex-1"><div className="text-[16px] font-semibold">{t as string}</div><div className="text-[13px] text-l2">{s as string}</div></div><Badge>{p as string}</Badge></Tap>; })}
        </div>
      </Page>
    ),
  },
  {
    id: "clash-leaderboard", flow: "fun", title: "Clash · leaderboard", desc: "Department rankings with podium, live movement arrows and your own department pinned at the bottom.", render: () => (
      <Page tab="explore">
        <NavBar left={<Back label="" />} title="Leaderboard" />
        <div className="px-4"><Seg items={["Departments", "Hostels", "Students"]} /></div>
        <div className="mt-5 flex items-end justify-center gap-3 px-6">{[[1, "Arts", "2,210", 92, "#ff2d55"], [0, "Science", "2,480", 128, "#00875a"], [2, "Law", "2,105", 72, "#5856d6"]].map(([r, n, p, h, c]) => <div key={n as string} className="flex-1 text-center"><div className="text-[14px] font-bold">{n as string}</div><div className="text-[12px] text-l2">{p as string}</div><div className="mt-1.5 flex items-start justify-center rounded-t-[16px] pt-2 text-[24px] font-black text-white" style={{ height: h as number, background: c as string }}>{(r as number) + 1}</div></div>)}</div>
        <div className="mt-1 px-4">{depts.slice(3).map(([n, p], i) => <div key={n as string} className="flex items-center gap-3 border-b border-sep py-3"><span className="w-6 text-[17px] font-bold text-l2">{i + 4}</span><span className="flex-1 text-[17px] font-semibold">{n as string}</span><span className="text-[15px] text-l2">{p as number} pts</span><I.ChevronUp size={16} className="text-acc" /></div>)}</div>
        <div className="absolute inset-x-4 bottom-[110px] flex items-center gap-3 rounded-[20px] bg-accsoft p-3.5 ring-1 ring-acc/40"><span className="w-6 text-[17px] font-bold text-acc">1</span><Avatar n={1} size={34} /><div className="flex-1"><div className="text-[15px] font-semibold">Computer Science</div><div className="text-[12px] text-l2">Your department · +120 today</div></div><span className="font-bold text-acc">2,480</span></div>
      </Page>
    ),
  },
  {
    id: "clash-photo", flow: "fun", title: "Clash · photo contest", desc: "Grid of entries from both teams. Tap to vote once per contest; fire counter on each entry.", render: () => (
      <Page tab="explore">
        <NavBar left={<Back label="" />} title="Best Faculty-Week Outfit" />
        <div className="grid grid-cols-2 gap-2.5 px-4">{[4, 10, 5, 8].map((n, i) => <div key={i} className="relative overflow-hidden rounded-[22px]"><Photo n={n} className="aspect-[3/4]" /><div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-black/70 to-transparent p-3 text-white"><span className="text-[13px] font-semibold">{PEOPLE[i].name.split(" ")[0]}</span><span className="flex items-center gap-1 rounded-full bg-white/25 px-2 py-0.5 text-[12px] font-bold">🔥 {320 - i * 40}</span></div></div>)}</div>
      </Page>
    ),
  },
  {
    id: "drop-intro", flow: "fun", title: "Daily Drop · countdown", desc: "One campus puzzle or hot take at 7 PM every day. Countdown ring builds anticipation, friends who already played appear as avatars.", notes: ["Play → Daily Drop question.", "Set reminder → local notification at 6:55 PM."], render: () => (
      <Page tab="home">
        <NavBar left={<Back label="" />} title="Daily Drop" />
        <div className="mt-6 flex flex-col items-center px-6 text-center">
          <div className="relative flex h-[210px] w-[210px] items-center justify-center"><svg className="absolute inset-0" viewBox="0 0 210 210"><circle cx="105" cy="105" r="96" stroke="var(--fill2)" strokeWidth="12" fill="none" /><circle cx="105" cy="105" r="96" stroke="url(#g)" strokeWidth="12" fill="none" strokeLinecap="round" strokeDasharray="603" strokeDashoffset="180" transform="rotate(-90 105 105)" /><defs><linearGradient id="g"><stop stopColor="#2bd68c" /><stop offset="1" stopColor="#3b82f6" /></linearGradient></defs></svg><div><div className="text-[44px] font-bold tabular-nums tracking-tight">01:42:09</div><div className="text-[13px] text-l2">until today’s drop</div></div></div>
          <div className="mt-7 text-[28px] font-bold tracking-[-0.03em]">Gombe Trivia #42</div>
          <div className="mt-1 text-[16px] text-l2">5 questions · 60 seconds · same for everyone</div>
          <div className="mt-5 flex items-center gap-2 text-[14px] text-l2"><div className="flex -space-x-2">{[0, 3, 4].map((n) => <Avatar key={n} n={n} size={26} className="rounded-full ring-2 ring-bg" />)}</div>Amina, Sani and 214 others played yesterday</div>
        </div>
        <Foot><Btn to="drop-play" icon={I.Play}>Play now (early peek)</Btn><Btn v="gray" icon={I.BellPlus}>Remind me at 6:55 PM</Btn></Foot>
      </Page>
    ),
  },
  {
    id: "drop-play", flow: "fun", title: "Daily Drop · question", desc: "Timed multiple choice. Colour-coded feedback and a streak-protecting bonus for perfect rounds.", notes: ["Tap an answer → instant right/wrong state + haptic.", "Timer bar depletes; auto-advance on 0."], render: () => (
      <Page>
        <NavBar left={<CircleBtn icon={I.X} to="drop-intro" size={34} />} title="Question 3 of 5" right={<Badge tone="gold"><I.Flame size={12} /> 14</Badge>} />
        <div className="px-5"><Progress v={0.6} color="bg-gold" className="h-[8px]" /></div>
        <div className="mt-8 px-6 text-center"><div className="text-[13px] font-bold uppercase tracking-widest text-l2">Campus knowledge</div><div className="mt-3 text-[28px] font-bold leading-[1.15] tracking-[-0.03em]">In which year was Gombe State University established?</div></div>
        <div className="mt-8 space-y-3 px-5">{[["2004", "x"], ["2000", "ok"], ["1997", ""], ["2010", ""]].map(([t, s]) => <Tap key={t} to="drop-result" className={cn("flex h-[62px] items-center justify-between rounded-[20px] px-5 text-[20px] font-semibold", s === "ok" ? "bg-green/20 text-green ring-2 ring-green" : s === "x" ? "bg-red/15 text-red ring-2 ring-red" : "bg-fill")}>{t}{s === "ok" && <I.CircleCheck size={24} />}{s === "x" && <I.CircleX size={24} />}</Tap>)}</div>
      </Page>
    ),
  },
  {
    id: "drop-result", flow: "fun", title: "Daily Drop · result card", desc: "Wordle-style shareable result: squares, score, rank among friends and department. Branded image for WhatsApp Status.", notes: ["Share → Share sheet with the image.", "See friends’ results → ranked list."], render: () => (
      <Page>
        <NavBar left={<CircleBtn icon={I.X} to="home-foryou" size={34} />} title="Result" />
        <div className="mx-5 mt-3 rounded-[30px] bg-brand-glow p-6 text-center text-white shadow-xl">
          <div className="flex items-center justify-center gap-2 text-[13px] font-bold uppercase tracking-widest text-white/80"><Logo size={24} flat /> Daily Drop #42</div>
          <div className="mt-3 text-[64px] font-black leading-none">4/5</div>
          <div className="mt-1 text-[16px] text-white/85">You beat 78% of campus</div>
          <div className="mt-5 flex justify-center gap-2">{["🟩", "🟩", "🟥", "🟩", "🟩"].map((e, i) => <span key={i} className="text-[34px]">{e}</span>)}</div>
          <div className="mt-5 flex justify-center gap-4 text-[14px] font-semibold"><span className="flex items-center gap-1"><I.Flame size={16} fill="currentColor" /> 15 streak</span><span className="flex items-center gap-1"><I.Trophy size={16} /> CSC +40</span></div>
        </div>
        <Foot><Btn icon={I.Share} to="share-sheet">Share my result</Btn><Btn v="gray" to="clash-leaderboard">Department standings</Btn></Foot>
      </Page>
    ),
  },
  {
    id: "spotlight", flow: "fun", title: "Spotlight · student of the week", desc: "Weekly featured student nominated by peers: creator, athlete, entrepreneur. Status and recognition without pressure.", notes: ["Nominate someone → nomination sheet.", "Connect inline."], render: () => (
      <Page tab="explore">
        <NavBar left={<Back label="" />} title="Spotlight" />
        <div className="mx-4 overflow-hidden rounded-[30px] bg-card shadow-[0_0_0_1px_var(--sep)]">
          <Photo n={9} className="h-[360px]"><div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-5 text-white"><Badge tone="gold">Spotlight · Week 12</Badge><div className="mt-2 text-[28px] font-bold tracking-[-0.03em]">Zainab Aliyu</div><div className="text-[15px] text-white/85">Law · 100L · Photographer & debater</div></div></Photo>
          <div className="p-4 text-[16px] leading-snug">“Started with a borrowed phone and now I shoot every faculty event. Nominated by 212 students.”</div>
          <div className="flex gap-2.5 px-4 pb-4"><Btn size="md" icon={I.UserPlus}>Connect</Btn><Btn size="md" v="gray" icon={I.Send} full={false} /></div>
        </div>
        <div className="mt-4 px-4"><Btn v="tint" icon={I.Sparkles}>Nominate someone for next week</Btn></div>
      </Page>
    ),
  },
  {
    id: "streak-detail", flow: "fun", title: "Streak · detail", desc: "The flame grows with days. Calendar heatmap, longest streak and a shield token that saves one missed day.", notes: ["Use shield → confirm sheet.", "Share streak → card."], render: () => (
      <Page tab="home">
        <NavBar left={<Back label="" />} title="Streak" right={<Tap to="streak-milestone"><I.Share size={22} className="text-acc" /></Tap>} />
        <div className="flex flex-col items-center pt-3"><div className="relative flex h-[160px] w-[160px] items-center justify-center rounded-full bg-gradient-to-b from-orange/25 to-transparent"><I.Flame size={110} className="text-orange" fill="currentColor" strokeWidth={1} style={{ filter: "drop-shadow(0 10px 20px rgba(255,149,0,.55))" }} /></div><div className="mt-1 text-[64px] font-black leading-none tracking-[-0.04em]">14</div><div className="text-[17px] text-l2">day streak · longest 31</div></div>
        <div className="mx-4 mt-5 rounded-[24px] bg-fill p-4"><div className="mb-3 flex justify-between text-[13px] font-semibold text-l2"><span>December</span><span>9 days to 7-day badge…done!</span></div><div className="grid grid-cols-7 gap-2">{Array.from({ length: 28 }).map((_, i) => <div key={i} className={cn("flex aspect-square items-center justify-center rounded-full text-[12px] font-semibold", i < 14 ? "bg-orange text-white" : i === 14 ? "ring-2 ring-orange text-orange" : "bg-fill2 text-l2")}>{i + 1}</div>)}</div></div>
        <div className="mx-4 mt-3 flex items-center gap-3 rounded-[22px] bg-blue/10 p-3.5"><div className="flex h-11 w-11 items-center justify-center rounded-full bg-blue text-white"><I.Shield size={22} /></div><div className="flex-1"><div className="text-[15px] font-semibold">Streak shield · 1 left</div><div className="text-[13px] text-l2">Saves your flame if you miss a day</div></div></div>
      </Page>
    ),
  },
  {
    id: "streak-milestone", flow: "fun", title: "Streak milestone · 30 days", dark: true, state: "Celebration", desc: "Confetti, heavy haptic and a shareable card at 7, 30 and 100 days.", notes: ["Share card → Share sheet."], render: () => (
      <Page dark full lightStatus>
        <div className="absolute inset-0 bg-gradient-to-b from-[#3a1a00] via-black to-black" />
        {Array.from({ length: 30 }).map((_, i) => <div key={i} className="absolute h-[14px] w-[8px] rounded-[2px]" style={{ left: `${(i * 31) % 100}%`, top: `${(i * 47) % 60}%`, background: ["#ff9500", "#ffd45c", "#2bd68c", "#fff", "#ff375f"][i % 5], transform: `rotate(${i * 41}deg)` }} />)}
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center text-white"><I.Flame size={150} className="text-orange" fill="currentColor" strokeWidth={1} style={{ filter: "drop-shadow(0 0 40px rgba(255,149,0,.8))" }} /><div className="text-[88px] font-black leading-none">30</div><div className="mt-2 text-[28px] font-bold">Day streak!</div><div className="mt-1 max-w-[280px] text-[16px] text-white/75">You showed up every day for a month. That’s a campus legend.</div></div>
        <Foot><Btn v="white" icon={I.Share} to="share-sheet">Share my streak</Btn><Btn v="plain" to="home-foryou">Keep going</Btn></Foot>
      </Page>
    ),
  },
  {
    id: "wrapped-1", flow: "fun", title: "GSU Wrapped · intro", dark: true, desc: "End-of-semester personal recap as swipeable story cards (Spotify Wrapped energy). Highly shareable.", notes: ["Tap right → next card. Hold to pause."], render: () => (
      <Page dark full lightStatus>
        <div className="absolute inset-0 bg-gradient-to-br from-[#00875a] via-[#0a3d6b] to-[#5856d6]" />
        <div className="absolute inset-x-3 top-[58px] flex gap-1">{[0, 1, 2, 3, 4].map((i) => <div key={i} className={cn("h-[3px] flex-1 rounded-full", i === 0 ? "bg-white" : "bg-white/35")} />)}</div>
        <div className="absolute inset-0 flex flex-col justify-center px-8 text-white"><Logo size={56} /><div className="mt-8 text-[56px] font-black leading-[0.95] tracking-[-0.04em]">Your<br />semester,<br />wrapped.</div><div className="mt-5 text-[18px] text-white/80">First semester 2025/26 · Ibrahim Musa</div></div>
        <Foot><Btn v="white" to="wrapped-2">Show me</Btn></Foot>
      </Page>
    ),
  },
  {
    id: "wrapped-2", flow: "fun", title: "GSU Wrapped · top friend", dark: true, desc: "Second Wrapped card: your top friend, message count and semester stats. Every card is a shareable image.", render: () => (
      <Page dark full lightStatus>
        <div className="absolute inset-0 bg-gradient-to-br from-[#5856d6] via-[#a02080] to-[#ff2d55]" /><Tap to="wrapped-3" className="absolute bottom-[120px] right-0 top-[80px] z-10 w-1/2" />
        <div className="absolute inset-x-3 top-[58px] flex gap-1">{[0, 1, 2, 3, 4].map((i) => <div key={i} className={cn("h-[3px] flex-1 rounded-full", i < 2 ? "bg-white" : "bg-white/35")} />)}</div>
        <div className="absolute inset-0 flex flex-col items-center justify-center px-8 text-center text-white"><div className="text-[18px] font-semibold text-white/80">Your top friend this semester</div><div className="mt-6"><Avatar n={0} size={150} ring="gold" /></div><div className="mt-5 text-[40px] font-black tracking-[-0.03em]">Amina Bello</div><div className="mt-1 text-[17px] text-white/80">3,204 messages · 41 shared moments</div><div className="mt-8 flex gap-6 text-center"><div><div className="text-[34px] font-black">212</div><div className="text-[13px] text-white/75">posts</div></div><div><div className="text-[34px] font-black">31</div><div className="text-[13px] text-white/75">day streak</div></div><div><div className="text-[34px] font-black">92%</div><div className="text-[13px] text-white/75">attendance</div></div></div></div>
        <Foot><Btn v="white" icon={I.Share} to="share-sheet">Share</Btn></Foot>
      </Page>
    ),
  },
  {
    id: "live-room", flow: "fun", title: "Live room (audio)", dark: true, desc: "Drop-in audio rooms for debates, study sessions and gist nights. Speakers on stage, listeners below, raise-hand control.", notes: ["Raise hand → host approves.", "Leave quietly → bottom pill."], render: () => (
      <Page dark>
        <NavBar left={<Tap to="live-minibar"><I.ChevronDown size={28} /></Tap>} title={<span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-red" /> LIVE</span>} right={<Tap to="live-menu"><I.Ellipsis size={24} /></Tap>} />
        <div className="px-5 pt-3"><div className="text-[26px] font-bold leading-tight tracking-[-0.03em]">Great debate: Is Pidgin ‘proper’ English?</div><div className="mt-1 text-[14px] text-l2">Hosted by Debate Society · 214 listening</div></div>
        <div className="mt-6 grid grid-cols-3 gap-5 px-6">{[0, 3, 4, 5, 6, 7].map((n, i) => <div key={n} className="flex flex-col items-center"><Avatar n={n} size={72} ring={i < 2 ? "live" : undefined} /><div className="mt-1.5 flex items-center gap-1 text-[13px] font-semibold">{PEOPLE[n].name.split(" ")[0]}{i === 0 && <Badge tone="acc" className="px-1 py-0 text-[9px]">Host</Badge>}</div>{i < 2 && <I.Mic size={13} className="text-l2" />}</div>)}</div>
        <div className="absolute inset-x-0 bottom-[34px] flex items-center justify-between px-5"><Btn v="gray" size="md" full={false} icon={I.DoorOpen}>Leave quietly</Btn><div className="flex gap-3"><CircleBtn icon={I.Smile} size={50} /><CircleBtn icon={I.Hand} size={50} tone="acc" /></div></div>
      </Page>
    ),
  },

  /* ===================== CHATS ===================== */
  {
    id: "chats-list", flow: "chats", title: "Chats · inbox", desc: "Direct, group and course chats in one list. Pinned conversations, unread counts, online presence, read ticks, typing preview.", notes: ["Tap row → Thread. Swipe left → Mute / Delete; swipe right → Pin / Read.", "Pencil → New chat.", "Requests pill → Message requests.", "Story rings on avatars → Moments."],
    render: () => (
      <Page tab="chats">
        <LargeTitle right={<><Tap to="chats-swipe" className="mr-1 text-[17px] text-acc">Edit</Tap><CircleBtn icon={I.Phone} to="call-list" /><CircleBtn icon={I.SquarePen} to="chat-new" /></>}>Chats</LargeTitle>
        <Tap to="chats-search" className="mx-4 flex h-[40px] items-center gap-2 rounded-[14px] bg-fill px-3 text-[17px] text-l2"><I.Search size={18} /> Search</Tap>
        <div className="no-scrollbar flex gap-2 overflow-hidden px-4 py-3"><Chip on>All</Chip><Chip>Unread · 3</Chip><Chip>Groups</Chip><Chip>Courses</Chip><Tap to="chat-requests" className="flex h-[34px] items-center gap-1.5 rounded-full bg-accsoft px-3.5 text-[14px] font-semibold text-acc"><I.Inbox size={15} /> Requests 2</Tap></div>
        <ChatRow who={0} msg="we study together tonight?" time="9:14" ticks="read" online pinned />
        <ChatRow name="CSC 301 · Class group" who={1} msg="Dr. Abdullahi: Assignment 2 due Friday" time="9:02" unread={4} to="chat-course" />
        <ChatRow who={3} msg="Saturday, Faculty hall. DM me" time="8:40" unread={1} ring="moment" />
        <ChatRow who={4} msg="" typing time="8:12" online />
        <ChatRow name="Hostel B · Girls" who={6} msg="Who has a spare charger 🔌" time="Yesterday" muted to="chat-group" />
        <ChatRow who={5} msg="Voice message · 0:24" time="Yesterday" ticks="delivered" />
      </Page>
    ),
  },
  {
    id: "chats-swipe", flow: "chats", title: "Chats · swipe actions", state: "Gesture", desc: "Swipe a row to reveal quick actions. Full swipe commits the first action with a haptic.", render: () => (
      <Page tab="chats">
        <LargeTitle>Chats</LargeTitle>
        <ChatRow who={0} msg="we study together tonight?" time="9:14" ticks="read" online pinned />
        <div className="relative overflow-hidden"><div className="absolute inset-y-0 right-0 flex"><div className="flex w-[84px] flex-col items-center justify-center bg-orange text-[12px] font-semibold text-white"><I.BellOff size={22} />Mute</div><Tap to="chat-delete" className="flex w-[84px] flex-col items-center justify-center bg-red text-[12px] font-semibold text-white"><I.Trash2 size={22} />Delete</Tap></div><div className="-translate-x-[168px] bg-bg"><ChatRow who={1} msg="Dr. Abdullahi: Assignment 2 due…" time="9:02" unread={4} /></div></div>
        <ChatRow who={3} msg="Saturday, Faculty hall. DM me" time="8:40" unread={1} />
        <ChatRow who={4} msg="ok see you there!" time="8:12" />
      </Page>
    ),
  },
  { id: "chat-requests", flow: "chats", title: "Message requests", desc: "Messages from non-connections wait here, so the inbox stays clean and safe. Preview without sender knowing.", render: () => (
      <Page tab="chats">
        <NavBar left={<Back label="Chats" />} title="Requests" />
        <div className="mx-4 rounded-[16px] bg-fill p-3 text-[13px] leading-snug text-l2">They can’t see if you’ve read their message until you accept.</div>
        {[[5, "Hey, are you the one who posted the past questions?", "2h"], [6, "Hi! Nice moment 😊", "1d"]].map(([n, m]) => <div key={m as string} className="flex items-center gap-3 px-4 py-3"><Avatar n={n as number} size={52} /><div className="flex-1"><div className="text-[16px] font-semibold">{PEOPLE[n as number].name}</div><div className="truncate text-[14px] text-l2">{m as string}</div></div><div className="flex gap-2"><Btn size="sm" full={false}>Accept</Btn><CircleBtn icon={I.X} size={32} /></div></div>)}
      </Page>
    ),
  },
  { id: "chat-new", flow: "chats", title: "New chat", state: "Sheet", desc: "Pick people or create a group. Suggested: class mates and recent moments viewers.", render: () => (
      <Page tab="chats" overlay={<Sheet title="New message" h={640} close><div className="px-4"><div className="flex h-[40px] items-center gap-2 rounded-[14px] bg-fill px-3 text-[16px] text-l2"><span className="text-label">To:</span> Search people</div><div className="mt-3 overflow-hidden rounded-[22px] bg-card"><Row icon={I.Users} color="#007aff" title="New group" chev to="group-pick" /><Row icon={I.BookOpen} color="#34c759" title="New class group" chev /></div><div className="px-4 pb-1 pt-4 text-[13px] uppercase text-l2">Suggested</div>{PEOPLE.slice(0, 5).map((p) => <Tap key={p.handle} to="chat-thread" className="flex items-center gap-3 py-2"><Avatar n={p.n} size={44} /><div><div className="text-[16px] font-semibold">{p.name}</div><div className="text-[13px] text-l2">{p.dept}</div></div></Tap>)}</div></Sheet>}>
        <Page><LargeTitle>Chats</LargeTitle></Page>
      </Page>
    ),
  },
  { id: "chat-thread", flow: "chats", title: "Chat thread", desc: "Clean bubbles with sent / delivered / read ticks, day separators, reactions and inline media. Fixes the scroll and ‘Latest’ jump issues of the current app.", notes: ["Swipe a bubble right → Reply.", "Long-press → Message menu.", "+ → Attach. Mic → Voice note.", "Header avatar → Profile. Phone → Call."], render: () => <Page keyboard={false}><Thread /><Composer /></Page> },
  { id: "chat-typing", flow: "chats", title: "Chat · typing", state: "Keyboard", desc: "Composer grows to 5 lines; send button replaces mic once text exists. Typing indicator shown to the other person.", render: () => (
      <Page keyboard overlay={<Keyboard suggestions={["Tonight", "7pm?", "Library"]} />}>
        <ThreadBase sub="typing…"><Bubble>Did you see the timetable?? 😭</Bubble><Bubble me time="9:12" ticks>yes!! Thursday 8am</Bubble><Bubble>7pm at the library?</Bubble></ThreadBase>
        <div className="absolute inset-x-0 bottom-[322px] flex items-end gap-2.5 bg-bar px-3 py-2"><div className="flex min-h-[40px] flex-1 items-center rounded-[20px] border border-sep px-4 text-[16px]">Perfect, I’ll bring snacks<span className="ml-px h-5 w-[2px] bg-acc" /></div><div className="flex h-[40px] w-[40px] items-center justify-center rounded-full bg-acc text-white dark:text-black"><I.ArrowUp size={22} strokeWidth={3} /></div></div>
      </Page>
    ),
  },
  { id: "chat-menu", flow: "chats", title: "Message menu (long-press)", state: "Gesture", desc: "iOS-style context menu: quick reaction bar plus Reply, Copy, Forward, Pin, Delete.", render: () => (
      <Page overlay={<div className="absolute inset-0 z-[45] bg-black/45"><div className="absolute right-4 top-[250px] w-[230px]"><div className="mb-2 flex justify-between rounded-full bg-card px-3 py-2 text-[26px]">{["🔥", "😂", "😭", "👏", "❤️"].map((e) => <span key={e}>{e}</span>)}</div><div className="mb-3 rounded-[22px] bg-acc px-3.5 py-2 text-[16px] text-white dark:text-black">we study together tonight?</div><div className="overflow-hidden rounded-[22px] bg-bar backdrop-blur-xl">{[[I.Reply, "Reply", false], [I.Copy, "Copy", false], [I.Forward, "Forward", false], [I.Pin, "Pin", false], [I.Trash2, "Delete", true]].map(([Ic, t, d]) => { const C = Ic as typeof I.Home; return <div key={t as string} className={cn("flex items-center justify-between border-t border-sep px-4 py-3 text-[17px] first:border-t-0", d && "text-red")}>{t as string}<C size={19} /></div>; })}</div></div></div>}>
        <Thread />
      </Page>
    ),
  },
  { id: "chat-reply", flow: "chats", title: "Swipe to reply", state: "Gesture", desc: "Swipe a bubble to the right; reply arrow pops with a light haptic and the quoted message pins above the composer.", render: () => (
      <Page>
        <ThreadBase><Bubble>Did you see the timetable?? 😭</Bubble><div className="relative"><div className="absolute left-5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-fill"><I.Reply size={18} /></div><div className="translate-x-14"><Bubble me time="9:12" ticks>yes!! Thursday 8am</Bubble></div></div></ThreadBase>
        <div className="absolute inset-x-0 bottom-0 bg-bar pb-[32px]"><div className="mx-3 mb-2 flex items-center gap-2 rounded-[14px] border-l-4 border-acc bg-fill px-3 py-2 text-[13px]"><div className="flex-1"><div className="font-semibold text-acc">Amina</div><div className="text-l2">Did you see the timetable?? 😭</div></div><I.X size={16} /></div><div className="mx-3 flex h-[40px] items-center rounded-[20px] border border-sep px-4 text-l3">Message</div></div>
      </Page>
    ),
  },
  { id: "chat-voice", flow: "chats", title: "Voice note recording", state: "Recording", desc: "Hold the mic: live waveform, timer, slide left to cancel, slide up to lock hands-free.", render: () => (
      <Page>
        <ThreadBase><Bubble>Did you see the timetable?? 😭</Bubble><Bubble me time="9:12" ticks>yes!! Thursday 8am for CSC 301</Bubble><Bubble>Why do they hate us</Bubble></ThreadBase>
        <div className="absolute inset-x-0 bottom-0 flex items-center gap-3 bg-bar px-4 pb-[32px] pt-3"><span className="h-2.5 w-2.5 rounded-full bg-red" /><span className="text-[16px] tabular-nums">0:08</span><span className="flex-1 text-center text-[14px] text-l2">‹ Slide to cancel</span><div className="flex h-[52px] w-[52px] items-center justify-center rounded-full bg-acc text-white dark:text-black"><I.Mic size={24} /></div></div>
        <div className="absolute bottom-[110px] right-4 flex flex-col items-center gap-2 rounded-full bg-fill px-2 py-3 text-l2"><I.Lock size={16} /><I.ChevronUp size={16} /></div>
      </Page>
    ),
  },
  { id: "chat-attach", flow: "chats", title: "Attach menu", state: "Sheet", desc: "Photo, camera, document, location, poll and sticker in a clean 3-column grid.", render: () => (
      <Page overlay={<Sheet h={330}><div className="grid grid-cols-3 gap-y-5 px-6 pt-3">{[[I.Image, "Photos", "#007aff"], [I.Camera, "Camera", "#ff3b30"], [I.FileText, "Document", "#5856d6"], [I.MapPin, "Location", "#34c759"], [I.ChartNoAxesColumn, "Poll", "#ff9500"], [I.Sticker, "Sticker", "#ff2d55"]].map(([Ic, t, c]) => { const C = Ic as typeof I.Home; return <div key={t as string} className="flex flex-col items-center gap-1.5"><div className="flex h-[64px] w-[64px] items-center justify-center rounded-[22px] text-white" style={{ background: c as string }}><C size={28} /></div><div className="text-[13px]">{t as string}</div></div>; })}</div></Sheet>}>
        <Thread /><Composer />
      </Page>
    ),
  },
  { id: "chat-group", flow: "chats", title: "Group chat", desc: "Sender names and colours in groups, join/leave system messages and an @mention highlight.", render: () => (
      <Page>
        <NavBar left={<Back label="" />} title={<Tap to="group-info">Hostel B · Girls</Tap>} sub="Blessing, Zainab, Hauwa, +21" right={<I.Users size={22} className="text-acc" />} border />
        <div className="space-y-2.5 pt-3"><div className="mx-auto w-fit rounded-full bg-fill px-3 py-1 text-[12px] text-l2">Maryam added Zainab</div>{[[6, "Blessing", "Who has a spare charger 🔌", "#ff9500"], [4, "Zainab", "@Blessing I have one, room 14", "#5856d6"]].map(([n, nm, t, c]) => <div key={t as string} className="flex gap-2 px-4"><Avatar n={n as number} size={30} /><div className="rounded-[20px] rounded-bl-[6px] bg-fill px-3.5 py-2"><div className="text-[12px] font-bold" style={{ color: c as string }}>{nm as string}</div><div className="text-[16px]">{t as string}</div></div></div>)}<Bubble me time="2:10" ticks>thank you!! coming now 🏃🏽‍♀️</Bubble></div>
        <Composer />
      </Page>
    ),
  },
  { id: "group-info", flow: "chats", title: "Group info", desc: "Members with role badges, media, mute, leave and report. Admins can add people and set who can post.", render: () => (
      <Page>
        <NavBar left={<Back label="" />} title="Group info" right={<Text>Edit</Text>} />
        <div className="flex flex-col items-center"><Avatar n={6} size={88} /><div className="mt-2 text-[24px] font-bold">Hostel B · Girls</div><div className="text-[14px] text-l2">Group · 24 members</div></div>
        <div className="mt-4 flex justify-center gap-3 px-4">{[[I.Search, "Search"], [I.BellOff, "Mute"], [I.UserPlus, "Add"]].map(([Ic, t]) => { const C = Ic as typeof I.Home; return <div key={t as string} className="flex w-[100px] flex-col items-center gap-1 rounded-[18px] bg-fill py-3 text-acc"><C size={22} /><span className="text-[12px] font-semibold">{t as string}</span></div>; })}</div>
        <Group header="24 members">{PEOPLE.slice(4, 8).map((p, i) => <Row key={p.handle} avatar={<Avatar n={p.n} size={38} />} title={p.name} sub={p.dept} right={i === 0 ? <Badge>Admin</Badge> : undefined} />)}</Group>
        <Group><Row title="Leave group" danger /></Group>
      </Page>
    ),
  },
  { id: "chat-course", flow: "chats", title: "Course group · CSC 301", desc: "Class channels with role badges (Lecturer, Class rep), a pinned announcement and a read-count on lecturer posts.", notes: ["Pinned bar → full announcement.", "‘Seen by 62’ → read list for lecturer."], render: () => (
      <Page>
        <NavBar left={<Back label="" />} title="CSC 301 · Operating Systems" sub="128 members" right={<Tap to="join-class-room"><I.Info size={22} className="text-acc" /></Tap>} border />
        <div className="mx-3 mt-2 flex items-center gap-2 rounded-[16px] bg-gold/15 px-3 py-2.5"><I.Pin size={16} className="text-gold" /><div className="flex-1 text-[13px]"><b>Pinned · Dr. Abdullahi</b><div className="truncate text-l2">Assignment 2 due Friday 5pm via portal</div></div></div>
        <div className="space-y-2.5 pt-3">
          <div className="flex gap-2 px-4"><Avatar n={5} size={30} /><div className="max-w-[78%] rounded-[20px] rounded-bl-[6px] bg-fill px-3.5 py-2"><div className="flex items-center gap-1.5 text-[12px] font-bold text-acc">Dr. Abdullahi <Badge tone="gold" className="px-1.5 py-0 text-[9px]">Lecturer</Badge></div><div className="text-[16px]">Tomorrow’s lecture moves to LT3. Bring your laptops.</div><div className="mt-1 flex items-center gap-1 text-[11px] text-l2"><I.Eye size={12} /> Seen by 62</div></div></div>
          <div className="flex gap-2 px-4"><Avatar n={0} size={30} /><div className="rounded-[20px] rounded-bl-[6px] bg-fill px-3.5 py-2"><div className="flex items-center gap-1.5 text-[12px] font-bold text-blue">Amina <Badge tone="blue" className="px-1.5 py-0 text-[9px]">Class rep</Badge></div><div className="text-[16px]">Thanks sir! Noted 🙏</div></div></div>
        </div>
        <Composer />
      </Page>
    ),
  },
  { id: "chat-call", flow: "chats", title: "Voice call", dark: true, desc: "One-to-one voice calls (feature-flagged). Large avatar, mute / speaker / end controls within thumb reach.", render: () => (
      <Page dark full lightStatus>
        <div className="absolute inset-0 bg-gradient-to-b from-[#0a3d2b] to-black" />
        <div className="absolute inset-x-0 top-[130px] flex flex-col items-center text-white"><Avatar n={0} size={130} /><div className="mt-5 text-[32px] font-bold tracking-[-0.03em]">Amina Bello</div><div className="text-[17px] text-white/70">GSU Connect Audio · 02:14</div></div>
        <div className="absolute inset-x-0 bottom-[70px] flex justify-center gap-6">{[[I.MicOff, "mute"], [I.Volume2, "speaker"], [I.Video, "video"]].map(([Ic, t]) => { const C = Ic as typeof I.Home; return <div key={t as string} className="flex h-[68px] w-[68px] items-center justify-center rounded-full bg-white/15 text-white"><C size={28} /></div>; })}<Tap to="chat-thread" className="flex h-[68px] w-[68px] items-center justify-center rounded-full bg-red text-white"><I.PhoneOff size={28} /></Tap></div>
      </Page>
    ),
  },
  { id: "chat-delete", flow: "chats", title: "Delete conversation", state: "Alert", desc: "Clear confirmation: deleting removes the chat only for you.", render: () => <Page tab="chats" overlay={<Alert title="Delete this chat?" msg="This removes the conversation from your device only. Amina keeps her copy." actions={[{ t: "Cancel" }, { t: "Delete", danger: true, bold: true, to: "chats-list" }]} />}><LargeTitle>Chats</LargeTitle><ChatRow who={0} msg="we study together tonight?" time="9:14" ticks="read" /></Page> },
  { id: "chats-empty", flow: "chats", title: "Chats · empty", state: "Empty", desc: "First-run empty inbox nudges the first message.", render: () => <Page tab="chats"><LargeTitle>Chats</LargeTitle><Empty icon={I.MessagesSquare} title="No chats yet" sub="Say hi to someone from your class. The first message is always the hardest." cta="Start a chat" to="chat-new" /></Page> },
];

export const _x = [ActionSheet, Hero, Photo, Foot, Seg, Text, Verified];
