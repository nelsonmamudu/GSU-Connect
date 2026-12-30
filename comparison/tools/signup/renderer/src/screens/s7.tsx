import type { ScreenDef } from "../types";
import { cn } from "../utils/cn";
import { PEOPLE } from "../data";
import { ActionSheet, Avatar, Back, Badge, Banner, Btn, Chip, CircleBtn, Field, Group, Hero, I, Keyboard, NavBar, Page, Photo, Progress, Row, Seg, Sheet, Skel, Tap, Text, Toggle, Verified, LargeTitle } from "../kit";
import { PostCard, HomeHeader, Rings, Stat } from "../blocks";
import { Foot } from "./common";

export const s7: ScreenDef[] = [
  {
    id: "post-own-menu", flow: "home", title: "Own post menu", state: "Action sheet",
    desc: "On your own post the menu swaps Report/Block for Edit, Archive, Turn off comments and Delete.",
    notes: ["Edit → Edit post.", "Delete → confirmation alert with 30-day recovery."],
    render: () => (
      <Page tab="home" overlay={<ActionSheet title="Your post" actions={[{ t: "Edit", icon: I.Pencil, to: "post-edit" }, { t: "Archive", icon: I.Archive }, { t: "Turn off comments", icon: I.MessageCircleOff }, { t: "Pin to profile", icon: I.Pin }, { t: "Delete", icon: I.Trash2, danger: true }]} />}>
        <div className="flex h-full flex-col"><HomeHeader /><Rings /><PostCard who={1} time="2h" text="Faculty Week day 1 and the energy is unmatched #FacultyWeek" photo={6} likes="212" comments="19" /></div>
      </Page>
    ),
  },
  {
    id: "post-edit", flow: "post", title: "Edit post", state: "Keyboard",
    desc: "Caption, tags and audience can be edited for 24 hours. An ‘Edited’ label appears afterwards. Photos can’t be swapped.",
    render: () => (
      <Page>
        <NavBar left={<Text back className="text-[17px]">Cancel</Text>} title="Edit post" right={<Btn size="sm" full={false}>Done</Btn>} />
        <div className="flex gap-3 px-4 pt-3"><Photo n={6} className="h-[110px] w-[86px] shrink-0 rounded-[16px]" /><div className="flex-1 text-[18px] leading-snug">Faculty Week day 1 and the energy is unmatched 🔥 <span className="text-acc">#FacultyWeek</span><span className="ml-px inline-block h-6 w-[2px] translate-y-[5px] bg-acc" /></div></div>
        <div className="mx-4 mt-5 rounded-[16px] bg-fill p-3 text-[13px] text-l2">You can edit this post for 22 more hours.</div>
      </Page>
    ),
  },
  {
    id: "home-hashtag", flow: "home", title: "Hashtag page", desc: "Everything under a tag or event, with a Join button and Top / Recent tabs.",
    render: () => (
      <Page tab="explore">
        <NavBar left={<Back label="" />} title="#FacultyWeek" />
        <div className="flex items-center gap-4 px-5 pb-3"><div className="flex h-[72px] w-[72px] items-center justify-center rounded-[22px] bg-brand text-[34px] font-black text-white">#</div><div className="flex-1"><div className="text-[22px] font-bold tracking-[-0.02em]">FacultyWeek</div><div className="text-[14px] text-l2">2,418 posts · 6 departments</div></div><Btn size="sm" full={false}>Follow</Btn></div>
        <div className="px-4"><Seg items={["Top", "Recent", "Moments"]} /></div>
        <div className="mt-3 grid grid-cols-3 gap-[2px]">{[6, 0, 9, 4, 2, 7, 5, 8, 11].map((n, i) => <Photo key={i} n={n} className="aspect-[3/4]" />)}</div>
      </Page>
    ),
  },
  {
    id: "home-dept", flow: "home", title: "Department community", desc: "Every department has a home: members, department Clash rank, pinned notices from the HOD and a department-only feed.",
    notes: ["Join / Joined state.", "Clash rank → Leaderboard."],
    render: () => (
      <Page tab="explore">
        <div className="relative h-[170px] bg-gradient-to-br from-[#007aff] to-[#5856d6]"><div className="absolute inset-x-4 top-[8px] flex justify-between"><CircleBtn icon={I.ChevronLeft} back tone="glass" /><CircleBtn icon={I.Ellipsis} to="dept-menu" tone="glass" /></div></div>
        <div className="-mt-9 px-5"><div className="flex h-[72px] w-[72px] items-center justify-center rounded-[22px] border-4 border-bg bg-card text-[30px] shadow-lg">💻</div><div className="mt-2 flex items-center gap-2 text-[26px] font-bold tracking-[-0.03em]">Computer Science <Verified /></div><div className="text-[14px] text-l2">Faculty of Science · 842 members</div>
          <div className="mt-3 flex gap-2.5"><Btn size="md" v="gray" icon={I.Check}>Joined</Btn><Tap to="clash-leaderboard" className="flex h-[44px] flex-1 items-center justify-center gap-2 rounded-full bg-gold/20 text-[15px] font-semibold text-gold"><I.Trophy size={16} /> Clash rank #1</Tap></div></div>
        <div className="mx-4 mt-4 flex items-center gap-3 rounded-[20px] border border-gold/50 bg-gold/10 p-3.5"><I.Pin size={18} className="text-gold" /><div className="flex-1 text-[14px]"><b>HOD · Pinned</b><div className="text-l2">Lab sessions resume Monday at 9 AM.</div></div></div>
        <PostCard who={5} time="1h" text="Anyone up for a study group for CSC 301 tonight?" likes="34" comments="12" />
      </Page>
    ),
  },
  {
    id: "home-pending", flow: "home", title: "Home · account in review", state: "Limited",
    desc: "While waiting for approval the app is read-only: browse, react-locked. A persistent banner shows queue position, and every locked action explains why.",
    notes: ["Tap a locked action → ‘Available after approval’ toast.", "Banner → Pending review screen."],
    render: () => (
      <Page tab="home">
        <div className="flex h-full flex-col"><HomeHeader />
          <Tap to="su-pending" className="mx-4 mt-3 flex items-center gap-3 rounded-[18px] bg-gold/15 p-3 text-[14px]"><I.Hourglass size={20} className="text-gold" /><div className="flex-1"><b>Your account is in review</b><div className="text-l2">You’re #12 in the queue · ~3 hours</div></div><I.ChevronRight size={16} className="text-l3" /></Tap>
          <PostCard who={2} time="1h" text="Clinical posting week 2. Tired but grateful. 🏥" photo={7} likes="312" comments="19" />
        </div>
        <div className="absolute inset-x-4 bottom-[104px] z-30 flex items-center gap-3 rounded-full bg-label px-4 py-3 text-bg shadow-xl"><I.Lock size={18} /><span className="text-[14px] font-semibold">Reactions unlock after approval</span></div>
      </Page>
    ),
  },
  {
    id: "qr-scan", flow: "explore", title: "Scan QR", dark: true, desc: "One scanner for profile QR codes, event tickets and class check-in QR. Detects the type and routes automatically.",
    notes: ["Detected profile → Profile.", "Detected ticket → Ticket check.", "Detected class QR → Check-in success."],
    render: () => (
      <Page dark full lightStatus>
        <Photo n={5} className="absolute inset-0" /><div className="absolute inset-0 bg-black/55" />
        <div className="absolute inset-x-4 top-[62px] flex justify-between"><CircleBtn icon={I.X} back tone="glass" size={42} /><CircleBtn icon={I.Flashlight} tone="glass" size={42} /></div>
        <Tap to="card-scanned" className="absolute left-1/2 top-[250px] z-20 h-[250px] w-[250px] -translate-x-1/2 rounded-[34px]" /><div className="absolute left-1/2 top-[250px] h-[250px] w-[250px] -translate-x-1/2"><div className="absolute inset-0 rounded-[34px] border-[3px] border-white/90" /><div className="absolute inset-x-6 top-1/2 h-[3px] rounded-full bg-acc shadow-[0_0_20px_var(--acc)]" /></div>
        <div className="absolute inset-x-0 top-[540px] text-center text-[17px] font-semibold text-white">Point at a GSU Connect QR code</div>
        <Foot><Btn v="gray" icon={I.Image}>Choose from photos</Btn></Foot>
      </Page>
    ),
  },
  {
    id: "explore-invite", flow: "explore", title: "Invite friends", state: "Sheet", desc: "Class reps and ambassadors share a personal invite code. Each approved friend fast-tracks review and earns the inviter progress toward a badge.",
    render: () => (
      <Page tab="explore" overlay={
        <Sheet h={620} close title="Invite your class">
          <div className="px-6 text-center"><div className="mx-auto flex h-[80px] w-[80px] items-center justify-center rounded-[26px] bg-brand text-white"><I.UserPlus size={40} /></div><div className="mt-3 text-[15px] text-l2">Friends who join with your code skip the review queue.</div></div>
          <div className="mx-5 mt-5 flex items-center justify-between rounded-[22px] bg-fill p-4"><div className="text-[30px] font-black tracking-[0.15em]">GSU7K2</div><Btn size="sm" full={false} v="tint" icon={I.Copy}>Copy</Btn></div>
          <div className="mx-5 mt-4"><div className="flex justify-between text-[14px] font-semibold"><span>Campus Connector badge</span><span className="text-acc">7 / 10</span></div><Progress v={0.7} className="mt-2" /></div>
          <div className="absolute inset-x-5 bottom-4 space-y-2"><Btn icon={I.MessageCircle}>Share on WhatsApp</Btn><Btn v="gray" icon={I.Share}>More options</Btn></div>
        </Sheet>}>
        <Page><LargeTitle>Explore</LargeTitle></Page>
      </Page>
    ),
  },
  {
    id: "profile-saved", flow: "profile", title: "Saved posts", desc: "Private collections: Past questions, Recipes, Memes. Only you see this.",
    render: () => (
      <Page tab="home">
        <NavBar left={<Back label="" />} title="Saved" right={<I.Plus size={24} className="text-acc" />} />
        <div className="grid grid-cols-2 gap-3 px-4">{[["All posts", 0, 24], ["Past questions", 4, 12], ["Memes 😂", 7, 31], ["Events", 10, 5]].map(([t, n, c]) => <div key={t as string}><Photo n={n as number} className="aspect-square rounded-[22px]" /><div className="mt-1.5 text-[16px] font-semibold">{t as string}</div><div className="text-[13px] text-l2">{c as number} items</div></div>)}</div>
      </Page>
    ),
  },
  {
    id: "profile-requests", flow: "profile", title: "Connection requests", desc: "For private accounts. Approve or delete, with a mutual-friends hint.",
    render: () => (
      <Page tab="home"><NavBar left={<Back label="" />} title="Connection requests" />
        <div className="px-4">{[3, 4, 6].map((n) => <div key={n} className="flex items-center gap-3 py-3"><Avatar n={n} size={52} /><div className="flex-1"><div className="text-[16px] font-semibold">{PEOPLE[n].name}</div><div className="text-[13px] text-l2">{PEOPLE[n].dept} · 4 mutuals</div></div><Btn size="sm" full={false}>Confirm</Btn><Btn size="sm" full={false} v="gray">Delete</Btn></div>)}</div>
      </Page>
    ),
  },
  {
    id: "settings-password", flow: "settings", title: "Change password", state: "Keyboard", desc: "Current password, new password with live rules, and sign-out-everywhere option.",
    render: () => (
      <Page keyboard overlay={<Keyboard />}>
        <NavBar left={<Back label="Account" />} title="Password" right={<Text className="font-semibold">Save</Text>} />
        <div className="space-y-3.5 px-4 pt-2"><Field label="Current password" value="oldpass" secure /><Field label="New password" value="Gombe#2026!" secure focus /><div className="flex items-center gap-3 px-1"><Progress v={0.9} className="flex-1" /><span className="text-[13px] font-semibold text-acc">Strong</span></div><Field label="Confirm" placeholder="Repeat new password" /></div>
      </Page>
    ),
  },
  {
    id: "settings-verify", flow: "settings", title: "Request verification", desc: "Lecturers, offices and class reps request a verified badge. Staff ID is checked by an admin; gold is reserved for official offices.",
    render: () => (
      <Page><NavBar left={<Back label="Settings" />} title="Get verified" />
        <div className="px-6 text-center"><div className="mx-auto flex h-[84px] w-[84px] items-center justify-center rounded-[26px] bg-gradient-to-br from-[#ffd45c] to-[#f5a300] text-white"><I.BadgeCheck size={46} /></div><div className="mt-3 text-[24px] font-bold tracking-[-0.02em]">Show people it’s really you</div></div>
        <Group header="Choose a badge"><Row icon={I.BadgeCheck} color="#00875a" title="Verified student" sub="Class rep, creator, society leader" right={<I.Check size={20} className="text-acc" strokeWidth={3} />} /><Row icon={I.BadgeCheck} color="#f5a300" title="Official office" sub="Registry, Bursary, Faculty, Departments" /><Row icon={I.Presentation} color="#007aff" title="Lecturer" sub="Staff ID required" /></Group>
        <Foot><Btn>Submit for review</Btn></Foot>
      </Page>
    ),
  },
  {
    id: "state-skeleton-chat", flow: "states", title: "Chats · loading skeleton", state: "Loading", desc: "Inbox skeleton while syncing: same row anatomy, shimmer only on text lines.",
    render: () => (
      <Page tab="chats"><LargeTitle>Chats</LargeTitle>
        {Array.from({ length: 7 }).map((_, i) => <div key={i} className="flex items-center gap-3 px-4 py-3"><Skel className="h-[54px] w-[54px] rounded-full" /><div className="flex-1 space-y-2"><Skel className="h-3.5 w-1/2" /><Skel className="h-3 w-4/5" /></div></div>)}
      </Page>
    ),
  },
  {
    id: "timetable-exams", flow: "campus", title: "Timetable · Exams", desc: "Exam countdown cards sorted by date with seat/hall, plus ‘add to Calendar’ and clash detection.",
    render: () => (
      <Page tab="campus"><NavBar left={<Back label="" />} title="Exams" right={<I.CalendarPlus size={22} className="text-acc" />} />
        <div className="px-4"><Seg items={["Day", "Week", "Exams"]} active={2} /></div>
        <div className="mx-4 mt-3"><Banner icon={I.TriangleAlert} tone="gold">MTH 201 and GST 212 clash on 15 Jan. Tap to resolve.</Banner></div>
        <div className="mt-3 space-y-3 px-4">{[["12 Jan", "CSC 301", "Operating Systems", "9:00 AM · Hall A · Seat 112", "24 days"], ["15 Jan", "MTH 201", "Linear Algebra II", "9:00 AM · LT5", "27 days"], ["15 Jan", "GST 212", "Entrepreneurship", "10:00 AM · Hall B", "27 days"]].map(([d, c, n, v, k]) => <div key={c} className="flex gap-3 rounded-[22px] bg-fill p-3.5"><div className="flex w-[54px] flex-col items-center justify-center rounded-[16px] bg-card py-2"><div className="text-[12px] font-bold uppercase text-red">{d.split(" ")[1]}</div><div className="text-[24px] font-bold leading-none">{d.split(" ")[0]}</div></div><div className="flex-1"><div className="text-[16px] font-semibold">{c} · {n}</div><div className="text-[13px] text-l2">{v}</div></div><Badge tone="gray">{k}</Badge></div>)}</div>
      </Page>
    ),
  },
];

export const _s7 = [Chip, Hero, Sheet, Stat, Toggle, cn];
