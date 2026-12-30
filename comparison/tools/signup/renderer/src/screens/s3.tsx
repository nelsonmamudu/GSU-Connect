import type { ScreenDef } from "../types";
import { cn } from "../utils/cn";
import { PEOPLE } from "../data";
import { ActionSheet, Avatar, Back, Badge, Btn, Chip, CircleBtn, Field, I, Keyboard, NavBar, Page, Photo, Row, Seg, Sheet, Tap, Text, Toggle, Verified, LargeTitle } from "../kit";
import { PostCard, PulseCard, Rings, HomeHeader, Empty } from "../blocks";
import { Foot } from "./common";

const modes = ["Photo", "Video", "Text", "Poll", "Voice"];
function Camera({ mode = 0, rec }: { mode?: number; rec?: boolean }) {
  return (
    <Page dark full lightStatus>
      <Photo n={6} className="absolute inset-0" />
      <div className="absolute inset-x-0 top-0 h-[150px] bg-gradient-to-b from-black/55 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 h-[300px] bg-gradient-to-t from-black/70 to-transparent" />
      <div className="absolute inset-x-4 top-[62px] flex items-center justify-between">
        <CircleBtn icon={I.X} to="home-foryou" tone="glass" size={42} />
        {rec ? <div className="flex items-center gap-2 rounded-full bg-red px-3 py-1.5 text-[15px] font-bold text-white"><span className="h-2 w-2 rounded-full bg-white" /> 0:12</div> : <div className="flex items-center gap-1.5 rounded-full bg-black/35 px-3 py-2 text-[13px] font-semibold text-white"><I.Zap size={14} /> Auto</div>}
        <CircleBtn icon={I.Settings2} tone="glass" size={42} />
      </div>
      {!rec && <div className="absolute right-4 top-[130px] space-y-3">{[I.Timer, I.Sparkles, I.Grid3x3].map((Ic, i) => <CircleBtn key={i} icon={Ic} tone="glass" size={42} />)}</div>}
      <div className="absolute inset-x-0 bottom-[34px] text-white">
        {!rec && (
          <div className="mb-5 flex items-center justify-center gap-6 text-[15px] font-semibold">
            {modes.map((m, i) => <Tap key={m} to={["create-camera", "create-video", "create-text", "create-poll", "create-voice"][i]} className={cn(i === mode ? "rounded-full bg-white/25 px-3.5 py-1 text-white" : "text-white/65")}>{m}</Tap>)}
          </div>
        )}
        <div className="flex items-center justify-between px-9">
          <Tap to="create-gallery"><Photo n={2} className="h-[48px] w-[48px] rounded-[14px] border-2 border-white" /></Tap>
          <Tap to={rec ? "create-captured" : "create-captured"} className="flex h-[82px] w-[82px] items-center justify-center rounded-full border-[5px] border-white">{rec ? <div className="h-[34px] w-[34px] rounded-[10px] bg-red" /> : <div className="h-[62px] w-[62px] rounded-full bg-white" />}</Tap>
          <CircleBtn icon={I.SwitchCamera} tone="glass" size={48} />
        </div>
      </div>
    </Page>
  );
}

export const s3: ScreenDef[] = [
  /* ===================== CREATE ===================== */
  { id: "create-camera", flow: "create", title: "Create · Camera", dark: true, desc: "Opens straight into the camera: one swipe from Home. Mode carousel along the bottom, gallery thumbnail left, flip right.", notes: ["Tap shutter → Preview & edit.", "Hold shutter → record (Video).", "Swipe mode strip or tap: Photo / Video / Text / Poll / Voice.", "Thumbnail → Gallery. X → back to Home."], render: () => <Camera /> },
  { id: "create-video", flow: "create", title: "Create · Recording video", dark: true, state: "Recording", desc: "Hold-to-record up to 60 s with a growing red timer pill. Chrome fades away so the frame is the hero.", notes: ["Release or tap stop → Preview.", "Drag finger up/down while holding to zoom."], render: () => <Camera mode={1} rec /> },
  {
    id: "create-captured", flow: "create", title: "Preview & edit", dark: true, desc: "Edit tools on the right (text, stickers, draw, music), destination pills at the bottom: Moment, Post or Anonymous.", notes: ["Aa → type over photo. Sticker → sticker tray. Pen → draw.", "Your Moment (24h) → Share to Moment.", "Post to feed → Details & audience.", "Download saves to Photos."],
    render: () => (
      <Page dark full lightStatus>
        <Photo n={6} className="absolute inset-0" />
        <div className="absolute inset-x-0 top-0 h-[140px] bg-gradient-to-b from-black/55 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-[260px] bg-gradient-to-t from-black/75 to-transparent" />
        <div className="absolute inset-x-4 top-[62px] flex justify-between"><CircleBtn icon={I.ChevronLeft} back tone="glass" size={42} /><CircleBtn icon={I.Download} tone="glass" size={42} /></div>
        <div className="absolute right-4 top-[130px] space-y-3">{[I.Type, I.Smile, I.Pencil, I.Music2, I.Crop].map((Ic, i) => <CircleBtn key={i} icon={Ic} tone="glass" size={44} />)}</div>
        <div className="absolute left-8 top-[300px] -rotate-3 rounded-[10px] bg-white px-3 py-1.5 text-[22px] font-extrabold text-black">Faculty Week 🔥</div>
        <div className="absolute inset-x-4 bottom-[36px] flex items-center gap-2.5">
          <Tap to="create-posted" className="flex h-[52px] flex-1 items-center justify-center gap-2 rounded-full bg-white/25 text-[15px] font-semibold text-white"><Avatar n={1} size={26} ring="moment" /> Your Moment</Tap>
          <Tap to="create-share" className="flex h-[52px] flex-1 items-center justify-center gap-2 rounded-full bg-white text-[15px] font-bold text-black">Post <I.ChevronRight size={18} /></Tap>
          <Tap to="pulse-compose" className="flex h-[52px] w-[52px] items-center justify-center rounded-full bg-indigo text-white"><I.Ghost size={22} /></Tap>
        </div>
      </Page>
    ),
  },
  {
    id: "create-share", flow: "create", title: "Post details", desc: "Caption, audience, anonymous toggle and extras on one calm page. Anonymous toggle is clearly separated from named posting.", notes: ["Audience row → Audience sheet.", "Anonymous switch → explains identity handling.", "Share → uploads with progress on Home."],
    render: () => (
      <Page>
        <NavBar left={<Back label="" />} title="New post" right={<Btn size="sm" full={false} to="create-uploading">Share</Btn>} />
        <div className="flex gap-3 px-4 pt-3"><div className="flex-1 text-[18px] leading-snug">Faculty Week day 1 and the energy is unmatched <span className="text-acc">#FacultyWeek</span><span className="ml-px inline-block h-6 w-[2px] translate-y-[5px] bg-acc" /></div><Photo n={6} className="h-[96px] w-[76px] shrink-0 rounded-[16px]" /></div>
        <div className="mx-4 mt-5 overflow-hidden rounded-[22px] bg-card">
          <Row icon={I.Globe} color="#007aff" title="Audience" right="Everyone" chev to="create-audience" />
          <Row icon={I.Ghost} color="#5856d6" title="Post anonymously" right={<Toggle on={false} />} />
          <Row icon={I.MapPin} color="#ff3b30" title="Add location" right="GSU Main Campus" chev />
          <Row icon={I.AtSign} color="#ff9500" title="Tag people" chev />
          <Row icon={I.MessageCircleOff} color="#8e8e93" title="Turn off comments" right={<Toggle on={false} />} />
        </div>
        <div className="mx-5 mt-3 text-[13px] text-l2">Tip: anonymous posts can’t be edited and don’t show on your profile.</div>
      </Page>
    ),
  },
  {
    id: "create-audience", flow: "create", title: "Audience", state: "Sheet", desc: "Who can see this: everyone, connections, department, close friends or a class group.", render: () => (
      <Page overlay={<Sheet title="Who can see this?" h={500} close><div className="mx-4 overflow-hidden rounded-[22px] bg-card">{[[I.Globe, "Everyone on GSU Connect", "Default", true], [I.Users, "Connections", "People connected with you", false], [I.GraduationCap, "My department", "Computer Science", false], [I.Star, "Close friends", "12 people", false], [I.BookOpen, "A class group", "CSC 301, MTH 201…", false]].map(([Ic, t, s, on]) => <Row key={t as string} icon={Ic as typeof I.Home} title={t as string} sub={s as string} right={on ? <I.Check size={22} className="text-acc" strokeWidth={3} /> : undefined} to="create-share" />)}</div></Sheet>}>
        <Page><div /></Page>
      </Page>
    ),
  },
  {
    id: "create-text", flow: "create", title: "Create · Text post", dark: true, desc: "Big type on colour backgrounds, perfect for quick thoughts and anonymous posts. Swipe backgrounds.", notes: ["Tap palette dot to change background.", "Aa cycles three type styles."], render: () => (
      <Page full dark lightStatus keyboard overlay={<Keyboard suggestions={["I", "The", "Today"]} />}>
        <div className="absolute inset-0 bg-gradient-to-br from-[#00875a] to-[#0a3d6b]" />
        <div className="absolute inset-x-4 top-[62px] flex justify-between"><CircleBtn icon={I.X} to="create-camera" tone="glass" size={42} /><div className="flex gap-2"><CircleBtn icon={I.Type} tone="glass" size={42} /><Btn size="md" v="white" full={false}>Next</Btn></div></div>
        <div className="absolute inset-x-8 top-[230px] text-center text-[34px] font-bold leading-tight tracking-[-0.03em] text-white">If you can read this, you’re still not done with your assignment.</div>
        <div className="absolute inset-x-0 bottom-[300px] flex justify-center gap-3">{["#00875a", "#5856d6", "#ff3b30", "#ff9500", "#007aff", "#111"].map((c, i) => <div key={c} className={cn("h-7 w-7 rounded-full border-2", i === 0 ? "border-white" : "border-white/40")} style={{ background: c }} />)}</div>
      </Page>
    ),
  },
  {
    id: "create-poll", flow: "create", title: "Create · Poll", desc: "Question plus 2–4 options, duration and a ‘This or That’ shortcut. Live preview of how it will look in the feed.", notes: ["Add option (+) up to 4.", "Duration: 1h / 6h / 24h / 3d."], render: () => (
      <Page>
        <NavBar left={<Text back className="text-[17px]">Cancel</Text>} title="New poll" right={<Btn size="sm" full={false} to="create-uploading">Post</Btn>} />
        <div className="px-4 pt-3">
          <Field label="Question" value="Which hostel has the best wifi?" focus />
          <div className="mt-4 space-y-2.5">{["Hostel A", "Hostel B", "None. Wifi is a myth"].map((t) => <div key={t} className="flex items-center gap-3 rounded-[16px] bg-fill px-4 py-3.5 text-[16px]"><I.GripVertical size={18} className="text-l3" /><span className="flex-1">{t}</span><I.CircleMinus size={20} className="text-red" /></div>)}<div className="flex items-center gap-2 px-1 py-2 text-[16px] font-semibold text-acc"><I.CirclePlus size={22} /> Add option</div></div>
          <div className="mt-3"><div className="mb-1.5 px-1 text-[13px] font-semibold text-l2">Poll length</div><Seg items={["1h", "6h", "24h", "3d"]} active={2} /></div>
          <div className="mt-4 flex items-center justify-between rounded-[16px] bg-fill px-4 py-3 text-[16px]"><span className="flex items-center gap-2"><I.Ghost size={20} className="text-indigo" /> Post anonymously</span><Toggle on /></div>
        </div>
      </Page>
    ),
  },
  {
    id: "create-voice", flow: "create", title: "Create · Voice", dark: true, state: "Recording", desc: "Hold to record a voice moment or anonymous post. Live waveform and a slide-to-cancel hint.", notes: ["Release to preview. Slide left to cancel.", "Voice mask toggle for anonymous posts."], render: () => (
      <Page dark>
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-[#111] to-[#0b1f3a]" />
        <NavBar left={<CircleBtn icon={I.X} to="create-camera" size={36} />} title="Voice" />
        <div className="mt-24 text-center"><div className="text-[56px] font-light tabular-nums tracking-tight">0:27</div><div className="mt-1 text-[14px] text-l2">Recording…</div></div>
        <div className="mt-10 flex h-[90px] items-center justify-center gap-[4px] px-6">{Array.from({ length: 40 }).map((_, i) => <div key={i} className="w-[4px] rounded-full bg-acc" style={{ height: 8 + Math.abs(Math.sin(i * 0.8) * Math.cos(i * 0.3)) * 70 }} />)}</div>
        <div className="mt-10 flex justify-center"><div className="flex items-center gap-3 rounded-full bg-fill px-4 py-2.5 text-[14px]"><I.Wand size={16} className="text-indigo" /> Mask my voice <Toggle on color="#7d7aff" /></div></div>
        <div className="absolute inset-x-0 bottom-[60px] flex flex-col items-center"><div className="mb-4 text-[13px] text-l2">← Slide to cancel</div><div className="flex h-[88px] w-[88px] items-center justify-center rounded-full bg-red/25"><div className="flex h-[68px] w-[68px] items-center justify-center rounded-full bg-red text-white"><I.Mic size={32} /></div></div></div>
      </Page>
    ),
  },
  {
    id: "create-gallery", flow: "create", title: "Gallery picker", desc: "Recents grid with multi-select (up to 10), album switcher and limited-access banner.", notes: ["Tap to select (numbered). Next → Edit.", "Albums → switch folder."], render: () => (
      <Page>
        <NavBar left={<Text back className="text-[17px]">Cancel</Text>} title={<span className="flex items-center gap-1">Recents <I.ChevronDown size={16} /></span>} right={<Text to="create-captured">Next</Text>} />
        <div className="grid grid-cols-3 gap-[2px]">{Array.from({ length: 18 }).map((_, i) => <div key={i} className="relative"><Photo n={i + 3} className="aspect-square" />{[1, 4, 6].includes(i) && <div className="absolute inset-0 bg-white/30 ring-2 ring-inset ring-acc"><div className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-acc text-[12px] font-bold text-white">{[1, 4, 6].indexOf(i) + 1}</div></div>}</div>)}</div>
      </Page>
    ),
  },
  { id: "create-uploading", flow: "create", title: "Posting… (progress)", state: "Loading", desc: "Optimistic post: the item appears immediately with a thin progress bar. Cellular-friendly compression runs in the background.", notes: ["Fail → ‘Will send when you’re back’ with Retry."], render: () => (
      <Page tab="home">
        <div className="flex h-full flex-col"><HomeHeader />
          <div className="mx-4 mt-3 flex items-center gap-3 rounded-[20px] bg-fill p-3"><Photo n={6} className="h-[48px] w-[48px] rounded-[12px]" /><div className="flex-1"><div className="text-[14px] font-semibold">Posting…</div><div className="mt-1.5 h-[5px] rounded-full bg-fill2"><div className="h-full w-[62%] rounded-full bg-acc" /></div></div><I.X size={18} className="text-l2" /></div>
          <Rings />
        </div>
      </Page>
    ),
  },
  { id: "create-posted", flow: "create", title: "Posted · success", state: "Success", desc: "Toast with haptic success, new item on top of the feed, streak counter ticks up.", notes: ["View → opens the new post."], render: () => (
      <Page tab="home">
        <div className="flex h-full flex-col"><HomeHeader /><Rings /><PostCard who={1} time="now" text="Faculty Week day 1 and the energy is unmatched #FacultyWeek" photo={6} likes="0" comments="0" /></div>
        <div className="absolute inset-x-4 top-[58px] z-40 flex items-center gap-3 rounded-full bg-label px-4 py-3 text-bg shadow-xl"><I.CircleCheck size={22} className="text-green" /><span className="flex-1 text-[15px] font-semibold">Posted to your connections</span><Tap to="post-detail" className="text-[15px] font-semibold text-acc">View</Tap></div>
      </Page>
    ),
  },
  { id: "create-discard", flow: "create", title: "Discard draft?", state: "Action sheet", desc: "Leaving a non-empty composer offers Save as Draft so nothing is lost.", render: () => <Page overlay={<ActionSheet actions={[{ t: "Discard post", danger: true, to: "home-foryou" }, { t: "Save as draft", to: "home-foryou" }]} cancel="Keep editing" />}><Page><NavBar title="New post" /></Page></Page> },

  /* ===================== MOMENTS & CLIPS ===================== */
  {
    id: "moments-viewer", flow: "moments", title: "Moments viewer", dark: true, desc: "Full-screen 24-hour stories. Segmented progress, tap right to skip, left to go back, hold to pause, swipe down to close.", notes: ["Tap right/left halves → next/prev.", "Swipe up → viewer list (own) or reply.", "Reply field → keyboard. Heart → quick react.", "⋯ → Mute / Report."],
    render: () => (
      <Page dark full lightStatus>
        <Photo n={4} className="absolute inset-0" />
        <div className="absolute inset-x-0 top-0 h-[170px] bg-gradient-to-b from-black/60 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-[220px] bg-gradient-to-t from-black/70 to-transparent" />
        <div className="absolute inset-x-3 top-[58px] flex gap-1">{[0, 1, 2, 3].map((i) => <div key={i} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/35"><div className={cn("h-full bg-white", i < 1 ? "w-full" : i === 1 ? "w-[55%]" : "w-0")} /></div>)}</div>
        <div className="absolute inset-x-4 top-[72px] flex items-center gap-3 text-white"><Tap to="profile-other"><Avatar n={2} size={38} /></Tap><div className="flex-1"><div className="flex items-center gap-1 text-[15px] font-semibold">Hauwa Yusuf <Verified /></div><div className="text-[12px] text-white/75">Nursing · 3h</div></div><Tap to="moment-menu"><I.Ellipsis size={24} /></Tap><Tap to="home-foryou"><I.X size={26} /></Tap></div>
        <div className="absolute inset-x-8 bottom-[210px] text-center text-[26px] font-bold leading-tight text-white drop-shadow-lg">Clinical week survival kit 🩺☕</div>
        <Tap to="moment-reply" className="absolute inset-x-4 bottom-[36px] flex items-center gap-3"><div className="flex h-[50px] flex-1 items-center rounded-full border border-white/50 px-5 text-[16px] text-white/80">Send message…</div><I.Heart size={30} className="text-white" /><I.Send size={28} className="text-white" /></Tap>
      </Page>
    ),
  },
  { id: "moment-reply", flow: "moments", title: "Moment · reply & react", dark: true, state: "Keyboard", desc: "Quick emoji row above the keyboard sends a reaction instantly; text replies go to chat.", render: () => (
      <Page dark full lightStatus keyboard overlay={<Keyboard suggestions={["Love this", "😂", "Where?"]} />}>
        <Photo n={4} className="absolute inset-0 opacity-70" />
        <div className="absolute inset-x-0 bottom-[330px] flex justify-around px-6 text-[34px]">{["😂", "🔥", "😭", "👏", "❤️", "😮"].map((e) => <span key={e}>{e}</span>)}</div>
        <div className="absolute inset-x-4 bottom-[300px] flex h-[48px] items-center rounded-full border border-white/50 bg-black/30 px-5 text-[16px] text-white">Love this look!</div>
      </Page>
    ),
  },
  { id: "moment-menu", flow: "moments", title: "Moment menu", dark: true, state: "Action sheet", desc: "Mute someone’s moments, report, or copy link without leaving the viewer.", render: () => <Page dark full lightStatus overlay={<ActionSheet actions={[{ t: "Mute Hauwa’s moments", icon: I.BellOff }, { t: "Save to my phone", icon: I.Download }, { t: "Report…", icon: I.Flag, danger: true, to: "report-reasons" }]} />}><Photo n={4} className="absolute inset-0" /></Page> },
  {
    id: "moments-mine", flow: "moments", title: "My Moment · viewers", dark: true, desc: "Swipe up on your own moment to see who watched and who reacted. Screenshot-neutral, no shaming.", render: () => (
      <Page dark full lightStatus overlay={
        <Sheet title="Viewed by 142" h={470} close>
          <div className="px-5">{PEOPLE.slice(0, 4).map((p, i) => <div key={p.handle} className="flex items-center gap-3 py-2.5"><Avatar n={p.n} size={44} /><div className="flex-1 text-[16px] font-semibold">{p.name}</div><span className="text-[20px]">{["🔥", "", "😂", "❤️"][i]}</span></div>)}</div>
        </Sheet>}>
        <Photo n={6} className="absolute inset-0" />
      </Page>
    ),
  },
  {
    id: "notice-story", flow: "moments", title: "Official notice story (gold ring)", dark: true, desc: "Verified offices post notices as Stories with a gold ring. Tap to read; reactions allowed; read counts reach the office.", notes: ["‘Read full notice’ → Notice detail.", "Gold seal = verified office, approved by admin."],
    render: () => (
      <Page dark full lightStatus>
        <div className="absolute inset-0 bg-gradient-to-b from-[#3a2a00] via-[#1a1200] to-black" />
        <div className="absolute inset-x-3 top-[58px] flex gap-1">{[0, 1, 2].map((i) => <div key={i} className="h-[3px] flex-1 rounded-full bg-white/35"><div className={cn("h-full rounded-full bg-gold", i === 0 ? "w-[60%]" : "w-0")} /></div>)}</div>
        <div className="absolute inset-x-4 top-[72px] flex items-center gap-3 text-white"><Avatar n={3} size={38} ring="gold" office /><div className="flex-1"><div className="flex items-center gap-1 text-[15px] font-semibold">Registry <Verified gold /></div><div className="text-[12px] text-white/70">Official · 2m</div></div><I.X size={26} /></div>
        <div className="absolute inset-x-6 top-[200px]"><Badge tone="gold">Exam notice</Badge><div className="mt-4 text-[40px] font-extrabold leading-[1.05] tracking-[-0.03em] text-white">First semester exams begin <span className="text-gold">12 January</span></div><div className="mt-4 text-[18px] leading-snug text-white/80">The full timetable is now on your department board and in Campus → Timetable.</div></div>
        <Foot><Btn v="white" to="notice-detail">Read full notice</Btn><div className="flex items-center justify-center gap-2 text-[13px] text-white/60"><I.Eye size={14} /> 3,412 students saw this</div></Foot>
      </Page>
    ),
  },
  {
    id: "clips-viewer", flow: "moments", title: "Clips viewer", dark: true, desc: "Full-bleed vertical campus video. Swipe up for next, double-tap to like, right rail for actions, caption with sound at the bottom.", notes: ["Swipe up/down → next/previous clip.", "Right rail: like, comment, share, save.", "Comment → Clips comments sheet. Avatar → Profile."],
    render: () => (
      <Page dark full lightStatus tab="explore">
        <Photo n={3} className="absolute inset-0" />
        <div className="absolute inset-x-0 bottom-0 h-[360px] bg-gradient-to-t from-black/80 to-transparent" />
        <div className="absolute inset-x-0 top-[62px] flex justify-center gap-6 text-[16px] font-semibold text-white"><span className="text-white/60">Connected</span><span className="border-b-2 border-white pb-1">Campus Clips</span></div>
        <div className="absolute bottom-[116px] right-3 flex flex-col items-center gap-5 text-white">
          <div className="relative"><Avatar n={5} size={46} /><div className="absolute -bottom-2 left-1/2 flex h-5 w-5 -translate-x-1/2 items-center justify-center rounded-full bg-acc"><I.Plus size={12} strokeWidth={4} /></div></div>
          {[[I.Heart, "24.1k", "#ff2d55"], [I.MessageCircle, "812", ""], [I.Bookmark, "1.2k", ""], [I.Send, "Share", ""]].map(([Ic, t, c]) => { const C = Ic as typeof I.Home; return <Tap key={t as string} to={t === "812" ? "clips-comments" : t === "Share" ? "share-sheet" : undefined} className="flex flex-col items-center text-[12px] font-semibold"><C size={32} fill={c ? (c as string) : "none"} style={c ? { color: c as string } : undefined} /><span>{t as string}</span></Tap>; })}
        </div>
        <div className="absolute inset-x-4 bottom-[116px] max-w-[270px] text-white"><div className="text-[16px] font-bold">@chidi.o <Verified size={14} /></div><div className="mt-1 text-[15px] leading-snug">POV: you finally find a seat in the library during exams 😭📚</div><div className="mt-2 flex items-center gap-2 text-[13px]"><I.Music2 size={14} /> Original sound · chidi.o</div></div>
      </Page>
    ),
  },
  { id: "clips-comments", flow: "moments", title: "Clips · comments", dark: true, state: "Sheet", desc: "Half-sheet keeps the video playing above. Pinned creator reply and most-liked first.", render: () => (
      <Page dark full lightStatus overlay={<Sheet title="812 comments" h={470}><div className="space-y-4 px-5">{[[0, "amina.b", "This is too accurate 😭😭"], [3, "sanigarba", "Third floor is a myth"], [4, "zee.aliyu", "I cried in the corridor"]].map(([n, u, t]) => <div key={u as string} className="flex gap-3"><Avatar n={n as number} size={34} /><div className="flex-1"><div className="text-[12px] text-l2">{u as string}</div><div className="text-[15px]">{t as string}</div></div><I.Heart size={18} className="text-l2" /></div>)}</div></Sheet>}>
        <Photo n={3} className="absolute inset-0" />
      </Page>
    ),
  },

  /* ===================== EXPLORE & SEARCH ===================== */
  {
    id: "explore-home", flow: "explore", title: "Explore", desc: "Discovery hub: search, shortcuts (Anonymous, Clips, Events, Marketplace, Ride share), Clash scoreboard, trending and people to connect with.", notes: ["Search bar → Search (keyboard).", "Shortcut tiles → their hubs.", "Clash card → Clash hub.", "Photo grid → Post detail / Clips."],
    render: () => (
      <Page tab="explore">
        <LargeTitle>Explore</LargeTitle>
        <Tap to="search-recent" className="mx-4 flex h-[44px] items-center gap-2 rounded-full bg-fill px-4 text-[17px] text-l2"><I.Search size={19} /> Search people, gist, courses</Tap>
        <div className="mt-3 grid grid-cols-5 gap-y-3 px-3">{[[I.Ghost, "Anonymous", "#5856d6", "pulse-feed"], [I.Clapperboard, "Clips", "#ff2d55", "clips-intro"], [I.Ticket, "Events", "#ff9500", "events-home"], [I.ShoppingBag, "Market", "#34c759", "market-home"], [I.Car, "Ride share", "#007aff", "rides-home"], [I.LibraryBig, "Study Library", "#ff9500", "library-home"], [I.Tag, "Deals", "#af52de", "deals-list"], [I.Star, "Spotlight", "#f5a300", "spotlight"], [I.Radio, "Live", "#ff3b30", "live-list"], [I.ScanLine, "Scan", "#19a7b8", "qr-scan"]].map(([Ic, t, c, to]) => { const C = Ic as typeof I.Home; return <Tap key={t as string} to={to as string} className="flex flex-col items-center gap-1.5"><div className="flex h-[58px] w-[58px] items-center justify-center rounded-[20px] text-white" style={{ background: c as string }}><C size={28} /></div><div className="text-[12px] font-semibold">{t as string}</div></Tap>; })}</div>
        <Tap to="clash-hub" className="mx-4 mt-4 overflow-hidden rounded-[24px] bg-gradient-to-br from-[#1b1464] to-[#5856d6] p-4 text-white">
          <div className="flex items-center justify-between"><div className="flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-wider text-white/75"><I.Swords size={14} /> Campus Clash · Week 3</div><span className="text-[12px]">2d left</span></div>
          <div className="mt-3 flex items-center justify-between text-[18px] font-bold"><span>Science</span><span className="text-[13px] font-semibold text-white/70">vs</span><span>Arts</span></div>
          <div className="mt-2 flex h-[10px] overflow-hidden rounded-full"><div className="w-[58%] bg-acc" /><div className="flex-1 bg-pink" /></div>
          <div className="mt-1.5 flex justify-between text-[13px] font-semibold"><span>58%</span><span>42%</span></div>
        </Tap>
        <div className="mt-3 grid grid-cols-3 gap-[2px] px-0">{[9, 5, 0, 7, 11, 4].map((n, i) => <Photo key={i} n={n} className={cn("aspect-[3/4]", i === 0 && "rounded-tl-[0px]")}>{i === 1 && <I.Play size={20} className="absolute right-2 top-2 text-white" fill="currentColor" />}</Photo>)}</div>
      </Page>
    ),
  },
  { id: "search-focus", flow: "explore", title: "Search · focused", state: "Keyboard", desc: "Recent searches, suggested topics and live autocomplete. Clear-all in one tap.", notes: ["Type → live results (People / Posts / Courses).", "Tap recent → results. X removes one."], render: () => (
      <Page keyboard overlay={<Keyboard suggestions={["jollof", "exam timetable", "CSC 301"]} />}>
        <div className="flex items-center gap-3 px-4 pt-1"><div className="flex h-[44px] flex-1 items-center gap-2 rounded-full bg-fill px-4 text-[17px]"><I.Search size={19} className="text-l2" /><span>exam</span><span className="h-5 w-[2px] bg-acc" /><I.CircleX size={18} className="ml-auto text-l3" fill="currentColor" stroke="var(--bg)" /></div><Text back>Cancel</Text></div>
        <div className="mt-3 px-5 text-[13px] font-semibold uppercase text-l2">Suggestions</div>
        {["exam timetable", "exam hall seating", "exam past questions CSC", "exam anxiety tips"].map((t) => <Tap key={t} to="search-results" className="flex items-center gap-3 px-5 py-3 text-[17px]"><I.Search size={18} className="text-l2" /><span><b>exam</b>{t.slice(4)}</span><I.ArrowUpLeft size={18} className="ml-auto text-l3" /></Tap>)}
      </Page>
    ),
  },
  { id: "search-recent", flow: "explore", title: "Search · recents & trending", desc: "Before typing: recent searches with removal and a trending list.", render: () => (
      <Page>
        <div className="flex items-center gap-3 px-4 pt-1"><div className="flex h-[44px] flex-1 items-center gap-2 rounded-full bg-fill px-4 text-[17px] text-l3"><I.Search size={19} className="text-l2" />Search</div><Text back>Cancel</Text></div>
        <div className="mt-4 flex items-center justify-between px-5"><div className="text-[20px] font-bold">Recent</div><Tap className="text-[15px] text-acc">Clear all</Tap></div>
        {["Dr. Abdullahi", "MTH 201 past questions", "Hostel B", "xyzzy"].map((t) => <Tap key={t} to={t === "xyzzy" ? "search-empty" : "search-results"} className="flex items-center gap-3 px-5 py-3 text-[17px]"><I.Clock size={18} className="text-l2" />{t}<I.X size={16} className="ml-auto text-l3" /></Tap>)}
        <div className="mt-3 px-5 text-[20px] font-bold">Trending on campus</div>
        <div className="mt-2 flex flex-wrap gap-2 px-5">{["#FacultyWeek", "#ExamSeason", "Convocation", "Jollof Thursday", "Ride share", "#GSU2025"].map((t) => <Chip key={t} to="search-results">{t}</Chip>)}</div>
      </Page>
    ),
  },
  { id: "search-results", flow: "explore", title: "Search results", desc: "Tabbed results: Top, People, Posts, Courses, Places. People rows show department and a connect button.", render: () => (
      <Page>
        <div className="flex items-center gap-3 px-4 pt-1"><div className="flex h-[44px] flex-1 items-center gap-2 rounded-full bg-fill px-4 text-[17px]"><I.Search size={19} className="text-l2" />exam</div><Text back>Cancel</Text></div>
        <div className="no-scrollbar mt-3 flex gap-2 overflow-hidden px-4">{["Top", "People", "Posts", "Courses", "Places"].map((t, i) => <Chip key={t} on={i === 0}>{t}</Chip>)}</div>
        <div className="px-5 pt-3 text-[13px] font-semibold uppercase text-l2">Notices</div>
        <div className="mx-4 mt-2 flex items-center gap-3 rounded-[20px] bg-gold/10 p-3"><Avatar n={3} size={42} ring="gold" office /><div className="flex-1"><div className="flex items-center gap-1 text-[15px] font-semibold">Registry <Verified gold size={14} /></div><div className="text-[13px] text-l2">First semester exam timetable</div></div></div>
        <div className="px-5 pt-4 text-[13px] font-semibold uppercase text-l2">People</div>
        {PEOPLE.slice(5, 7).map((p) => <div key={p.handle} className="flex items-center gap-3 px-5 py-2.5"><Avatar n={p.n} size={44} /><div className="flex-1"><div className="text-[16px] font-semibold">{p.name}</div><div className="text-[13px] text-l2">Exam rep · {p.dept}</div></div><Btn size="sm" full={false}>Connect</Btn></div>)}
        <div className="px-5 pt-3 text-[13px] font-semibold uppercase text-l2">Posts</div>
        <PulseCard to="search-results" text="Exam timetable is OUT and I’m not okay 😭" dept="Computer Science" time="1h" />
      </Page>
    ),
  },
  { id: "search-empty", flow: "explore", title: "Search · no results", state: "Empty", desc: "Helpful empty state with spelling tips and a way to ask the campus.", render: () => (
      <Page>
        <div className="flex items-center gap-3 px-4 pt-1"><div className="flex h-[44px] flex-1 items-center gap-2 rounded-full bg-fill px-4 text-[17px]"><I.Search size={19} className="text-l2" />xyzzy</div><Text back>Cancel</Text></div>
        <Empty icon={I.SearchX} title="Nothing for “xyzzy”" sub="Check the spelling or try a course code, name or hashtag." cta="Ask anonymously" to="pulse-compose" />
      </Page>
    ),
  },
  { id: "explore-people", flow: "explore", title: "People to connect with", desc: "Suggestions grouped by department, class reps and creators. Card carousel with mutuals.", render: () => (
      <Page tab="explore">
        <NavBar left={<Back label="" />} title="People" right={<Tap to="explore-invite"><I.UserPlus size={23} className="text-acc" /></Tap>} />
        <div className="px-4"><Seg items={["For you", "My dept", "Creators"]} /></div>
        <div className="mt-4 grid grid-cols-2 gap-3 px-4">{PEOPLE.slice(0, 4).map((p, i) => <div key={p.handle} className="flex flex-col items-center rounded-[24px] bg-fill px-3 py-5 text-center"><Avatar n={p.n} size={72} ring={i === 0 ? "moment" : undefined} /><div className="mt-2 flex items-center gap-1 text-[15px] font-semibold">{p.name.split(" ")[0]} {i === 0 && <Verified />}</div><div className="text-[12px] text-l2">{p.dept}</div><div className="mt-1 text-[12px] text-l2">{3 + i} mutuals</div><div className="mt-3 w-full"><Btn size="sm">Connect</Btn></div></div>)}</div>
      </Page>
    ),
  },
];

export const _u = [Chip, Field, Seg, Rings];
