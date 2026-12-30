import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion, useInView, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { Apple, Code2, Download, Globe, ImageIcon, Mail, Plus, ScrollText, ShieldCheck, Trash2, X } from 'lucide-react';
import { COPYRIGHT_YEAR, EMAILS, PLACEHOLDERS, SHOW_PLACEHOLDER_TAGS, SITE } from '../lib/config';
import { usePhoneDevice, scrollToId, type ApkInfo, type Platform } from '../lib/hooks';
import { CtaMeta, PlatformSwitch, SmartCTA } from './Controls';
import { AppIcon, EASE, Eyebrow, HandNote, Reveal, SampleTag, SectionTitle, cx } from './ui';
import { useHydratedEntrance, useIsomorphicLayoutEffect } from '../lib/hydration';

const mail = (a: string) => (
  <a className="font-semibold text-brand underline-offset-4 hover:underline" href={`mailto:${a}`}>
    {a}
  </a>
);

/* ---------------- Community ---------------- */

export function Community() {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const y1 = useTransform(scrollYProgress, [0, 1], [60, -60]);
  const y2 = useTransform(scrollYProgress, [0, 1], [-40, 70]);
  const r1 = useTransform(scrollYProgress, [0, 1], [-6, 0]);
  const r2 = useTransform(scrollYProgress, [0, 1], [5, 1]);
  const inView = useInView(ref, { once: true, margin: '-70px' });
  const badgeControls = useHydratedEntrance({
    from: { opacity: 0, scale: 0.78, rotate: 4 },
    to: { opacity: 1, scale: 1, rotate: -4, transition: { type: 'spring', stiffness: 200, damping: 14, delay: 0.4 } },
    active: inView,
  });

  return (
    <section ref={ref} id="community" className="relative overflow-hidden bg-paper px-5 py-24 sm:py-32">
      <div className="mx-auto grid max-w-6xl items-center gap-14 lg:grid-cols-2">
        <div className="text-center lg:text-left">
          <Reveal>
            <Eyebrow className="justify-center lg:justify-start">
              Built on campus
            </Eyebrow>
          </Reveal>
          <Reveal delay={0.05}>
            <h2 className="font-serif text-[clamp(2.3rem,5.4vw,4.2rem)] font-medium leading-[1] tracking-[-0.025em]">
              Built by people who sit in <span className="mark italic">your</span> lecture halls.
            </h2>
          </Reveal>
          <Reveal delay={0.12}>
            <p className="mx-auto mt-6 max-w-lg text-[clamp(1.02rem,1.5vw,1.2rem)] leading-relaxed text-ink-3 lg:mx-0">
              There’s no company behind this, no ad team and no big staff. GSU Connect began as a fix for notices getting
              lost between group chats, and students still run it.
            </p>
          </Reveal>
          <Reveal delay={0.18}>
            <dl className="mt-9 grid grid-cols-3 divide-x divide-ink/10 border-y border-ink/10 py-5">
              {[
                ['Free', 'to install and use'],
                ['0', 'ads or trackers'],
                ['48h', 'to delete ID documents after review'],
              ].map(([n, t]) => (
                <div key={n} className="px-3 text-center first:pl-0 lg:text-left">
                  <dt className="font-serif text-[clamp(1.9rem,4vw,2.9rem)] font-medium leading-none tracking-tight text-brand">{n}</dt>
                  <dd className="mt-2 text-[12.5px] leading-snug text-ink-3">{t}</dd>
                </div>
              ))}
            </dl>
          </Reveal>
        </div>

        <div className="relative mx-auto h-[440px] w-full max-w-[520px] sm:h-[540px]">
          <motion.figure
            style={{ y: y1, rotate: r1 }}
            className="absolute left-0 top-0 w-[68%] rounded-[6px] bg-white p-2.5 pb-10 shadow-[0_30px_60px_-26px_rgba(11,61,46,0.55)] ring-1 ring-black/[0.06]"
          >
            <span className="tape absolute -top-3 left-1/2 h-6 w-20 -translate-x-1/2 -rotate-3" />
            <div className="relative overflow-hidden rounded-[2px]">
              <SampleTag n={1} label="Community" />
              <img src="/landing/community.webp" srcSet="/landing/community-480.webp 480w, /landing/community.webp 1000w" sizes="(min-width: 1024px) 330px, (min-width: 640px) 300px, 80vw" alt="Students laughing together on a staircase" width={1000} height={1250} className="aspect-[4/5] w-full object-cover" loading="lazy" decoding="async" />
            </div>
            <figcaption className="absolute inset-x-0 bottom-2 text-center font-hand text-[22px] leading-none text-ink-3">
              group chat, live
            </figcaption>
          </motion.figure>
          <motion.figure
            style={{ y: y2, rotate: r2 }}
            className="absolute bottom-0 right-0 w-[56%] rounded-[6px] bg-white p-2.5 pb-10 shadow-[0_30px_60px_-26px_rgba(11,61,46,0.55)] ring-1 ring-black/[0.06]"
          >
            <span className="tape absolute -top-3 right-8 h-6 w-16 rotate-6" />
            <div className="relative overflow-hidden rounded-[2px]">
              <SampleTag n={2} label="Student" />
              <img src="/landing/students.webp" srcSet="/landing/students-480.webp 480w, /landing/students.webp 1000w" sizes="(min-width: 1024px) 270px, (min-width: 640px) 250px, 60vw" alt="A smiling student checking his phone on a staircase" width={1000} height={1000} className="aspect-square w-full object-cover" loading="lazy" decoding="async" />
            </div>
            <figcaption className="absolute inset-x-0 bottom-2 text-center font-hand text-[20px] leading-none text-ink-3">
              checking the notice
            </figcaption>
          </motion.figure>
          <motion.div
            initial={false}
            animate={badgeControls}
            className="absolute -left-1 -bottom-2 rounded-xl bg-gold px-4 py-3 shadow-[0_14px_26px_-12px_rgba(122,82,0,0.6)] sm:-left-6"
          >
            <span className="block font-serif text-[18px] font-semibold italic leading-tight">Made in Gombe</span>
            <span className="block font-mono text-[11px] uppercase tracking-wider text-ink/70">by GSU students</span>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

/* ---------------- Founder note ---------------- */

export function Founder() {
  const reduce = useReducedMotion();
  return (
    <section id="founder" className="relative bg-paper-2 px-5 py-24 sm:py-28">
      <div className="mx-auto grid max-w-5xl items-center gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
        <Reveal y={40} className="mx-auto w-full max-w-[340px]">
          <motion.figure
            initial={{ rotate: -3 }}
            whileHover={reduce ? undefined : { rotate: 0, y: -4 }}
            transition={reduce ? undefined : { type: 'spring', stiffness: 200, damping: 18 }}
            className="relative rounded-[6px] bg-white p-3 pb-12 shadow-[0_34px_60px_-28px_rgba(11,61,46,0.6)] ring-1 ring-black/[0.06]"
          >
            <span className="tape absolute -top-3 left-6 h-6 w-20 -rotate-6" />
            <span className="absolute -right-3 -top-9 z-20 hidden sm:block lg:-right-16">
              <HandNote arrow="down-left" rotate={5} tone="gold">
                hi, that’s me
              </HandNote>
            </span>
            <div className="relative overflow-hidden rounded-[2px]">
              <img src="/landing/founder.webp" srcSet="/landing/founder-480.webp 480w, /landing/founder.webp 1080w" sizes="(min-width: 1024px) 340px, 85vw" alt="The founder of GSU Connect, standing on a road in a white shirt" width={1080} height={1440} className="aspect-[4/5] w-full object-cover" loading="lazy" decoding="async" />
            </div>
            <figcaption className="absolute inset-x-0 bottom-3 text-center font-serif text-[15px] italic text-ink-3">
              Founder, GSU Connect
            </figcaption>
          </motion.figure>
        </Reveal>

        <div>
          <Reveal>
            <Eyebrow>A note from the founder</Eyebrow>
          </Reveal>
          <Reveal delay={0.06}>
            <h2 className="font-serif text-[clamp(2rem,4.4vw,3.2rem)] font-medium leading-[1.04] tracking-[-0.02em]">
              It began as one small, annoying problem.
            </h2>
          </Reveal>
          <Reveal delay={0.12}>
            <div className="mt-6 space-y-4 font-serif text-[clamp(1.1rem,1.6vw,1.3rem)] leading-[1.55] text-ink-2">
              <p>Notices kept getting lost between group chats. That was the whole idea.</p>
              <p>
                It has grown into a place for class chats, notices, study materials and the people on your course. Students
                still run it, and it isn’t an official school service. We won’t pretend it is.
              </p>
              <p>
                If something is broken, confusing or missing, tell me. For account trouble, support is quicker. For anything
                else, write to me directly.
              </p>
            </div>
          </Reveal>
          <Reveal delay={0.18}>
            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
              <a
                href={`mailto:${EMAILS.founder}`}
                className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-3 text-[15px] font-semibold text-white transition-transform hover:-translate-y-0.5 active:scale-95"
              >
                <Mail size={16} /> {EMAILS.founder}
              </a>
              <span className="text-[14px] text-ink-3">
                Account trouble? <a className="font-semibold text-brand hover:underline" href={`mailto:${EMAILS.support}`}>{EMAILS.support}</a>
              </span>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

/* ---------------- Trust ---------------- */

export function Trust() {
  const items = [
    {
      t: 'We’re not the university.',
      b: 'GSU Connect is not run, endorsed or operated by Gombe State University. A notice is only official when it shows a verified source.',
    },
    {
      t: 'Every member is reviewed.',
      b: 'Open to current and former GSU students, graduates and staff aged 16 or older. New accounts are reviewed before they join, and ID documents are scheduled for deletion within 48 hours of review.',
    },
    {
      t: 'What happens to your data.',
      b: 'We don’t sell it and there are no ad trackers. Chats are access-controlled but not end-to-end encrypted, and moderators can see content that gets reported. You can delete your account whenever you like.',
    },
  ];
  const contacts: Array<[string, string, string]> = [
    ['Privacy questions', EMAILS.privacy, 'Data requests, what we store, how long.'],
    ['Legal and terms', EMAILS.legal, 'Terms of use, takedowns, official requests.'],
    ['Security reports', EMAILS.security, 'Found a vulnerability? Tell us here first.'],
  ];
  return (
    <section id="trust" className="bg-white px-5 py-24 sm:py-32">
      <div className="mx-auto grid max-w-6xl gap-14 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <Reveal>
            <Eyebrow>Trust and safety</Eyebrow>
          </Reveal>
          <Reveal delay={0.05}>
            <h2 className="font-serif text-[clamp(2.2rem,4.8vw,3.7rem)] font-medium leading-[1] tracking-[-0.025em]">
              The small print, in <span className="mark italic">plain</span> words.
            </h2>
          </Reveal>
          <Reveal delay={0.1}>
            <div className="mt-7 flex flex-wrap gap-x-6 gap-y-2 text-[14px] font-semibold">
              <a className="inline-flex min-h-[44px] items-center gap-1.5 text-brand hover:underline" href={SITE.privacyUrl}>
                <ShieldCheck size={15} /> Privacy policy
              </a>
              <a className="inline-flex min-h-[44px] items-center gap-1.5 text-brand hover:underline" href={SITE.termsUrl}>
                <ScrollText size={15} /> Terms of use
              </a>
              <a className="inline-flex min-h-[44px] items-center gap-1.5 text-brand hover:underline" href={SITE.deleteUrl}>
                <Trash2 size={15} /> Delete my account
              </a>
            </div>
          </Reveal>
        </div>

        <div>
          <ol className="divide-y divide-ink/10 border-y border-ink/10">
            {items.map((it, i) => (
              <Reveal key={it.t} delay={i * 0.06}>
                <li className="grid gap-3 py-7 sm:grid-cols-[3.5rem_1fr]">
                  <span className="font-serif text-[2rem] italic leading-none text-gold-ink/70">{['i.', 'ii.', 'iii.'][i]}</span>
                  <div>
                    <h3 className="font-serif text-[clamp(1.4rem,2.2vw,1.8rem)] font-medium leading-tight tracking-tight">{it.t}</h3>
                    <p className="mt-2 max-w-xl text-[15.5px] leading-relaxed text-ink-3">{it.b}</p>
                  </div>
                </li>
              </Reveal>
            ))}
          </ol>

          <div className="mt-8 grid gap-3">
            {contacts.map(([t, a, d], i) => (
              <Reveal key={a} delay={0.05 * i}>
                <a
                  href={`mailto:${a}`}
                  className="group block h-full rounded-2xl bg-paper p-4 ring-1 ring-black/[0.06] transition-all hover:-translate-y-1 hover:bg-brand-soft"
                >
                  <div className="font-mono text-[11px] font-medium uppercase tracking-wider text-ink-3">{t}</div>
                  <div className="mt-1 text-[14px] font-semibold text-brand">{a}</div>
                  <p className="mt-1.5 text-[12.5px] leading-snug text-ink-3">{d}</p>
                </a>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------------- FAQ ---------------- */

const FAQS: Array<{ q: string; a: ReactNode }> = [
  {
    q: 'Is this the official Gombe State University app?',
    a: 'No. GSU Connect is independent and built by students. The university doesn’t run or endorse it. A notice is only official when it shows a verified source badge.',
  },
  {
    q: 'Why is it an APK and not on Google Play?',
    a: 'We’re a student project and we aren’t on Google Play yet. You download the file from gsuconnect.com, and every release is signed with the same permanent key.',
  },
  {
    q: 'Is the APK safe to install?',
    a: (
      <>
        Yes, when it comes from gsuconnect.com or our GitHub releases page. Android shows an “unknown app” warning for
        anything installed outside Google Play, and Play Protect may ask to scan it. Both are normal. Each release also
        publishes a SHA-256 checksum you can compare. If something looks wrong, write to {mail(EMAILS.security)}.
      </>
    ),
  },
  {
    q: 'How do updates work on Android?',
    a: 'When you open the app it checks for a newer release and shows an update banner. Android always asks you to confirm the install, so nothing updates silently.',
  },
  {
    q: 'Can I use it on a computer?',
    a: 'Yes. Open the web app in your browser, and you can install it from Chrome or Edge like an app.',
  },
  {
    q: 'I have an iPhone. Can I still use it?',
    a: 'Yes. Open gsuconnect.com in Safari (or Chrome or Edge), tap Share, choose Add to Home Screen and leave “Open as Web App” on. It then opens full-screen like any other app.',
  },
  {
    q: 'Who can join?',
    a: 'Current and former Gombe State University students, graduates and staff who are 16 or older. New accounts are reviewed before access is granted.',
  },
  {
    q: 'Is it really free? Will it eat my data?',
    a: 'It’s free, with no ads and no purchases. Screens are light, photos are shrunk before upload, and you can save study files to read offline.',
  },
  {
    q: 'How do I delete my account and data?',
    a: (
      <>
        From Profile inside the app, or on the delete-account page. If that doesn’t work, email {mail(EMAILS.support)}. For
        questions about what we store, use {mail(EMAILS.privacy)}.
      </>
    ),
  },
  {
    q: 'Who do I write to?',
    a: (
      <>
        Account or app problems: {mail(EMAILS.support)}. Anything for the founder: {mail(EMAILS.founder)}. Privacy:{' '}
        {mail(EMAILS.privacy)}. Terms and legal: {mail(EMAILS.legal)}. Security issues: {mail(EMAILS.security)}.
      </>
    ),
  },
];

export function FAQ() {
  // Keep all answers in the prerender for search engines and no-JS visitors.
  // Collapse the non-first answers before the hydrated page's first paint.
  const [closed, setClosed] = useState<Set<number>>(() => new Set());
  useIsomorphicLayoutEffect(() => {
    setClosed(new Set(FAQS.map((_, i) => i).slice(1)));
  }, []);

  return (
    <section id="faq" className="bg-paper px-5 py-24 sm:py-32">
      <SectionTitle eyebrow="Questions" title={<>What people <span className="italic">ask first.</span></>} />
      <div className="mx-auto mt-14 max-w-3xl space-y-3">
        {FAQS.map((f, i) => {
          const on = !closed.has(i);
          return (
            <Reveal key={f.q} delay={Math.min(i, 4) * 0.04}>
              <div
                className={cx(
                  'overflow-hidden rounded-[22px] bg-white ring-1 transition-shadow',
                  on ? 'shadow-[0_20px_50px_-24px_rgba(11,61,46,0.35)] ring-brand/25' : 'ring-black/[0.07]',
                )}
              >
                <button
                  onClick={() =>
                    // Single-open, like the original: tapping a closed question opens it
                    // and closes the rest; tapping the open question closes it.
                    setClosed((previous) => {
                      const everyone = FAQS.map((_, k) => k);
                      return previous.has(i)
                        ? new Set(everyone.filter((k) => k !== i))
                        : new Set(everyone);
                    })
                  }
                  aria-expanded={on}
                  aria-controls={`faq-panel-${i}`}
                  className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left"
                >
                  <span className="font-serif text-[clamp(1.15rem,1.8vw,1.35rem)] font-medium leading-snug">{f.q}</span>
                  <motion.span
                    animate={{ rotate: on ? 45 : 0 }}
                    transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                    className={cx('grid h-8 w-8 shrink-0 place-items-center rounded-full', on ? 'bg-brand text-white' : 'bg-ink/[0.06]')}
                  >
                    <Plus size={18} />
                  </motion.span>
                </button>
                <motion.div
                  id={`faq-panel-${i}`}
                  initial={false}
                  animate={{ height: on ? 'auto' : 0, opacity: on ? 1 : 0 }}
                  transition={{ duration: 0.4, ease: EASE }}
                  aria-hidden={!on}
                  inert={!on}
                  className="overflow-hidden"
                >
                  <p className="px-6 pb-6 pr-12 text-[15.5px] leading-relaxed text-ink-3">{f.a}</p>
                </motion.div>
              </div>
            </Reveal>
          );
        })}
      </div>
    </section>
  );
}

/* ---------------- Final CTA ---------------- */

export function FinalCTA({
  platform,
  setPlatform,
  apk,
  onGetIt,
}: {
  platform: Platform;
  setPlatform: (p: Platform) => void;
  apk: ApkInfo;
  onGetIt: (p: Platform) => void;
}) {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const bgY = useTransform(scrollYProgress, [0, 1], ['-8%', '8%']);

  return (
    <section ref={ref} id="join" className="relative isolate overflow-hidden bg-night px-5 py-28 text-white sm:py-40">
      <motion.img
        src="/landing/campus.webp"
        alt=""
        aria-hidden
        width={1600}
        height={900}
        srcSet="/landing/campus-800.webp 800w, /landing/campus.webp 1600w"
        sizes="100vw"
        loading="lazy"
        decoding="async"
        style={{ y: bgY }}
        className="absolute inset-x-0 -top-[10%] -z-20 h-[120%] w-full object-cover"
      />
      <div className="absolute inset-0 -z-10 bg-night/50" />
      <div className="absolute inset-0 -z-10 bg-brand-deep/60 mix-blend-multiply" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-night via-transparent to-night/50" />
      <div className="grain pointer-events-none absolute inset-0 -z-10" />
      <div className="absolute left-0 top-24 w-full">
        <SampleTag n={5} label="Campus backdrop" />
      </div>

      <div className="mx-auto flex max-w-3xl flex-col items-center text-center">
        <Reveal>
          <div className="relative mb-9" style={{ perspective: 800 }}>
            <span className="absolute inset-0 animate-pulse-ring rounded-[28px] bg-brand-2/40" />
            <motion.div
              animate={{ rotateY: [-16, 16, -16], rotateX: [7, -7, 7] }}
              transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
              style={{ transformStyle: 'preserve-3d' }}
              className="relative"
            >
              <AppIcon size={112} className="shadow-[0_30px_70px_-10px_rgba(18,165,108,0.6)]" />
            </motion.div>
          </div>
        </Reveal>
        <Reveal delay={0.05}>
          <h2 className="font-serif text-[clamp(2.6rem,7.4vw,5.6rem)] font-medium leading-[0.96] tracking-[-0.03em]">
            Hear about the test
            <br />
            <span className="mark-dark italic">before</span> the test.
          </h2>
        </Reveal>
        <Reveal delay={0.12}>
          <p className="mt-6 max-w-lg text-[clamp(1.02rem,1.6vw,1.2rem)] leading-relaxed text-white/75">
            It’s free. A person reviews new accounts before they join, and you can leave and delete your data whenever you
            like.
          </p>
        </Reveal>
        <Reveal delay={0.18} className="mt-9 flex flex-col items-center gap-4">
          <SmartCTA platform={platform} apk={apk} onGetIt={onGetIt} dark center />
          <CtaMeta platform={platform} apk={apk} dark />
          <div className="mt-3">
            <PlatformSwitch value={platform} onChange={setPlatform} id="final" dark />
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ---------------- Footer ---------------- */

function CopySupportEmail() {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(EMAILS.support);
      } else {
        const input = document.createElement('textarea');
        input.value = EMAILS.support;
        input.setAttribute('readonly', '');
        input.style.position = 'fixed';
        input.style.opacity = '0';
        document.body.appendChild(input);
        input.select();
        document.execCommand('copy');
        input.remove();
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* Clipboard blocked: the mailto links still work. */
    }
  };
  return (
    <>
      <button
        type="button"
        onClick={() => void copy()}
        className="mt-3 inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-white/10 px-4 text-[13px] font-semibold text-white/85 transition-colors hover:bg-white/15"
      >
        {copied ? 'Address copied' : 'Copy support email'}
      </button>
      <span role="status" aria-live="polite" className="sr-only">
        {copied ? `${EMAILS.support} copied` : ''}
      </span>
    </>
  );
}

export function Footer({ platform }: { platform: Platform }) {
  const phone = usePhoneDevice();
  const rows: Array<[string, string]> = [
    ['Support', EMAILS.support],
    ['Founder', EMAILS.founder],
    ['Privacy', EMAILS.privacy],
    ['Legal', EMAILS.legal],
    ['Security', EMAILS.security],
  ];
  return (
    <footer className="bg-night px-5 pb-28 pt-4 text-white/60 md:pb-12">
      <div className="mx-auto max-w-6xl border-t border-white/10 pt-12">
        <div className="grid gap-12 md:grid-cols-[1.2fr_0.8fr_1.2fr]">
          <div className="max-w-sm">
            <div className="flex items-center gap-2.5 text-white">
              <AppIcon size={34} />
              <span className="text-[17px] font-bold tracking-tight">
                GSU<span className="text-mint">connect</span>
              </span>
            </div>
            <p className="mt-4 text-[13.5px] leading-relaxed">
              An independent community built by Gombe State University students. Not affiliated with, endorsed by or
              operated by Gombe State University. Not an official GSU service.
            </p>
          </div>

          <div className="grid grid-cols-2 content-start gap-x-8 gap-y-1 text-[14px] md:grid-cols-1">
            <a className="inline-flex min-h-[44px] items-center hover:text-white" href={SITE.privacyUrl}>Privacy policy</a>
            <a className="inline-flex min-h-[44px] items-center hover:text-white" href={SITE.termsUrl}>Terms of use</a>
            <a className="inline-flex min-h-[44px] items-center hover:text-white" href={SITE.deleteUrl}>Delete account</a>
            {platform === 'desktop' && !phone && (
              <a className="inline-flex min-h-[44px] items-center gap-1.5 hover:text-white" href={SITE.webAppUrl}>
                <Globe size={14} /> Web app
              </a>
            )}
            <a className="inline-flex min-h-[44px] items-center gap-1.5 hover:text-white" href={SITE.github} target="_blank" rel="noreferrer">
              <Code2 size={14} /> GitHub
            </a>
          </div>

          <div>
            <div className="font-mono text-[11.5px] font-medium uppercase tracking-[0.14em] text-white/40">Write to us</div>
            <ul className="mt-3 divide-y divide-white/10 text-[14px]">
              {rows.map(([l, a]) => (
                <li key={a} className="flex min-h-[44px] items-center justify-between gap-4 py-1">
                  <span className="text-white/50">{l}</span>
                  <a className="inline-flex min-h-[44px] items-center break-all text-right text-white/85 hover:text-mint" href={`mailto:${a}`}>
                    {a}
                  </a>
                </li>
              ))}
            </ul>
            <CopySupportEmail />
          </div>
        </div>
        <p className="mt-12 text-[12.5px] text-white/40">© {COPYRIGHT_YEAR} GSU Connect. Made in Gombe, between lectures.</p>
      </div>
    </footer>
  );
}

/* ---------------- Sticky mobile CTA ---------------- */

export function StickyCTA({ platform, apk, onGetIt }: { platform: Platform; apk: ApkInfo; onGetIt: (p: Platform) => void }) {
  const [pastHero, setPastHero] = useState(false);
  const [hidden, setHidden] = useState(false);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const on = () => setPastHero(window.scrollY > 640);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);

  useEffect(() => {
    const targets = ['install', 'join'].map((id) => document.getElementById(id)).filter(Boolean) as HTMLElement[];
    const seen = new Set<string>();
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => (e.isIntersecting ? seen.add(e.target.id) : seen.delete(e.target.id)));
        setHidden(seen.size > 0);
      },
      { threshold: 0.15 },
    );
    targets.forEach((t) => io.observe(t));
    return () => io.disconnect();
  }, []);

  const show = pastHero && !hidden && platform !== 'desktop';

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ y: 120, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 120, opacity: 0 }}
          transition={reduceMotion ? { duration: 0 } : { type: 'spring', stiffness: 260, damping: 28 }}
          className="fixed inset-x-3 bottom-3 z-40 md:hidden"
          style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
        >
          <div className="glass flex items-center gap-3 rounded-[26px] p-2.5 pr-2.5">
            <AppIcon size={44} />
            <div className="min-w-0 flex-1 leading-tight">
              <div className="truncate text-[15px] font-bold">GSU Connect</div>
              <div className="truncate text-[12px] text-ink-3">
                {platform === 'android' ? `Free · v${apk.version} · ${apk.sizeMb} MB` : 'Free · Add to Home Screen'}
              </div>
            </div>
            {platform === 'android' ? (
              <a href={SITE.apkUrl} download className="flex items-center gap-1.5 rounded-full bg-brand px-5 py-3 text-[15px] font-semibold text-white active:scale-95">
                <Download size={16} /> Get
              </a>
            ) : (
              <button
                onClick={() => (onGetIt('ios'), scrollToId('install'))}
                className="flex items-center gap-1.5 rounded-full bg-brand px-5 py-3 text-[15px] font-semibold text-white active:scale-95"
              >
                <Apple size={16} /> Install
              </button>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ---------------- Image notes (design-time helper) ---------------- */

/** Floating checklist of every sample image and what to swap in. Set SHOW_PLACEHOLDER_TAGS to false to remove it. */
export function ImageGuide() {
  const [open, setOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  if (!SHOW_PLACEHOLDER_TAGS) return null;

  const toggleTags = () => {
    const next = !hidden;
    setHidden(next);
    document.documentElement.dataset.hideTags = next ? '1' : '0';
  };

  return (
    <div className="fixed bottom-4 left-4 z-[65] max-md:bottom-24 md:left-auto md:right-4 md:flex md:flex-col md:items-end">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={false}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.97 }}
            transition={{ duration: 0.3, ease: EASE }}
            className="mb-3 max-h-[70vh] w-[min(92vw,380px)] overflow-y-auto rounded-2xl bg-night p-4 text-white shadow-2xl ring-1 ring-white/15"
            role="dialog"
            aria-label="Image notes"
          >
            <div className="mb-1 flex items-center justify-between">
              <h2 className="font-serif text-[20px] font-medium">Images to swap in</h2>
              <button onClick={() => setOpen(false)} aria-label="Close" className="grid h-8 w-8 place-items-center rounded-full bg-white/10 hover:bg-white/20">
                <X size={15} />
              </button>
            </div>
            <p className="text-[12.5px] leading-relaxed text-white/60">
              Replace the file in <code className="text-gold">src/assets/</code> with a photo of the same name. Everything else
              updates itself.
            </p>
            <ol className="mt-3 space-y-2.5">
              {PLACEHOLDERS.map((p) => (
                <li key={p.n}>
                  <button
                    onClick={() => {
                      document.getElementById(p.anchor)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                      setOpen(false);
                    }}
                    className="block w-full rounded-xl bg-white/[0.06] p-3 text-left ring-1 ring-white/10 transition-colors hover:bg-white/10"
                  >
                    <div className="flex items-center gap-2 font-mono text-[10.5px] uppercase tracking-wider text-gold">
                      <span className="grid h-5 w-5 place-items-center rounded-full bg-gold text-[10px] font-bold text-ink">{p.n}</span>
                      {p.where}
                    </div>
                    <p className="mt-1.5 text-[13px] leading-snug text-white/85">{p.find}</p>
                    <p className="mt-1.5 font-mono text-[10.5px] text-white/45">
                      {p.ratio} · {p.file}
                    </p>
                  </button>
                </li>
              ))}
              <li className="rounded-xl bg-white/[0.06] p-3 ring-1 ring-white/10">
                <div className="font-mono text-[10.5px] uppercase tracking-wider text-gold">Optional · App screenshots</div>
                <p className="mt-1.5 text-[13px] leading-snug text-white/85">
                  Real screenshots of the four tabs (portrait phone screenshots, about 9:19.5) replace the drawn phone screens.
                </p>
                <p className="mt-1.5 font-mono text-[10.5px] text-white/45">
                  src/assets/screenshots/pulse.png · chats.png · campus.png · explore.png
                </p>
              </li>
              <li className="rounded-xl bg-white/[0.06] p-3 ring-1 ring-white/10">
                <div className="font-mono text-[10.5px] uppercase tracking-wider text-gold">Optional · Share preview</div>
                <p className="mt-1.5 text-[13px] leading-snug text-white/85">
                  A 1200 × 630 px image for link previews: the app icon, the headline and a phone on a green background.
                </p>
                <p className="mt-1.5 font-mono text-[10.5px] text-white/45">public/og-image.jpg</p>
              </li>
            </ol>
            <button onClick={toggleTags} className="mt-3 w-full rounded-full bg-white/10 py-2 text-[13px] font-semibold hover:bg-white/15">
              {hidden ? 'Show the tags on images' : 'Hide the tags on images'}
            </button>
          </motion.div>
        )}
      </AnimatePresence>
      <button
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex items-center gap-2 rounded-full bg-night px-4 py-2.5 text-[13px] font-semibold text-white shadow-xl ring-1 ring-white/20 transition-transform hover:-translate-y-0.5 active:scale-95"
      >
        <ImageIcon size={15} className="text-gold" /> <span className="max-md:hidden">Image notes</span>
        <span className="grid h-5 min-w-5 place-items-center rounded-full bg-gold px-1 text-[11px] font-bold text-ink">{PLACEHOLDERS.length}</span>
      </button>
    </div>
  );
}
