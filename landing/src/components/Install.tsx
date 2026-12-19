import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion, useInView } from 'motion/react';
import { QRCodeSVG } from 'qrcode.react';
import {
  AlertTriangle,
  Apple,
  BookmarkPlus,
  Check,
  ChevronRight,
  Copy,
  Download,
  Globe,
  Info,
  MonitorDown,
  MoreHorizontal,
  Plus,
  Search,
  Share,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
const iconUrl = '/landing/icon.png';
import { SITE } from '../lib/config';
import { useInAppBrowser, useMediaQuery, usePhoneDevice, useInstallPrompt, type ApkInfo, type Platform } from '../lib/hooks';
import { PlatformSwitch } from './Controls';
import { Phone } from './Phone';
import { AppIcon, EASE, SectionTitle, Reveal, btnGhost, btnPrimary, cx } from './ui';
import { useHydratedEntrance } from '../lib/hydration';
import { InstallStepContent } from './InstallStepContent';

/* ---------------- shared bits ---------------- */

function useCycle(n: number, ms: number, run: boolean) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (!run) return;
    const t = setTimeout(() => setI((p) => (p + 1) % n), ms);
    return () => clearTimeout(t);
  }, [i, n, ms, run]);
  return [i, setI] as const;
}

interface StepDef {
  title: string;
  body: ReactNode;
}

function StepList({ steps, active, onPick, ms }: { steps: StepDef[]; active: number; onPick: (i: number) => void; ms: number }) {
  return (
    <ol className="space-y-2">
      {steps.map((s, i) => {
        const on = i === active;
        return (
          <li key={s.title}>
            <button
              onClick={() => onPick(i)}
              className={cx(
                'relative w-full overflow-hidden rounded-[22px] p-4 text-left transition-all duration-300 sm:p-5',
                on ? 'bg-white shadow-[0_14px_40px_-18px_rgba(11,61,46,0.4)] ring-1 ring-black/[0.06]' : 'hover:bg-white/60',
              )}
            >
              <div className="flex items-center gap-3.5">
                <span
                  className={cx(
                    'grid h-8 w-8 shrink-0 place-items-center rounded-full text-[14px] font-bold transition-colors',
                    on ? 'bg-brand text-white' : i < active ? 'bg-brand/15 text-brand' : 'bg-black/[0.07] text-ink-3',
                  )}
                >
                  {i < active ? <Check size={16} strokeWidth={3} /> : i + 1}
                </span>
                <span className={cx('text-[17px] font-semibold tracking-tight', on ? 'text-ink' : 'text-ink-2')}>{s.title}</span>
              </div>
              <AnimatePresence initial={false}>
                {on && <InstallStepContent>{s.body}</InstallStepContent>}
              </AnimatePresence>
              {on && (
                <motion.span
                  key={`bar-${active}`}
                  initial={false}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: ms / 1000, ease: 'linear' }}
                  className="absolute inset-x-0 bottom-0 h-[3px] origin-left bg-gradient-to-r from-brand to-gold"
                />
              )}
            </button>
          </li>
        );
      })}
    </ol>
  );
}

const slide = {
  initial: { opacity: 0, y: 18, scale: 0.98 },
  animate: { opacity: 1, y: 0, scale: 1 },
  exit: { opacity: 0, y: -14, scale: 0.98 },
  transition: { duration: 0.4, ease: EASE },
};

/* ---------------- Android ---------------- */

function AndroidScreen({ step, apk }: { step: number; apk: ApkInfo }) {
  const entrance = useHydratedEntrance({
    from: { opacity: 0, y: 18, scale: 0.98 },
    to: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.45, ease: EASE } },
  });
  return (
    <motion.div initial={false} animate={entrance} className="relative h-full w-full overflow-hidden bg-gradient-to-b from-[#1d2b25] to-[#0a1210] text-white">
      <AnimatePresence mode="wait">
        <motion.div key={step} {...slide} className="absolute inset-0 px-4 pt-14">
          {step === 0 && (
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-widest text-white/50">Downloads</div>
              <div className="mt-3 rounded-[20px] bg-white/10 p-4 ring-1 ring-white/10">
                <div className="flex items-center gap-3">
                  <AppIcon size={42} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[13px] font-semibold">gsu-connect.apk</div>
                    <div className="text-[11px] text-white/55">gsuconnect.com</div>
                  </div>
                  <Download size={18} className="text-mint" />
                </div>
                <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/15">
                  <motion.div
                    className="h-full rounded-full bg-mint"
                    initial={false}
                    animate={{ width: '100%' }}
                    transition={{ duration: 2.4, ease: 'easeInOut' }}
                  />
                </div>
                <div className="mt-2 flex justify-between text-[10.5px] text-white/55">
                  <span>Downloading…</span>
                  <span>about {apk.sizeMb} MB</span>
                </div>
              </div>
            </div>
          )}
          {step === 1 && (
            <div className="mt-6 rounded-[28px] bg-[#e9efeb] p-5 text-ink">
              <div className="grid h-10 w-10 place-items-center rounded-full bg-brand/10 text-brand">
                <Smartphone size={20} />
              </div>
              <div className="mt-3 text-[17px] font-semibold leading-tight">Install unknown apps</div>
              <p className="mt-1.5 text-[11.5px] leading-snug text-ink-3">
                For your security, allow installs from this browser. This is a one-time switch.
              </p>
              <div className="mt-4 flex items-center justify-between rounded-2xl bg-white px-4 py-3">
                <span className="text-[12.5px] font-semibold">Allow from this source</span>
                <motion.span
                  className="relative block h-6 w-11 rounded-full"
                  initial={false}
                  animate={{ backgroundColor: '#0a7a4f' }}
                  transition={{ delay: 1, duration: 0.3 }}
                >
                  <motion.i
                    className="absolute top-[3px] block h-[18px] w-[18px] rounded-full bg-white shadow"
                    initial={false}
                    animate={{ left: 23 }}
                    transition={{ delay: 1, type: 'spring', stiffness: 400, damping: 22 }}
                  />
                </motion.span>
              </div>
            </div>
          )}
          {step === 2 && (
            <div className="mt-4">
              <div className="mb-3 flex items-center gap-2 rounded-2xl bg-white/10 px-3 py-2.5 text-[11px] ring-1 ring-white/10">
                <ShieldCheck size={16} className="shrink-0 text-mint" />
                <span className="text-white/80">
                  <b className="text-white">App scan recommended.</b> Tap Scan app. This is expected.
                </span>
              </div>
              <div className="rounded-[28px] bg-[#e9efeb] p-5 text-ink">
                <div className="flex items-center gap-3">
                  <AppIcon size={52} />
                  <div>
                    <div className="text-[16px] font-semibold leading-tight">GSU Connect</div>
                    <div className="text-[11px] text-ink-3">Do you want to install this app?</div>
                  </div>
                </div>
                <div className="mt-6 flex justify-end gap-2">
                  <span className="rounded-full px-4 py-2 text-[12.5px] font-semibold text-brand">Cancel</span>
                  <span className="relative rounded-full bg-brand px-5 py-2 text-[12.5px] font-semibold text-white">
                    <span className="absolute inset-0 animate-pulse-ring rounded-full bg-brand/60" />
                    <span className="relative">Install</span>
                  </span>
                </div>
              </div>
            </div>
          )}
          {step === 3 && (
            <div className="mt-8 rounded-[28px] bg-[#e9efeb] p-6 text-center text-ink">
              <motion.div initial={false} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 14 }} className="relative mx-auto w-fit">
                <AppIcon size={70} />
                <span className="absolute -bottom-1.5 -right-1.5 grid h-7 w-7 place-items-center rounded-full bg-brand-2 text-white ring-4 ring-[#e9efeb]">
                  <Check size={16} strokeWidth={3.5} />
                </span>
              </motion.div>
              <div className="mt-4 text-[17px] font-semibold">App installed</div>
              <div className="mt-5 flex justify-center gap-2">
                <span className="rounded-full px-4 py-2 text-[12.5px] font-semibold text-brand">Done</span>
                <span className="rounded-full bg-brand px-5 py-2 text-[12.5px] font-semibold text-white">Open</span>
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </motion.div>
  );
}

function AndroidPanel({ apk, phoneScale, run }: { apk: ApkInfo; phoneScale: number; run: boolean }) {
  const steps: StepDef[] = [
    {
      title: 'Download the file',
      body: (
        <>
          Tap <b className="text-ink">Download for Android</b>. If Android asks, allow the download from this browser.
        </>
      ),
    },
    {
      title: 'Allow installs from this browser',
      body: (
        <>
          If Android blocks the file, tap <b className="text-ink">Settings</b> and switch on{' '}
          <b className="text-ink">Allow from this source</b>.
        </>
      ),
    },
    {
      title: 'Open the file and scan if asked',
      body: (
        <>
          Open the download notification, or <b className="text-ink">Files → gsu-connect.apk</b>. If Google Play Protect
          says <i>App scan recommended</i>, tap <b className="text-ink">Scan app</b>, then continue.
        </>
      ),
    },
    { title: 'Tap Install, then Open', body: 'That’s it. Future updates arrive inside the app, so you won’t repeat these steps.' },
  ];
  const MS = 4200;
  const [i, setI] = useCycle(steps.length, MS, run);

  return (
    <div className="grid min-w-0 items-center gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-3">
          <a href={SITE.apkUrl} download className={btnPrimary}>
            <Download size={20} className="transition-transform group-hover:translate-y-0.5" />
            Download for Android
          </a>
        </div>
        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1.5 text-[13.5px] font-medium text-ink-3">
          <span>Version {apk.version}</span>
          <span>Android {SITE.fallback.minAndroid} or newer</span>
          <span>about {apk.sizeMb} MB</span>
          <a href={SITE.releasesPage} target="_blank" rel="noreferrer" className="inline-flex min-h-[44px] items-center text-brand underline-offset-4 hover:underline">
            SHA-256 on GitHub
          </a>
        </div>

        <div className="mt-7">
          <StepList steps={steps} active={i} onPick={setI} ms={MS} />
        </div>

        <div className="mt-5 flex gap-3 rounded-[22px] bg-gold-soft p-4 text-[14px] leading-relaxed text-gold-ink">
          <AlertTriangle size={20} className="mt-0.5 shrink-0" />
          <p>
            <b>Android may show an “unknown app” warning.</b> That is normal for any app installed outside Google Play. It
            is a standard check, not a problem with the file, and it can appear again on later updates.
          </p>
        </div>
      </div>

      <div className="flex justify-center">
        <Phone scale={phoneScale} variant="android" lightStatus>
          <AndroidScreen step={i} apk={apk} />
        </Phone>
      </div>
    </div>
  );
}

/* ---------------- iPhone ---------------- */

function IosScreen({ step }: { step: number }) {
  const apps = ['#ff9f0a', '#0a84ff', '#af52de', '#ff2d55', '#30b0c7', '#34c759', '#5e5ce6', '#ff6b35'];
  const entrance = useHydratedEntrance({
    from: { opacity: 0, y: 18, scale: 0.98 },
    to: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.45, ease: EASE } },
  });
  return (
    <motion.div initial={false} animate={entrance} className="relative h-full w-full overflow-hidden bg-white text-ink">
      <AnimatePresence mode="wait">
        <motion.div key={step === 3 ? 'home' : 'safari'} {...slide} className="absolute inset-0">
          {step < 3 ? (
            <div className="relative h-full bg-paper">
              <div className="wash absolute inset-0" />
              <div className="relative flex h-full flex-col items-center px-6 pt-24 text-center">
                <AppIcon size={70} />
                <div className="mt-4 text-[22px] font-semibold tracking-tight">GSU Connect</div>
                <div className="mt-1 text-[12px] text-ink-3">Campus life, finally in one place.</div>
                <div className="mt-5 rounded-full bg-brand px-5 py-2 text-[12px] font-semibold text-white">Add to Home Screen</div>
              </div>

              {/* Safari bar */}
              <div className="absolute inset-x-3 bottom-4 flex items-center gap-2">
                <div className="glass flex flex-1 items-center justify-center gap-1.5 rounded-full py-2.5 text-[11.5px] font-medium">
                  <Search size={12} className="text-ink-3" /> gsuconnect.com
                </div>
                <div className="relative">
                  {step === 1 && <span className="absolute inset-0 animate-pulse-ring rounded-full bg-sky/50" />}
                  <div
                    className={cx(
                      'glass relative grid h-[38px] w-[38px] place-items-center rounded-full transition-colors',
                      step === 1 && 'ring-2 ring-sky',
                    )}
                  >
                    <Share size={16} className={step === 1 ? 'text-sky' : 'text-ink'} />
                  </div>
                </div>
              </div>

              {/* share sheet */}
              <AnimatePresence>
                {step === 2 && (
                  <>
                    <motion.div initial={false} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-black/30" />
                    <motion.div
                      initial={false}
                      animate={{ y: 0 }}
                      exit={{ y: '100%' }}
                      transition={{ type: 'spring', stiffness: 220, damping: 28 }}
                      className="absolute inset-x-0 bottom-0 rounded-t-[26px] bg-[#f2f2f7] p-3 pb-6"
                    >
                      <div className="mx-auto mb-3 h-1 w-9 rounded-full bg-black/15" />
                      <div className="flex items-center gap-2.5 px-1 pb-3">
                        <AppIcon size={34} />
                        <div className="leading-tight">
                          <div className="text-[12.5px] font-semibold">GSU Connect</div>
                          <div className="text-[10.5px] text-ink-3">gsuconnect.com</div>
                        </div>
                      </div>
                      <div className="overflow-hidden rounded-2xl bg-white text-[12.5px]">
                        {[
                          { l: 'Copy', i: <Copy size={15} /> },
                          { l: 'Add to Bookmarks', i: <BookmarkPlus size={15} /> },
                          { l: 'Add to Home Screen', i: <Plus size={15} />, hi: true },
                          { l: 'Find on Page', i: <Search size={15} /> },
                        ].map((r, k) => (
                          <div
                            key={r.l}
                            className={cx(
                              'flex items-center justify-between px-3.5 py-2.5',
                              k > 0 && 'border-t border-black/[0.07]',
                              r.hi && 'bg-sky/10 font-semibold text-sky',
                            )}
                          >
                            {r.l}
                            {r.i}
                          </div>
                        ))}
                      </div>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>
          ) : (
            <div className="relative h-full bg-gradient-to-b from-[#3a6df0] via-[#7d5cf0] to-[#f08a5d] pt-16">
              <div className="grid grid-cols-4 gap-x-3 gap-y-5 px-5">
                {apps.map((c) => (
                  <div key={c} className="mx-auto h-[46px] w-[46px] rounded-[12px] opacity-90" style={{ background: c }} />
                ))}
                <motion.div
                  initial={false}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: 'spring', stiffness: 260, damping: 13, delay: 0.25 }}
                  className="relative mx-auto"
                >
                  <span className="absolute inset-0 animate-pulse-ring rounded-[12px] bg-white/60" />
                  <AppIcon size={46} className="relative" />
                  <div className="mt-1 text-center text-[8.5px] font-medium text-white">GSU Connect</div>
                </motion.div>
              </div>
              <div className="absolute inset-x-4 bottom-4 flex justify-around rounded-[26px] bg-white/25 p-3 backdrop-blur-xl">
                {[0, 1, 2, 3].map((k) => (
                  <div key={k} className="h-[46px] w-[46px] rounded-[12px] bg-white/60" />
                ))}
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </motion.div>
  );
}

function IosPanel({ phoneScale, run }: { phoneScale: number; run: boolean }) {
  const [copied, setCopied] = useState(false);
  const inApp = useInAppBrowser();
  const steps: StepDef[] = [
    {
      title: 'Open gsuconnect.com in Safari',
      body: 'Chrome, Edge and Firefox on iPhone work too. If you opened this link inside Instagram, WhatsApp or TikTok, tap ••• and choose “Open in Browser” first.',
    },
    {
      title: 'Tap Share',
      body: (
        <>
          It’s the square with the arrow. In Safari’s newer layout, tap <MoreHorizontal size={14} className="inline -mt-0.5" />{' '}
          first, then <b className="text-ink">Share</b>.
        </>
      ),
    },
    {
      title: 'Choose Add to Home Screen',
      body: (
        <>
          Scroll the list if you can’t see it. Keep <b className="text-ink">Open as Web App</b> switched on.
        </>
      ),
    },
    { title: 'Tap Add. Done.', body: 'GSU Connect now sits on your Home Screen and opens full-screen, like any other app.' },
  ];
  const MS = 4200;
  const [i, setI] = useCycle(steps.length, MS, run);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText('https://gsuconnect.com');
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      /* ignore */
    }
  };

  return (
    <div className="grid min-w-0 items-center gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
      <div className="min-w-0">
        {inApp && (
          <div className="mb-5 flex gap-3 rounded-[22px] bg-coral/10 p-4 text-[14px] leading-relaxed text-[#b42318]">
            <Info size={20} className="mt-0.5 shrink-0" />
            <p>
              <b>Add to Home Screen only works in Safari.</b> You’re in WhatsApp or Instagram’s browser — tap ••• and open
              this link in Safari first.
            </p>
          </div>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <button onClick={copy} className={btnPrimary}>
            {copied ? <Check size={18} /> : <Copy size={18} />}
            {copied ? 'Link copied' : 'Copy link for Safari'}
          </button>
        </div>
        <p className="mt-4 text-[13.5px] font-medium text-ink-3">
          No App Store, no download, no cost. It’s the same GSU Connect, installed from your browser.
        </p>
        <div className="mt-7">
          <StepList steps={steps} active={i} onPick={setI} ms={MS} />
        </div>
      </div>
      <div className="flex justify-center">
        <Phone scale={phoneScale}>
          <IosScreen step={i} />
        </Phone>
      </div>
    </div>
  );
}

/* ---------------- Desktop ---------------- */

function DesktopPanel() {
  const phone = usePhoneDevice();
  const { canInstall, install } = useInstallPrompt();
  return (
    <div className="grid min-w-0 items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="min-w-0">
        <h3 className="break-words font-serif text-[clamp(1.8rem,3.2vw,2.6rem)] font-medium leading-[1.05] tracking-[-0.02em]">
          Open it in a browser, or take it on your phone.
        </h3>
        <p className="mt-3 min-w-0 max-w-md break-words text-[16px] leading-relaxed text-ink-3">
          It runs in Chrome, Edge, Safari and Firefox. Open it here, or scan the code and set it up on your phone.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          {!phone && (
            <a href={SITE.webAppUrl} className={btnPrimary}>
              <Globe size={19} /> Open the web app
            </a>
          )}
          {!phone && canInstall && (
            <button onClick={install} className={btnGhost}>
              <MonitorDown size={19} /> Install app
            </button>
          )}
        </div>
        {!canInstall && (
          <p className="mt-4 flex items-start gap-2 text-[13.5px] leading-relaxed text-ink-3">
            <Info size={16} className="mt-0.5 shrink-0" />
            In Chrome or Edge, look for the install icon at the right of the address bar to run it in its own window.
          </p>
        )}
        <ul className="mt-8 grid gap-3 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
          {[
            ['1', 'Open your camera'],
            ['2', 'Point it at the code'],
            ['3', 'Follow the steps for your phone'],
          ].map(([n, t]) => (
            <li key={n} className="flex min-w-0 items-center gap-3 rounded-2xl bg-white p-3.5 text-[14px] font-semibold ring-1 ring-black/[0.06]">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-brand text-[13px] text-white">{n}</span>
              <span className="min-w-0 break-words">{t}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="flex min-w-0 w-full justify-center">
        <div className="w-full min-w-0 max-w-[420px] overflow-hidden rounded-[22px] bg-white shadow-[0_40px_80px_-30px_rgba(11,61,46,0.45)] ring-1 ring-black/10">
          <div className="flex items-center gap-2 border-b border-black/[0.07] bg-[#f1f3f1] px-4 py-3">
            <i className="h-3 w-3 rounded-full bg-[#ff5f57]" />
            <i className="h-3 w-3 rounded-full bg-[#febc2e]" />
            <i className="h-3 w-3 rounded-full bg-[#28c840]" />
            <div className="ml-3 flex-1 rounded-full bg-white px-3 py-1 text-center text-[11.5px] text-ink-3">gsuconnect.com/download</div>
          </div>
          <div className="wash relative flex min-w-0 flex-col items-center px-3 pb-9 pt-8 sm:px-8">
            <p className="mb-5 max-w-full break-words text-center font-mono text-[12px] font-medium uppercase tracking-[0.14em] text-brand">Scan to set it up on your phone</p>
            <div className="relative max-w-full rounded-[26px] bg-white p-3 shadow-[0_20px_50px_-20px_rgba(11,61,46,0.5)] ring-1 ring-black/[0.06] sm:p-5">
              <QRCodeSVG
                value={SITE.landingUrl}
                size={216}
                level="H"
                fgColor="#0b3d2e"
                bgColor="#ffffff"
                imageSettings={{ src: iconUrl, height: 48, width: 48, excavate: true }}
              />
              <div className="pointer-events-none absolute inset-5 overflow-hidden rounded-xl">
                <div className="h-1/2 animate-scan">
                  <div className="h-[3px] w-full rounded-full bg-gradient-to-r from-transparent via-brand-2 to-transparent shadow-[0_0_18px_4px_rgba(18,165,108,0.55)]" />
                </div>
              </div>
            </div>
            <p className="mt-5 text-center text-[13.5px] text-ink-3">
              Opens this page on your phone,
              <br />
              with the right install steps.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------------- Section ---------------- */

const TABS: Array<{ k: Platform; label: string; sub: string; icon: typeof Apple }> = [
  { k: 'android', label: 'Android', sub: 'Native app (APK)', icon: Smartphone },
  { k: 'ios', label: 'iPhone', sub: 'Add to Home Screen', icon: Apple },
  { k: 'desktop', label: 'Computer', sub: 'Browser or QR code', icon: MonitorDown },
];

export function Install({
  platform,
  setPlatform,
  detected,
  apk,
}: {
  platform: Platform;
  setPlatform: (p: Platform) => void;
  detected: Platform;
  apk: ApkInfo;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { margin: '-20% 0px -20% 0px' });
  // Server HTML and the first client render stay at the small scale; the real
  // breakpoint is measured after hydration so the prerender never disagrees.
  const wide = useMediaQuery('(min-width: 1024px)');
  const phoneScale = wide ? 0.95 : 0.85;

  return (
    <section id="install" className="relative bg-white px-5 py-24 sm:py-32">
      <SectionTitle
        eyebrow="Get GSU Connect"
        title={
          <>
            Installed in
            <br />
            <span className="italic">about a minute.</span>
          </>
        }
        sub="Pick your device. There’s no Play Store or App Store step and it costs nothing. Whichever route you take, you get the same GSU Connect."
      />

      <Reveal className="mx-auto mt-12 max-w-6xl">
        <div className="mb-6 flex flex-col items-center gap-3">
          <div className="hidden sm:block">
            <PlatformSwitch value={platform} onChange={setPlatform} id="install" />
          </div>
          <div className="grid w-full max-w-xl grid-cols-3 gap-2 sm:hidden">
            {TABS.map((t) => (
              <button
                key={t.k}
                onClick={() => setPlatform(t.k)}
                className={cx(
                  'flex min-h-[44px] flex-col items-center justify-center gap-1 rounded-2xl py-3 text-[13px] font-semibold transition-all',
                  platform === t.k ? 'bg-brand text-white shadow-lg shadow-brand/30' : 'bg-paper text-ink-2',
                )}
              >
                <t.icon size={18} />
                {t.label}
              </button>
            ))}
          </div>
          <AnimatePresence mode="wait">
            <motion.p
              key={platform + (platform === detected)}
              initial={false}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="flex items-center gap-2 text-[13.5px] font-medium text-ink-3"
            >
              {platform === detected && (
                <span className="rounded-full bg-brand/10 px-2.5 py-0.5 text-[11.5px] font-bold uppercase tracking-wider text-brand">
                  Recommended for your device
                </span>
              )}
              {TABS.find((t) => t.k === platform)?.sub}
            </motion.p>
          </AnimatePresence>
        </div>

        <div
          ref={ref}
          className="wash relative overflow-hidden rounded-[36px] bg-paper p-5 ring-1 ring-black/[0.07] sm:p-9 lg:p-12"
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={platform}
              initial={false}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -16 }}
              transition={{ duration: 0.45, ease: EASE }}
            >
              {platform === 'android' && <AndroidPanel apk={apk} phoneScale={phoneScale} run={inView} />}
              {platform === 'ios' && <IosPanel phoneScale={phoneScale} run={inView} />}
              {platform === 'desktop' && <DesktopPanel />}
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <div className="flex gap-4 rounded-[26px] bg-paper p-6">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-brand/10 text-brand">
              <ShieldCheck size={22} />
            </span>
            <div>
              <h4 className="text-[17px] font-semibold tracking-tight">Why isn’t it on the Play Store?</h4>
              <p className="mt-1 text-[14.5px] leading-relaxed text-ink-3">
                We’re independent and student-run, so for now we share the file directly. The APK is signed with a permanent key,
                and every release publishes a SHA-256 checksum so the app can verify an update before installing it.
              </p>
            </div>
          </div>
          <div className="flex gap-4 rounded-[26px] bg-paper p-6">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gold/25 text-gold-ink">
              <ChevronRight size={22} />
            </span>
            <div>
              <h4 className="text-[17px] font-semibold tracking-tight">Which one should I pick?</h4>
              <p className="mt-1 text-[14.5px] leading-relaxed text-ink-3">
                On Android, the app is the smoothest. On iPhone, use Add to Home Screen. On a laptop, just open it in your browser.
                It’s one account, so everything follows you across devices.
              </p>
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
