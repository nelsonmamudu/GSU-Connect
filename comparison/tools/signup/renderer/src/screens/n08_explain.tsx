import type { ScreenDef } from "../types";
import { cn } from "../utils/cn";
import { Btn, I, NavBar, Back, Page } from "../kit";
import { Foot, Head } from "./common";
import { Lbl, Note, S } from "./h2";

/* v3 · two explainers you asked for: how Clips work, and what Face ID is for */

const Step = ({ n, icon: Ic, t, d, c }: { n: string; icon: typeof I.Heart; t: string; d: string; c: string }) => (
  <div className="flex gap-3 rounded-[20px] bg-card p-3.5 shadow-[0_0_0_1px_var(--sep)]">
    <div className="flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-[14px] text-white" style={{ background: c }}><Ic size={22} /></div>
    <div className="min-w-0 flex-1"><div className="text-[16px] font-semibold tracking-[-0.01em]"><span className="mr-1.5 text-l2">{n}</span>{t}</div><div className="mt-0.5 text-[13.5px] leading-snug text-l2">{d}</div></div>
  </div>
);

export const screens: ScreenDef[] = [
  S("clips-how", "moments", "Clips · the full guide", "Answers ‘how do Clips work?’ in one scroll: what a Clip is, how it differs from a post and a Moment, how to make one in four steps, and what happens after you post. Opens from ‘What are Clips?’ and from the Clips ⓘ button.", ["Make my first Clip → Record a Clip (93).", "Watch Clips → Clips viewer (91).", "Comparison table is the same wording as Help."], () => (
    <Page>
      <NavBar left={<Back label="" />} title="How Clips work" />
      <div className="px-5 pt-1 text-[15px] leading-snug text-l2">Short vertical videos from students and offices, in a full-screen feed you swipe through.</div>
      <div className="mt-3 space-y-2.5 px-4">
        <Step n="1" icon={I.Video} c="#ff2d55" t="Record" d="Hold the button to film up to 60 seconds, in pieces if you like. Delete the last piece any time." />
        <Step n="2" icon={I.Music} c="#5856d6" t="Add sound and effects" d="Pick a song or keep the original sound. Change speed from 0.3× to 3×, add a timer and effects." />
        <Step n="3" icon={I.Scissors} c="#ff9500" t="Review and trim" d="Watch it back, trim the ends, balance music and voice, and choose the cover picture." />
        <Step n="4" icon={I.Send} c="#00875a" t="Post it" d="Add a caption and topics, choose who can watch, and allow or block comments and ‘use my sound’." />
      </div>
      <Lbl>Posts, Moments and Clips</Lbl>
      <div className="mx-4 overflow-hidden rounded-[20px] bg-card text-[13px] shadow-[0_0_0_1px_var(--sep)]">
        {[["", "Post", "Moment", "Clip"], ["Lasts", "Forever", "24 hours", "Forever"], ["Shows in", "Feed · profile", "Rings on Home", "Clips tab"], ["Length", "Any", "30 s", "15–60 s"]].map((r, i) => (
          <div key={i} className={cn("grid grid-cols-4 px-3 py-2", i && "border-t border-sep", i === 0 && "bg-fill font-bold")}>{r.map((c, j) => <div key={j} className={cn(j === 0 && "text-l2", j === 3 && i > 0 && "font-semibold text-acc")}>{c}</div>)}</div>
        ))}
      </div>
      <div className="mt-3"><Note icon={I.Sparkles} tone="acc">Anyone can like, comment, save and ‘Use this sound’. Offices post Clips too, marked Official.</Note></div>
      <Foot><Btn to="clips-create" icon={I.Video}>Make my first Clip</Btn><Btn v="plain" to="clips-viewer">Watch Clips</Btn></Foot>
    </Page>
  ), { ref: "Point 3 · Clips explained", after: "clips-intro" }),
  S("applock-why", "auth", "Face ID · what it is for", "Explains in plain words why Face ID exists when the app stays signed in: it is App Lock, not a login step. Shown from the Face ID offer and from Settings › App Lock.", ["Turn on Face ID → system Face ID prompt (9).", "Not now → Home. You can turn it on later in Settings.", "Only appears at sign-in when App Lock is on and the session has ended."], () => (
    <Page>
      <NavBar left={<Back label="" />} />
      <Head t="Why Face ID?" s="You only sign in once. After that the app stays open, so Face ID is not for logging in." />
      <div className="mt-5 space-y-2.5 px-4">
        <Step n="1" icon={I.LogIn} c="#007aff" t="You sign in once" d="With your matric number and password. The app then stays signed in on this phone." />
        <Step n="2" icon={I.ScanFace} c="#00875a" t="Face ID locks the app" d="It is App Lock. If someone borrows your phone, your chats and anonymous posts stay private." />
        <Step n="3" icon={I.Clock} c="#ff9500" t="You choose when" d="Right away, after 1 minute, or after 15. Notifications can hide message text while locked." />
      </div>
      <div className="mt-4"><Note icon={I.Info}>Face ID only appears on the sign-in screen if App Lock is on and your session has ended. Without it, you never see it.</Note></div>
      <Foot><Btn to="faceid" icon={I.ScanFace}>Turn on Face ID</Btn><Btn v="plain" to="home-foryou">Not now</Btn></Foot>
    </Page>
  ), { ref: "Point 4 · Face ID explained", after: "applock-offer" }),
];
