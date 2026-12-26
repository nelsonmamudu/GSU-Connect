import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  BellOff,
  BellRing,

  Camera,
  Check,
  ChevronLeft,
  Image as ImageIcon,
  Lock,
  MapPin,
  Mic,
  Trophy,
  Sparkles as SparklesIcon,
  Star,
  Cpu,
  BookOpen,
  Flame,
  Heart,
  Users,
  Zap,
  Plus,
  Share,
  Sparkles,
  CheckCircle2,
  ShoppingBag,
} from 'lucide-react';
import type { AppUser } from '../../types';
import { UserAvatar } from '../UserAvatar';
import { BrandCap } from '../ui/BrandCap';
import { DsConfetti } from '../system/icons';
import { TabBar } from '../shell/TabBar';
import { haptic } from '../../lib/haptics';
import { catalogueFor, cleanTypedCode, preselectedCodes } from '../../lib/courseCatalogue';
import {
  HOSTELS,
  INTERESTS,
  markFeedSetupDone,
  refusedKind,
  readFeedSetup,
  writeFeedSetup,
  type FeedSetupStep,
} from '../../lib/feedSetup';
import { currentPushState, pushEnable, type PushState } from '../../lib/push';
import { NotoEmoji } from '../ui/NotoEmoji';
import { updateOwnStudyProfile } from '../../services/supabaseService';

/**
 * Chapter 03 · Fill my feed & permissions — design screens 57–68.
 *
 * The flow the design draws between an approved account and Home: the courses
 * you take, what you are into, five people to connect with, the notification
 * pitch, then the reward screen. Everything it collects is real: the courses go
 * to `profiles.study_courses` (the Study Library's own field), the connections
 * are the local graph the Connections tab filters by, and the interests and
 * hostel stay on this phone because the schema has no column for them yet.
 *
 * The four permission screens are the design's iOS alerts. Where the browser
 * can really ask, the Allow button really asks (push via the service worker,
 * camera via getUserMedia, location via geolocation). Where it cannot — the
 * photo picker has no permission API on the web — the row says what the phone
 * does instead of pretending.
 */

type Step = FeedSetupStep;

interface FillMyFeedProps {
  currentUser: AppUser;
  /** The approved directory the suggestion list is drawn from. */
  people: AppUser[];
  /** Called when the flow finishes, is skipped, or the student lands on Home. */
  onDone: () => void;
  /** Capture/deep-link entry: open straight on one of the design's screens. */
  startAt?: Step;
  /** “Wrong?” on the read-only department row opens the real profile editor. */
  onEditProfile?: () => void;
}

const L2 = 'var(--ink-2)';
const LINE = 'var(--line)';
const ACC = 'var(--brand)';
const FILL = 'var(--fill)';

/**
 * Interest bubbles draw the design's own emoji, from the Noto pack
 * (`components/ui/NotoEmoji`). Written as escapes so no literal emoji enters the
 * source: the guardrail that keeps interface emoji out still holds, and these
 * are artwork the student taps, not chrome.
 */
// emoji-allow: user-content — the twelve interest bubbles are artwork, not chrome.
const INTEREST_EMOJI: Record<string, string> = { football: '\u{26BD}', music: '\u{1F3B5}', memes: '\u{1F602}', tech: '\u{1F4BB}', study: '\u{1F4DA}', movies: '\u{1F3AC}', fashion: '\u{1F457}', food: '\u{1F354}', faith: '\u{1F64F}', business: '\u{1F4BC}', gaming: '\u{1F3AE}', debate: '\u{1F5E3}' };

const Page: React.FC<{ children: React.ReactNode; center?: boolean }> = ({ children, center }) => (
  <div
    className="fixed inset-0 z-[70] overflow-y-auto bg-bg text-ink"
    style={{ WebkitOverflowScrolling: 'touch' }}
  >
    <div
      className={`mx-auto flex w-full max-w-xl flex-col pb-32${center ? ' min-h-screen justify-center' : ''}`}
      style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 10px)' }}
    >
      {children}
    </div>
  </div>
);

const NavBar: React.FC<{ onBack?: () => void; onSkip?: () => void; label?: string }> = ({
  onBack,
  onSkip,
  label,
}) => (
  <div className="relative flex h-12 shrink-0 items-center justify-between px-4">
    <div className="z-10 flex items-center">
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          aria-label="Back"
          className="hit-44 -ml-2 flex items-center gap-0.5 text-[17px]"
          style={{ color: ACC }}
        >
          <ChevronLeft size={26} strokeWidth={2.6} aria-hidden="true" />
          {label ?? null}
        </button>
      )}
    </div>
    <div className="z-10 flex items-center justify-end">
      {onSkip && (
        <button type="button" onClick={onSkip} className="hit-44 -mr-2 px-2 text-base" style={{ color: L2 }}>
          Skip
        </button>
      )}
    </div>
  </div>
);

const StepBar: React.FC<{ index: number }> = ({ index }) => (
  <div className="flex shrink-0 gap-1.5 px-5">
    {[0, 1, 2, 3].map((i) => (
      <span
        key={i}
        className="h-1 flex-1 rounded-full"
        style={{ background: i <= index ? ACC : 'var(--fill-2)' }}
      />
    ))}
  </div>
);

const Head: React.FC<{ title: string; sub?: string; top?: number }> = ({ title, sub, top = 14 }) => (
  <div className="shrink-0 px-6" style={{ paddingTop: top }}>
    <h1 className="t-title">{title}</h1>
    {sub && (
      <p className="mt-1.5 text-base leading-snug" style={{ color: L2 }}>
        {sub}
      </p>
    )}
  </div>
);

/**
 * The design floats the action row over the scroll (Foot sits at the phone's
 * bottom edge, content scrolls under it), so a long course list still ends with
 * a reachable Continue instead of pushing it below the fold.
 */
const Foot: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="pointer-events-none fixed inset-x-0 bottom-0 z-[75]">
    <div className="pointer-events-auto mx-auto w-full max-w-xl space-y-2.5 bg-bg px-5 pb-5 pt-3">
      {children}
    </div>
  </div>
);

const Btn: React.FC<{
  children: React.ReactNode;
  onClick?: () => void;
  tone?: 'fill' | 'gray' | 'plain' | 'white';
  size?: 'lg' | 'sm';
  disabled?: boolean;
  full?: boolean;
  icon?: React.ReactNode;
}> = ({ children, onClick, tone = 'fill', size = 'lg', disabled, full = true, icon }) => {
  const base = size === 'sm' ? 'h-8 whitespace-nowrap px-3.5 text-[13px]' : 't-head h-[52px] px-6';
  const look: Record<string, React.CSSProperties> = {
    fill: { background: 'var(--brand-fill)', color: 'var(--on-brand)' },
    gray: { background: FILL, color: 'var(--ink)' },
    plain: { background: 'transparent', color: ACC },
    white: { background: '#ffffff', color: '#0b0f0d' },
  };
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`${base} ${full ? 'w-full' : 'w-fit shrink-0'} flex items-center justify-center gap-2 rounded-full font-semibold transition active:scale-[0.99] disabled:opacity-40`}
      style={look[tone]}
    >
      {icon}
      {children}
    </button>
  );
};

const Hero: React.FC<{
  icon: React.ReactNode;
  title: string;
  sub?: string;
  tone?: 'orange' | 'gold' | 'blue' | 'indigo' | 'red' | 'acc';
}> = ({ icon, title, sub, tone = 'acc' }) => {
  const ramps: Record<string, string> = {
    acc: 'linear-gradient(150deg,#2bd68c,#00875a)',
    orange: 'linear-gradient(150deg,#ffb340,#ff7a00)',
    gold: 'linear-gradient(150deg,#ffd45c,#f5a300)',
    blue: 'linear-gradient(150deg,#38bdf8,#007aff)',
    indigo: 'linear-gradient(150deg,#8b5cf6,#5856d6)',
    red: 'linear-gradient(150deg,#ff6a5f,#ff3b30)',
  };
  return (
    <div className="flex flex-col items-center px-8 text-center">
      <div
        className="flex h-[104px] w-[104px] items-center justify-center rounded-[32px] text-white"
        style={{ background: ramps[tone], boxShadow: '0 18px 30px -12px rgba(0,0,0,0.35)' }}
      >
        {icon}
      </div>
      <div className="t-t1 mt-6">{title}</div>
      {sub && (
        <div className="mt-2 text-base leading-snug" style={{ color: L2 }}>
          {sub}
        </div>
      )}
    </div>
  );
};

/** The design's iOS alert, drawn over the dimmed screen behind it. */
const Alert: React.FC<{
  title: string;
  message: string;
  allowLabel: string;
  denyLabel: string;
  onAllow: () => void;
  onDeny: () => void;
}> = ({ title, message, allowLabel, denyLabel, onAllow, onDeny }) => (
  <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/40 px-6">
    <div
      className="w-[288px] overflow-hidden rounded-3xl text-center"
      style={{ background: 'var(--bar)', backdropFilter: 'blur(24px)' }}
      role="alertdialog"
      aria-label={title}
    >
      <div className="px-5 pb-5 pt-6">
        <div className="text-[17px] font-semibold leading-snug">{title}</div>
        <div className="mt-1 text-sm leading-snug">{message}</div>
      </div>
      <div className="flex">
        <button
          type="button"
          onClick={onDeny}
          className="flex h-12 flex-1 items-center justify-center border-t text-[17px]"
          style={{ borderColor: LINE, color: ACC, borderRightWidth: 0.5 }}
        >
          {denyLabel}
        </button>
        <button
          type="button"
          onClick={onAllow}
          className="flex h-12 flex-1 items-center justify-center border-t text-[17px] font-semibold"
          style={{ borderColor: LINE, color: ACC }}
        >
          {allowLabel}
        </button>
      </div>
    </div>
  </div>
);

const Chip: React.FC<{ children: React.ReactNode; on: boolean; onClick: () => void }> = ({
  children,
  on,
  onClick,
}) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={on}
    className="hit-44 h-10 shrink-0 rounded-full px-3 text-sm font-semibold transition"
    style={on ? { background: 'var(--ink)', color: 'var(--bg)' } : { background: FILL, color: 'var(--ink)' }}
  >
    {children}
  </button>
);

/** The permission screens share one shell: a hero, dimmed, under the alert. */
const PermissionHost: React.FC<{
  icon: React.ReactNode;
  title: string;
  sub: string;
  tone: 'orange' | 'blue' | 'indigo' | 'red';
  alert: React.ReactNode;
}> = ({ icon, title, sub, tone, alert }) => (
  <Page center>
    <div className="flex flex-col items-center justify-center px-8 text-center">
      <Hero icon={icon} title={title} sub={sub} tone={tone} />
    </div>
    {alert}
  </Page>
);

export const FillMyFeed: React.FC<FillMyFeedProps> = ({
  currentUser,
  people,
  onDone,
  startAt,
  onEditProfile,
}) => {
  const stored = useMemo(() => readFeedSetup(), []);
  const [step, setStep] = useState<Step>(startAt ?? 'courses');
  /** Which permission was actually refused, so 68 shows that one card and no other. */
  const [deniedKind, setDeniedKind] = useState<'mic' | 'photos' | 'location'>(() => refusedKind());
  const [courses, setCourses] = useState<string[]>(() =>
    stored.courses.length
      ? stored.courses
      : preselectedCodes(currentUser.department, currentUser.level, currentUser.studyCourses ?? [])
  );
  const [typedCode, setTypedCode] = useState('');
  const [hostel, setHostel] = useState(stored.hostel);
  const [interests, setInterests] = useState<string[]>(stored.interests);
  const [connections, setConnections] = useState<string[]>(stored.connections);
  const [pushState, setPushState] = useState<PushState>(() => currentPushState());
  const [device, setDevice] = useState<'iphone' | 'android'>('iphone');
  const [busy, setBusy] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
    if (/Android/i.test(ua)) setDevice('android');
  }, []);

  const offered = useMemo(
    () => catalogueFor(currentUser.department, currentUser.level),
    [currentUser.department, currentUser.level]
  );

  const knownCodes = useMemo(() => {
    const extra = (currentUser.studyCourses ?? []).filter((code) => !offered.some((c) => c.code === code));
    return [
      ...offered,
      ...extra.map((code) => ({ code, title: 'On your profile', level: '' })),
    ];
  }, [offered, currentUser.studyCourses]);

  const suggestions = useMemo(() => {
    const others = people.filter((person) => person.uid !== currentUser.uid);
    const rank = (person: AppUser) => (person.department === currentUser.department ? 0 : 1);
    return [...others].sort((a, b) => rank(a) - rank(b)).slice(0, 6);
  }, [people, currentUser.uid, currentUser.department]);

  /** Save what the step collected, then move on. */
  const remember = useCallback(
    (patch: Parameters<typeof writeFeedSetup>[0], next: Step) => {
      writeFeedSetup(patch);
      setStep(next);
    },
    []
  );

  const finish = useCallback(
    async (where: Step = 'done') => {
      markFeedSetupDone({ courses, interests, hostel, connections });
      if (currentUser.uid && courses.length) {
        try {
          await updateOwnStudyProfile(currentUser.uid, courses.slice(0, 8), '');
        } catch {
          /* The local copy is already saved; the profile sync retries on the next edit. */
        }
      }
      setStep(where);
    },
    [courses, interests, hostel, connections, currentUser.uid]
  );

  const skipAll = useCallback(() => {
    markFeedSetupDone({ courses, interests, hostel, connections });
    onDone();
  }, [courses, interests, hostel, connections, onDone]);

  const toggleCourse = (code: string) =>
    setCourses((list) => (list.includes(code) ? list.filter((c) => c !== code) : [...list, code]));

  const toggleInterest = (id: string) =>
    setInterests((list) => (list.includes(id) ? list.filter((i) => i !== id) : [...list, id]));

  const toggleConnection = (uid: string) =>
    setConnections((list) => (list.includes(uid) ? list.filter((u) => u !== uid) : [...list, uid]));

  const askPush = useCallback(async () => {
    setBusy(true);
    try {
      const result = await pushEnable();
      const next = currentPushState();
      if (mounted.current) setPushState(next);
      if (!result.ok && (result.reason === 'denied' || result.reason === 'failed')) {
        setStep('push-off');
        return;
      }
    } catch {
      /* A declined prompt is a state, not an error: carry on to the feed. */
    } finally {
      if (mounted.current) setBusy(false);
    }
    await finish('done');
  }, [finish]);

  const askCamera = useCallback(async () => {
    setBusy(true);
    try {
      const stream = await navigator.mediaDevices?.getUserMedia?.({ video: true });
      stream?.getTracks().forEach((track) => track.stop());
    } catch {
      if (mounted.current) {
        setDeniedKind('mic');
        setStep('denied');
      }
      return;
    } finally {
      if (mounted.current) setBusy(false);
    }
    await finish('done');
  }, [finish]);

  const askLocation = useCallback(async () => {
    setBusy(true);
    await new Promise<void>((resolve) => {
      if (!navigator.geolocation) {
        resolve();
        return;
      }
      navigator.geolocation.getCurrentPosition(
        () => resolve(),
        () => resolve(),
        { timeout: 8000, maximumAge: 60000 }
      );
    });
    if (mounted.current) setBusy(false);
    await finish('done');
  }, [finish]);

  /* ------------------------------------------------------------------ */
  /* Screens                                                             */
  /* ------------------------------------------------------------------ */

  if (step === 'perm-push') {
    return (
      <PermissionHost
        icon={<BellRing size={52} strokeWidth={1.8} aria-hidden="true" />}
        title="Notifications"
        sub="Class reminders, notices and replies."
        tone="orange"
        alert={
          <Alert
            title="“GSU Connect” Would Like to Send You Notifications"
            message="Notifications may include alerts, sounds and icon badges. You can fine-tune these in Settings."
            denyLabel="Don’t Allow"
            allowLabel="Allow"
            onAllow={() => {
              haptic('light');
              void askPush();
            }}
            onDeny={() => {
              haptic('light');
              void finish('done');
            }}
          />
        }
      />
    );
  }

  if (step === 'perm-camera') {
    return (
      <PermissionHost
        icon={<Camera size={52} strokeWidth={1.8} aria-hidden="true" />}
        title="Camera access"
        sub="To post Moments and scan QR codes."
        tone="blue"
        alert={
          <Alert
            title="“GSU Connect” Would Like to Access the Camera"
            message="Take photos and video for Moments, Clips and your profile picture."
            denyLabel="Don’t Allow"
            allowLabel="Allow"
            onAllow={() => {
              haptic('light');
              void askCamera();
            }}
            onDeny={() => {
            haptic('light');
              setDeniedKind('mic');
              setStep('denied');
            }}
          />
        }
      />
    );
  }

  if (step === 'perm-photos') {
    return (
      <PermissionHost
        icon={<ImageIcon size={52} strokeWidth={1.8} aria-hidden="true" />}
        title="Photo library"
        sub="Share photos and videos from your gallery."
        tone="indigo"
        alert={
          <Alert
            title="“GSU Connect” Would Like to Access Your Photos"
            message="Choose which photos to share. You stay in control of what the app can see."
            denyLabel="Don’t Allow"
            allowLabel="Allow"
            onAllow={() => {
              haptic('light');
              // The web has no photo-library permission: the picker asks itself.
              void finish('done');
            }}
            onDeny={() => {
              haptic('light');
              setDeniedKind('photos');
              setStep('denied');
            }}
          />
        }
      />
    );
  }

  if (step === 'perm-location') {
    return (
      <PermissionHost
        icon={<MapPin size={52} strokeWidth={1.8} aria-hidden="true" />}
        title="Location"
        sub="Optional: confirm you’re in class when checking in."
        tone="red"
        alert={
          <Alert
            title="Allow “GSU Connect” to use your location?"
            message="Used only when you check in to a class. Never shared with other students."
            denyLabel="Don’t Allow"
            allowLabel="Allow While Using"
            onAllow={() => {
              haptic('light');
              void askLocation();
            }}
            onDeny={() => {
              haptic('light');
              setDeniedKind('location');
              setStep('denied');
            }}
          />
        }
      />
    );
  }

  if (step === 'push-off') {
    return (
      <Page>
        <NavBar />
        <div className="mx-4 mt-2 rounded-[20px] p-4" style={{ background: 'rgba(245,163,0,0.15)' }}>
          <div
            className="flex items-center gap-2 text-sm font-bold"
            style={{ color: 'var(--gold-ink)' }}
          >
            <BellOff size={18} aria-hidden="true" /> Notifications are off
          </div>
          <p className="mt-1 text-sm leading-snug">
            You’ll miss messages, class changes and replies. Turn them on in your phone’s Settings.
          </p>
          <div className="mt-2.5 flex gap-2">
            <Btn
              size="sm"
              full={false}
              onClick={() => {
                haptic('light');
                void import('../../lib/push')
                  .then((p) => p.nativeSettingsOpener())
                  .catch(() => undefined);
              }}
            >
              Open Settings
            </Btn>
            <Btn size="sm" tone="gray" full={false} onClick={onDone}>
              Maybe later
            </Btn>
          </div>
        </div>
        <div
          className="mx-4 mt-3 rounded-2xl p-3.5 text-xs"
          style={{ background: FILL, color: L2 }}
        >
          Settings › GSU Connect › Notifications › Allow Notifications
        </div>
        <div className="mt-auto">
          <TabBar
            activeTab="pulse"
            onSelect={() => undefined}
            onCreate={() => undefined}
            unreadChats={0}
          />
        </div>
      </Page>
    );
  }

  if (step === 'denied') {
    const rows = [
      {
        kind: 'mic' as const,
        icon: <Mic size={21} aria-hidden="true" />,
        title: 'Microphone is off',
        body: 'Voice notes, voice posts and Clips with sound can’t record.',
        action: 'Type a message instead',
        colour: 'var(--red)',
      },
      {
        kind: 'photos' as const,
        icon: <ImageIcon size={21} aria-hidden="true" />,
        title: 'Photos are off',
        body: 'You can’t pick from your library. You can still take a new photo.',
        action: 'Use the camera',
        colour: 'var(--sky)',
      },
      {
        kind: 'location' as const,
        icon: <MapPin size={21} aria-hidden="true" />,
        title: 'Location is off',
        body: 'Check-in and Near you are limited. Enter your class code instead.',
        action: 'Type a code',
        colour: 'var(--gold)',
      },
    ];
    const current = rows.find((row) => row.kind === deniedKind) ?? rows[0];
    return (
      <Page>
        <NavBar />
        <div className="mx-5 mt-2 space-y-3">
          {[current].map((row) => (
            <div
              key={row.title}
              className="rounded-[22px] p-4"
              style={{ background: 'var(--surface)', boxShadow: '0 0 0 0.5px var(--line)' }}
            >
              <div className="flex items-center gap-3">
                <span
                  className="flex h-10 w-10 items-center justify-center rounded-xl text-white"
                  style={{ background: row.colour }}
                >
                  {row.icon}
                </span>
                <span className="text-[17px] font-semibold">{row.title}</span>
              </div>
              <p className="mt-2 text-sm leading-snug" style={{ color: L2 }}>
                {row.body}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Btn
                  size="sm"
                  full={false}
                  onClick={() => {
                    haptic('light');
                    void import('../../lib/push')
                      .then((p) => p.nativeSettingsOpener())
                      .catch(() => undefined);
                  }}
                >
                  Open Settings
                </Btn>
                <Btn size="sm" tone="gray" full={false} onClick={onDone}>
                  {row.action}
                </Btn>
              </div>
            </div>
          ))}
        </div>
      </Page>
    );
  }

  if (step === 'add-to-home') {
    const steps =
      device === 'iphone'
        ? [
            { icon: <Share size={20} aria-hidden="true" />, text: 'Tap Share in Safari’s toolbar' },
            { icon: <Plus size={20} aria-hidden="true" />, text: 'Scroll and choose ‘Add to Home Screen’' },
            { icon: <CheckCircle2 size={20} aria-hidden="true" />, text: 'Tap Add, then open GSU Connect from your home screen' },
          ]
        : [
            { icon: <Plus size={20} aria-hidden="true" />, text: 'Open the ⋮ menu in Chrome' },
            { icon: <Share size={20} aria-hidden="true" />, text: 'Choose ‘Add to Home screen’' },
            { icon: <CheckCircle2 size={20} aria-hidden="true" />, text: 'Tap Install, then open GSU Connect from your home screen' },
          ];
    return (
      <Page>
        <div
          className="mx-5 mt-10 flex items-center gap-3 rounded-3xl p-4"
          style={{ background: 'var(--surface)', boxShadow: '0 0 0 0.5px var(--line)' }}
        >
          <span
            className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl"
            style={{ background: 'linear-gradient(150deg,#17c98a,#00613f)', color: '#fff' }}
          >
            <BrandCap className="h-7 w-7" />
          </span>
          <div>
            <div className="text-lg font-bold">GSU Connect</div>
            <div className="text-xs" style={{ color: L2 }}>
              Opens like an app. Full screen, no browser bar.
            </div>
          </div>
        </div>
        <div className="mx-5 mt-5 space-y-2.5">
          {steps.map((row, index) => (
            <div key={row.text} className="flex items-center gap-3 rounded-[18px] p-3.5" style={{ background: FILL }}>
              <span
                className="flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold text-white"
                style={{ background: 'var(--brand-fill)' }}
              >
                {index + 1}
              </span>
              <span className="flex-1 text-sm font-medium">{row.text}</span>
              <span style={{ color: ACC }}>{row.icon}</span>
            </div>
          ))}
        </div>
        <div className="mx-5 mt-4 flex rounded-full p-[3px]" style={{ background: FILL }}>
          {(['iphone', 'android'] as const).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setDevice(key)}
              className="hit-44 flex h-[30px] flex-1 items-center justify-center rounded-full text-xs font-semibold"
              style={
                device === key
                  ? { background: 'var(--surface)', color: 'var(--ink)', boxShadow: '0 1px 2px rgba(0,0,0,0.12)' }
                  : { color: L2 }
              }
            >
              {key === 'iphone' ? 'iPhone · Safari' : 'Android · Chrome'}
            </button>
          ))}
        </div>
        <Foot>
          <Btn onClick={onDone}>Done</Btn>
          <Btn tone="plain" onClick={onDone}>
            Don’t show again
          </Btn>
        </Foot>
      </Page>
    );
  }

  if (step === 'done') {
    return (
      <Page>
        <div className="mt-10">
          <Hero
            icon={<DsConfetti size={52} strokeWidth={1.8} aria-hidden="true" />}
            title="Your feed is ready"
            sub={`${courses.length} course${courses.length === 1 ? '' : 's'} · ${interests.length} interest${
              interests.length === 1 ? '' : 's'
            } · ${connections.length} connection${connections.length === 1 ? '' : 's'}`}
            tone="gold"
          />
        </div>
        <div
          className="mx-5 mt-8 flex items-center gap-4 rounded-3xl p-4"
          style={{ background: 'var(--surface)', boxShadow: '0 0 0 0.5px var(--line)' }}
        >
          <span
            className="flex h-14 w-14 items-center justify-center rounded-[18px] text-white"
            style={{ background: 'linear-gradient(150deg,#ffd45c,#f5a300)' }}
          >
            <Award size={30} aria-hidden="true" />
          </span>
          <div className="flex-1">
            <div className="text-[17px] font-semibold">Social Butterfly</div>
            <div className="text-sm" style={{ color: L2 }}>
              {connections.length >= 5
                ? 'Connected with 5 people'
                : `Connected with ${connections.length} of 5`}
            </div>
          </div>
          <span
            className="rounded-full px-2 py-0.5 text-xs font-bold uppercase tracking-wide"
            style={{ background: 'var(--gold-soft)', color: 'var(--gold-ink)' }}
          >
            New
          </span>
        </div>
        {saveError && (
          <p className="mx-5 mt-3 text-xs" role="alert" style={{ color: 'var(--red)' }}>
            {saveError}
          </p>
        )}
        <Foot>
          <Btn onClick={onDone}>Open my feed</Btn>
        </Foot>
      </Page>
    );
  }

  if (step === 'notifs') {
    const previews = [
      ['7:30', 'First class in 40 min: CSC 301, LT2'],
      ['1:00', 'Registry posted the exam timetable'],
      ['8:00', 'Amina and 4 others reacted to your gist'],
    ];
    return (
      <Page>
        <NavBar onBack={() => setStep('follow')} />
        <StepBar index={3} />
        <div className="mt-6">
          <Hero
            icon={<BellRing size={52} strokeWidth={1.8} aria-hidden="true" />}
            title="Never miss the good stuff"
            sub="Messages arrive instantly. Everything else is bundled, 3 a day at most. No spam, no fake urgency."
            tone="orange"
          />
        </div>
        <div className="mx-5 mt-7 space-y-2.5">
          {previews.map(([time, message]) => (
            <div key={time} className="flex items-center gap-3 rounded-[20px] p-3" style={{ background: FILL }}>
              <span
                className="grid h-9 w-9 shrink-0 place-items-center rounded-[10px]"
                style={{ background: 'var(--brand-fill)', color: 'var(--on-brand)' }}
              >
                <BrandCap className="h-5 w-5" />
              </span>
              <div className="flex-1 text-sm leading-snug">
                <b>GSU Connect</b>
                <div style={{ color: L2 }}>{message}</div>
              </div>
              <span className="text-xs" style={{ color: L2 }}>
                {time}
              </span>
            </div>
          ))}
        </div>
        {pushState === 'granted' && (
          <p className="mx-5 mt-3 text-xs" style={{ color: ACC }}>
            Notifications are already on for this device.
          </p>
        )}
        <Foot>
          <Btn
            disabled={busy}
            onClick={() => {
              haptic('light');
              if (pushState === 'granted') void finish('done');
              else setStep('perm-push');
            }}
          >
            Turn on notifications
          </Btn>
          <Btn tone="plain" onClick={() => void finish('done')}>
            Not now
          </Btn>
        </Foot>
      </Page>
    );
  }

  if (step === 'follow') {
    return (
      <Page>
        <NavBar onBack={() => setStep('interests')} onSkip={skipAll} />
        <StepBar index={2} />
        <Head title="Connect with 5 people" sub="So your feed isn’t empty on day one." top={16} />
        <div className="mt-4 px-5">
          {suggestions.length === 0 && (
            <p className="py-6 text-sm leading-snug" style={{ color: L2 }}>
              The directory is still loading. You can connect with people any time from their profile.
            </p>
          )}
          {suggestions.map((person) => {
            const connected = connections.includes(person.uid);
            return (
              <div
                key={person.uid}
                className="flex items-center gap-3 py-3"
                style={{ borderBottom: `0.5px solid ${LINE}` }}
              >
                <UserAvatar name={person.fullName} photoURL={person.photoURL} avatarId={person.avatarId} size="md" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 text-base font-semibold">
                    <span className="truncate">{person.fullName}</span>
                    <span
                      className="shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide"
                      style={{ background: 'var(--brand-soft)', color: 'var(--brand-ink)' }}
                    >
                      {(person as { role?: string }).role === 'lecturer' ? 'Staff' : 'Student'}
                    </span>
                  </div>
                  <div className="truncate text-xs" style={{ color: L2 }}>
                    {person.department}
                    {person.level ? ` · ${person.level}L` : ''}
                  </div>
                </div>
                <Btn
                  size="sm"
                  full={false}
                  tone={connected ? 'gray' : 'fill'}
                  onClick={() => {
                    haptic('light');
                    toggleConnection(person.uid);
                  }}
                >
                  {connected ? 'Connected' : 'Connect'}
                </Btn>
              </div>
            );
          })}
        </div>
        <Foot>
          <div
            className="flex items-center justify-center gap-2 text-sm font-semibold"
            style={{ color: ACC }}
          >
            <Award size={17} aria-hidden="true" /> {Math.min(connections.length, 5)} of 5 · Social Butterfly badge
          </div>
          <Btn onClick={() => remember({ connections }, 'notifs')}>Continue</Btn>
        </Foot>
      </Page>
    );
  }

  if (step === 'interests') {
    const selected = interests.length;
    return (
      <Page>
        <NavBar onBack={() => setStep('courses')} onSkip={skipAll} />
        <StepBar index={1} />
        <Head title="What are you into?" sub="Pick at least 3. You can change this anytime." top={16} />
        <div className="mt-5 grid grid-cols-3 gap-3 px-5">
          {INTERESTS.map((interest) => {
            const on = interests.includes(interest.id);
            return (
              <button
                key={interest.id}
                type="button"
                aria-pressed={on}
                onClick={() => {
                  haptic('light');
                  toggleInterest(interest.id);
                }}
                className="flex h-24 flex-col items-center justify-center gap-1.5 rounded-[22px] text-sm font-semibold transition"
                style={
                  on
                    ? { background: 'var(--brand-soft)', color: 'var(--brand-ink)', boxShadow: `0 0 0 2px ${ACC}` }
                    : { background: FILL, color: 'var(--ink)' }
                }
              >
                <NotoEmoji
                  emoji={INTEREST_EMOJI[interest.id] ?? '\u{2B50}'}
                  className="h-9 w-9"
                />
                {interest.label}
              </button>
            );
          })}
        </div>
        <Foot>
          <div className="text-center text-xs" style={{ color: L2 }}>
            {selected} selected
          </div>
          <Btn
            onClick={() => remember({ interests }, 'follow')}
            disabled={selected > 0 && selected < 3}
          >
            Continue
          </Btn>
        </Foot>
      </Page>
    );
  }

  /* Step 1 · courses (design 57). */
  return (
    <Page>
      <NavBar onSkip={skipAll} />
      <StepBar index={0} />
      <Head
        title="Which courses do you take?"
        sub="We pre-selected your usual courses. Your class groups and Past questions start from these."
      />
      <div
        className="mx-5 mt-3 flex shrink-0 items-center gap-3 rounded-[20px] p-3"
        style={{ background: 'var(--brand-soft)' }}
      >
        <span
          className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-sm font-bold text-white"
          style={{ background: 'var(--brand-fill)' }}
        >
          {(currentUser.fullName || 'G').slice(0, 1).toUpperCase()}
        </span>
        <div className="min-w-0 flex-1">
          <div className="text-sm font-semibold">
            {currentUser.department || 'Department'} · {currentUser.level ? `${currentUser.level}L` : 'Level'}
          </div>
          <div className="flex items-center gap-1 text-xs" style={{ color: L2 }}>
            <Lock size={11} aria-hidden="true" /> From your sign-up
          </div>
        </div>
        {onEditProfile && (
          <button type="button" onClick={onEditProfile} className="hit-44 -mr-1 px-1 text-sm font-semibold" style={{ color: ACC }}>
            Wrong?
          </button>
        )}
      </div>

      <div className="mx-5 mt-2 shrink-0">
        {knownCodes.length === 0 && (
          <p className="px-1 py-5 text-sm leading-snug" style={{ color: L2 }}>
            We don’t hold a register for {currentUser.department || 'your department'} yet. Type the course
            codes you take below — they go straight to your profile.
          </p>
        )}
        {knownCodes.map((course) => {
          const on = courses.includes(course.code);
          return (
            <button
              key={course.code}
              type="button"
              role="checkbox"
              aria-checked={on}
              onClick={() => {
                haptic('light');
                toggleCourse(course.code);
              }}
              className="flex w-full items-center gap-3 px-1 py-2 text-left"
            >
              <span
                className="grid h-[22px] w-[22px] shrink-0 place-items-center rounded-full border-2"
                style={
                  on
                    ? { background: 'var(--brand-fill)', borderColor: 'var(--brand-fill)', color: '#fff' }
                    : { borderColor: 'var(--line-strong)' }
                }
              >
                {on && <Check size={14} strokeWidth={3.4} aria-hidden="true" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-base font-semibold">{course.code}</span>
                <span className="block text-xs" style={{ color: L2 }}>
                  {course.title}
                </span>
              </span>
            </button>
          );
        })}
        <div className="flex items-center gap-2 px-4 py-2" style={{ borderTop: `0.5px solid ${LINE}` }}>
          <input
            value={typedCode}
            onChange={(event) => setTypedCode(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== 'Enter') return;
              const code = cleanTypedCode(typedCode);
              if (code && !courses.includes(code)) setCourses((list) => [...list, code]);
              setTypedCode('');
            }}
            placeholder="Add a course code"
            aria-label="Add a course code"
            className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-ink-3"
          />
          <button
            type="button"
            aria-label="Add course"
            onClick={() => {
              const code = cleanTypedCode(typedCode);
              if (code && !courses.includes(code)) setCourses((list) => [...list, code]);
              setTypedCode('');
            }}
            className="hit-44 grid h-8 w-8 place-items-center rounded-full text-white"
            style={{ background: 'var(--brand-fill)' }}
          >
            <Plus size={17} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="shrink-0 px-6 pb-1.5 pt-4 text-xs font-semibold" style={{ color: L2 }}>
        Hostel (optional)
      </div>
      <div className="no-scrollbar flex shrink-0 gap-1.5 overflow-x-auto px-5 pb-1">
        {HOSTELS.map((option) => (
          <Chip
            key={option.id}
            on={hostel === option.id}
            onClick={() => {
              haptic('light');
              setHostel((current) => (current === option.id ? '' : option.id));
            }}
          >
            {option.label}
          </Chip>
        ))}
      </div>

      <Foot>
        <Btn
          onClick={() => {
            if (saveError) setSaveError(null);
            remember({ courses, hostel }, 'interests');
          }}
        >
          Continue
        </Btn>
      </Foot>
    </Page>
  );
};

export default FillMyFeed;
