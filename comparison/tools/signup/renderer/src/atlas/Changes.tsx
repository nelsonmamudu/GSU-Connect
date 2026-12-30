import { I } from "../kit";

const answers: [string, string, string][] = [
  ["How Clips work", "Clips are short vertical videos (15, 30 or 60 s) in a full-screen feed you swipe up through, like Reels or TikTok but made by GSU students and offices. They are different from Moments (a photo or video that disappears after 24 h and sits in the ring row) and Posts (photo or text that stays in the feed). Find them in Explore → Clips, a profile’s Clips tab and department pages. Make one from + → Clip. A first-time explainer sheet and a ‘Which one should I use?’ sheet now exist.", "clips-intro"],
  ["Face ID, if the app stays signed in", "Signing in proves who you are once. Face ID (fingerprint on Android) is App Lock: it protects the phone you are signed in on. It locks the app after the time you choose (default 1 minute), guards sensitive actions (password change, account deletion) and is the quick unlock after a session ends. It is offered once after the first sign-in and lives in Settings → Privacy → App Lock.", "applock-offer"],
  ["Fill my feed, step 1", "Department and level are already known from sign-up, so the old ‘pick your department’ step is gone. Step 1 now confirms the answer read-only and asks for what is new: which courses you take, plus an optional hostel for Clash.", "setup-courses"],
  ["Anonymous posts in For You", "They appear in For You (never in Connections) as a completely different object: dark indigo card, mask label, no face, no name, ‘disappears in 7 days’. Users can choose Show / Fewer / None.", "home-foryou-anon"],
  ["Where do sponsors go?", "A full Partner portal: sign-up, deal builder, preview, payment, review status, results and in-store redemption by QR, with the admin review queue on the other end and the student side (sponsored card, ‘Why am I seeing this?’, deal page).", "sponsor-home"],
  ["Messages are never rate-limited", "Chats are instant with no daily cap. The ‘3 a day’ limit only applies to low-priority nudges (reactions, streaks, Clash). Busy groups can be bundled; per-chat Mentions-only and Mute exist; quiet hours choose who can break through.", "settings-notifs"],
];

const decisions: [string, string][] = [
  ["Anonymous author", "Truth in the Terms: nobody can browse authors; a recorded two-person reveal exists for threats and legal orders (screen: Admin · Anonymous author request)."],
  ["Follow vs Connect", "Wording is Connect everywhere (Connections / Connected / Connect back). The data model can stay follow-style."],
  ["Library", "Study Library: notes, past questions, slides and books uploaded by students and lecturers. No dependency on the school’s library system."],
  ["Rides", "Trips that leave GSU only, with a fare-split. No in-campus rides, no payments in-app at launch."],
  ["Phones", "Build Android first (most students), iPhone second, same design. See the Android adaptations flow."],
  ["Proof at sign-up", "Optional: ID card, admission letter or a classmate vouch. Skipping makes review slower."],
  ["First look", "Light with Dark as a choice; follows the phone by default."],
  ["Check-in code", "6 characters everywhere, QR optional for students in the room."],
  ["Under 18", "Private account, no anonymous posting, messages only from connections, no money features."],
  ["Delete account", "Removed after a 30-day change-my-mind window; the Terms say so."],
  ["Hidden at launch", "Market, Ride share, calls and anonymous comments sit behind feature flags until you switch them on."],
  ["Languages", "English first; Pidgin and Hausa as a light flavour later."],
];

export function Changes() {
  return (
    <div className="mt-12">
      <div className="flex items-center gap-2 text-[13px] font-bold uppercase tracking-wider text-emerald-800"><I.Sparkles size={16} /> New in v2.1 · your 17 corrections</div>
      <h2 className="mt-1 text-[30px] font-bold tracking-[-0.03em]">What changed and why</h2>
      <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {answers.map(([t, d, id]) => (
          <button key={t} onClick={() => document.getElementById(`s-${id}`)?.scrollIntoView({ behavior: "smooth", block: "center" })} className="rounded-[24px] border border-black/5 bg-white p-6 text-left shadow-sm transition hover:-translate-y-0.5">
            <div className="text-[17px] font-semibold tracking-[-0.02em]">{t}</div>
            <p className="mt-2 text-[14px] leading-snug text-neutral-600">{d}</p>
            <div className="mt-3 text-[12px] font-bold text-emerald-700">Jump to screen →</div>
          </button>
        ))}
      </div>
      <h3 className="mb-3 mt-10 text-[22px] font-bold tracking-[-0.02em]">Decisions we recommend (from your agent’s review)</h3>
      <div className="grid gap-3 md:grid-cols-2">
        {decisions.map(([t, d]) => (
          <div key={t} className="flex gap-3 rounded-[18px] bg-white p-4 shadow-sm ring-1 ring-black/5"><I.CircleCheck size={20} className="mt-0.5 shrink-0 text-emerald-700" /><div><div className="text-[15px] font-semibold">{t}</div><div className="text-[13.5px] leading-snug text-neutral-600">{d}</div></div></div>
        ))}
      </div>
      <p className="mt-4 max-w-3xl text-[13px] text-neutral-500">Anything in the review that would dilute the design (extra buttons, noisy prompts) was left out on purpose. Screens that are standalone states (offline, error, loading, update) are reachable from anywhere in the product and are listed under System States.</p>
    </div>
  );
}
