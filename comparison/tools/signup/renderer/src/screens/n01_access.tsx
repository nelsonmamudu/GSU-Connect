import type { ScreenDef } from "../types";
import { cn } from "../utils/cn";
import { Avatar, Badge, Btn, Chip, Face, Field, Hero, I, NavBar, Back, Page, Progress, Row, Seg, StepBar, Tap, Text, Toggle, Verified } from "../kit";
import { Qr } from "../cards";
import { Foot, Head } from "./common";
import { Day, Lbl, Note, R, Rows, S, alertScreen, formScreen, listScreen, resultScreen, sheet } from "./h2";
import { PEOPLE } from "../data";

/* v3 · getting in: every sign-up path, every way it can fail, and how people get back in */

const Cells = ({ v = "", err, n = 6 }: { v?: string; err?: boolean; n?: number }) => (
  <div className="flex justify-center gap-2 px-6">
    {Array.from({ length: n }).map((_, i) => (
      <div key={i} className={cn("flex h-[58px] w-[46px] items-center justify-center rounded-[14px] text-[26px] font-bold", err ? "bg-red/10 text-red ring-2 ring-red" : v[i] ? "bg-fill" : "bg-fill ring-1 ring-sep")}>{v[i] ?? ""}</div>
    ))}
  </div>
);

const Steps = ({ i, n = 4 }: { i: number; n?: number }) => <div className="mt-1"><StepBar n={n} i={i} /></div>;

export const screens: ScreenDef[] = [
  /* ---------------- A1 email code ---------------- */
  S("su-code-wrong", "auth", "Email code · wrong code", "The six boxes shake and turn red. Two tries are left before a 60-second pause. Nothing is cleared except the boxes.", ["Boxes → shake + red ring, keyboard stays open.", "‘Send a new code’ → Email code with a fresh 60-second countdown.", "Wrong 5 times → Too many attempts (237)."], () => (
    <Page keyboard>
      <NavBar left={<Back label="" />} />
      <Head t="Check your email" s="We sent a 6-digit code to i••••m@gmail.com" />
      <div className="mt-8"><Cells v="48210" err /></div>
      <div className="mt-4 flex items-center justify-center gap-1.5 text-[14px] font-semibold text-red"><I.CircleAlert size={16} /> That code is wrong. 2 tries left.</div>
      <div className="mt-6 text-center text-[15px] text-l2">Didn’t get it? <Tap to="su-code-expired" className="inline font-semibold text-acc">Send a new code</Tap></div>
      <div className="absolute inset-x-0 bottom-0 bg-fill/60 px-3 pb-8 pt-2"><div className="grid grid-cols-3 gap-2">{"123456789⌫0↵".split("").map((c) => <div key={c} className="flex h-[48px] items-center justify-center rounded-[10px] bg-card text-[22px] shadow-sm">{c}</div>)}</div></div>
    </Page>
  ), { state: "Error", ref: "A1", after: "su-email-code" }),
  S("su-code-expired", "auth", "Email code · expired, send again", "Codes last 10 minutes. After that the boxes are greyed and the only action is Send a new code. A countdown stops people tapping it ten times.", ["Send a new code → ‘New code sent’ toast, boxes reset.", "Change email → Sign up 4 · Recovery email.", "Resend is disabled for 60 s after each tap."], () => (
    <Page>
      <NavBar left={<Back label="" />} />
      <Head t="That code has expired" s="Codes only work for 10 minutes. We can send a fresh one." />
      <div className="mt-8 opacity-40"><Cells v="48210" /></div>
      <Foot><Btn to="su-code-wrong" icon={I.Send}>Send a new code</Btn><Btn v="plain" to="su-email">Use a different email</Btn><div className="text-center text-[13px] text-l2">You can ask for a new code again in 0:42</div></Foot>
    </Page>
  ), { state: "Expired", ref: "A1", after: "su-code-wrong" }),

  /* ---------------- A2-A6 details ---------------- */
  sheet({ id: "su-photo-sheet", flow: "auth", title: "Sign-up · profile photo chooser", desc: "The photo circle on ‘Your details’ opens three choices. Initials are always available, so a photo is never required.", notes: ["Take photo → Camera permission (32) then Camera.", "Choose from library → Photo access (33) then the gallery.", "Use my initials → closes, circle shows IM on green.", "Remove photo appears only when one is set."], stitle: "Profile photo", h: 360, ref: "A2", after: "su-details", content: (
    <div className="space-y-2 px-4 pt-1">
      <Rows rows={[{ icon: I.Camera, title: "Take photo", to: "perm-camera", chev: true }, { icon: I.Image, color: "var(--blue)", title: "Choose from library", to: "perm-photos", chev: true }, { icon: I.CaseUpper, color: "var(--indigo)", title: "Use my initials", sub: "Green circle with IM", chev: true }]} className="mx-0" />
      <Rows rows={[{ icon: I.Trash2, color: "var(--red)", title: <span className="text-red">Remove photo</span> }]} className="mx-0" />
    </div>
  ) }),
  S("su-dept-list", "auth", "Sign-up · department list", "Searchable list grouped by faculty. If a department is missing, the last row lets the person type it and an admin adds it later.", ["Search → filters faculties and departments live.", "Tap a department → back to Your details with it filled.", "‘My department isn’t listed’ → type-your-own sheet; Admin · Departments gets a request."], () => (
    <Page>
      <NavBar left={<Text back>Cancel</Text>} title="Department" />
      <div className="mx-4 flex h-[38px] items-center gap-2 rounded-[12px] bg-fill px-3 text-[16px] text-l2"><I.Search size={17} /> Search 38 departments</div>
      {[["Faculty of Science", ["Computer Science", "Biochemistry", "Microbiology", "Mathematics"]], ["Faculty of Social Sciences", ["Economics", "Mass Communication", "Political Science"]], ["Faculty of Law", ["Law"]]].map(([f, ds]) => (
        <div key={f as string}><Lbl>{f as string}</Lbl><Rows rows={(ds as string[]).map((d) => ({ title: d, to: "su-details", right: d === "Computer Science" ? <I.Check size={20} className="text-acc" strokeWidth={3} /> : undefined }))} /></div>
      ))}
      <Rows className="mt-4" rows={[{ icon: I.CirclePlus, color: "var(--orange)", title: "My department isn’t listed", chev: true }]} />
    </Page>
  ), { ref: "A3", after: "su-details" }),
  sheet({ id: "su-level-list", flow: "auth", title: "Sign-up · level list", desc: "Every level a GSU person can be, including postgraduate, graduate and staff, so nobody has to lie to continue.", notes: ["Tap a level → closes with it selected.", "Graduate → also asks for graduation year and continues on the Graduate sign-up (su-graduate).", "Staff → switches the whole form to the lecturer or office path."], stitle: "Your level", h: 600, ref: "A4", after: "su-details", content: (
    <Rows className="mx-4" rows={["100 level", "200 level", "300 level", "400 level", "500 level", "600 level (Medicine, Pharmacy)", "Postgraduate", "Graduate · finished at GSU", "Staff"].map((t, i) => ({ title: t, to: t.startsWith("Graduate") ? "su-graduate" : undefined, right: i === 1 ? <I.Check size={20} className="text-acc" strokeWidth={3} /> : undefined }))} />
  ) }),
  R(formScreen({ id: "su-handle-taken", flow: "auth", title: "Sign-up · handle problems", state: "Error", desc: "Handles are 3 to 20 characters: letters, numbers, dot and underscore. If one is taken we offer three free alternatives so people don’t guess.", notes: ["Suggestions → fill the field.", "Bad characters are rejected as you type, with the rule shown in red.", "Handle can be changed once every 30 days from Edit profile."], navTitle: "Your details", head: "Pick your @handle", sub: "This is how people find you.", fields: [{ label: "Handle", value: "ibro_m", icon: I.AtSign, error: "@ibro_m is taken" }, { label: "Or try this", value: "ibro.m_csc", icon: I.Sparkles, hint: "Letters, numbers, dot and underscore only" }], extra: <div className="mt-3 flex gap-2 px-5"><Chip on>ibro.m_csc</Chip><Chip>ibrahim.musa</Chip><Chip>ibro_gsu</Chip></div>, cta: "Continue", to: "su-email" }), "A5", "su-details"),
  R(formScreen({ id: "su-id-format", flow: "auth", title: "Sign-up · matric number looks wrong", state: "Error", desc: "The pattern is checked as the person types. The error shows the exact shape expected, with an example, so they can find it on their ID card.", notes: ["Help link → ‘Where do I find it?’ sheet with a photo of an ID card.", "I don’t have one → Applicant sign-up (su-applicant)."], navTitle: "Your matric number", head: "What’s your matric number?", sub: "It’s printed on your student ID card.", fields: [{ label: "Matric number", value: "GSU/21/CSC/104", icon: I.IdCard, error: "Check the format: GSU/21/CSC/1042 (school / year / dept / number)" }], extra: <div className="mt-4 space-y-1 px-5"><Tap to="su-applicant" className="text-[15px] font-semibold text-acc">I don’t have a matric number</Tap><div className="text-[14px] text-l2">Where do I find it?</div></div>, cta: "Continue" }), "A6", "su-id"),
  R(formScreen({ id: "su-id-exists", flow: "auth", title: "Sign-up · this ID already has an account", state: "Error", desc: "If someone already registered this matric number the app never reveals who. It offers sign-in, reset, or ‘this isn’t me’, which opens a support case for identity theft.", notes: ["Sign in → Sign in with the ID prefilled.", "Reset password → Forgot password.", "This isn’t me → Support form, tagged ‘ID in use’, answered within 24 h."], navTitle: "Your matric number", head: "You may already have an account", sub: "GSU/21/CSC/1042 is already registered.", fields: [{ label: "Matric number", value: "GSU/21/CSC/1042", icon: I.IdCard }], extra: <div className="mx-5 mt-5 space-y-2"><Btn to="signin" v="tint">Sign in instead</Btn><Btn to="forgot" v="gray">Reset my password</Btn><Btn v="plain" to="settings-help">This isn’t me</Btn></div> }), "A6", "su-id-format"),
  resultScreen({ id: "su-under16", flow: "auth", title: "Sign-up · under 16", state: "Blocked", desc: "GSU Connect is for people 16 and over. The screen is kind and final: no argue, no retry with a new date on the same device for 24 hours.", notes: ["Okay → Welcome.", "Learn why → Guidelines page (legal-guidelines).", "Birth date entered is never stored."], icon: I.CalendarX2, tone: "orange", head: "You’re a little early", sub: "GSU Connect is for people aged 16 and over. Come back when you’re 16, we’ll be here.", body: <div className="mt-6"><Note icon={I.ShieldCheck}>We don’t keep the date you entered. Nothing about this attempt is saved on your account.</Note></div>, primary: { t: "Okay", to: "onb-1" }, secondary: { t: "Why 16?", to: "legal-guidelines" } }),
  R(formScreen({ id: "su-invite-bad", flow: "auth", title: "Sign-up · invite code problems", state: "Error", desc: "One field, four honest messages. The reason is specific so people know whether to ask for a new code or just skip. Codes are always optional.", notes: ["Skip for now → Pending review without a code.", "Message changes with the cause: wrong · expired · all used · stopped by the person who made it."], navTitle: "Invite code", head: "Got an invite code?", sub: "It helps the reviewer approve you faster. Totally optional.", fields: [{ label: "Code", value: "CSC200-8H3KQ2PA", icon: I.Ticket, error: "This code has been used up. Ask your friend for a new one." }], extra: <div className="mx-5 mt-4 space-y-2 text-[13px] text-l2">{["Wrong: “We couldn’t find that code. Check it and try again.”", "Expired: “This code ended on 12 Dec. Ask for a new one.”", "Stopped: “The person who made this code stopped it.”"].map((t) => <div key={t} className="flex gap-2 rounded-[12px] bg-fill p-3"><I.CircleAlert size={15} className="mt-0.5 shrink-0" />{t}</div>)}</div>, cta: "Apply code", secondary: { t: "Skip for now", to: "su-pending" } }), "A8", "su-invite"),

  /* ---------------- A9 proof, A15 vouch ---------------- */
  S("su-proof-camera", "auth", "Proof · take the photo", "Full-screen viewfinder with a card-shaped guide. Tips are short: flat, bright, all four corners.", ["Shutter → Review photo.", "Flash / flip camera at the top.", "Choose from library → gallery."], () => (
    <Page dark full lightStatus>
      <div className="absolute inset-0 bg-[#111]" style={{ background: "radial-gradient(90% 60% at 50% 40%, #2a2f2c, #0b0d0c)" }} />
      <div className="absolute inset-x-0 top-[60px] flex items-center justify-between px-5"><Tap back className="flex h-[38px] w-[38px] items-center justify-center rounded-full bg-white/15 text-white"><I.X size={20} /></Tap><div className="flex gap-3 text-white"><I.ZapOff size={22} /><I.SwitchCamera size={22} /></div></div>
      <div className="absolute inset-x-8 top-[250px] h-[230px] rounded-[22px] border-[3px] border-dashed border-white/80"><div className="absolute -top-9 inset-x-0 text-center text-[15px] font-semibold text-white">Fit your student ID inside the frame</div></div>
      <div className="absolute inset-x-0 top-[510px] flex justify-center gap-2 px-6 text-[12.5px] text-white/80">{["Lay it flat", "Good light", "All 4 corners"].map((t) => <span key={t} className="flex items-center gap-1 rounded-full bg-white/12 px-3 py-1.5"><I.Check size={13} />{t}</span>)}</div>
      <div className="absolute inset-x-0 bottom-[44px] flex items-center justify-around px-10"><Tap to="su-proof" className="flex h-[48px] w-[48px] items-center justify-center rounded-[12px] bg-white/15 text-white"><I.Image size={22} /></Tap><Tap to="su-proof-review" className="h-[78px] w-[78px] rounded-full border-[5px] border-white p-[5px]"><div className="h-full w-full rounded-full bg-white" /></Tap><div className="w-[48px]" /></div>
    </Page>
  ), { ref: "A9", after: "su-proof" }),
  S("su-proof-review", "auth", "Proof · review, replace or remove", "After the shot the person sees exactly what the reviewer will see. Only reviewers with the Approvals role can open it, and it is deleted 30 days after a decision.", ["Use this photo → Proof screen with a green tick.", "Retake → Camera.", "Remove → confirm, then back to Proof with nothing attached."], () => (
    <Page>
      <NavBar left={<Back label="" />} title="Check your photo" />
      <div className="mx-5 mt-3 flex h-[230px] items-center justify-center overflow-hidden rounded-[22px] bg-[#1e2a24] shadow-xl"><div className="h-[170px] w-[270px] rounded-[14px] bg-white p-3 text-[#111]"><div className="flex gap-3"><div className="h-[72px] w-[58px] rounded-[8px] bg-[#cfd8d3]" /><div className="space-y-1.5 text-[10px] font-bold"><div>GOMBE STATE UNIVERSITY</div><div className="font-medium">IBRAHIM MUSA</div><div className="font-mono font-medium">GSU/21/CSC/1042</div></div></div><div className="mt-3 space-y-1">{[90, 70, 80].map((w) => <div key={w} className="h-1.5 rounded bg-[#e5e9e7]" style={{ width: `${w}%` }} />)}</div></div></div>
      <div className="mx-5 mt-4"><Note icon={I.EyeOff} tone="acc">Only the GSU Connect approvals team can see this. It is deleted 30 days after they decide.</Note></div>
      <Foot><Btn to="su-proof">Use this photo</Btn><div className="flex gap-2"><Btn v="gray" to="su-proof-camera" icon={I.RotateCcw}>Retake</Btn><Btn v="danger" icon={I.Trash2} to="su-proof">Remove</Btn></div></Foot>
    </Page>
  ), { ref: "A9", after: "su-proof-camera" }),
  S("su-vouch-pick", "auth", "Vouch · pick a classmate", "‘A classmate vouches for me’ opens a person picker: only verified students from your department are shown. One vouch is enough at sign-up.", ["Search → matric number, name or @handle.", "Ask → sends the request (202) and opens Waiting.", "Share a link instead → system share sheet with a one-time link."], () => (
    <Page>
      <NavBar left={<Back label="" />} title="Who can vouch for you?" />
      <div className="mx-4 flex h-[38px] items-center gap-2 rounded-[12px] bg-fill px-3 text-[16px] text-l2"><I.Search size={17} /> Search verified classmates</div>
      <Lbl>Computer Science · verified</Lbl>
      <Rows rows={PEOPLE.slice(2, 7).map((p) => ({ avatar: <Avatar n={p.n} size={44} />, title: p.name, sub: `@${p.handle} · ${p.lvl}`, right: <Btn size="sm" full={false} to="su-vouch-wait">Ask</Btn> }))} />
      <Foot><Btn v="gray" icon={I.Link}>Share a vouch link instead</Btn></Foot>
    </Page>
  ), { ref: "A15", after: "su-proof-review" }),
  resultScreen({ id: "su-vouch-wait", flow: "auth", title: "Vouch · waiting for the answer", state: "Waiting", desc: "After asking, the person sees who they asked and can cancel or ask someone else. The reviewer is not blocked: the application moves on in parallel.", notes: ["Ask someone else → Vouch · pick a classmate.", "Cancel request → back to Proof.", "Answer arrives as a push and a row in Notifications."], icon: I.UserCheck, tone: "blue", head: "Asked Hauwa to vouch", sub: "She’ll get a notification now. You can carry on, we’ll keep your application moving.", body: <div className="mt-6"><Rows rows={[{ avatar: <Avatar n={2} size={44} />, title: "Hauwa Yusuf", sub: "Asked just now · no answer yet", right: <Badge tone="gold">Waiting</Badge> }]} /></div>, primary: { t: "Continue", to: "su-invite" }, secondary: { t: "Ask someone else", to: "su-vouch-pick" } }),
  resultScreen({ id: "su-vouch-declined", flow: "auth", title: "Vouch · they said no", state: "Declined", desc: "Kind wording that doesn’t name a reason. The person is told what to do next and that a decline doesn’t count against them.", notes: ["Ask someone else → picker.", "Upload ID instead → Proof.", "Skip → Invite code; review will be slower."], icon: I.UserX, tone: "orange", head: "Hauwa couldn’t vouch", sub: "That’s okay, a no isn’t held against you. Ask another classmate, or upload your ID card instead.", primary: { t: "Ask someone else", to: "su-vouch-pick" }, secondary: { t: "Upload my ID instead", to: "su-proof-camera" } }),

  /* ---------------- A10-A14 other roles ---------------- */
  R(formScreen({ id: "su-lecturer", flow: "auth", title: "Lecturer sign-up", desc: "Staff ID, department and the courses taught. Lecturers are approved by an admin, never automatically, and get lecturer tools only after approval.", notes: ["Add course → course picker.", "Continue → Staff email confirmation (su-staff-email).", "Wrong role? → Who are you? (14)."], navTitle: "Lecturer", before: <Steps i={1} />, head: "Tell us about your teaching", fields: [{ label: "Staff ID", value: "GSU/ST/0457", icon: I.IdCard }, { label: "Department", value: "Computer Science", icon: I.Building2 }, { label: "Courses you teach", value: "CSC 301 · CSC 205", icon: I.BookOpen, hint: "Students in these courses will see you as their lecturer" }], cta: "Continue", to: "su-staff-email" }), "A10", "su-role"),
  R(formScreen({ id: "su-staff", flow: "auth", title: "Staff or office sign-up", desc: "Registry, Bursary, ICT, Security, Library and faculty offices. Needs a work email so official notices can never be faked.", notes: ["Office → picker (Registry, Bursary, ICT, Security, Faculty office…).", "Work email must end in the school domain; a link is sent to confirm it.", "Approved by an admin with the Offices role."], navTitle: "Staff or office", before: <Steps i={1} />, head: "Which office are you with?", fields: [{ label: "Office", value: "Bursary", icon: I.Landmark }, { label: "Staff ID", value: "GSU/ST/0912", icon: I.IdCard }, { label: "Work email", value: "bursary@gsu.edu.ng", icon: I.Mail }], cta: "Send confirmation link", to: "su-staff-email" }), "A11", "su-lecturer"),
  R(formScreen({ id: "su-applicant", flow: "auth", title: "Applicant sign-up", desc: "For people without a matric number yet. They can look around, follow the admission news and message the admissions office. The full community unlocks once admitted.", notes: ["Continue → Recovery email → Email code → Pending review.", "When admitted, add matric number from Account to upgrade."], navTitle: "Applicant", before: <Steps i={1} />, head: "Welcome, future Gombe student", sub: "No matric number needed. You’ll get a limited account until you’re admitted.", fields: [{ label: "Full name", value: "Fatima Danjuma", icon: I.User }, { label: "JAMB / application number", value: "2025 4421 7788 AB", icon: I.FileText, hint: "Optional, helps us confirm you" }], extra: <div className="mt-4"><Note icon={I.Lock} tone="indigo">Applicants can read public posts and messages from the admissions office. No chatting with students, no anonymous feed.</Note></div>, cta: "Continue", to: "su-email" }), "A12", "su-staff"),
  R(formScreen({ id: "su-graduate", flow: "auth", title: "Graduate sign-up", desc: "Alumni keep their GSU circle. The account is flagged Graduate: they can post, connect and chat, but class tools and anonymous posting are off.", notes: ["Graduation year → wheel picker.", "Proof of graduation is optional but speeds review.", "Continue → Recovery email."], navTitle: "Graduate", before: <Steps i={1} />, head: "You made it. Stay connected.", fields: [{ label: "Matric number", value: "GSU/17/ECO/0388", icon: I.IdCard }, { label: "Year graduated", value: "2021", icon: I.GraduationCap }, { label: "What did you study?", value: "Economics", icon: I.BookOpen }], extra: <div className="mt-4"><Badge tone="indigo" className="mx-5">Graduate badge on your profile</Badge></div>, cta: "Continue", to: "su-email" }), "A13", "su-applicant"),
  resultScreen({ id: "su-staff-email", flow: "auth", title: "Staff email · link sent", state: "Waiting", desc: "A staff or office account must confirm its work email by tapping a link. The screen checks every few seconds, so confirming on another device updates this one.", notes: ["Open Mail → system mail app.", "Resend → disabled 60 s.", "Link confirmed → ‘Email confirmed’ then Pending review.", "Link older than 24 h → Link expired (next screen)."], icon: I.MailCheck, tone: "blue", head: "Check your work email", sub: "We sent a confirmation link to bursary@gsu.edu.ng. Tap it to continue.", primary: { t: "Open Mail", to: "su-staff-email-expired" }, secondary: { t: "Use a different email", to: "su-staff" } }),
  resultScreen({ id: "su-staff-email-expired", flow: "auth", title: "Staff email · link expired", state: "Expired", desc: "Links last 24 hours. The screen says so plainly and offers one clear action.", notes: ["Send a new link → ‘Link sent’ toast then Link sent screen.", "Contact support → Help (223)."], icon: I.MailX, tone: "orange", head: "That link has expired", sub: "For your security, links only work for 24 hours. We’ll send you a fresh one.", primary: { t: "Send a new link", to: "su-staff-email" }, secondary: { t: "Contact support", to: "settings-help" } }),

  /* ---------------- A16 legal ---------------- */
  S("legal-contents", "auth", "Legal · contents", "One door for Terms, Privacy and Community Guidelines. Every ‘Terms’ link in sign-up and Settings opens this or the right section directly.", ["Terms of use → Terms (225).", "Privacy policy → Privacy page.", "Community guidelines → Guidelines page.", "Last updated date is always shown."], () => (
    <Page>
      <NavBar left={<Back label="" />} title="Legal" />
      <Rows className="mt-4" rows={[{ icon: I.FileText, title: "Terms of use", sub: "Updated 1 Dec 2026 · 8 min read", to: "terms-page", chev: true }, { icon: I.ShieldCheck, color: "var(--blue)", title: "Privacy policy", sub: "What we keep and why · 6 min", to: "legal-privacy", chev: true }, { icon: I.HeartHandshake, color: "var(--pink)", title: "Community guidelines", sub: "How we treat each other · 4 min", to: "legal-guidelines", chev: true }, { icon: I.Scale, color: "var(--indigo)", title: "Open-source licences", to: "legal-guidelines", chev: true }]} />
      <div className="px-8 pt-5 text-center text-[13px] text-l2">GSU Connect is independent from Gombe State University and made by Kiluro.</div>
    </Page>
  ), { ref: "A16", after: "terms-page" }),
  S("legal-privacy", "auth", "Legal · privacy policy", "Plain-English privacy page: what is collected, who sees it, how long it is kept, how to delete. Written for students, not lawyers.", ["Contents → Legal contents.", "Download my data → Download my data (220).", "Delete my account → Delete account (227)."], () => (
    <Page>
      <NavBar left={<Back label="Legal" />} title="Privacy" />
      <div className="px-6 pt-2"><div className="text-[30px] font-bold tracking-[-0.03em]">Your data, in plain words</div><div className="mt-1 text-[13px] text-l2">Updated 1 Dec 2026</div></div>
      {[["What we keep", "Your name, matric number, department, posts, chats and the devices you use. Your ID photo is deleted 30 days after your account is approved."], ["Who can see it", "Other students see only what your profile and privacy settings allow. Staff see only what their role needs, and every look is logged."], ["Anonymous posts", "We store who wrote an anonymous post so we can keep people safe. Nobody can browse it. Two people must approve a recorded check, only for safety or a legal order."], ["Your choices", "Download your data, switch things off, or delete your account. Deleted accounts are removed after 30 days."]].map(([h, b]) => <div key={h} className="px-6 pt-5"><div className="text-[18px] font-semibold tracking-[-0.02em]">{h}</div><div className="mt-1 text-[15px] leading-snug text-l2">{b}</div></div>)}
      <Foot><Btn v="gray" to="settings-download-data">Download my data</Btn></Foot>
    </Page>
  ), { ref: "A16", after: "legal-contents" }),
  S("legal-guidelines", "auth", "Legal · community guidelines", "Eight short rules with an example each. This page is what ‘Read guidelines’ and ‘Why was this removed?’ open.", ["Report something → Report reasons (46).", "Appeal a decision → Appeal (appeal-write).", "Contents → Legal contents."], () => (
    <Page>
      <NavBar left={<Back label="Legal" />} title="Community guidelines" />
      <div className="px-4 pt-3 space-y-2.5">
        {[[I.HeartHandshake, "Be kind", "Disagree without insulting people."], [I.ShieldAlert, "No threats or bullying", "Not even as a joke. We act fast on this."], [I.VenetianMask, "Anonymous is not a free pass", "The same rules apply. Names of private people are held for review."], [I.Ban, "No hate, no sexual content", "Zero tolerance, with a strike on first offence."], [I.Fingerprint, "Be yourself", "No fake accounts or pretending to be staff."], [I.GraduationCap, "Respect exams", "No selling answers or leaking papers."]].map(([Ic, t, d]) => { const C = Ic as typeof I.Heart; return <div key={t as string} className="flex gap-3 rounded-[20px] bg-card p-3.5"><div className="flex h-[36px] w-[36px] shrink-0 items-center justify-center rounded-[11px] bg-accsoft text-acc"><C size={19} /></div><div><div className="text-[16px] font-semibold">{t as string}</div><div className="text-[14px] text-l2">{d as string}</div></div></div>; })}
      </div>
      <Foot><Btn v="gray" to="report-reasons">Report something</Btn></Foot>
    </Page>
  ), { ref: "A16", after: "legal-privacy" }),

  /* ---------------- A17-A25 ---------------- */
  resultScreen({ id: "su-failed", flow: "auth", title: "Sign-up · couldn’t send", state: "Error", desc: "Network lost at the last step. Everything typed is kept on the phone and sending is retried automatically when the signal returns.", notes: ["Try again → resubmits.", "Save and finish later → closes the app with a ‘Resume sign-up’ card on the Welcome screen.", "Resume card is also shown after the app is killed mid-way."], icon: I.CloudOff, tone: "orange", head: "We couldn’t send your sign-up", sub: "Your answers are saved on this phone. Check your connection and try again.", primary: { t: "Try again", to: "su-pending" }, secondary: { t: "Finish later", to: "auth-welcome" } }),
  S("su-rejected", "auth", "Account not approved", "The reason is written by the reviewer in plain words. The person can fix and resend once, or appeal to a second reviewer.", ["Correct and send again → Edit details (su-edit-waiting).", "Appeal → Appeal (appeal-write).", "Contact support → Help."], () => (
    <Page>
      <div className="mt-12"><Hero icon={I.CircleX} tone="red" title="We couldn’t approve this yet" sub="Your matric number didn’t match the ID photo you sent." /></div>
      <div className="mx-5 mt-4 rounded-[20px] bg-card p-4"><div className="flex items-center gap-2 text-[12px] font-bold uppercase tracking-wider text-l2"><I.MessageSquareQuote size={14} /> Reviewer’s note</div><div className="mt-1.5 text-[15.5px] leading-snug">“The number on the card ends in 1024, but you typed 1042. Please check and send a clearer photo.”</div><div className="mt-2 text-[12px] text-l2">Reviewed by GSU Connect approvals · today 10:14</div></div>
      <Foot><Btn to="su-edit-waiting">Correct and send again</Btn><Btn v="gray" to="appeal-write">Appeal this decision</Btn><Btn v="plain" to="settings-help">Contact support</Btn></Foot>
    </Page>
  ), { ref: "A18", after: "su-pending" }),
  S("su-moreinfo", "auth", "More information asked", "When an admin taps ‘Request more info’ the waiting person gets this: the question, a text box, and an optional extra photo.", ["Send → Pending review (back in the queue, at the front).", "Add photo → camera or library.", "Push + email tell them it is waiting for them."], () => (
    <Page>
      <NavBar left={<Back label="" />} title="Reviewer has a question" />
      <div className="mx-5 mt-3 rounded-[20px] bg-accsoft p-4"><div className="flex items-center gap-2 text-[12px] font-bold uppercase tracking-wider text-acc"><I.MessageCircleQuestion size={14} /> From the approvals team</div><div className="mt-1.5 text-[16px] font-medium leading-snug">“Which hostel do you live in? We need to confirm your level before approving.”</div></div>
      <div className="mx-5 mt-4 min-h-[110px] rounded-[16px] bg-fill p-3.5 text-[16px]">Hostel B, Block 3. I’m in 200L Computer Science.<span className="ml-px inline-block h-5 w-[2px] translate-y-1 bg-acc" /></div>
      <div className="mx-5 mt-3 flex items-center gap-2 text-[15px] font-semibold text-acc"><I.Paperclip size={17} /> Add a photo (optional)</div>
      <Foot><Btn to="su-pending">Send answer</Btn></Foot>
    </Page>
  ), { ref: "A19", after: "su-rejected" }),
  S("su-edit-waiting", "auth", "While waiting · edit my details", "From Pending review the person can fix details, replace the proof, see the status timeline or contact support. Changing details puts them back at the end of the queue only for identity fields.", ["Edit details → fields editable except matric number (needs support).", "Replace proof → Proof camera.", "Status → timeline: Sent · In review · Decision.", "Contact support → Help."], () => (
    <Page>
      <NavBar left={<Back label="" />} title="My application" right={<Text back className="font-semibold">Save</Text>} />
      <div className="mx-4 mt-2 rounded-[22px] bg-card p-4"><div className="space-y-3.5">{[["Sent", "Today 9:02", true], ["In review", "Joy is looking at it", true], ["Decision", "Usually within 24 hours", false]].map(([t, s, on], i) => <div key={t as string} className="flex items-center gap-3"><div className={cn("flex h-[26px] w-[26px] items-center justify-center rounded-full", on ? "bg-acc text-white dark:text-black" : "ring-2 ring-inset ring-l3")}>{on && <I.Check size={15} strokeWidth={3.4} />}</div><div className="flex-1"><div className="text-[16px] font-semibold">{t as string}</div><div className="text-[13px] text-l2">{s as string}</div></div>{i === 1 && <Badge tone="gold">Now</Badge>}</div>)}</div></div>
      <div className="mt-4 space-y-3 px-5"><Field label="Full name" value="Ibrahim Musa" /><Field label="Level" value="200L" /><Field label="Department" value="Computer Science" /></div>
      <Rows className="mt-4" rows={[{ icon: I.IdCard, title: "Replace my proof", to: "su-proof-camera", chev: true }, { icon: I.LifeBuoy, color: "var(--blue)", title: "Contact support", to: "settings-help", chev: true }]} />
    </Page>
  ), { ref: "A20", after: "su-moreinfo" }),

  /* ---------------- A21-A25 password & terms ---------------- */
  S("pw-new", "auth", "Set a new password", "The page the email link opens. Strength meter, rule checklist and a match check update live. The button stays disabled until all rules pass.", ["Eye icon → shows both fields.", "Save password → Password changed (pw-done).", "Link too old → Reset link expired (pw-expired)."], () => (
    <Page keyboard>
      <NavBar left={<Back label="" />} />
      <Head t="Choose a new password" s="Make it one you haven’t used before." />
      <div className="mt-6 space-y-4 px-5">
        <Field label="New password" value="gombe2" secure focus icon={I.Lock} right={<I.Eye size={20} className="text-l2" />} />
        <div className="-mt-2"><Progress v={0.3} color="bg-red" /><div className="mt-1.5 text-[13px] font-semibold text-red">Too weak, add more characters</div></div>
        <div className="space-y-1.5 text-[14px]">{[["At least 8 characters", false], ["A number", true], ["A letter", true]].map(([t, ok]) => <div key={t as string} className={cn("flex items-center gap-2", ok ? "text-acc" : "text-l2")}>{ok ? <I.CircleCheck size={16} /> : <I.Circle size={16} />}{t as string}</div>)}</div>
        <Field label="Confirm password" value="gombe" secure icon={I.Lock} error="Passwords don’t match yet" />
      </div>
      <Foot className="!bottom-[330px]"><Btn to="pw-done">Save password</Btn></Foot>
      <div className="absolute inset-x-0 bottom-0 h-[300px] bg-fill/70" />
    </Page>
  ), { ref: "A21", after: "forgot-sent", state: "Weak + mismatch" }),
  resultScreen({ id: "pw-expired", flow: "auth", title: "Reset link expired", state: "Expired", desc: "Links last 30 minutes and work once. The screen explains both and sends a new one in one tap.", notes: ["Send me a new link → Reset link sent (13).", "Back to sign in → Sign in."], icon: I.TimerOff, tone: "orange", head: "This link has expired", sub: "Reset links work once and only for 30 minutes. Let’s send you a new one.", primary: { t: "Send me a new link", to: "forgot-sent" }, secondary: { t: "Back to sign in", to: "signin" } }),
  resultScreen({ id: "pw-done", flow: "auth", title: "Password changed", state: "Success", desc: "All other devices are signed out after a password change. The screen says so, so nobody is surprised.", notes: ["Sign in → Sign in with the ID prefilled."], icon: I.ShieldCheck, tone: "acc", head: "Password changed", sub: "You’ve been signed out of your other devices for safety. Sign in with your new password.", primary: { t: "Sign in", to: "signin" } }),
  resultScreen({ id: "acct-expired", flow: "auth", title: "Account expired or unavailable", state: "Blocked", desc: "For example a graduate or staff account that has ended. The screen says who to contact and offers a data download for 30 days.", notes: ["Download my data → Download my data.", "Contact support → Help.", "Sign out → Welcome."], icon: I.CalendarClock, tone: "orange", head: "This account has ended", sub: "Your staff access finished on 30 Sep 2026. Your data stays available to download for 30 more days.", primary: { t: "Download my data", to: "settings-download-data" }, secondary: { t: "Contact support", to: "settings-help" } }),
  S("terms-new", "auth", "New terms to accept", "Shown once when the Terms or Privacy change. A summary of what changed, with a link to the full text. People can’t use the app until they accept, but can download their data or sign out.", ["I accept → Home.", "Read the full terms → Legal contents.", "Not now → Sign out (data kept 30 days)."], () => (
    <Page>
      <div className="mt-14"><Hero icon={I.ScrollText} tone="blue" title="We updated our terms" sub="Here’s what’s different. It takes 30 seconds." /></div>
      <div className="mx-5 mt-4 space-y-2.5">{[[I.VenetianMask, "Anonymous posts: the truth, written down", "Nobody can browse authors. Two people can approve a recorded check for safety or a court order."], [I.Trash2, "Deleting your account", "Removed after 30 days. You can change your mind until then."]].map(([Ic, t, d]) => { const C = Ic as typeof I.Heart; return <div key={t as string} className="flex gap-3 rounded-[20px] bg-card p-3.5"><div className="flex h-[36px] w-[36px] shrink-0 items-center justify-center rounded-[11px] bg-accsoft text-acc"><C size={19} /></div><div><div className="text-[15.5px] font-semibold">{t as string}</div><div className="text-[13.5px] leading-snug text-l2">{d as string}</div></div></div>; })}</div>
      <Foot><Btn to="home-foryou">I accept</Btn><Btn v="plain" to="legal-contents">Read the full terms</Btn></Foot>
    </Page>
  ), { ref: "A24", after: "pw-done" }),
  S("recovery-later", "auth", "Recovery email · add later", "People who skipped the recovery email at sign-up can add it from Account. It must be confirmed by a code; until then it is marked Unconfirmed.", ["Send code → code boxes.", "Confirmed → green check and ‘Recovery email set’ toast.", "Code expired → Send again."], () => (
    <Page keyboard>
      <NavBar left={<Back label="Account" />} title="Recovery email" />
      <Head t="Add a recovery email" s="If you ever lose your password, this is how we know it’s you." />
      <div className="mt-5 space-y-4 px-5"><Field label="Email" value="ibrahim.musa@gmail.com" icon={I.Mail} focus /><div className="text-[13px] text-l2">We’ll send a 6-digit code to confirm it. We never use this email for marketing.</div></div>
      <Foot className="!bottom-[330px]"><Btn to="su-code-wrong">Send code</Btn></Foot>
      <div className="absolute inset-x-0 bottom-0 h-[300px] bg-fill/70" />
    </Page>
  ), { ref: "A25", after: "terms-new" }),

  /* ---------------- A26 guest, A29, A30, A31, A32 ---------------- */
  S("guest-home", "auth", "Just looking around · guest view", "What someone with no account can see: public posts, public notices, Clash scores and the explore page. Everything personal is locked and shows a polite gate instead.", ["Like / Comment / Chat / Create → Sign-in gate sheet (guest-gate).", "Create account banner → Get started.", "Guests never see anonymous posts or class content."], () => (
    <Page tab="home">
      <div className="mx-4 mt-2 flex items-center gap-3 rounded-[18px] bg-accsoft p-3"><I.Eye size={20} className="text-acc" /><div className="flex-1 text-[14px] font-semibold">You’re looking around. Join to like, chat and post.</div><Btn size="sm" full={false} to="auth-welcome">Join</Btn></div>
      <div className="mt-2 space-y-2 px-3">{[0, 3].map((i) => <Tap key={i} to="guest-gate" className="rounded-[24px] bg-card p-4 shadow-[0_0_0_1px_var(--sep)]"><div className="flex items-center gap-2.5"><Avatar n={i} size={40} /><div><div className="text-[15px] font-semibold">{PEOPLE[i].name}</div><div className="text-[12px] text-l2">{PEOPLE[i].dept} · 2h</div></div></div><div className="mt-2.5 text-[16px] leading-snug">{i ? "Economics Week quiz is on Saturday at the main auditorium, free entry!" : "Convocation rehearsal was chaotic but I’m so proud of this class. 🎓"}</div><div className="mt-3 flex gap-6 text-l2"><I.Heart size={21} /><I.MessageCircle size={21} /><I.Repeat2 size={21} /></div></Tap>)}</div>
    </Page>
  ), { ref: "A26", after: "auth-welcome" }),
  sheet({ id: "guest-gate", flow: "auth", title: "Just looking around · sign-in gate", desc: "Any action that needs an account opens this sheet. It names what they tried, so the reason is obvious.", notes: ["Create account → Get started.", "Sign in → Sign in.", "Not now → back to the guest feed."], stitle: "", h: 380, ref: "A26", after: "guest-home", tab: "home", content: (
    <div className="px-6 pt-2 text-center"><div className="mx-auto flex h-[60px] w-[60px] items-center justify-center rounded-[20px] bg-accsoft text-acc"><I.Heart size={28} /></div><div className="mt-3 text-[22px] font-bold tracking-[-0.02em]">Join to like this</div><div className="mt-1 text-[15px] text-l2">Create a free account with your matric number to like, comment, chat and post.</div><div className="mt-5 space-y-2.5"><Btn to="auth-welcome">Create account</Btn><Btn v="gray" to="signin">Sign in</Btn><Btn v="plain" back>Not now</Btn></div></div>
  ) }),
  S("human-check", "auth", "‘Are you a person?’ check", "Shown only when sign-in or sign-up looks automated (many tries from one device). A single tap-to-confirm puzzle; no letters to squint at. Switched off by default.", ["Slide to complete → continues the sign-in.", "Can’t do it → Contact support."], () => (
    <Page>
      <NavBar left={<Back label="" />} />
      <Head t="Quick check" s="Slide the piece into the gap to show you’re a person." />
      <div className="mx-5 mt-6 h-[200px] overflow-hidden rounded-[24px] bg-gradient-to-br from-[#17c98a] to-[#00613f]"><div className="relative h-full"><div className="absolute right-[88px] top-[78px] h-[56px] w-[56px] rounded-[14px] bg-black/35 ring-2 ring-white/40" /><div className="absolute left-[34px] top-[78px] h-[56px] w-[56px] rounded-[14px] bg-white shadow-xl" /></div></div>
      <div className="mx-5 mt-5 flex h-[56px] items-center rounded-full bg-fill p-1.5"><div className="flex h-full w-[84px] items-center justify-center rounded-full bg-acc text-white dark:text-black"><I.ChevronsRight size={24} /></div><div className="flex-1 text-center text-[14px] font-semibold text-l2">Slide to verify</div></div>
      <Foot><Btn v="plain" to="settings-help">I’m having trouble</Btn></Foot>
    </Page>
  ), { ref: "A29", after: "signin-error" }),
  S("add-to-home", "setup", "Add to home screen (web app)", "For people using the website on iPhone or Android. The guide adapts to the browser and shows the exact two taps. Dismissed once, never again unless asked from Settings.", ["Done → closes.", "Don’t show again → remembered on this phone.", "Appears after the 2nd visit, never on first open."], () => (
    <Page>
      <div className="mx-5 mt-14 flex items-center gap-3 rounded-[24px] bg-card p-4 shadow-[0_0_0_1px_var(--sep)]"><div className="flex h-[58px] w-[58px] items-center justify-center rounded-[16px] bg-gradient-to-br from-[#17c98a] to-[#00613f]"><svg width="34" height="34" viewBox="0 0 64 64" fill="none"><circle cx="25" cy="32" r="16" fill="#fff" /><circle cx="40" cy="32" r="16" stroke="#fff" strokeWidth="5" /></svg></div><div><div className="text-[18px] font-bold">GSU Connect</div><div className="text-[13px] text-l2">Opens like an app. Full screen, no browser bar.</div></div></div>
      <div className="mx-5 mt-5 space-y-2.5">{[[I.Share, "1", "Tap Share in Safari’s toolbar"], [I.SquarePlus, "2", "Scroll and choose ‘Add to Home Screen’"], [I.CircleCheck, "3", "Tap Add, then open GSU Connect from your home screen"]].map(([Ic, n, t]) => { const C = Ic as typeof I.Heart; return <div key={n as string} className="flex items-center gap-3 rounded-[18px] bg-fill p-3.5"><div className="flex h-[34px] w-[34px] items-center justify-center rounded-full bg-acc text-[15px] font-bold text-white dark:text-black">{n as string}</div><div className="flex-1 text-[15px] font-medium">{t as string}</div><C size={22} className="text-acc" /></div>; })}</div>
      <div className="mx-5 mt-4"><Seg items={["iPhone · Safari", "Android · Chrome"]} /></div>
      <Foot><Btn back>Done</Btn><Btn v="plain" back>Don’t show again</Btn></Foot>
    </Page>
  ), { ref: "A30", after: "perm-location" }),
  S("perm-push-off", "setup", "Notifications are off · turn them back on", "After ‘Don’t Allow’ the app can’t ask again, so it shows a small banner with the exact path. It never nags: once a week, and only on Home.", ["Open Settings → phone Settings › GSU Connect › Notifications.", "Maybe later → banner hidden for 7 days."], () => (
    <Page tab="home">
      <div className="mx-4 mt-2 rounded-[20px] bg-gold/15 p-4"><div className="flex items-center gap-2 text-[15px] font-bold text-[#8a5a00] dark:text-gold"><I.BellOff size={18} /> Notifications are off</div><div className="mt-1 text-[14px] leading-snug">You’ll miss messages, class changes and replies. Turn them on in your phone’s Settings.</div><div className="mt-2.5 flex gap-2"><Btn size="sm" full={false} act="Opening phone Settings…">Open Settings</Btn><Btn size="sm" v="gray" full={false} back>Maybe later</Btn></div></div>
      <div className="mx-4 mt-3 rounded-[16px] bg-fill p-3.5 text-[13px] text-l2">Settings › GSU Connect › Notifications › Allow Notifications</div>
    </Page>
  ), { ref: "A31", after: "add-to-home" }),
  S("perm-denied-set", "setup", "Microphone, photos and location refused", "One consistent ‘refused’ screen for every permission, same layout as Camera refused (238). Each says what stops working and gives a way to carry on without it.", ["Open Settings → phone Settings.", "Not now → feature stays off, nothing is lost.", "Microphone and Photos have their own Allow box first (iPhone and Android)."], () => (
    <Page>
      <NavBar left={<Back label="" />} />
      <div className="mx-5 mt-2 space-y-3">
        {[[I.Mic, "Microphone is off", "Voice notes, voice posts and Clips with sound can’t record.", "Type a message instead", "var(--red)"], [I.Image, "Photos are off", "You can’t pick from your library. You can still take a new photo.", "Use the camera", "var(--blue)"], [I.MapPin, "Location is off", "Check-in and Near you are limited. Enter your class code instead.", "Type a code", "var(--orange)"]].map(([Ic, t, d, a, c]) => { const C = Ic as typeof I.Heart; return <div key={t as string} className="rounded-[22px] bg-card p-4 shadow-[0_0_0_1px_var(--sep)]"><div className="flex items-center gap-3"><div className="flex h-[40px] w-[40px] items-center justify-center rounded-[12px] text-white" style={{ background: c as string }}><C size={21} /></div><div className="text-[17px] font-semibold">{t as string}</div></div><div className="mt-2 text-[14px] leading-snug text-l2">{d as string}</div><div className="mt-3 flex gap-2"><Btn size="sm" full={false} act="Opening phone Settings…">Open Settings</Btn><Btn size="sm" v="gray" full={false} back>{a as string}</Btn></div></div>; })}
      </div>
    </Page>
  ), { ref: "A32", after: "perm-push-off" }),
  S("login-lookup", "auth", "Share link · opened signed out", "A shared post, profile or notice opened from WhatsApp by someone who isn’t signed in. They see a preview and one clear next step, then land exactly where the link pointed after signing in.", ["Sign in to see more → Sign in, then returns to the shared item.", "Get the app → Welcome.", "Preview shows only public content."], () => (
    <Page>
      <div className="mt-12 flex items-center gap-2.5 px-5"><div className="flex h-[36px] w-[36px] items-center justify-center rounded-[11px] bg-gradient-to-br from-[#17c98a] to-[#00613f]"><svg width="22" height="22" viewBox="0 0 64 64" fill="none"><circle cx="25" cy="32" r="16" fill="#fff" /><circle cx="40" cy="32" r="16" stroke="#fff" strokeWidth="5" /></svg></div><div className="text-[18px] font-bold tracking-[-0.02em]">GSU Connect</div></div>
      <div className="mx-4 mt-4 overflow-hidden rounded-[24px] bg-card shadow-[0_0_0_1px_var(--sep)]"><div className="flex items-center gap-2.5 p-4"><Avatar n={0} size={42} /><div><div className="flex items-center gap-1 text-[15px] font-semibold">Amina Bello <Verified size={14} /></div><div className="text-[12px] text-l2">Mass Communication · 38m</div></div></div><div className="px-4 pb-3 text-[16px] leading-snug">Convocation rehearsal was chaotic but I’m so proud of this class. 🎓✨</div><div className="h-[180px] bg-fill"><div className="h-full w-full bg-gradient-to-br from-[#17c98a]/40 to-[#00613f]/60" /></div></div>
      <div className="mx-5 mt-4 rounded-[16px] bg-fill p-3.5 text-center text-[13.5px] text-l2"><I.Lock size={15} className="mr-1 inline" /> 84 comments and 1.2k reactions are for GSU Connect members</div>
      <Foot><Btn to="signin">Sign in to see more</Btn><Btn v="gray" to="auth-welcome">Create account</Btn></Foot>
    </Page>
  ), { ref: "B28", after: "guest-gate" }),
  alertScreen({ id: "signout-system", flow: "auth", title: "Signed out by the system", desc: "When a session ends on its own (password changed elsewhere, device removed, 90 days idle) the app says so in one line and goes to Sign in with the ID prefilled.", notes: ["Sign in → Sign in.", "Nothing typed is lost; drafts stay on the phone."], atitle: "Please sign in again", msg: "For your safety we signed you out of this device. Your drafts are still here.", actions: [{ t: "Sign in", bold: true, to: "signin" }], state: "System", ref: "O8", after: "signin-error" }),
];

void Day; void Face; void Toggle; void listScreen; void Row; void Qr;
