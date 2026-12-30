import type { ReactNode } from "react";
import type { ScreenDef } from "../types";
import { cn } from "../utils/cn";
import { PEOPLE } from "../data";
import { Alert, Avatar, Back, Badge, Btn, Chip, Dots, Field, Hero, I, Keyboard, NavBar, Page, Photo, Progress, StepBar, Tap, Text, Verified } from "../kit";
import { Logo, PulseCard } from "../blocks";
import { Foot, Head } from "./common";

/* ---------- Onboarding helpers ---------- */
function Onb({ i, title, sub, visual }: { i: number; title: string; sub: string; visual: ReactNode }) {
  return (
    <Page>
      <div className="absolute right-5 top-[62px] z-10">
        <Text to="auth-welcome" className="text-[16px] text-l2">Skip</Text>
      </div>
      <div className="relative mt-6 h-[480px]">{visual}</div>
      <div className="absolute inset-x-0 bottom-0 px-6 pb-[34px]">
        <Dots n={3} i={i} />
        <div className="mt-5 text-center text-[32px] font-bold leading-[1.1] tracking-[-0.03em]">{title}</div>
        <div className="mt-2 text-center text-[16px] leading-snug text-l2">{sub}</div>
        <div className="mt-6">
          <Btn to={i < 2 ? `onb-${i + 2}` : "auth-welcome"}>{i < 2 ? "Continue" : "Get started"}</Btn>
        </div>
      </div>
    </Page>
  );
}

const tilt = (r: number, x: number, y: number) => ({ transform: `translate(${x}px, ${y}px) rotate(${r}deg)` });

const permission = (icon: ReactNode, title: string, msg: string, id: string, nextTo: string) => ({
  id,
  render: () => (
    <Page overlay={<Alert title={title} msg={msg} actions={[{ t: "Don’t Allow", to: nextTo }, { t: "Allow", bold: true, to: nextTo }]} />}>
      <div className="flex h-full flex-col items-center justify-center px-8 pb-20 text-center">{icon}</div>
    </Page>
  ),
});

export const s1: ScreenDef[] = [
  /* ===================== ONBOARDING ===================== */
  {
    id: "splash",
    flow: "onboard",
    title: "Splash",
    desc: "Cold-start screen. Brand mark rises with a soft spring while the offline shell loads (under 1 s).",
    notes: ["Auto-advances to Welcome on first launch, or straight to Home when a session exists.", "Haptic: none. Motion: logo scales 0.9→1 in 280 ms spring."],
    render: () => (
      <Page full dark lightStatus>
        <div className="bg-brand-glow absolute inset-0" />
        <div className="absolute inset-0 flex flex-col items-center justify-center text-white">
          <div className="flex h-[112px] w-[112px] items-center justify-center rounded-[30px] bg-white shadow-2xl">
            <Logo size={112} flat />
            <div className="absolute"><svg width="70" height="70" viewBox="0 0 64 64" fill="none"><circle cx="25" cy="32" r="16" fill="#00875a" /><circle cx="40" cy="32" r="16" stroke="#00875a" strokeWidth="5" /><circle cx="32.5" cy="32" r="4.5" fill="#fff" /></svg></div>
          </div>
          <div className="mt-6 text-[36px] font-bold tracking-[-0.04em]">GSU Connect</div>
          <div className="mt-1 text-[17px] text-white/80">Your campus. Your people.</div>
        </div>
        <div className="absolute inset-x-0 bottom-[44px] text-center text-[12px] text-white/60">Independent · Not affiliated with Gombe State University</div>
      </Page>
    ),
  },
  {
    id: "onb-1",
    flow: "onboard",
    title: "Welcome 1 · Your people",
    desc: "First of three swipeable intros. Shows the feeling, not a feature list: a living collage of campus life.",
    notes: ["Swipe left / tap Continue → Welcome 2.", "Skip → Get started.", "Collage cards float gently (reduced-motion: static)."],
    render: () => (
      <Onb
        i={0}
        title="Your people, all in one place."
        sub="Moments, chats and the gist from every department at Gombe State."
        visual={
          <>
            <Photo n={4} className="absolute left-6 top-6 h-[250px] w-[180px] rounded-[28px] shadow-xl" style={tilt(-6, 0, 0)} />
            <Photo n={2} className="absolute right-6 top-2 h-[210px] w-[160px] rounded-[28px] shadow-xl" style={tilt(5, 0, 30)} />
            <Photo n={1} className="absolute bottom-6 left-20 h-[190px] w-[200px] rounded-[28px] shadow-xl" style={tilt(-2, 0, 0)} />
            <div className="absolute right-8 top-[250px] flex items-center gap-2 rounded-full bg-card px-3.5 py-2 text-[14px] font-semibold shadow-xl"><I.Heart size={16} className="text-pink" fill="currentColor" /> Amina reacted</div>
            <div className="absolute left-8 top-[300px] flex items-center gap-2 rounded-full bg-card px-3.5 py-2 text-[14px] font-semibold shadow-xl"><I.Flame size={16} className="text-orange" fill="currentColor" /> 14-day streak</div>
          </>
        }
      />
    ),
  },
  {
    id: "onb-2",
    flow: "onboard",
    title: "Welcome 2 · Anonymous",
    desc: "Introduces Anonymous and the honest safety promise: nobody can browse who wrote a post. A recorded check needs two people and a safety or legal reason.",
    notes: ["Continue → Welcome 3.", "Anonymity line is legal copy mirrored in Terms."],
    render: () => (
      <Onb
        i={1}
        title="Say it. Without your name."
        sub="Anonymous is the campus feed where other students never see your name. Lecturers and management can’t browse authors either. Only a recorded safety or legal check, approved by two people, can look."
        visual={
          <div className="space-y-3 px-5 pt-8">
            <div className="rounded-[24px] bg-card shadow-xl"><PulseCard to="onb-2" text="Who else is lowkey scared of the CSC 301 exam? 😭" dept="Computer Science" time="now" /></div>
            <div className="ml-6 rounded-[24px] bg-card shadow-xl"><PulseCard to="onb-2" text="Cafeteria jollof on Thursdays is undefeated. Fight me." dept="Law" time="5m" fire="402" /></div>
            <div className="mx-auto flex w-fit items-center gap-2 rounded-full bg-indigo px-4 py-2 text-[14px] font-semibold text-white"><I.Lock size={15} /> Identity sealed · nobody can browse it</div>
          </div>
        }
      />
    ),
  },
  {
    id: "onb-3",
    flow: "onboard",
    title: "Welcome 3 · Campus",
    desc: "Shows that school life is already inside: timetable, verified notices and check-in appear as cards.",
    notes: ["Get started → Auth landing."],
    render: () => (
      <Onb
        i={2}
        title="School life, sorted."
        sub="Timetable, verified notices, past questions and class check-in. Already here."
        visual={
          <div className="space-y-3 px-5 pt-8">
            <div className="rounded-[24px] bg-brand-glow p-4 text-white shadow-xl">
              <div className="text-[12px] font-bold uppercase tracking-wider text-white/75">Next class · 40 min</div>
              <div className="mt-1 text-[24px] font-bold tracking-[-0.02em]">CSC 301 · Operating Systems</div>
              <div className="text-[14px] text-white/80">LT2 · Dr. Abdullahi</div>
            </div>
            <div className="flex items-center gap-3 rounded-[24px] bg-card p-3.5 shadow-xl">
              <Avatar n={3} size={44} ring="gold" office />
              <div className="flex-1"><div className="flex items-center gap-1 text-[15px] font-semibold">Registry <Verified gold /></div><div className="text-[13px] text-l2">Exam timetable released · 2m ago</div></div>
            </div>
            <div className="flex items-center gap-3 rounded-[24px] bg-card p-3.5 shadow-xl">
              <div className="flex h-11 w-11 items-center justify-center rounded-[14px] bg-green text-white"><I.CircleCheck size={24} /></div>
              <div className="flex-1"><div className="text-[15px] font-semibold">Checked in to MTH 201</div><div className="text-[13px] text-l2">Attendance streak · 9 classes</div></div>
              <Badge tone="acc">+10 pts</Badge>
            </div>
          </div>
        }
      />
    ),
  },
  {
    id: "auth-welcome",
    flow: "onboard",
    title: "Get started",
    desc: "Single decision screen: create account, sign in, or look around in a limited read-only mode.",
    notes: ["Create account → Role picker.", "I already have an account → Sign in.", "Just looking → read-only preview feed (pending-review state)."],
    render: () => (
      <Page>
        <div className="absolute inset-0 bg-gradient-to-b from-accsoft to-transparent" style={{ height: 420 }} />
        <div className="relative flex h-[420px] flex-col items-center justify-center">
          <Logo size={104} />
          <div className="mt-5 text-[34px] font-bold tracking-[-0.04em]">GSU Connect</div>
          <div className="mt-1 text-[16px] text-l2">The social network of Gombe State University</div>
        </div>
        <Foot>
          <Btn to="su-role">Create account</Btn>
          <Btn v="gray" to="signin">I already have an account</Btn>
          <Tap to="home-foryou" className="pt-1 text-center text-[15px] text-acc">Just looking around</Tap>
          <div className="px-4 pt-1 text-center text-[12px] leading-snug text-l2">By continuing you agree to our Terms and Community Guidelines. Independent product, not affiliated with GSU.</div>
        </Foot>
      </Page>
    ),
  },

  /* ===================== SIGN IN ===================== */
  {
    id: "signin",
    flow: "auth",
    title: "Sign in",
    desc: "Matric number or staff ID plus password. You stay signed in, so Face ID is not a login step. The Face ID button only appears on a phone where App Lock is on and the session has ended.",
    notes: ["Tap a field → keyboard state.", "Forgot password? → Recovery.", "Sign in → Home (or Pending review if account not yet approved).", "Face ID button (only shown when App Lock is on) → system prompt.", "First sign-in → ‘Protect with Face ID?’ offer."],
    render: () => (
      <Page>
        <NavBar left={<Back label="" />} />
        <Head t="Welcome back" s="Sign in with your matric number or staff ID." />
        <div className="mt-6 space-y-4 px-5">
          <Field label="Matric / Staff ID" placeholder="e.g. GSU/21/CSC/1042" icon={I.IdCard} />
          <Field label="Password" placeholder="Password" icon={I.Lock} right={<I.Eye size={20} className="text-l2" />} />
          <div className="flex justify-end"><Text to="forgot" className="text-[15px]">Forgot password?</Text></div>
        </div>
        <Foot>
          <Btn to="applock-offer">Sign in</Btn>
          <Btn v="gray" icon={I.ScanFace} to="faceid">Sign in with Face ID</Btn>
          <div className="pt-2 text-center text-[15px] text-l2">New here? <Text to="su-role" className="inline">Create account</Text></div>
        </Foot>
      </Page>
    ),
  },
  {
    id: "signin-typing",
    flow: "auth",
    title: "Sign in · typing",
    state: "Keyboard",
    desc: "Active field state with focus ring. Page content lifts above the keyboard; primary action stays reachable.",
    notes: ["Return key moves to next field then submits.", "Show/hide password eye toggles visibility."],
    render: () => (
      <Page keyboard overlay={<Keyboard suggestions={["GSU/21/CSC/", "GSU/21/", "GSU"]} />}>
        <NavBar left={<Back label="" />} />
        <Head t="Welcome back" s="Sign in with your matric number or staff ID." />
        <div className="mt-6 space-y-4 px-5">
          <Field label="Matric / Staff ID" value="GSU/21/CSC/1042" icon={I.IdCard} focus />
          <Field label="Password" placeholder="Password" icon={I.Lock} />
          <Btn to="home-foryou" className="mt-4">Sign in</Btn>
        </div>
      </Page>
    ),
  },
  {
    id: "signin-error",
    flow: "auth",
    title: "Sign in · wrong password",
    state: "Error",
    desc: "Plain-language error. Never exposes raw server strings. Offers one-tap recovery and keeps the typed ID.",
    notes: ["Field shakes with a light haptic.", "After 5 attempts: temporary lock with countdown."],
    render: () => (
      <Page>
        <NavBar left={<Back label="" />} />
        <Head t="Welcome back" s="Sign in with your matric number or staff ID." />
        <div className="mt-6 space-y-4 px-5">
          <Field label="Matric / Staff ID" value="GSU/21/CSC/1042" icon={I.IdCard} />
          <Field label="Password" value="x" secure icon={I.Lock} error="That password doesn’t match. 2 tries left." />
          <div className="flex justify-end"><Text to="forgot" className="text-[15px]">Forgot password?</Text></div>
        </div>
        <Foot><Btn>Try again</Btn><Btn v="tint" to="forgot">Reset password by email</Btn></Foot>
      </Page>
    ),
  },
  {
    id: "faceid",
    flow: "auth",
    title: "Face ID prompt",
    state: "System",
    desc: "Native biometric sheet used by App Lock and by sign-in after the session ends. Falls back to the phone passcode, then password, after 3 failures.",
    notes: ["Success → Home with haptic success.", "Cancel → Sign in."],
    render: () => (
      <Page overlay={
        <div className="absolute inset-0 z-[45] flex items-center justify-center bg-black/45">
          <div className="flex w-[270px] flex-col items-center rounded-[30px] bg-bar px-6 py-7 text-center backdrop-blur-xl">
            <I.ScanFace size={64} className="text-acc" strokeWidth={1.4} />
            <div className="mt-3 text-[17px] font-semibold">Face ID</div>
            <div className="mt-1 text-[14px] text-l2">Sign in to GSU Connect</div>
            <Tap to="signin" className="mt-5 text-[17px] text-acc">Enter Password</Tap>
          </div>
        </div>}>
        <NavBar left={<Back label="" />} />
        <Head t="Welcome back" />
      </Page>
    ),
  },
  {
    id: "forgot",
    flow: "auth",
    title: "Forgot password",
    desc: "Sends a reset link to the recovery email. Never reveals whether an ID exists.",
    notes: ["Send link → confirmation screen."],
    render: () => (
      <Page>
        <NavBar left={<Back label="" />} />
        <Head t="Reset your password" s="Enter your matric or staff ID. We’ll email the recovery address you added at sign-up." />
        <div className="mt-6 px-5"><Field label="Matric / Staff ID" value="GSU/21/CSC/1042" icon={I.IdCard} focus /></div>
        <Foot><Btn to="forgot-sent">Send reset link</Btn></Foot>
      </Page>
    ),
  },
  {
    id: "forgot-sent",
    flow: "auth",
    title: "Reset link sent",
    state: "Success",
    desc: "Confirms delivery with a masked email and a resend timer (real delivery, never a fake success).",
    notes: ["Open Mail → system Mail app.", "Resend enabled after 30 s."],
    render: () => (
      <Page>
        <NavBar left={<Back label="" />} />
        <div className="mt-20"><Hero icon={I.MailCheck} title="Check your email" sub="We sent a reset link to i••••••@gmail.com. It expires in 30 minutes." /></div>
        <Foot><Btn icon={I.Mail}>Open Mail</Btn><Btn v="plain" to="signin">Back to sign in</Btn><div className="text-center text-[13px] text-l2">Resend available in 0:24</div></Foot>
      </Page>
    ),
  },

  /* ===================== SIGN UP ===================== */
  {
    id: "su-role",
    flow: "auth",
    title: "Sign up 1 · Who are you?",
    desc: "Role decides verification path: students use matric + review, staff use staff ID + admin approval.",
    notes: ["Tap a card to select (haptic).", "Continue → ID entry."],
    render: () => (
      <Page>
        <NavBar left={<Back label="" />} right={<span className="text-[13px] text-l2">1 of 6</span>} />
        <StepBar n={6} i={0} />
        <Head className="mt-4" t="Who are you at GSU?" s="This sets up your verified badge and what you can do." />
        <div className="mt-5 space-y-3 px-5">
          {[
            [I.GraduationCap, "Student", "Matric number · reviewed in under 24h", true],
            [I.Presentation, "Lecturer", "Staff ID · approved by admin", false],
            [I.Building2, "Staff or office", "Registry, Bursary, ICT, Security", false],
            [I.Sparkles, "Applicant", "Not admitted yet? Wait in a read-only space", false],
          ].map(([Ic, t, s, on]) => {
            const C = Ic as typeof I.Home;
            return (
              <Tap key={t as string} to="su-id" className={cn("flex items-center gap-4 rounded-[24px] p-4", on ? "bg-accsoft ring-2 ring-acc" : "bg-fill")}>
                <div className={cn("flex h-12 w-12 items-center justify-center rounded-[16px]", on ? "bg-acc text-white dark:text-black" : "bg-card text-l2")}><C size={26} /></div>
                <div className="flex-1"><div className="text-[18px] font-semibold">{t as string}</div><div className="text-[14px] text-l2">{s as string}</div></div>
                {on ? <I.CircleCheck size={24} className="text-acc" fill="currentColor" stroke="var(--bg)" /> : <div className="h-6 w-6 rounded-full border-2 border-l3" />}
              </Tap>
            );
          })}
        </div>
        <Foot><Btn to="su-id">Continue</Btn></Foot>
      </Page>
    ),
  },
  {
    id: "su-id",
    flow: "auth",
    title: "Sign up 2 · Matric number",
    desc: "Live-validated matric format with a department guess from the code.",
    notes: ["Valid format shows green check + detected department.", "Duplicate ID → inline error with Sign in link."],
    render: () => (
      <Page keyboard overlay={<Keyboard mode="num" />}>
        <NavBar left={<Back label="" />} right={<span className="text-[13px] text-l2">2 of 6</span>} />
        <StepBar n={6} i={1} />
        <Head className="mt-4" t="Your matric number" s="Exactly as on your student ID card." />
        <div className="mt-5 px-5">
          <Field value="GSU/21/CSC/1042" focus icon={I.IdCard} right={<I.CircleCheck size={22} className="text-acc" fill="currentColor" stroke="var(--bg)" />} />
          <div className="mt-3 flex items-center gap-2 rounded-[14px] bg-accsoft px-3 py-2.5 text-[14px] font-semibold text-acc"><I.Sparkles size={16} /> Looks like Computer Science · 2021 intake</div>
          <Btn to="su-details" className="mt-5">Continue</Btn>
        </div>
      </Page>
    ),
  },
  {
    id: "su-details",
    flow: "auth",
    title: "Sign up 3 · Your details",
    desc: "Name, department, level and optional profile photo. Pickers use native iOS wheels.",
    notes: ["Photo tile → Camera/Photos action sheet.", "Department → searchable list sheet."],
    render: () => (
      <Page>
        <NavBar left={<Back label="" />} right={<span className="text-[13px] text-l2">3 of 6</span>} />
        <StepBar n={6} i={2} />
        <div className="mt-5 flex justify-center">
          <Tap to="su-details" className="relative flex h-[96px] w-[96px] items-center justify-center rounded-full bg-fill text-l2"><I.Camera size={32} /><div className="absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full bg-acc text-white dark:text-black"><I.Plus size={18} strokeWidth={3} /></div></Tap>
        </div>
        <div className="mt-5 space-y-3.5 px-5">
          <Field label="Full name" value="Ibrahim Musa" />
          <Field label="Display handle" value="ibro_m" hint="gsuconnect.com/ibro_m" />
          <Field label="Department" value="Computer Science" right={<I.ChevronsUpDown size={18} className="text-l2" />} />
          <Field label="Level" value="200 Level" right={<I.ChevronsUpDown size={18} className="text-l2" />} />
        </div>
        <Foot><Btn to="su-email">Continue</Btn></Foot>
      </Page>
    ),
  },
  {
    id: "su-email",
    flow: "auth",
    title: "Sign up 4 · Recovery email",
    desc: "A real email is required to recover access. Explained in one line, never marketed to.",
    notes: ["Continue sends a 6-digit code (next screen variant not shown: standard OTP)."],
    render: () => (
      <Page>
        <NavBar left={<Back label="" />} right={<span className="text-[13px] text-l2">4 of 6</span>} />
        <StepBar n={6} i={3} />
        <Head className="mt-4" t="Add a recovery email" s="Only used if you forget your password. We never share it and never send promotions." />
        <div className="mt-5 px-5"><Field label="Email" value="ibrahim.musa@gmail.com" icon={I.Mail} focus /></div>
        <div className="mx-5 mt-4 flex gap-3 rounded-[18px] bg-fill p-4 text-[14px] leading-snug text-l2"><I.ShieldCheck size={22} className="shrink-0 text-acc" /> Your matric number stays hidden from other students. Only your name and department show.</div>
        <Foot><Btn to="su-email-code">Continue</Btn></Foot>
      </Page>
    ),
  },
  {
    id: "su-password",
    flow: "auth",
    title: "Sign up 5 · Password",
    desc: "Live strength meter and rule checklist. Paste from password manager supported.",
    notes: ["Strong password enables Continue.", "iOS Strong Password suggestion appears above keyboard."],
    render: () => (
      <Page>
        <NavBar left={<Back label="" />} right={<span className="text-[13px] text-l2">5 of 6</span>} />
        <StepBar n={6} i={4} />
        <Head className="mt-4" t="Create a password" s="Make it hard to guess, easy to remember." />
        <div className="mt-5 px-5">
          <Field value="Gombe#2025!" secure focus icon={I.Lock} right={<I.Eye size={20} className="text-l2" />} />
          <div className="mt-4 flex items-center gap-3"><Progress v={0.85} className="flex-1" /><span className="text-[14px] font-semibold text-acc">Strong</span></div>
          <div className="mt-4 space-y-2.5 text-[15px]">
            {["At least 8 characters", "A number and a symbol", "Not your name or matric number"].map((t) => (
              <div key={t} className="flex items-center gap-2.5"><I.CircleCheck size={19} className="text-acc" fill="currentColor" stroke="var(--bg)" />{t}</div>
            ))}
          </div>
        </div>
        <Foot><Btn to="su-terms">Continue</Btn></Foot>
      </Page>
    ),
  },
  {
    id: "su-terms",
    flow: "auth",
    title: "Sign up 6 · Age & community",
    desc: "16+ gate and plain-language community promise. Under-18 path applies safer defaults.",
    notes: ["Date wheel under 18 → safer-defaults screen.", "Terms / Guidelines open in a sheet."],
    render: () => (
      <Page>
        <NavBar left={<Back label="" />} right={<span className="text-[13px] text-l2">6 of 6</span>} />
        <StepBar n={6} i={5} />
        <Head className="mt-4" t="One last thing" s="Confirm your birthday and our community promise." />
        <div className="mx-5 mt-5 rounded-[22px] bg-fill p-1">
          <div className="relative flex h-[150px] items-center justify-center gap-6 overflow-hidden text-[22px]">
            <div className="absolute inset-x-2 top-1/2 h-[40px] -translate-y-1/2 rounded-[12px] bg-fill2" />
            {[["14", "15", "16"], ["March", "April", "May"], ["2002", "2003", "2004"]].map((c, i) => (
              <div key={i} className="relative z-10 space-y-2 text-center"><div className="text-l3">{c[0]}</div><div className="font-semibold">{c[1]}</div><div className="text-l3">{c[2]}</div></div>
            ))}
          </div>
        </div>
        <div className="mx-5 mt-5 space-y-3 text-[15px]">
          {["Be kind. No harassment, hate or doxxing.", "Anonymous never means consequence-free.", "Report anything that feels wrong. Real students review it."].map((t) => (
            <div key={t} className="flex items-start gap-3"><I.HeartHandshake size={20} className="mt-px shrink-0 text-acc" />{t}</div>
          ))}
        </div>
        <Foot>
          <div className="flex items-center gap-3 pb-1 text-[14px] text-l2"><div className="flex h-6 w-6 items-center justify-center rounded-[8px] bg-acc text-white dark:text-black"><I.Check size={16} strokeWidth={3.5} /></div>I agree to the <span className="text-acc">Terms</span> and <span className="text-acc">Guidelines</span></div>
          <Btn to="su-proof">Create account</Btn>
        </Foot>
      </Page>
    ),
  },
  {
    id: "su-under18",
    flow: "auth",
    title: "Under-18 safer defaults",
    state: "Variant",
    desc: "If age is 16–17: private account, no anonymous posting, DMs from connections only. Parent-friendly wording.",
    notes: ["Continue applies defaults and proceeds to invite code.", "Defaults can be loosened at 18 automatically."],
    render: () => (
      <Page>
        <NavBar left={<Back label="" />} />
        <div className="mt-6"><Hero icon={I.ShieldCheck} tone="blue" title="Safer by default" sub="Because you’re under 18, we turned on extra protection." /></div>
        <div className="mx-5 mt-7 overflow-hidden rounded-[22px] bg-card">
          {[[I.Lock, "Private account"], [I.Ghost, "Anonymous posting is off"], [I.MessageCircleOff, "Messages from your connections"], [I.MapPinOff, "Location sharing off"]].map(([Ic, t], i) => {
            const C = Ic as typeof I.Home;
            return <div key={i} className="flex items-center gap-3 border-t border-sep px-4 py-3.5 first:border-t-0"><C size={22} className="text-blue" /><span className="flex-1 text-[16px]">{t as string}</span><I.Check size={20} className="text-acc" strokeWidth={3} /></div>;
          })}
        </div>
        <Foot><Btn to="su-invite">Continue</Btn></Foot>
      </Page>
    ),
  },
  {
    id: "su-invite",
    flow: "auth",
    title: "Invite code (optional)",
    desc: "A class rep or ambassador code fast-tracks account review. Skipping is always allowed.",
    notes: ["6 boxes auto-advance and accept paste.", "Valid code shows the inviter’s name for trust."],
    render: () => (
      <Page keyboard overlay={<Keyboard />}>
        <NavBar left={<Back label="" />} right={<Text to="su-pending" className="text-[16px]">Skip</Text>} />
        <Head t="Got an invite code?" s="Class reps and ambassadors can fast-track your approval." />
        <div className="mt-8 flex justify-center gap-2.5 px-5">
          {"GSU7K2".split("").map((c, i) => (
            <div key={i} className={cn("flex h-[62px] w-[48px] items-center justify-center rounded-[16px] text-[28px] font-bold", i === 5 ? "bg-card ring-2 ring-acc" : "bg-fill")}>{c}</div>
          ))}
        </div>
        <div className="mx-5 mt-5 flex items-center gap-3 rounded-[18px] bg-accsoft p-3"><Avatar n={0} size={36} /><div className="flex-1 text-[14px]"><div className="font-semibold">Amina Bello <Verified size={13} /></div><div className="text-l2">Class rep · Mass Communication</div></div><Badge>Valid</Badge></div>
        <div className="px-5"><Btn to="su-pending" className="mt-5">Apply code</Btn></div>
      </Page>
    ),
  },
  {
    id: "su-pending",
    flow: "auth",
    title: "Pending review",
    state: "Waiting",
    desc: "A friendly waiting room with queue position, estimated time and a read-only peek so the wait never feels dead.",
    notes: ["Notify me → push permission.", "Browse while you wait → limited read-only Home.", "Status updates live; approval triggers celebration."],
    render: () => (
      <Page>
        <div className="mt-10 flex flex-col items-center px-8 text-center">
          <div className="relative flex h-[132px] w-[132px] items-center justify-center">
            <svg className="absolute inset-0" viewBox="0 0 132 132"><circle cx="66" cy="66" r="60" stroke="var(--fill2)" strokeWidth="8" fill="none" /><circle cx="66" cy="66" r="60" stroke="var(--acc)" strokeWidth="8" fill="none" strokeLinecap="round" strokeDasharray="377" strokeDashoffset="110" transform="rotate(-90 66 66)" /></svg>
            <I.Hourglass size={48} className="text-acc" strokeWidth={1.6} />
          </div>
          <div className="mt-7 text-[28px] font-bold tracking-[-0.03em]">We’re reviewing you</div>
          <div className="mt-2 text-[16px] leading-snug text-l2">Real students verify every account to keep GSU Connect private and safe.</div>
        </div>
        <div className="mx-5 mt-7 overflow-hidden rounded-[22px] bg-card">
          {[["Position in queue", "#12"], ["Estimated time", "~ 3 hours"], ["Submitted", "Today, 9:20 AM"]].map(([a, b]) => (
            <div key={a} className="flex justify-between border-t border-sep px-4 py-3.5 text-[16px] first:border-t-0"><span className="text-l2">{a}</span><span className="font-semibold">{b}</span></div>
          ))}
        </div>
        <Foot><Btn icon={I.Bell} to="perm-push">Notify me when approved</Btn><Btn v="gray" to="home-pending">Browse while I wait</Btn></Foot>
      </Page>
    ),
  },
  {
    id: "su-approved",
    flow: "auth",
    title: "Approved · welcome",
    state: "Success",
    desc: "Celebration moment with confetti and the first badge. Leads into Fill my feed.",
    notes: ["Confetti + success haptic on enter.", "Let’s go → Fill my feed."],
    render: () => (
      <Page full dark lightStatus>
        <div className="bg-brand-glow absolute inset-0" />
        {Array.from({ length: 26 }).map((_, i) => (
          <div key={i} className="absolute rounded-[3px]" style={{ left: `${(i * 37) % 100}%`, top: `${(i * 53) % 55}%`, width: 8 + (i % 3) * 4, height: 14, background: ["#ffd45c", "#fff", "#2bd68c", "#38bdf8", "#ff6a8a"][i % 5], transform: `rotate(${i * 47}deg)` }} />
        ))}
        <div className="absolute inset-0 flex flex-col items-center justify-center px-8 text-center text-white">
          <div className="flex h-[120px] w-[120px] items-center justify-center rounded-full bg-white/20"><Avatar n={1} size={96} ring="gold" /></div>
          <div className="mt-6 text-[34px] font-bold leading-tight tracking-[-0.03em]">You’re in, Ibrahim.</div>
          <div className="mt-2 text-[17px] text-white/85">Welcome to the campus. You earned your first badge.</div>
          <div className="mt-6 flex items-center gap-2 rounded-full bg-white/20 px-4 py-2 text-[15px] font-semibold"><I.Award size={18} /> First Year Explorer</div>
        </div>
        <Foot><Btn v="white" to="setup-courses">Let’s go</Btn></Foot>
      </Page>
    ),
  },

  /* ===================== FILL MY FEED ===================== */
  {
    id: "setup-courses",
    flow: "setup",
    title: "Fill my feed 1 · Department",
    desc: "Pick your faculty and department so Campus and Clash are personalised from minute one.",
    notes: ["Tap a department chip.", "Skip → Home with default feed (still rewarded with a badge later)."],
    render: () => (
      <Page>
        <NavBar right={<Text to="home-foryou" className="text-[16px] text-l2">Skip</Text>} />
        <StepBar n={4} i={0} />
        <Head className="mt-4" t="Where do you belong?" s="Your department is your team in Campus Clash." />
        <div className="mt-5 flex flex-wrap gap-2.5 px-5">
          {["Computer Science", "Law", "Nursing", "Economics", "Mass Comm", "Biochemistry", "Accounting", "Microbiology", "Pharmacy", "Education", "Physics", "Political Science", "Medicine", "Chemistry"].map((d, i) => (
            <Chip key={d} on={i === 0} to="setup-interests" className="h-[42px] text-[16px]">{d}</Chip>
          ))}
        </div>
        <Foot><Btn to="setup-interests">Continue</Btn></Foot>
      </Page>
    ),
  },
  {
    id: "setup-interests",
    flow: "setup",
    title: "Fill my feed 2 · Interests",
    desc: "Multi-select interest bubbles. Seeds For You with relevant Anonymous, Clips and events.",
    notes: ["Pick at least 3 to continue."],
    render: () => (
      <Page>
        <NavBar left={<Back label="" />} right={<Text to="home-foryou" className="text-[16px] text-l2">Skip</Text>} />
        <StepBar n={4} i={1} />
        <Head className="mt-4" t="What are you into?" s="Pick at least 3. You can change this anytime." />
        <div className="mt-5 grid grid-cols-3 gap-3 px-5">
          {[["⚽", "Football"], ["🎵", "Music"], ["😂", "Memes"], ["💻", "Tech"], ["📚", "Study"], ["🎬", "Movies"], ["👗", "Fashion"], ["🍲", "Food"], ["🙏", "Faith"], ["💼", "Business"], ["🎮", "Gaming"], ["🎤", "Debate"]].map(([e, t], i) => (
            <div key={t} className={cn("flex h-[96px] flex-col items-center justify-center gap-1.5 rounded-[22px] text-[14px] font-semibold", [0, 2, 3, 6].includes(i) ? "bg-accsoft ring-2 ring-acc" : "bg-fill")}><span className="text-[30px]">{e}</span>{t}</div>
          ))}
        </div>
        <Foot><div className="text-center text-[13px] text-l2">4 selected</div><Btn to="setup-follow">Continue</Btn></Foot>
      </Page>
    ),
  },
  {
    id: "setup-follow",
    flow: "setup",
    title: "Fill my feed 3 · Connect with people",
    desc: "Suggested people from your department, class reps and creators. Connect with 5 to unlock a badge.",
    notes: ["Connect button toggles instantly (optimistic).", "Counter ring fills to 5."],
    render: () => (
      <Page>
        <NavBar left={<Back label="" />} right={<Text to="home-foryou" className="text-[16px] text-l2">Skip</Text>} />
        <StepBar n={4} i={2} />
        <Head className="mt-4" t="Connect with 5 people" s="So your feed isn’t empty on day one." />
        <div className="mt-4 px-5">
          {PEOPLE.slice(0, 6).map((p, i) => (
            <div key={p.handle} className="flex items-center gap-3 border-b border-sep py-3">
              <Avatar n={p.n} size={48} />
              <div className="flex-1"><div className="flex items-center gap-1 text-[16px] font-semibold">{p.name}{i === 0 && <Verified />}</div><div className="text-[13px] text-l2">{i === 0 ? "Class rep · " : ""}{p.dept}</div></div>
              <Btn size="sm" full={false} v={i < 3 ? "gray" : "fill"}>{i < 3 ? "Connected" : "Connect"}</Btn>
            </div>
          ))}
        </div>
        <Foot><div className="flex items-center justify-center gap-2 text-[14px] font-semibold text-acc"><I.Award size={17} /> 3 of 5 · Social Butterfly badge</div><Btn to="setup-notifs">Continue</Btn></Foot>
      </Page>
    ),
  },
  {
    id: "setup-notifs",
    flow: "setup",
    title: "Fill my feed 4 · Notifications",
    desc: "Value-first pre-permission screen with rhythm preview: chats are always instant; other nudges max 3 a day; quiet at night.",
    notes: ["Turn on → iOS permission alert.", "Not now keeps in-app badges only."],
    render: () => (
      <Page>
        <NavBar left={<Back label="" />} />
        <StepBar n={4} i={3} />
        <div className="mt-6"><Hero icon={I.BellRing} tone="orange" title="Never miss the good stuff" sub="Messages arrive instantly. Everything else is bundled, 3 a day at most. No spam, no fake urgency." /></div>
        <div className="mx-5 mt-7 space-y-2.5">
          {[["7:30", "First class in 40 min: CSC 301, LT2"], ["1:00", "Registry posted the exam timetable"], ["8:00", "Amina and 4 others reacted to your gist"]].map(([t, m]) => (
            <div key={t} className="flex items-center gap-3 rounded-[20px] bg-fill p-3"><Logo size={36} /><div className="flex-1 text-[14px] leading-snug"><b>GSU Connect</b><div className="text-l2">{m}</div></div><span className="text-[12px] text-l2">{t}</span></div>
          ))}
        </div>
        <Foot><Btn to="perm-push">Turn on notifications</Btn><Btn v="plain" to="setup-done">Not now</Btn></Foot>
      </Page>
    ),
  },
  {
    id: "setup-done",
    flow: "setup",
    title: "Feed ready",
    state: "Success",
    desc: "Reward screen: badge earned, feed pre-filled. Lands the user on Home with the first scroll ready.",
    notes: ["Open my feed → Home For You with a welcome toast."],
    render: () => (
      <Page>
        <div className="mt-16"><Hero icon={I.PartyPopper} tone="gold" title="Your feed is ready" sub="We found 240 posts, 18 moments and 3 notices for you." /></div>
        <div className="mx-5 mt-8 flex items-center gap-4 rounded-[24px] bg-card p-4 shadow-sm">
          <div className="flex h-14 w-14 items-center justify-center rounded-[18px] bg-ring-gold text-white"><I.Award size={30} /></div>
          <div className="flex-1"><div className="text-[17px] font-semibold">Social Butterfly</div><div className="text-[14px] text-l2">Connected with 5 people</div></div>
          <Badge tone="gold">New</Badge>
        </div>
        <Foot><Btn to="home-foryou">Open my feed</Btn></Foot>
      </Page>
    ),
  },
  permission(<Hero icon={I.Bell} tone="orange" title="Notifications" sub="Class reminders, notices and replies." />, "“GSU Connect” Would Like to Send You Notifications", "Notifications may include alerts, sounds and icon badges. You can fine-tune these in Settings.", "perm-push", "home-foryou") as unknown as ScreenDef,
  permission(<Hero icon={I.Camera} tone="blue" title="Camera access" sub="To post Moments and scan QR codes." />, "“GSU Connect” Would Like to Access the Camera", "Take photos and video for Moments, Clips and your profile picture.", "perm-camera", "create-camera") as unknown as ScreenDef,
  permission(<Hero icon={I.Image} tone="indigo" title="Photo library" sub="Share photos and videos from your gallery." />, "“GSU Connect” Would Like to Access Your Photos", "Choose which photos to share. You stay in control of what the app can see.", "perm-photos", "create-gallery") as unknown as ScreenDef,
  permission(<Hero icon={I.MapPin} tone="red" title="Location" sub="Optional: confirm you’re in class when checking in." />, "Allow “GSU Connect” to use your location?", "Used only when you check in to a class. Never shared with other students.", "perm-location", "checkin-student") as unknown as ScreenDef,
].map((s) => {
  const meta: Record<string, Partial<ScreenDef>> = {
    "perm-push": { flow: "setup", title: "Permission · Notifications", state: "System", desc: "Native iOS permission alert shown only after the value pre-screen. Allow → Home. Don’t Allow keeps in-app badges.", notes: ["Allow / Don’t Allow both continue the flow; we never block on denial."] },
    "perm-camera": { flow: "setup", title: "Permission · Camera", state: "System", desc: "Asked in context the first time the user opens the camera.", notes: ["Allow → live camera.", "Denied → ‘Camera is off’ recovery state with Settings deep link."] },
    "perm-photos": { flow: "setup", title: "Permission · Photos", state: "System", desc: "Asked when opening the gallery. Limited access is supported.", notes: ["Allow → gallery picker."] },
    "perm-location": { flow: "setup", title: "Permission · Location", state: "System", desc: "Only asked when a lecturer enables GPS verification for a class.", notes: ["Allow While Using → Check-in."] },
  };
  return { ...s, ...(meta[s.id] ?? {}) } as ScreenDef;
});
