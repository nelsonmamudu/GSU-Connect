import { createElement } from "react";
import type { FlowDef, ScreenDef } from "../types";
import { ScreenCtx } from "../kit";
import { s1 } from "./s1";
import { s2 } from "./s2";
import { s3 } from "./s3";
import { s4 } from "./s4";
import { s5 } from "./s5";
import { s6 } from "./s6";
import { s7 } from "./s7";
import { overrides, s8 } from "./s8";
import { overrides9, s9new } from "./s9";
import { overrides10, s10 } from "./s10";

export const FLOWS: FlowDef[] = [
  { id: "onboard", num: "01", title: "Launch & Welcome", color: "#00875a", blurb: "Splash, three-swipe welcome and the single Get Started decision. Shows the feeling of the campus, not a feature list.", bench: "Apple onboarding restraint · BeReal ‘show don’t tell’ · Instagram first-run" },
  { id: "auth", num: "02", title: "Sign in & Sign up", color: "#007aff", blurb: "Matric/staff-ID sign-in, Face ID, recovery, and a six-step sign-up with verification, under-18 safer defaults, invite codes and the pending-review waiting room.", bench: "Sign in with Apple · WhatsApp verification · Monzo sign-up progress" },
  { id: "setup", num: "03", title: "Fill My Feed & Permissions", color: "#34c759", blurb: "Department, interests and five connections so the feed is alive on first open, plus value-first system permission prompts.", bench: "Instagram/Threads interest pick · TikTok interest seeding · iOS permission HIG" },
  { id: "home", num: "04", title: "Home", color: "#ff2d55", blurb: "For You, Connections and Campus tabs with Moments rings, gold notice rings, the Today card, reactions, polls, sponsored deals and every feed state.", bench: "Instagram Home · Threads · X For You/Connections · Snapchat Stories row" },
  { id: "post", num: "05", title: "Posts & Comments", color: "#ff9500", blurb: "Post detail, comments sheet, composer, threads and who-reacted lists.", bench: "Instagram comments sheet · Threads replies · TikTok comment drawer" },
  { id: "pulse", num: "06", title: "Anonymous", color: "#5856d6", blurb: "The anonymous campus feed with trust-building explainer, trending, voice-masked gist and sensitive-content safety.", bench: "Fizz · Yik Yak · X trending · Apple Privacy labels" },
  { id: "create", num: "07", title: "Create", color: "#af52de", blurb: "Camera-first create: photo, video, text, poll, voice, gallery, edit, audience, anonymous toggle, upload progress and drafts.", bench: "Snapchat camera-first · Instagram create flow · BeReal capture" },
  { id: "moments", num: "08", title: "Moments, Notices & Clips", color: "#ff3b30", blurb: "24-hour Moments, gold-ring official notice stories and a full-bleed vertical Clips viewer.", bench: "Instagram Stories · TikTok For You · Snapchat viewer gestures" },
  { id: "explore", num: "09", title: "Explore & Search", color: "#19a7b8", blurb: "Discovery hub, search states (recent, typing, results, empty) and people to connect with.", bench: "Instagram Explore · TikTok Discover · Apple Spotlight search" },
  { id: "fun", num: "10", title: "Clash, Daily Drop, Streaks & Wrapped", color: "#ff9f0a", blurb: "The hook layer: department battles, daily ritual, streaks with milestones, Spotlight, Wrapped and Live rooms.", bench: "Duolingo streaks · Wordle share cards · Spotify Wrapped · Clubhouse rooms" },
  { id: "chats", num: "11", title: "Chats", color: "#30b0c7", blurb: "Inbox, swipe actions, requests, threads with ticks, reactions, replies, voice notes, attachments, groups, course channels and calls.", bench: "iMessage · WhatsApp ticks & voice notes · Telegram speed · Discord roles" },
  { id: "campus", num: "12", title: "Campus Hub", color: "#007aff", blurb: "Today dashboard, timetable, notices, past questions, GPA, Study Library, focus, deals and campus map. Utility dressed as content.", bench: "Apple Wallet cards · Apple Health summary · Notion Calendar · Citymapper" },
  { id: "checkin", num: "13", title: "Class Check-in", color: "#ff2d55", blurb: "Rotating-code attendance for students and lecturers: success, wrong code, GPS flag, live roster, projector mode and reports.", bench: "Apple Pay haptic success · Zoom roster · Kahoot join code" },
  { id: "market", num: "14", title: "Marketplace, Ride Share & Events", color: "#34c759", blurb: "Listings, selling, ride share to destinations outside GSU (split the fare) with trip chat, events and QR tickets.", bench: "Facebook Marketplace · Uber · Eventbrite · Apple Wallet tickets" },
  { id: "profile", num: "15", title: "Profile & Identity", color: "#00875a", blurb: "Identity card, badges, themes, connect card, connections, private and lecturer profiles.", bench: "Instagram profile · Snapchat Bitmoji identity · Apple Fitness badges" },
  { id: "notifs", num: "16", title: "Notifications & Widgets", color: "#ff9500", blurb: "Activity feed, empty state, iOS lock-screen pushes and home-screen widgets.", bench: "iOS Notification Center · Instagram Activity · iOS widgets" },
  { id: "settings", num: "17", title: "Settings & Safety", color: "#8e8e93", blurb: "Native inset-grouped settings: account, privacy, notifications, appearance, data saver, safety centre, about and delete account.", bench: "iOS Settings · Apple Privacy · Instagram Safety" },
  { id: "states", num: "18", title: "System States", color: "#ff3b30", blurb: "Offline, error, maintenance, update, suspended, rate-limit, permission denied, 404, toasts and empty-state library.", bench: "Apple HIG · Stripe error states · Linear empty states" },
  { id: "admin", num: "19", title: "Admin & Management Console", color: "#5856d6", blurb: "Founder/admin tools (approvals, flags, moderation, audit) and management insights, designed for a phone.", bench: "Linear · Stripe Dashboard · Discord moderation" },
  { id: "partners", num: "21", title: "Sponsors & Partners", color: "#f5a300", blurb: "How a local business becomes a partner, builds a deal, pays, gets reviewed and redeems it, plus what students see: the sponsored card, ‘Why am I seeing this?’ and the deal page.", bench: "Instagram Ads Manager · Apple Maps Guides · Uber Eats Partner" },
  { id: "android", num: "22", title: "Android adaptations", color: "#3ddc84", blurb: "Where Android differs: fingerprint unlock, Material permission dialogs, the notification shade with inline reply and the Play Store update flow. Everything else follows the iPhone screens.", bench: "Material 3 · WhatsApp Android · Google Pay" },
  { id: "staff", num: "20", title: "Lecturer & Office Tools", color: "#f5a300", blurb: "Teaching dashboard, announcements with read counts, nudges and live class polls.", bench: "Google Classroom · Slack announcements · Mentimeter" },
];

const REMOVED = new Set<string>();
const ALLNEW: ScreenDef[] = [...overrides, ...s8, ...overrides9, ...s9new, ...overrides10, ...s10];
const OVERRIDE = new Map<string, ScreenDef>(ALLNEW.map((x) => [x.id, x]));
const base: ScreenDef[] = [...s1, ...s2, ...s3, ...s4, ...s5, ...s6, ...s7].filter((x) => !REMOVED.has(x.id)).map((x) => OVERRIDE.get(x.id) ?? x);
const baseIds = new Set(base.map((x) => x.id));
const fresh: ScreenDef[] = ALLNEW.filter((x) => !baseIds.has(x.id));
// new screens: placed after their `after` screen when given, otherwise at the end of their flow
const raw: ScreenDef[] = [...base];
for (const n of fresh) {
  const at = n.after ? raw.findIndex((x) => x.id === n.after) : -1;
  if (at >= 0) {
    let k = at + 1;
    while (k < raw.length && raw[k].after && fresh.includes(raw[k]) && raw[k].after !== n.after) k++;
    raw.splice(k, 0, n);
  } else raw.push(n);
}
const order = new Map(FLOWS.map((f, i) => [f.id, i]));
const byFlow = (list: ScreenDef[]) =>
  list
    .map((s, i) => ({ s, i }))
    .sort((a, b) => (order.get(a.s.flow)! - order.get(b.s.flow)!) || a.i - b.i)
    .map((x) => x.s);

/** The first 290 screens keep their numbers forever (the build team's lists refer to them). */
const legacy: ScreenDef[] = byFlow(raw);
export const LEGACY_COUNT = legacy.length;

/** v3: every new screen lives in src/screens/n*.tsx and is numbered 291+ in file order */
const mods = import.meta.glob("./n[0-9]*.tsx", { eager: true }) as Record<string, { screens: ScreenDef[] }>;
const added: ScreenDef[] = Object.keys(mods).sort().flatMap((k) => mods[k].screens);

const shown: ScreenDef[] = [...legacy];
for (const n of added) {
  let at = n.after ? shown.findIndex((x) => x.id === n.after) : -1;
  if (at >= 0) {
    while (at + 1 < shown.length && added.includes(shown[at + 1]) && shown[at + 1].after === n.after) at++;
    shown.splice(at + 1, 0, n);
  } else {
    let last = -1;
    shown.forEach((x, i) => { if (x.flow === n.flow) last = i; });
    shown.splice(last + 1, 0, n);
  }
}

const wrap = (s: ScreenDef): ScreenDef => ({ ...s, render: () => createElement(ScreenCtx.Provider, { value: s.id }, s.render()) });
export const SCREENS: ScreenDef[] = shown.map(wrap);

export const BY_ID = new Map(SCREENS.map((s) => [s.id, s]));
export const NO = new Map<string, number>([...legacy.map((s, i) => [s.id, i + 1] as [string, number]), ...added.map((s, i) => [s.id, LEGACY_COUNT + i + 1] as [string, number])]);
