import type { ScreenDef } from "../types";
import { cn } from "../utils/cn";
import { PEOPLE } from "../data";
import { Avatar, Back, Badge, Banner, Btn, Chip, CircleBtn, Field, Group, Hero, I, Keyboard, NavBar, Page, Photo, Progress, Row, Seg, Tap, Text, Toggle, Verified, LargeTitle } from "../kit";
import { TodayCard } from "../blocks";
import { Foot } from "./common";

const tiles: [typeof I.Home, string, string, string, string, string][] = [
  [I.CalendarDays, "Timetable", "3 today", "#007aff", "timetable-day", "blue"],
  [I.Megaphone, "Notices", "5 new", "#f5a300", "notices-list", "gold"],
  [I.FileQuestion, "Past questions", "1.2k files", "#5856d6", "pq-list", ""],
  [I.Calculator, "GPA", "CGPA 4.31", "#34c759", "gpa-calc", ""],
  [I.LibraryBig, "Study Library", "Notes · Past Qs", "#ff9500", "library-home", ""],
  [I.ScanQrCode, "Check-in", "Live now", "#ff2d55", "checkin-student", "red"],
  [I.Timer, "Focus", "25 min", "#19a7b8", "focus-timer", ""],
  [I.Tag, "Deals", "6 near you", "#af52de", "deals-list", ""],
];

const classes = [["8:00", "9:40", "CSC 301", "Operating Systems", "LT2", "#007aff", true], ["11:00", "12:40", "MTH 201", "Linear Algebra", "LT5", "#34c759", false], ["2:00", "3:40", "GST 212", "Entrepreneurship", "Hall A", "#ff9500", false]];

export const s5: ScreenDef[] = [
  /* ===================== CAMPUS ===================== */
  {
    id: "campus-today", flow: "campus", title: "Campus · Today", desc: "The utility hub designed as a dashboard of cards, never a menu of tools. Greeting, next class, live badges on every tile.", notes: ["Next-class card → Class detail.", "Tiles → their tools (live badges show unread / live state).", "Deadlines list → Calendar."],
    render: () => (
      <Page tab="campus">
        <LargeTitle sub="Thursday, 18 December" right={<CircleBtn icon={I.CalendarDays} to="timetable-week" />}>Today</LargeTitle>
        <TodayCard />
        <Tap to="class-radar" className="mx-4 mt-3 flex items-center gap-3 rounded-[18px] bg-fill px-3.5 py-2.5"><span className="h-2.5 w-2.5 rounded-full bg-red" /><div className="min-w-0 flex-1 truncate text-[14px]"><b>Class radar</b> · 3 live messages in CSC 301</div><I.ChevronRight size={17} className="text-l3" strokeWidth={2.6} /></Tap>
        <div className="mt-3 grid grid-cols-4 gap-x-2 gap-y-3.5 px-4">
          {tiles.map(([Ic, t, s, c, to]) => <Tap key={t} to={to} className="relative flex flex-col items-center"><div className="flex h-[64px] w-[64px] items-center justify-center rounded-[20px] text-white" style={{ background: c }}><Ic size={30} /></div><div className="mt-1 text-[12px] font-semibold">{t}</div><div className="text-[10px] text-l2">{s}</div></Tap>)}
        </div>
        <div className="px-5 pb-2 pt-4 text-[22px] font-bold tracking-[-0.02em]">Coming up</div>
        <div className="mx-4 overflow-hidden rounded-[22px] bg-card"><Row icon={I.FileCheck2} color="#ff9500" title="Assignment 2 · CSC 301" sub="Due Fri 5:00 PM" right="2d" chev /><Row icon={I.Wallet} color="#ff3b30" title="Bursary clearance" sub="Closes Fri" right="2d" chev /></div>
      </Page>
    ),
  },
  { id: "campus-offline", flow: "campus", title: "Campus · Offline recovery", state: "Offline", desc: "Never blank. Last synced timetable and notices render from cache with a clear sync button.", render: () => (
      <Page tab="campus">
        <LargeTitle sub="Last updated 8:02 AM">Today</LargeTitle>
        <div className="pb-3"><Banner icon={I.WifiOff}>No connection. Showing your saved timetable.</Banner></div>
        <TodayCard compact />
        <div className="px-4 pt-3"><Btn v="tint" icon={I.RefreshCw} size="md">Try again</Btn></div>
      </Page>
    ),
  },
  {
    id: "timetable-day", flow: "campus", title: "Timetable · Day", desc: "Day view with a timeline, live ‘now’ marker, venue and lecturer. Add a class manually or import from class rep.", notes: ["Week switch → Week view.", "Tap a class → Class detail.", "+ → add class."], render: () => (
      <Page tab="campus">
        <NavBar left={<Back label="Today" />} title="Timetable" right={<I.Plus size={24} className="text-acc" />} />
        <div className="flex justify-between px-4 pb-3">{["M", "T", "W", "T", "F", "S", "S"].map((d, i) => <div key={i} className={cn("flex h-[62px] w-[44px] flex-col items-center justify-center rounded-full", i === 3 ? "bg-acc text-white dark:text-black" : "")}><span className="text-[12px] opacity-70">{d}</span><span className="text-[19px] font-semibold">{15 + i}</span></div>)}</div>
        <div className="relative px-4">{classes.map(([s, e, c, n, v, col, now]) => (
          <Tap key={c as string} to="class-detail" className="mb-3 flex gap-3"><div className="w-[44px] pt-1 text-right text-[12px] text-l2">{s as string}<br /><span className="opacity-60">{e as string}</span></div><div className="flex-1 rounded-[20px] p-3.5" style={{ background: `color-mix(in srgb, ${col} 14%, transparent)`, borderLeft: `5px solid ${col}` }}><div className="flex items-center justify-between"><div className="text-[17px] font-semibold">{c as string}</div>{now ? <Badge tone="red">Next · 40m</Badge> : null}</div><div className="text-[14px] text-l2">{n as string}</div><div className="mt-1 flex items-center gap-1 text-[13px] text-l2"><I.MapPin size={13} /> {v as string}</div></div></Tap>
        ))}</div>
      </Page>
    ),
  },
  { id: "timetable-week", flow: "campus", title: "Timetable · Week", desc: "Compact week grid for planning. Colours by course.", render: () => (
      <Page tab="campus">
        <NavBar left={<Back label="" />} title="This week" />
        <div className="px-4"><Tap to="timetable-exams"><Seg items={["Day", "Week", "Exams"]} active={1} /></Tap></div>
        <div className="mt-3 grid grid-cols-6 gap-1.5 px-3 text-center text-[11px] font-semibold text-l2">{["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => <div key={d}>{d}</div>)}</div>
        <div className="mt-1 grid grid-cols-6 gap-1.5 px-3">{Array.from({ length: 6 }).map((_, c) => <div key={c} className="space-y-1.5">{Array.from({ length: 7 }).map((_, r) => { const on = (c * 3 + r * 5) % 4 === 0; const col = ["#007aff", "#34c759", "#ff9500", "#af52de"][(c + r) % 4]; return <div key={r} className="h-[68px] rounded-[10px] p-1.5 text-[10px] font-semibold" style={on ? { background: `color-mix(in srgb, ${col} 22%, transparent)`, color: col } : { background: "var(--fill)" }}>{on ? ["CSC301", "MTH201", "GST212", "PHY102"][(c + r) % 4] : ""}</div>; })}</div>)}</div>
      </Page>
    ),
  },
  { id: "class-detail", flow: "campus", title: "Class detail", desc: "Everything about one class: where, who, files, class chat, attendance streak, and one-tap Check in when live.", render: () => (
      <Page tab="campus">
        <NavBar left={<Back label="" />} title="CSC 301" right={<I.Ellipsis size={24} className="text-acc" />} />
        <div className="mx-4 rounded-[26px] bg-gradient-to-br from-[#007aff] to-[#5856d6] p-5 text-white"><div className="text-[13px] font-bold uppercase tracking-wider text-white/75">Thursday · 8:00–9:40</div><div className="mt-1 text-[28px] font-bold tracking-[-0.03em]">Operating Systems</div><div className="mt-1 text-[15px] text-white/85">LT2 · <Tap to="profile-lecturer" className="inline underline decoration-white/40">Dr. Abdullahi</Tap> · 3 units</div><div className="mt-4 flex gap-2"><Tap to="checkin-student" className="flex-1 rounded-full bg-white py-2.5 text-center text-[15px] font-bold text-[#0a3fa8]">Check in</Tap><Tap to="chat-course" className="flex-1 rounded-full bg-white/25 py-2.5 text-center text-[15px] font-semibold">Class chat</Tap></div></div>
        <Group header="Attendance"><div className="p-4"><div className="flex justify-between text-[15px]"><span>9 of 10 classes</span><b className="text-acc">90%</b></div><Progress v={0.9} className="mt-2 h-[8px]" /></div></Group>
        <Group header="Materials"><Row icon={I.FileText} color="#ff3b30" title="Week 5 · Process scheduling.pdf" sub="Dr. Abdullahi · 2.4 MB" chev /><Row icon={I.FileQuestion} color="#5856d6" title="Past questions (2019–2024)" sub="12 papers" chev to="pq-list" /><Row icon={I.MessageCircleQuestion} color="#007aff" title="Ask Dr. Abdullahi a question" chev to="lect-ask" /></Group>
      </Page>
    ),
  },
  {
    id: "notices-list", flow: "campus", title: "Notices", desc: "Verified announcements from offices, filterable by source. Gold seal and read-status. Unread items get a leading dot.", notes: ["Chip filter by office.", "Row → Notice detail.", "Bell on a source → follow/mute."], render: () => (
      <Page tab="campus">
        <NavBar left={<Back label="" />} title="Notices" right={<I.ListFilter size={22} className="text-acc" />} />
        <div className="no-scrollbar flex gap-2 overflow-hidden px-4 pb-2"><Chip on>All</Chip><Chip>Registry</Chip><Chip>Bursary</Chip><Chip>Faculty</Chip><Chip>Study Library</Chip><Chip icon={I.Megaphone} to="official-channel">Official channel</Chip><Chip icon={I.Landmark} to="office-student">Offices</Chip></div>
        {[["Registry", "Exam timetable 2025/26 released", "2m", true, 3], ["Bursary", "Clearance deadline extended to Friday", "1h", true, 1], ["Faculty of Science", "Practical makeup for PHY 102", "3h", false, 2], ["Library", "Extended hours during exams", "1d", false, 4]].map(([s, t, tm, un, n]) => (
          <Tap key={t as string} to="notice-detail" className="flex items-start gap-3 border-b border-sep px-4 py-3.5"><div className="mt-2 w-2">{un ? <div className="h-2 w-2 rounded-full bg-acc" /> : null}</div><Avatar n={n as number} size={44} ring="gold" office /><div className="flex-1"><div className="flex items-center gap-1 text-[13px] text-l2"><b className="text-label">{s as string}</b><Verified gold size={13} /> · {tm as string}</div><div className="text-[16px] font-semibold leading-snug">{t as string}</div></div></Tap>
        ))}
      </Page>
    ),
  },
  { id: "notice-detail", flow: "campus", title: "Notice detail", desc: "Clean reading view with attachment, reactions and a share-as-card button. Offices see read counts.", render: () => (
      <Page>
        <NavBar left={<Back label="Notices" />} right={<I.Share size={22} className="text-acc" />} />
        <div className="px-5 pt-2"><div className="flex items-center gap-3"><Tap to="profile-roles" className="flex items-center gap-3"><Avatar n={3} size={44} ring="gold" office /><div><div className="flex items-center gap-1 text-[16px] font-semibold">Office of the Registrar <Verified gold /></div><div className="text-[13px] text-l2">Official · 18 Dec · 3,412 read</div></div></Tap></div>
          <div className="mt-4 text-[28px] font-bold leading-[1.1] tracking-[-0.03em]">First semester examination timetable 2025/2026</div>
          <div className="mt-3 space-y-3 text-[17px] leading-[1.45]"><p>The Registry announces that the first semester examinations will begin on <b>Monday, 12 January 2026</b>.</p><p>Students should confirm their courses on the portal and collect exam cards from their departments.</p></div>
          <div className="mt-4 flex items-center gap-3 rounded-[18px] bg-fill p-3"><div className="flex h-11 w-11 items-center justify-center rounded-[12px] bg-red text-white"><I.FileText size={22} /></div><div className="flex-1"><div className="text-[15px] font-semibold">Exam_Timetable_2025.pdf</div><div className="text-[12px] text-l2">1.8 MB</div></div><I.Download size={20} className="text-acc" /></div></div>
      </Page>
    ),
  },
  { id: "pq-list", flow: "campus", title: "Past questions", desc: "Course-first library with upvoted answers. ‘Exam season’ mode surfaces on Home as shareable cards.", render: () => (
      <Page tab="campus">
        <NavBar left={<Back label="" />} title="Past questions" right={<I.Upload size={22} className="text-acc" />} />
        <Tap to="search-focus" className="mx-4 flex h-[40px] items-center gap-2 rounded-[14px] bg-fill px-3 text-[17px] text-l2"><I.Search size={18} /> Course code or title</Tap>
        <div className="no-scrollbar mt-3 flex gap-2 overflow-hidden px-4"><Chip on>My courses</Chip><Chip>200L</Chip><Chip>300L</Chip><Chip>Verified</Chip></div>
        <div className="mt-2 px-4">{[["CSC 301", "Operating Systems", "12 papers", true], ["MTH 201", "Linear Algebra II", "9 papers", true], ["GST 212", "Entrepreneurship", "7 papers", false], ["PHY 102", "General Physics II", "15 papers", false]].map(([c, n, p, v]) => <Tap key={c as string} to="pq-detail" className="flex items-center gap-3 border-b border-sep py-3.5"><div className="flex h-12 w-12 items-center justify-center rounded-[14px] bg-indigo/15 text-indigo"><I.FileQuestion size={24} /></div><div className="flex-1"><div className="flex items-center gap-1 text-[16px] font-semibold">{c as string} {v ? <Verified size={14} /> : null}</div><div className="text-[13px] text-l2">{n as string} · {p as string}</div></div><I.ChevronRight size={18} className="text-l3" /></Tap>)}</div>
      </Page>
    ),
  },
  { id: "pq-detail", flow: "campus", title: "Past question · detail", desc: "Paper preview with upvotable answers and a lecturer-verified badge.", render: () => (
      <Page>
        <NavBar left={<Back label="" />} title="CSC 301 · 2023" right={<I.Share size={22} className="text-acc" />} />
        <div className="mx-4 rounded-[22px] bg-fill p-4 text-[15px] leading-snug"><div className="text-[12px] font-bold uppercase tracking-wider text-l2">Question 2 · 10 marks</div><div className="mt-1.5">Explain the difference between preemptive and non-preemptive scheduling. Give one algorithm for each.</div></div>
        <div className="px-5 pb-1 pt-4 text-[15px] font-semibold">Top answers</div>
        {[[0, "Amina", "Preemptive can interrupt a running process (Round Robin)…", 48, true], [5, "Chidi", "Non-preemptive: FCFS. The CPU runs until it finishes…", 21, false]].map(([n, nm, t, u, v]) => <div key={nm as string} className="mx-4 mb-2.5 flex gap-3 rounded-[20px] bg-card p-3.5 shadow-[0_0_0_1px_var(--sep)]"><div className="flex flex-col items-center text-acc"><I.ChevronUp size={22} /><b className="text-[15px]">{u as number}</b></div><div className="flex-1"><div className="flex items-center gap-1.5 text-[13px] text-l2"><Avatar n={n as number} size={20} /> {nm as string} {v ? <Badge className="px-1.5 py-0 text-[9px]">Verified</Badge> : null}</div><div className="mt-1 text-[15px] leading-snug">{t as string}</div></div></div>)}
      </Page>
    ),
  },
  { id: "gpa-calc", flow: "campus", title: "GPA calculator", desc: "Add courses with units and grades; live CGPA ring with a goal slider. Saved per semester.", render: () => (
      <Page tab="campus">
        <NavBar left={<Back label="" />} title="GPA" right={<Text to="gpa-result">Done</Text>} />
        <div className="px-4"><Seg items={["This semester", "Cumulative", "Goal"]} /></div>
        <div className="mt-3 flex items-center justify-center gap-5 py-2"><div className="relative flex h-[130px] w-[130px] items-center justify-center"><svg className="absolute inset-0" viewBox="0 0 130 130"><circle cx="65" cy="65" r="56" stroke="var(--fill2)" strokeWidth="11" fill="none" /><circle cx="65" cy="65" r="56" stroke="var(--acc)" strokeWidth="11" fill="none" strokeLinecap="round" strokeDasharray="352" strokeDashoffset="70" transform="rotate(-90 65 65)" /></svg><div className="text-center"><div className="text-[34px] font-bold leading-none">4.31</div><div className="text-[12px] text-l2">of 5.00</div></div></div></div>
        <div className="mx-4 overflow-hidden rounded-[22px] bg-card">{[["CSC 301", "3u", "A"], ["MTH 201", "3u", "B"], ["GST 212", "2u", "A"], ["PHY 102", "4u", "A"]].map(([c, u, g]) => <div key={c} className="flex items-center gap-3 border-t border-sep px-4 py-3 first:border-t-0"><span className="flex-1 text-[16px] font-semibold">{c}</span><span className="text-l2">{u}</span><span className="flex h-8 w-10 items-center justify-center rounded-[10px] bg-accsoft text-[16px] font-bold text-acc">{g}</span></div>)}<div className="flex items-center gap-2 px-4 py-3 text-[16px] font-semibold text-acc"><I.CirclePlus size={20} /> Add course</div></div>
      </Page>
    ),
  },
  { id: "gpa-result", flow: "campus", title: "GPA · result card", desc: "Shareable result card with class-of-degree projection. Private by default; sharing is opt-in.", render: () => (
      <Page>
        <NavBar left={<Back label="" />} title="Semester result" />
        <div className="mx-5 mt-3 rounded-[30px] bg-brand-glow p-6 text-center text-white"><div className="text-[13px] font-bold uppercase tracking-widest text-white/75">First semester · 200L</div><div className="mt-2 text-[72px] font-black leading-none">4.62</div><div className="text-[16px] text-white/85">GPA · First Class pace</div><div className="mt-4 flex justify-center gap-5 text-[14px]"><span>12 units</span><span>3 A · 1 B</span><span>CGPA 4.31</span></div></div>
        <Foot><Btn icon={I.Share} to="share-sheet">Share my result</Btn><Btn v="gray">Save to semester history</Btn></Foot>
      </Page>
    ),
  },
  { id: "library-home", flow: "campus", title: "Library", desc: "Opening hours, seat availability by floor, e-resources and borrowed books with due dates.", render: () => (
      <Page tab="campus">
        <NavBar left={<Back label="" />} title="Library" />
        <div className="mx-4 rounded-[24px] bg-orange/12 p-4"><div className="flex items-center justify-between"><div><div className="text-[13px] font-semibold text-orange">Open now</div><div className="text-[22px] font-bold">Until 8:00 PM</div></div><I.Library size={38} className="text-orange" /></div></div>
        <div className="px-5 pb-2 pt-4 text-[20px] font-bold">Seats by floor</div>
        <div className="mx-4 space-y-3">{[["Ground floor", 0.92, "8 free"], ["First floor", 0.55, "62 free"], ["Reading hall", 0.3, "120 free"]].map(([f, v, s]) => <div key={f as string} className="rounded-[18px] bg-fill p-3.5"><div className="flex justify-between text-[15px] font-semibold"><span>{f as string}</span><span className="text-l2">{s as string}</span></div><Progress v={v as number} className="mt-2" color={(v as number) > 0.8 ? "bg-red" : "bg-acc"} /></div>)}</div>
        <Group header="Borrowed"><Row title="Operating System Concepts" sub="Due in 3 days" right={<Badge tone="gold">3d</Badge>} chev to="book-detail" /></Group>
      </Page>
    ),
  },
  { id: "book-detail", flow: "campus", title: "Book detail", desc: "Availability, location shelf code and a reserve button.", render: () => (
      <Page><NavBar left={<Back label="" />} /><div className="flex flex-col items-center px-6"><div className="flex h-[210px] w-[150px] items-center justify-center rounded-[10px] bg-gradient-to-br from-[#3b4cca] to-[#1b1464] p-3 text-center text-[16px] font-bold text-white shadow-xl">Operating System Concepts</div><div className="mt-5 text-[24px] font-bold">Operating System Concepts</div><div className="text-[15px] text-l2">Silberschatz · 10th edition</div></div><Group><Row title="Shelf" right="QA 76.76 · Floor 1" /><Row title="Copies" right="2 of 6 available" /></Group><Foot><Btn>Reserve for pickup</Btn></Foot></Page>
    ),
  },
  { id: "focus-timer", flow: "campus", title: "Focus timer", dark: true, desc: "Pomodoro-style focus with Do Not Disturb for chats. Study together with a friend adds a shared timer.", render: () => (
      <Page dark>
        <NavBar left={<CircleBtn icon={I.X} back size={34} />} title="Focus" />
        <div className="mt-12 flex flex-col items-center"><div className="relative flex h-[270px] w-[270px] items-center justify-center"><svg className="absolute inset-0" viewBox="0 0 270 270"><circle cx="135" cy="135" r="124" stroke="var(--fill2)" strokeWidth="12" fill="none" /><circle cx="135" cy="135" r="124" stroke="var(--acc)" strokeWidth="12" fill="none" strokeLinecap="round" strokeDasharray="779" strokeDashoffset="260" transform="rotate(-90 135 135)" /></svg><div className="text-center"><div className="text-[64px] font-light tabular-nums tracking-tight">16:42</div><div className="text-[15px] text-l2">Studying MTH 201</div></div></div></div>
        <div className="mt-10 flex justify-center gap-3"><Chip on>25 min</Chip><Chip>45 min</Chip><Chip>60 min</Chip></div>
        <Foot><Btn icon={I.Pause}>Pause</Btn><Btn v="gray" icon={I.Users}>Study with a friend</Btn></Foot>
      </Page>
    ),
  },
  { id: "deals-list", flow: "campus", title: "Campus Deals (partners)", desc: "Local partners near campus with student discounts. Distance, hours and a ‘show at counter’ code.", render: () => (
      <Page tab="campus">
        <NavBar left={<Back label="" />} title="Deals near you" />
        <div className="space-y-3 px-4">{[[5, "Mama Put Kitchen", "15% off · 300m", "Food"], [8, "Print & Copy Hub", "Free binding · 150m", "Printing"], [7, "Glow Salon", "10% off · 1.1 km", "Beauty"]].map(([n, t, s, c]) => <div key={t as string} className="flex gap-3 rounded-[22px] bg-fill p-2.5"><Photo n={n as number} className="h-[84px] w-[84px] rounded-[16px]" /><div className="flex-1 py-1"><Badge tone="blue">{c as string}</Badge><div className="mt-1 text-[16px] font-semibold">{t as string}</div><div className="text-[13px] text-l2">{s as string}</div></div></div>)}</div>
      </Page>
    ),
  },
  { id: "campus-map", flow: "campus", title: "Campus map & directions", desc: "Simple vector campus map with building labels. Tapping a class venue opens walking directions.", render: () => (
      <Page tab="campus">
        <div className="absolute inset-0 top-[54px] bg-[#e7efe5] dark:bg-[#12201a]">
          <svg viewBox="0 0 390 790" className="h-full w-full"><path d="M-10 200 L400 260" stroke="#fff" strokeWidth="18" opacity="0.9" /><path d="M120 -10 L180 800" stroke="#fff" strokeWidth="14" opacity="0.9" /><path d="M-10 560 L400 520" stroke="#fff" strokeWidth="12" opacity="0.9" /><rect x="190" y="290" width="120" height="90" rx="14" fill="#cfe0cc" /><rect x="30" y="300" width="70" height="120" rx="14" fill="#cfe0cc" /><rect x="220" y="60" width="130" height="80" rx="14" fill="#cfe0cc" /><path d="M150 650 L150 540 L240 520 L260 330" stroke="#007aff" strokeWidth="6" fill="none" strokeLinecap="round" strokeDasharray="1 12" /><circle cx="150" cy="650" r="9" fill="#007aff" stroke="#fff" strokeWidth="4" /><circle cx="260" cy="330" r="13" fill="#ff3b30" stroke="#fff" strokeWidth="4" /></svg>
          <div className="absolute left-[205px] top-[395px] rounded-full bg-white px-2.5 py-1 text-[12px] font-bold text-black shadow">LT2</div>
        </div>
        <div className="absolute inset-x-3 bottom-[110px] rounded-[26px] bg-bar p-4 shadow-xl"><div className="flex items-center gap-3"><div className="flex h-11 w-11 items-center justify-center rounded-[14px] bg-red text-white"><I.MapPin size={22} /></div><div className="flex-1"><div className="text-[17px] font-semibold">Lecture Theatre 2</div><div className="text-[13px] text-l2">4 min walk · 320 m</div></div><Btn size="md" full={false} icon={I.Navigation}>Go</Btn></div></div>
      </Page>
    ),
  },

  /* ===================== CHECK-IN ===================== */
  { id: "checkin-student", flow: "checkin", title: "Check-in · enter code", desc: "Big 6-character input for the rotating class code. Auto-submits on the last character, haptic on success. Active class card gives context.", notes: ["Code rotates every 20 s on the lecturer’s screen.", "Scan QR instead → camera.", "Last box filled → auto submit."], render: () => (
      <Page keyboard overlay={<Keyboard />}>
        <NavBar left={<Back label="" />} title="Class check-in" right={<div className="flex items-center gap-4"><Tap to="attendance-mine"><I.ChartPie size={23} className="text-acc" /></Tap><Tap to="qr-scan"><I.ScanQrCode size={24} className="text-acc" /></Tap></div>} />
        <div className="mx-4 flex items-center gap-3 rounded-[22px] bg-accsoft p-3.5"><div className="flex h-11 w-11 items-center justify-center rounded-[14px] bg-acc text-white dark:text-black"><I.Radio size={22} /></div><div className="flex-1"><div className="text-[13px] font-semibold text-acc">Live now</div><div className="text-[17px] font-semibold">CSC 301 · Operating Systems</div></div></div>
        <div className="mt-10 text-center"><div className="text-[24px] font-bold tracking-[-0.02em]">Enter the code on the board</div><div className="mt-1 text-[15px] text-l2">It changes every 20 seconds</div></div>
        <div className="mt-8 flex justify-center gap-2.5">{"K7Q2M4".split("").concat([""]).map((c, i) => <div key={i} className={cn("flex h-[66px] w-[48px] items-center justify-center rounded-[16px] text-[30px] font-bold", i === 5 ? "bg-card ring-2 ring-acc" : "bg-fill")}>{c}</div>)}</div>
        <div className="mt-5 flex justify-center"><div className="flex items-center gap-1.5 text-[14px] font-semibold text-orange"><I.Timer size={16} /> Code changes in 12s</div></div><div className="mx-5 mt-4 flex justify-center gap-2 rounded-[14px] border border-dashed border-sep p-2 text-[11px] font-semibold text-l2"><span>Outcomes:</span><Tap to="checkin-success" className="text-acc">Success</Tap><Tap to="checkin-wrong" className="text-red">Wrong code</Tap><Tap to="checkin-gps" className="text-orange">Outside class</Tap></div>
      </Page>
    ),
  },
  { id: "checkin-success", flow: "checkin", title: "Check-in · success", state: "Success", desc: "A game moment: big tick, haptic, attendance streak and points. Lecturer’s roster updates live.", render: () => (
      <Page><div className="mt-24"><Hero icon={I.Check} title="You’re checked in!" sub="CSC 301 · 8:04 AM · LT2" /></div><div className="mx-5 mt-8 flex justify-center gap-3"><div className="flex items-center gap-1.5 rounded-full bg-orange/15 px-4 py-2 text-[15px] font-semibold text-orange"><I.Flame size={17} fill="currentColor" /> 10-class streak</div><div className="flex items-center gap-1.5 rounded-full bg-accsoft px-4 py-2 text-[15px] font-semibold text-acc"><I.Trophy size={17} /> +10 pts</div></div><Foot><Btn to="campus-today">Done</Btn></Foot></Page>
    ),
  },
  { id: "checkin-wrong", flow: "checkin", title: "Check-in · wrong or expired code", state: "Error", desc: "Plain language: codes rotate, so try the new one. Field shakes with an error haptic.", render: () => (
      <Page keyboard overlay={<Keyboard />}>
        <NavBar left={<Back label="" />} title="Class check-in" />
        <div className="mt-10 text-center text-[24px] font-bold">Enter the code on the board</div>
        <div className="mt-8 flex justify-center gap-2.5">{"K7Q2X4".split("").concat(["1"]).map((c, i) => <div key={i} className="flex h-[66px] w-[48px] items-center justify-center rounded-[16px] bg-red/10 text-[30px] font-bold text-red ring-2 ring-red">{c}</div>)}</div>
        <div className="mx-6 mt-5 flex items-start gap-2 text-[15px] text-red"><I.CircleAlert size={18} className="mt-0.5 shrink-0" /> That code has changed. Look at the board for the new one.</div>
      </Page>
    ),
  },
  { id: "checkin-gps", flow: "checkin", title: "Check-in · outside class area", state: "Flag", desc: "If the lecturer enabled GPS, being far from the venue marks the check-in as ‘needs review’ instead of blocking.", render: () => (
      <Page><div className="mt-20"><Hero icon={I.MapPinOff} tone="orange" title="You seem far from LT2" sub="Your check-in was recorded but flagged for the lecturer to review." /></div><Foot><Btn to="campus-today">Okay</Btn><Btn v="plain">I’m in class. Why is this?</Btn></Foot></Page>
    ),
  },
  { id: "checkin-lecturer-start", flow: "checkin", title: "Check-in · lecturer start", desc: "Lecturer-only. Choose course, duration and optional GPS radius, then start. Takes three taps.", render: () => (
      <Page tab="campus">
        <NavBar left={<Back label="" />} title="Start attendance" />
        <Group header="Class"><Row icon={I.BookOpen} color="#007aff" title="CSC 301" sub="Operating Systems · LT2" chev /><Row icon={I.Clock} color="#ff9500" title="Open for" right="15 min" chev /></Group>
        <Group header="Verification"><Row icon={I.RefreshCw} color="#34c759" title="Rotating code" sub="Changes every 20 seconds" right={<Toggle />} /><Row icon={I.MapPin} color="#ff3b30" title="GPS check" sub="Flag students outside 150 m" right={<Toggle />} /></Group>
        <Foot><Btn to="checkin-lecturer-code" icon={I.Play}>Start session</Btn></Foot>
      </Page>
    ),
  },
  { id: "checkin-lecturer-code", flow: "checkin", title: "Check-in · live code (lecturer)", desc: "Huge, readable rotating code with a countdown ring and live counter of students checked in.", render: () => (
      <Page tab="campus">
        <NavBar left={<Back label="End" />} title="CSC 301 · Live" right={<Text to="checkin-projector">Project</Text>} />
        <div className="mt-4 flex flex-col items-center"><div className="relative flex h-[300px] w-[300px] items-center justify-center"><svg className="absolute inset-0" viewBox="0 0 300 300"><circle cx="150" cy="150" r="140" stroke="var(--fill2)" strokeWidth="10" fill="none" /><circle cx="150" cy="150" r="140" stroke="var(--acc)" strokeWidth="10" fill="none" strokeLinecap="round" strokeDasharray="880" strokeDashoffset="320" transform="rotate(-90 150 150)" /></svg><div className="text-center"><div className="text-[58px] font-black tracking-[0.1em]">K7Q2M4</div><div className="mt-1 text-[15px] text-l2">New code in 12s</div></div></div></div>
        <Tap to="checkin-roster" className="mx-4 mt-3 flex items-center gap-3 rounded-[22px] bg-fill p-4"><div className="text-[34px] font-bold text-acc">62</div><div className="flex-1 text-[15px]">of 128 students checked in<Progress v={0.48} className="mt-1.5" /></div><I.ChevronRight size={18} className="text-l3" /></Tap>
      </Page>
    ),
  },
  { id: "checkin-roster", flow: "checkin", title: "Check-in · live roster", desc: "Students appear in real time with timestamps and GPS flags. Manual add for edge cases.", render: () => (
      <Page tab="campus">
        <NavBar left={<Back label="" />} title="Roster · 62" right={<Tap to="checkin-summary" className="text-[16px] font-semibold text-acc">End</Tap>} />
        <div className="px-4"><Seg items={["Present 62", "Flagged 3", "Absent 63"]} /></div>
        <div className="mt-2 px-4">{PEOPLE.map((p, i) => <div key={p.handle} className="flex items-center gap-3 border-b border-sep py-2.5"><Avatar n={p.n} size={40} /><div className="flex-1"><div className="text-[16px] font-semibold">{p.name}</div><div className="text-[12px] text-l2">GSU/21/CSC/10{i}{i}</div></div>{i === 3 ? <Badge tone="gold">GPS</Badge> : null}<span className="text-[13px] text-l2">8:0{i}</span></div>)}</div>
      </Page>
    ),
  },
  { id: "checkin-projector", flow: "checkin", title: "Check-in · projector mode", dark: true, desc: "Giant code in high contrast for lecture hall projectors. Includes QR so students can scan instead of typing.", render: () => (
      <Page dark full lightStatus>
        <div className="absolute inset-0 bg-black" />
        <div className="absolute inset-0 flex flex-col items-center justify-center text-white"><div className="text-[15px] font-bold uppercase tracking-[0.3em] text-white/60">CSC 301 · check in</div><div className="mt-6 text-[84px] font-black leading-none tracking-[0.03em] text-acc">K7Q2M4</div><div className="mt-6 flex h-[160px] w-[160px] items-center justify-center rounded-[24px] bg-white"><I.QrCode size={130} className="text-black" strokeWidth={1.2} /></div><div className="mt-6 text-[17px] text-white/60">gsuconnect.com/in · New code in 12s</div></div>
      </Page>
    ),
  },
  { id: "checkin-summary", flow: "checkin", title: "Attendance summary", desc: "Per-class and per-student attendance with export to CSV for the department.", render: () => (
      <Page tab="campus">
        <NavBar left={<Back label="" />} title="Attendance report" right={<I.Share size={22} className="text-acc" />} />
        <div className="mx-4 rounded-[24px] bg-fill p-4"><div className="text-[13px] font-semibold text-l2">CSC 301 · 8 sessions</div><div className="mt-1 flex items-end gap-1 text-[42px] font-bold leading-none">86<span className="pb-1 text-[20px] text-l2">% avg</span></div><div className="mt-4 flex h-[90px] items-end gap-2">{[70, 82, 88, 90, 84, 92, 86, 94].map((h, i) => <div key={i} className="flex-1 rounded-t-[8px] bg-acc" style={{ height: `${h}%`, opacity: 0.4 + i * 0.08 }} />)}</div></div>
        <Group header="Needs attention"><Row avatar={<Avatar n={3} size={36} />} title="Sani Garba" sub="3 of 8 · 38%" right={<Badge tone="red">Low</Badge>} /><Row avatar={<Avatar n={4} size={36} />} title="Zainab Aliyu" sub="5 of 8 · 62%" right={<Badge tone="gold">Watch</Badge>} /></Group>
      </Page>
    ),
  },

  /* ===================== MARKET, RIDES, EVENTS ===================== */
  { id: "market-home", flow: "market", title: "Marketplace", desc: "Buy and sell on campus: phones, books, fashion, food. Verified-student sellers and meet-up spots on campus for safety.", notes: ["Card → Listing detail.", "+ Sell → Create listing.", "Category chips filter."], render: () => (
      <Page tab="explore">
        <LargeTitle right={<><CircleBtn icon={I.Heart} to="market-saved" /><CircleBtn icon={I.Store} to="market-mine" /><CircleBtn icon={I.Plus} to="market-sell" tone="acc" /></>}>Market</LargeTitle>
        <Tap to="market-search" className="mx-4 mb-2 flex h-[40px] items-center gap-2 rounded-[14px] bg-fill px-3 text-[16px] text-l2"><I.Search size={18} /> Search the market</Tap>
        <div className="no-scrollbar flex gap-2 overflow-hidden px-4 pb-2"><Chip on>All</Chip><Chip icon={I.Smartphone} to="market-category">Phones</Chip><Chip icon={I.BookOpen}>Books</Chip><Chip icon={I.Shirt}>Fashion</Chip><Chip icon={I.Utensils}>Food</Chip></div>
        <div className="grid grid-cols-2 gap-3 px-4">{[[8, "iPhone XR 64GB", "₦185,000", "Hostel A"], [10, "Engineering Maths", "₦6,500", "Faculty"], [3, "Ankara set", "₦12,000", "Main gate"], [1, "Desk lamp", "₦4,000", "Hostel B"]].map(([n, t, p, l], i) => <Tap key={t as string} to="market-listing"><Photo n={n as number} className="aspect-square rounded-[20px]" /><div className="mt-1.5 text-[17px] font-bold">{p as string}</div><div className="truncate text-[14px]">{t as string}</div><div className="text-[12px] text-l2">{l as string} · {i + 1}h</div></Tap>)}</div>
      </Page>
    ),
  },
  { id: "market-listing", flow: "market", title: "Listing detail", desc: "Photo carousel, price, condition, verified seller card and Message seller. Safe-meetup tip built in.", render: () => (
      <Page>
        <Photo n={8} className="absolute inset-x-0 top-0 h-[400px]"><div className="absolute inset-x-4 top-[62px] flex justify-between"><CircleBtn icon={I.ChevronLeft} back tone="glass" size={42} /><div className="flex gap-2"><CircleBtn icon={I.Heart} act="Saved to your collection" tone="glass" size={42} /><CircleBtn icon={I.Ellipsis} to="market-report-item" tone="glass" size={42} /></div></div></Photo>
        <div className="absolute inset-x-0 top-[370px] bottom-0 rounded-t-[32px] bg-bg px-5 pt-5"><div className="flex items-start justify-between"><div><div className="text-[30px] font-bold tracking-[-0.03em]">₦185,000</div><div className="text-[18px]">iPhone XR 64GB</div></div><Badge>Like new</Badge></div><Tap to="seller-page" className="mt-3 flex items-center gap-3 rounded-[20px] bg-fill p-3"><Avatar n={3} size={42} /><div className="flex-1"><div className="flex items-center gap-1 text-[15px] font-semibold">Sani Garba <Verified /></div><div className="text-[12px] text-l2">Economics · 24 sales</div></div><I.ChevronRight size={18} className="text-l3" strokeWidth={2.6} /></Tap><div className="mt-3 flex items-center gap-2 text-[13px] text-l2"><I.ShieldCheck size={16} className="text-acc" /> Meet at the library entrance during the day.</div></div>
        <Foot><Btn to="chat-thread" icon={I.MessageCircle}>Message seller</Btn></Foot>
      </Page>
    ),
  },
  { id: "market-sell", flow: "market", title: "Create listing", desc: "Photos first, then title, price, category and meetup spot. Boost option for visibility.", render: () => (
      <Page>
        <NavBar left={<Text back className="text-[17px]">Cancel</Text>} title="Sell an item" right={<Btn size="sm" full={false}>Publish</Btn>} />
        <div className="no-scrollbar flex gap-2.5 overflow-hidden px-4"><div className="flex h-[96px] w-[96px] shrink-0 flex-col items-center justify-center gap-1 rounded-[20px] border-2 border-dashed border-l3 text-l2"><I.Camera size={24} /><span className="text-[12px]">Add</span></div>{[8, 1].map((n) => <Photo key={n} n={n} className="h-[96px] w-[96px] shrink-0 rounded-[20px]" />)}</div>
        <div className="mt-4 space-y-3 px-4"><Field label="Title" value="iPhone XR 64GB" /><Field label="Price" value="₦ 185,000" /><Field label="Category" value="Phones" right={<I.ChevronsUpDown size={18} className="text-l2" />} /><Field label="Meetup spot" value="Library entrance" icon={I.MapPin} /></div>
      </Page>
    ),
  },
  { id: "rides-home", flow: "market", title: "Rides & errands", desc: "Campus rides and small errands (print, pick up food). Real-time status, fixed campus fares and verified drivers.", render: () => (
      <Page tab="explore">
        <LargeTitle>Rides</LargeTitle>
        <div className="px-4"><Seg items={["Ride", "Errand"]} /></div>
        <div className="mx-4 mt-4 overflow-hidden rounded-[24px] bg-fill"><div className="flex items-center gap-3 border-b border-sep p-4"><div className="h-3 w-3 rounded-full bg-blue" /><div className="text-[17px]">Hostel A</div></div><div className="flex items-center gap-3 p-4"><div className="h-3 w-3 rounded-sm bg-red" /><div className="text-[17px] text-l2">Where to? e.g. Faculty of Science</div></div></div>
        <div className="px-5 pb-2 pt-4 text-[15px] font-semibold text-l2">Popular</div>
        <div className="mx-4 overflow-hidden rounded-[22px] bg-card">{[["Main Gate", "₦100"], ["Faculty of Science", "₦100"], ["Medical Centre", "₦200"]].map(([t, p]) => <Row key={t} icon={I.MapPin} color="#007aff" title={t} right={p} chev to="rides-request" />)}</div>
      </Page>
    ),
  },
  { id: "rides-request", flow: "market", title: "Ride · confirm", desc: "Fare shown up front. Choose bike or shuttle, payment and confirm.", render: () => (
      <Page tab="explore"><NavBar left={<Back label="" />} title="Confirm ride" /><div className="mx-4 space-y-2.5">{[[I.Bike, "Campus bike", "3 min away", "₦100", true], [I.Bus, "Shuttle", "8 min away", "₦50", false]].map(([Ic, t, s, p, on]) => { const C = Ic as typeof I.Home; return <div key={t as string} className={cn("flex items-center gap-3 rounded-[22px] p-4", on ? "bg-accsoft ring-2 ring-acc" : "bg-fill")}><C size={30} /><div className="flex-1"><div className="text-[17px] font-semibold">{t as string}</div><div className="text-[13px] text-l2">{s as string}</div></div><div className="text-[18px] font-bold">{p as string}</div></div>; })}</div><Foot><Btn to="rides-tracking">Request ride · ₦100</Btn></Foot></Page>
    ),
  },
  { id: "rides-tracking", flow: "market", title: "Ride · live tracking", desc: "Driver card, ETA and a share-trip button for safety.", render: () => (
      <Page tab="explore"><div className="absolute inset-0 top-[54px] bg-[#e7efe5] dark:bg-[#12201a]"><svg viewBox="0 0 390 790" className="h-full w-full"><path d="M-10 300 L400 360" stroke="#fff" strokeWidth="16" /><path d="M200 -10 L170 800" stroke="#fff" strokeWidth="14" /><path d="M100 600 L190 420 L290 360" stroke="#007aff" strokeWidth="6" fill="none" strokeLinecap="round" /><circle cx="290" cy="360" r="12" fill="#ff3b30" stroke="#fff" strokeWidth="4" /><circle cx="190" cy="420" r="16" fill="#00875a" stroke="#fff" strokeWidth="4" /></svg></div><div className="absolute inset-x-3 bottom-[110px] rounded-[28px] bg-bar p-4 shadow-xl"><div className="flex items-center gap-3"><Avatar n={5} size={52} /><div className="flex-1"><div className="flex items-center gap-1 text-[17px] font-semibold">Chidi · Campus bike <Verified size={14} /></div><div className="text-[13px] text-l2">Arriving in 2 min · ₦100</div></div><CircleBtn icon={I.Phone} tone="acc" /></div><div className="mt-3 flex gap-2"><Btn v="gray" size="md" icon={I.Share}>Share trip</Btn><Btn v="danger" size="md">Cancel</Btn></div></div></Page>
    ),
  },
  { id: "events-home", flow: "market", title: "Events", desc: "Parties, concerts, talks and faculty events. Free or ticketed with fee-transparent checkout.", render: () => (
      <Page tab="explore">
        <LargeTitle right={<CircleBtn icon={I.Ticket} to="tickets-mine" />}>Events</LargeTitle>
        <div className="no-scrollbar flex gap-2 overflow-hidden px-4 pb-3"><Chip on>This week</Chip><Chip>Parties</Chip><Chip>Academic</Chip><Chip>Sports</Chip></div>
        <div className="space-y-3.5 px-4">{[[10, "Faculty Week Night", "Sat · 7 PM · Faculty hall", "₦1,500"], [4, "Tech Talk: AI in Nigeria", "Mon · 2 PM · LT4", "Free"]].map(([n, t, s, p]) => <Tap key={t as string} to="event-detail" className="overflow-hidden rounded-[26px] bg-card shadow-[0_0_0_1px_var(--sep)]"><Photo n={n as number} className="h-[170px]"><div className="absolute right-3 top-3 rounded-full bg-white px-3 py-1 text-[14px] font-bold text-black">{p as string}</div></Photo><div className="p-3.5"><div className="text-[19px] font-bold tracking-[-0.02em]">{t as string}</div><div className="text-[14px] text-l2">{s as string}</div></div></Tap>)}</div>
      </Page>
    ),
  },
  { id: "event-detail", flow: "market", title: "Event detail & ticket", desc: "Going / interested counts with friends, map and a Get ticket button.", render: () => (
      <Page><Photo n={10} className="absolute inset-x-0 top-0 h-[330px]"><div className="absolute inset-x-4 top-[62px] flex justify-between"><CircleBtn icon={I.ChevronLeft} back tone="glass" size={42} /><CircleBtn icon={I.Share} tone="glass" size={42} /></div></Photo><div className="absolute inset-x-0 top-[300px] bottom-0 rounded-t-[32px] bg-bg px-5 pt-5"><div className="text-[28px] font-bold leading-tight tracking-[-0.03em]">Faculty Week Night</div><Tap to="event-going" className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-accsoft px-3.5 py-1.5 text-[14px] font-semibold text-acc"><I.Check size={15} /> I’m going</Tap><div className="mt-2 flex items-center gap-2 text-[15px] text-l2"><I.CalendarDays size={17} /> Sat 20 Dec · 7:00 PM</div><div className="mt-1 flex items-center gap-2 text-[15px] text-l2"><I.MapPin size={17} /> Faculty hall</div><div className="mt-4 flex items-center gap-2 text-[14px]"><div className="flex -space-x-2">{[0, 3, 4].map((n) => <Avatar key={n} n={n} size={28} className="rounded-full ring-2 ring-bg" />)}</div><span className="text-l2">Amina and 312 others going</span></div></div><Foot><Btn to="event-ticket">Get ticket · ₦1,500</Btn></Foot></Page>
    ),
  },
  { id: "event-ticket", flow: "market", title: "Ticket (QR)", desc: "Wallet-style ticket with QR for entry. Brightness boosts automatically.", render: () => (
      <Page><NavBar left={<Back label="" />} title="My ticket" /><div className="mx-6 mt-4 overflow-hidden rounded-[30px] bg-card shadow-xl ring-1 ring-sep"><Photo n={10} className="h-[130px]" /><div className="p-5 text-center"><div className="text-[22px] font-bold">Faculty Week Night</div><div className="text-[14px] text-l2">Sat 20 Dec · 7 PM · Faculty hall</div><div className="mx-auto mt-5 flex h-[190px] w-[190px] items-center justify-center rounded-[20px] bg-white"><I.QrCode size={160} className="text-black" strokeWidth={1.1} /></div><div className="mt-3 text-[13px] tracking-widest text-l2">GSU-7K2M-4410</div></div></div></Page>
    ),
  },
];

export const _y = [Verified, Hero, Photo];
