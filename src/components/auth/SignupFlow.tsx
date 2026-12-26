import React, { useEffect, useState } from 'react';
import {
  Check,
  Eye,
  Info,
  EyeOff,
} from 'lucide-react';
import { DsChevronLeft } from '../system/icons';

/**
 * Chapter 02 · design 15–56 — the sign-up and account-gate screens.
 *
 * One screen per design page, each addressable (`?signup=<state>`), which is how
 * the design comparison is captured. The controls are real: the matric, invite
 * and code checks are the functions below, the password rules are the same three
 * the auth screen enforces, and the age branch decides between the under-18
 * defaults and the under-16 guardian block.
 *
 * The numbers in this file are the design's own, read off the 780 × 1688 (2×)
 * pages and divided by two: a 34px screen title, an 18px subtitle on a 22px
 * line, a 16px label, an 18px field value, a 54px field (58 with a ring), a
 * 52px button with 20px text, a 4px progress bar and a 24px card glyph. Type and
 * surfaces live in the `S`/`T` style objects below rather than in utility
 * classes: this module is its own lazy chunk, and inline styles keep Chapter 02
 * out of the shared stylesheet budget.
 */

/* ------------------------------------------------------------------ */
/* Design numbers, one place                                          */
/* ------------------------------------------------------------------ */

const FONT = 'var(--font-display)';
const INK = 'var(--ink)';
const INK2 = 'var(--ink-2)';
const SUNKEN = 'var(--sunken)';
const BRAND = 'var(--brand-fill)';
const BRAND_TEXT = 'var(--brand-ink)';
const ON_BRAND = 'var(--on-brand)';
const RED = 'var(--red)';

type S = React.CSSProperties;

/** Screen title: 34px on the pages that print one that size (15 and 19 are 28, 16 is 32). */
const title = (size: number, lh?: number): S => ({
  fontFamily: FONT,
  fontSize: size,
  fontWeight: 700,
  lineHeight: lh ? `${lh}px` : 1.08,
  letterSpacing: '-0.022em',
  color: INK,
  margin: 0,
  textWrap: 'wrap',
});

const SUB: S = { fontFamily: FONT, fontSize: 18, lineHeight: '22px', letterSpacing: '-0.011em', color: INK2, margin: 0, textWrap: 'wrap' };
const LABEL: S = { fontFamily: FONT, fontSize: 14, fontWeight: 600, lineHeight: '18px', color: INK2 };
const VALUE: S = { fontFamily: FONT, fontSize: 18, lineHeight: '22px', color: INK };
const HELP: S = { fontFamily: FONT, fontSize: 15, lineHeight: '20px', color: INK2, margin: 0, textWrap: 'wrap' };
const BTN_TEXT: S = { fontFamily: FONT, fontSize: 20, fontWeight: 600, letterSpacing: '-0.01em' };
const LINK_TEXT: S = { fontFamily: FONT, fontSize: 19, fontWeight: 600 };
const CARD_TITLE: S = { fontFamily: FONT, fontSize: 17, fontWeight: 700, lineHeight: '20px', color: INK, margin: 0, textWrap: 'wrap' };
const CARD_BODY: S = { fontFamily: FONT, fontSize: 15, lineHeight: '19px', letterSpacing: '-0.2px', color: INK2, margin: 0, textWrap: 'wrap' };

/** 320 is a real capture width: below 360 the chapter reflows so nothing hides under the pinned foot. */
const useNarrow = (max = 359) => {
  const [narrow, setNarrow] = useState(() => (typeof window === 'undefined' ? false : window.matchMedia(`(max-width:${max}px)`).matches));
  useEffect(() => {
    const mq = window.matchMedia(`(max-width:${max}px)`);
    const on = () => setNarrow(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [max]);
  return narrow;
};

/* The design's card grey (#EFEFF0) is neutral where --sunken is bluish; keep the
   dark shell on the same token the app uses. */
const NEUTRAL_CSS = '.su-n{background:#efeff0}html.dark .su-n{background:#232326}';

const COL: S = { display: 'flex', flexDirection: 'column' };
const ROW: S = { display: 'flex', alignItems: 'center' };

/* ------------------------------------------------------------------ */
/* The two marks this chapter owns                                    */
/* ------------------------------------------------------------------ */

const FaceMark: React.FC<{ size?: number; stroke?: number; colour?: string; dots?: boolean; square?: boolean }> = ({
  size = 40, stroke = 3, colour = 'currentColor', dots = false, square = false,
}) => (
  <svg width={size} height={size} viewBox="0 0 48 48" fill="none" stroke={colour} strokeWidth={stroke} strokeLinecap="round" aria-hidden="true">
    {square ? (
      <>
        <path d="M5 15v-3a2 2 0 0 1 2-2h3" />
        <path d="M38 5h3a2 2 0 0 1 2 2v3" />
        <path d="M43 33v3a2 2 0 0 1-2 2h-3" />
        <path d="M15 43h-3a2 2 0 0 1-2-2v-3" />
      </>
    ) : (
      <>
        <path d="M5 16v-4a7 7 0 0 1 7-7h4" />
        <path d="M32 5h4a7 7 0 0 1 7 7v4" />
        <path d="M43 32v4a7 7 0 0 1-7 7h-4" />
        <path d="M16 43h-4a7 7 0 0 1-7-7v-4" />
      </>
    )}
    {dots ? (
      <>
        <circle cx="17" cy="21" r="2.2" fill={colour} stroke="none" />
        <circle cx="31" cy="21" r="2.2" fill={colour} stroke="none" />
      </>
    ) : (
      <>
        <path d="M17 19v5" />
        <path d="M31 19v5" />
      </>
    )}
    <path d="M18 32.5c3.4 2.6 8.6 2.6 12 0" />
  </svg>
);

/** The green squircle the design uses for the Face ID and mail tiles. */
const TILE_GRADIENT = 'linear-gradient(180deg,#23c581 0%,#0e9e69 100%)';
/* 17 · the design's midnight tile: 2 px rim, then a top-down green (measured
   from design p.17 at 780x1688: rim #4EAF8E, interior #30A27B to #2E9271). */
const LOCK_RIM = '#4EAF8E';
const LOCK_TILE = 'linear-gradient(180deg,#30A27B 0%,#2E9271 100%)';

/* ------------------------------------------------------------------ */
/* Shapes the shared set does not carry                               */
/* ------------------------------------------------------------------ */

/** 24px design box, 1.75 stroke: the design draws these at 24 with a 17px glyph. */
const shape = (d: string, extra?: React.ReactNode) => {
  const Shape = ({ size = 24, className, style, colour }: { size?: number; className?: string; style?: React.CSSProperties; colour?: string }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={colour ?? 'currentColor'} strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" className={className} style={style} aria-hidden="true">
      <path d={d} />
      {extra}
    </svg>
  );
  return Shape;
};

/* 15 · the three Face ID assurances: lock, key, shield-tick */
const DsLock = shape('M4.5 12.5a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-11a2 2 0 0 1-2-2zM8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5',
  <circle cx="12" cy="16" r="1.15" fill="currentColor" stroke="none" />);
const DsKey = shape('M4.9 16.4a3.3 3.3 0 1 0 6.6 0 3.3 3.3 0 0 0-6.6 0M10.5 13.9 19 5.5M16.3 8.3l2.2 2.2M13.9 10.7l2.2 2.2');
const DsShieldTick = shape('M12 3.2 18.6 5.9v6c0 3.9-2.7 6.8-6.6 7.9-3.9-1.1-6.6-4-6.6-7.9v-6zM9.3 11.9l2 2 3.6-3.9');
/* 16 · sign in, app lock, clock — the arrow goes INTO a door on the right */
const DsSignIn = shape('M13.5 4.5h2.5a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2h-2.5M4 12h9M9.5 8.5 13 12l-3.5 3.5');
const DsClock = shape('M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17ZM12 7.6V12l3.5-2');
/* 17 · the lock on the midnight tile */
const DsLockBig = shape('M6.5 10.5h13a1.5 1.5 0 0 1 1.5 1.5v7.5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 5 19.5V12a1.5 1.5 0 0 1 1.5-1.5ZM8 10.5V8a4 4 0 0 1 8 0v2.5');
/* 18, 22, 23 · staff ID, department, courses, office, mail */
const DsIdCard = shape('M4 5.5h16a1.5 1.5 0 0 1 1.5 1.5v10a1.5 1.5 0 0 1-1.5 1.5H4A1.5 1.5 0 0 1 2.5 17V7A1.5 1.5 0 0 1 4 5.5Z',
  <>
    <rect x="5.4" y="8.4" width="5.6" height="6.2" rx="1" />
    <circle cx="8.2" cy="10.7" r="1.1" />
    <path d="M6.5 14c.45-.85 1-1.2 1.7-1.2s1.25.35 1.7 1.2" />
    <path d="M13.6 9.4h4.9M13.6 12h4.9M13.6 14.6h3" />
  </>);
const DsBuilding = shape('M4 20.5V6.5l8-3 8 3v14M4 20.5h16M8.5 20v-3.5M12 20v-3.5M15.5 20v-3.5M8.5 11h.01M12 11h.01M15.5 11h.01');
const DsBook = shape('M12 6.7C10.4 5.4 8.2 5 4.6 5.1v12c3.6-.1 5.8.3 7.4 1.6 1.6-1.3 3.8-1.7 7.4-1.6v-12C15.8 5 13.6 5.4 12 6.7ZM12 6.7v12');
const DsEnvelope = shape('M4.5 7.5a3 3 0 0 1 3-3h9a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3h-9a3 3 0 0 1-3-3zM5.4 8 12 12.8 18.6 8');
const DsEnvelopeTick = shape('M29 38H10a5 5 0 0 1-5-5V15a5 5 0 0 1 5-5h28a5 5 0 0 1 5 5v5M8 14l16 11 16-11M27 33l5 5 9-9');
/* 21 · presentation board, office building, four-point sparkle, cap */
const DsBoard = shape('M3.5 4h17a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1h-17a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1ZM12 17v2.5M8.5 21.5 12 19l3.5 2.5M9 9.5h6');
const DsOffice = shape('M3.6 8.4 12 4.4l8.4 4M5.4 9.6h13.2M6.8 10.6v6.4M10.2 10.6v6.4M13.8 10.6v6.4M17.2 10.6v6.4M4.8 17.4h14.4M3.6 20h16.8');
/* 21, 22 · the windowed office block with a door (the design's staff/department mark) */
const DsOfficeBlock = shape('M4.5 20.5V7a1.5 1.5 0 0 1 1.5-1.5h12A1.5 1.5 0 0 1 19.5 7v13.5M3 20.5h18M10.2 20.5v-3.4a1.8 1.8 0 0 1 3.6 0v3.4M7.6 9.4h1.9M14.5 9.4h1.9M7.6 13h1.9M14.5 13h1.9');
const DsSparkle = shape('M10.8 4 12.7 9.6 18.3 11.5 12.7 13.4 10.8 19 8.9 13.4 3.3 11.5 8.9 9.6zM18.6 4.4v4M16.6 6.4h4M6.2 19.2h.01');
const DsCap = shape('M2.5 9 12 4.5 21.5 9 12 13.5zM6.5 11v4.7c0 1.8 2.5 3.1 5.5 3.1s5.5-1.3 5.5-3.1V11');
/* 24 · person and document */
const DsPerson = shape('M12 4.5a3.75 3.75 0 1 0 0 7.5 3.75 3.75 0 0 0 0-7.5ZM4.5 20.5c1-3.6 3.8-5.4 7.5-5.4s6.5 1.8 7.5 5.4');
const DsDoc = shape('M6.5 3.5h7l4.5 4.5v12.5h-11.5zM13.5 3.5V8H18M9.2 12.2h5.4M9.2 15.2h5.4M9.2 18.2h3.4');

/* ------------------------------------------------------------------ */
/* Primitives                                                         */
/* ------------------------------------------------------------------ */

const Screen: React.FC<{
  children: React.ReactNode;
  onBack?: () => void;
  header?: string;
  count?: string;
  top?: number;
  foot?: React.ReactNode;
  back?: boolean;
  footStyle?: S;
}> = ({ children, onBack, header, count, top, foot, back = true, footStyle }) => (
  <div style={{ position: 'fixed', inset: 0, zIndex: 70, display: 'flex', flexDirection: 'column', background: 'var(--bg)', color: INK, fontFamily: FONT }}>
    <div style={{ margin: '0 auto', display: 'flex', minHeight: 0, flex: 1, width: '100%', maxWidth: 576, flexDirection: 'column' }}>
      <div style={{ display: 'flex', flex: 1, minHeight: 0, flexDirection: 'column', overflowY: 'auto' }}>
      {back ? (
        <div style={{ paddingTop: 'max(64px, calc(env(safe-area-inset-top, 0px) + 9px))' }}>
          <div style={{ ...ROW, position: 'relative', justifyContent: 'space-between', height: 48, paddingInline: 20 }}>
            {onBack ? <BareBack onClick={onBack} /> : <span />}
            {header ? (
              <span style={{ position: 'absolute', left: '50%', transform: 'translateX(-50%)', fontSize: 18, fontWeight: 600, letterSpacing: '-0.01em' }}>{header}</span>
            ) : null}
            {count ? <span style={{ fontFamily: FONT, fontSize: 16, color: INK2 }}>{count}</span> : <span />}
          </div>
        </div>
      ) : null}
      <div style={{ flex: 1, paddingInline: 20, paddingTop: back ? 0 : top }}>{children}</div>
      </div>
      {foot ? (
        <div style={{ paddingInline: 20, paddingBottom: 'max(24px, env(safe-area-inset-bottom, 0px))', ...footStyle }}>{foot}</div>
      ) : null}
    </div>
  </div>
);

const Btn: React.FC<{
  children: React.ReactNode;
  onClick?: () => void;
  tone?: 'fill' | 'link' | 'white';
  icon?: React.ReactNode;
  disabled?: boolean;
}> = ({ children, onClick, tone = 'fill', icon, disabled }) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    style={{
      ...ROW,
      justifyContent: 'center',
      gap: 8,
      width: '100%',
      height: tone === 'link' ? 48 : 52,
      borderRadius: 26,
      border: 'none',
      background: tone === 'fill' ? BRAND : tone === 'white' ? '#fff' : 'transparent',
      color: tone === 'fill' ? '#fff' : tone === 'white' ? '#000' : BRAND_TEXT,
      ...(tone === 'link' ? LINK_TEXT : BTN_TEXT),
      cursor: 'pointer',
    }}
  >
    {icon}
    {children}
  </button>
);

/** The bare green chevron the design draws — no circle, no glass. */
export const BareBack: React.FC<{ onClick?: () => void }> = ({ onClick }) => (
  <button
    type="button"
    onClick={onClick}
    aria-label="Back"
    className="hit-44"
    style={{ ...ROW, justifyContent: 'center', height: 48, width: 44, marginLeft: -12, border: 'none', background: 'transparent', color: BRAND_TEXT, cursor: 'pointer' }}
  >
    <DsChevronLeft size={26} />
  </button>
);

const Bar: React.FC<{ segments: number; done: number; mt?: number; mb?: number }> = ({ segments, done, mt = 0, mb = 0 }) => (
  <div style={{ display: 'flex', gap: 6, marginTop: mt, marginBottom: mb }}>
    {Array.from({ length: segments }, (_, i) => (
      <span key={i} style={{ height: 4, flex: 1, borderRadius: 2, background: i < done ? BRAND : 'var(--fill-2)' }} />
    ))}
  </div>
);

/** 54px filled field: the shape rows 22–24 print. */
const Field: React.FC<{
  icon: React.ReactNode;
  label: string;
  value: string;
  onChange?: (v: string) => void;
  hint?: string;
  type?: string;
  labelMt?: number;
}> = ({ icon, label, value, onChange, hint, type = 'text', labelMt = 17 }) => (
  <label style={{ display: 'block', marginTop: labelMt }}>
    <span style={{ ...LABEL, display: 'block' }}>{label}</span>
    <span style={{ ...ROW, marginTop: 8, height: 54, borderRadius: 16, paddingInline: 17, gap: 12, background: SUNKEN }}>
      <span style={{ display: 'flex', color: INK2 }}>{icon}</span>
      <input
        type={type}
        value={value}
        onChange={(event) => onChange?.(event.currentTarget.value)}
        style={{ ...VALUE, flex: 1, minWidth: 0, border: 'none', background: 'transparent', outline: 'none', color: INK }}
      />
    </span>
    {hint ? <span style={{ ...HELP, display: 'block', marginTop: 8 }}>{hint}</span> : null}
  </label>
);

/** 58px ringed field: rows 18 and 20 print this one, white with a 2px ring. */
const RingField: React.FC<{
  icon: React.ReactNode;
  label: string;
  value: string;
  onChange?: (v: string) => void;
  type?: string;
  error?: boolean;
  trailing?: React.ReactNode;
  labelMt?: number;
  autoFocus?: boolean;
  height?: number;
}> = ({ icon, label, value, onChange, type = 'text', error, trailing, labelMt = 24, autoFocus, height = 54 }) => (
  <label style={{ display: 'block', marginTop: labelMt }}>
    <span style={LABEL}>{label}</span>
    <span
      style={{
        ...ROW,
        marginTop: 3,
        height,
        borderRadius: 16,
        paddingInline: 16,
        gap: 12,
        background: error ? 'rgba(220,38,38,0.07)' : 'var(--surface)',
        boxShadow: `0 0 0 2px ${error ? RED : BRAND}`,
      }}
    >
      <span style={{ display: 'flex', color: error ? RED : INK2 }}>{icon}</span>
      <input
        type={type}
        value={value}
        autoFocus={autoFocus}
        onChange={(event) => onChange?.(event.currentTarget.value)}
        style={{ ...VALUE, flex: 1, minWidth: 0, border: 'none', background: 'transparent', outline: 'none', color: INK }}
      />
      {trailing}
    </span>
  </label>
);


/** 16 · the three cards, in the design's order and colours. */
const whyCards: {
  head: string;
  body: string;
  tile: string;
  icon?: IconShape;
  face?: boolean;
}[] = [
  {
    head: '1 You sign in once',
    body: 'With your matric number and password. The app then stays signed in on this phone.',
    tile: '#007aff',
    icon: DsSignIn as IconShape,
  },
  {
    head: '2 Face ID locks the app',
    body: 'It is App Lock. If someone borrows your phone, your chats and anonymous posts stay private.',
    tile: 'var(--brand-fill)',
    face: true,
  },
  {
    head: '3 You choose when',
    body: 'Right away, after 1 minute, or after 15. Notifications can hide message text while locked.',
    tile: '#ff9500',
    icon: DsClock as IconShape,
  },
];

const EyeToggle: React.FC<{ on: boolean; onToggle: () => void }> = ({ on, onToggle }) => (
  <button
    type="button"
    onClick={onToggle}
    aria-label={on ? 'Hide password' : 'Show password'}
    className="hit-44"
    style={{ ...ROW, justifyContent: 'center', height: 44, width: 34, border: 'none', background: 'transparent', color: INK2, cursor: 'pointer' }}
  >
    {on ? <EyeOff size={22} aria-hidden="true" /> : <Eye size={22} aria-hidden="true" />}
  </button>
);

/* ------------------------------------------------------------------ */
/* Screen bodies                                                      */
/* ------------------------------------------------------------------ */

interface Props {
  departments: string[];
  state: SignupState;
  onState: (next: SignupState) => void;
  onSubmit?: (record: SignupRecord) => void;
}

export const SignupFlow: React.FC<Props> = ({ departments, state, onState, onSubmit }) => {
  const [record, setRecord] = useState<SignupRecord>({
    role: 'student',
    matric: 'GSU/ST/0457',
    fullName: 'Fatima Danjuma',
    department: 'Computer Science',
    level: '100',
    handle: 'CSC 301 · CSC 205',
    recoveryEmail: 'bursary@gsu.edu.ng',
    password: 'campus123',
    birthday: '',
    invite: '',
    proof: 'none',
    confirm: 'wrongpass9',
    office: 'Bursary',
    officeId: 'GSU/ST/0912',
    resetId: 'GSU/21/CSC/1042',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [code, setCode] = useState('');
  const narrow = useNarrow();
  const patch = (next: Partial<SignupRecord>) => setRecord((prev) => ({ ...prev, ...next }));
  const go = (next: SignupState) => onState(next);
  const password = passwordProblems(record.password);
  const deptList = departments.length ? departments : ['Computer Science'];

  switch (state) {
    /* ---- 15 · Lock GSU Connect with Face ID ------------------------- */
    case 'faceid-offer':
      return (
        <Screen
          back={false}
          top={narrow ? 34 : 144}
          footStyle={{ paddingTop: 0, paddingBottom: narrow ? 18 : 27 }}
          foot={
            <>
              <Btn onClick={() => go('faceid-why')} icon={<FaceMark size={22} colour="#fff" dots />}>
                Use Face ID
              </Btn>
              <div style={{ marginTop: 11 }}>
                <Btn tone="link" onClick={() => go('role')}>
                  Not now
                </Btn>
              </div>
            </>
          }
        >
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
            <span
              style={{
                display: 'grid',
                placeItems: 'center',
                height: narrow ? 84 : 104,
                width: narrow ? 84 : 104,
                borderRadius: narrow ? 24 : 30,
                background: TILE_GRADIENT,
                boxShadow: '0 10px 24px rgba(10,122,79,0.28)',
              }}
            >
              <FaceMark size={narrow ? 42 : 52} colour="#fff" dots />
            </span>
            <h1 style={{ ...title(28, narrow ? 31 : 34), marginTop: narrow ? 14 : 22 }}>Lock GSU Connect with Face ID</h1>
            <p style={{ ...SUB, fontSize: narrow ? 16 : 18, lineHeight: narrow ? '20px' : '22px', marginTop: narrow ? 7 : 9, maxWidth: 340 }}>
              You’ll stay signed in. Face ID simply keeps your chats and anonymous posts private if someone borrows your phone.
            </p>
          </div>
          <>
          <style>{NEUTRAL_CSS}</style>
          <div className="su-n" style={{ marginTop: narrow ? 16 : 33, borderRadius: 20, paddingBlock: narrow ? 15 : 18, paddingInline: narrow ? 15 : 14 }}>
            {[
              [DsLock as IconShape, 'Asks only after you leave the app for a while'],
              [DsKey as IconShape, 'Also guards password changes and account deletion'],
              [DsShieldTick as IconShape, 'Your face never leaves your phone'],
            ].map(([Icon, text]) => (
              <div key={text as string} style={{ display: 'flex', alignItems: 'flex-start', gap: narrow ? 10 : 8, paddingBlock: 2.5 }}>
                <Icon size={narrow ? 24 : 22} style={{ flexShrink: 0, color: BRAND }} />
                <p style={{ ...CARD_BODY, fontSize: narrow ? 16 : 17.5, lineHeight: narrow ? '21px' : '23.5px', color: INK, maxWidth: narrow ? 210 : 277 }}>{text as string}</p>
              </div>
            ))}
          </div>
          </>
        </Screen>
      );

    /* ---- 16 · Why Face ID? ----------------------------------------- */
    case 'faceid-why':
      return (
        <Screen
          onBack={() => go('faceid-offer')}
          footStyle={{ paddingTop: 0, paddingBottom: narrow ? 12 : 27 }}
          foot={
            <>
              <Btn onClick={() => go('locked')} icon={<FaceMark size={22} colour="#fff" dots />}>
                Turn on Face ID
              </Btn>
              <div style={{ marginTop: narrow ? 4 : 11 }}>
                <Btn tone="link" onClick={() => go('role')}>
                  Not now
                </Btn>
              </div>
            </>
          }
        >
          <h1 style={{ ...title(narrow ? 26 : 34), marginTop: narrow ? 2 : 6 }}>Why Face ID?</h1>
          <p style={{ ...SUB, fontSize: narrow ? 15 : 18, lineHeight: narrow ? '19px' : '22px', marginTop: narrow ? 5 : 10 }}>
            You only sign in once. After that the app stays open, so Face ID is not for logging in.
          </p>
          <div style={{ ...COL, gap: narrow ? 5 : 8, marginTop: narrow ? 10 : 24 }}>
            {whyCards.map((card) => (
              <div key={card.head} style={{ display: 'flex', alignItems: 'flex-start', gap: narrow ? 8 : 10, borderRadius: 18, paddingBlock: narrow ? 5 : 14, paddingLeft: narrow ? 9 : 12, paddingRight: 4, background: 'var(--surface)', boxShadow: '0 0 0 0.5px var(--line)' }}>
                <span style={{ display: 'grid', placeItems: 'center', height: narrow ? 34 : 44, width: narrow ? 34 : 44, flexShrink: 0, borderRadius: narrow ? 11 : 14, background: card.tile, color: '#fff' }}>
                  {card.face ? <FaceMark size={narrow ? 19 : 24} colour="#fff" dots /> : card.icon ? <card.icon size={narrow ? 19 : 24} /> : null}
                </span>
                <div style={{ minWidth: 0 }}>
                  <p style={{ ...CARD_TITLE, fontSize: narrow ? 15 : 17, lineHeight: narrow ? '19px' : '20px' }}>
                    <span style={{ fontWeight: 400, color: INK }}>{card.head.slice(0, 1)}</span> {card.head.slice(2)}
                  </p>
                  <p style={{ ...CARD_BODY, fontSize: narrow ? 13.5 : 15, lineHeight: narrow ? '17px' : '19px', marginTop: narrow ? 3 : 6 }}>{card.body}</p>
                </div>
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: narrow ? 6 : 8, marginTop: narrow ? 8 : 16, borderRadius: 16, paddingBlock: narrow ? 5 : 13, paddingLeft: narrow ? 9 : 12, paddingRight: narrow ? 9 : 12, background: SUNKEN }}>
            <Info size={narrow ? 15 : 18} style={{ flexShrink: 0, color: INK2, marginTop: 2 }} aria-hidden="true" />
            <p style={{ ...CARD_BODY, fontSize: narrow ? 13.5 : 15, lineHeight: narrow ? '17px' : '19px', color: INK }}>
              Face ID only appears on the sign-in screen if App Lock is on and your session has ended. Without it, you never see it.
            </p>
          </div>
        </Screen>
      );

    /* ---- 17 · GSU Connect is locked -------------------------------- */
    case 'locked':
      return (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 70,
            overflowY: 'auto',
            background: 'linear-gradient(180deg,#079b68 0%,#048a5c 20%,#02402c 78%)',
            fontFamily: FONT,
          }}
        >
          <div style={{ margin: '0 auto', display: 'flex', minHeight: '100%', width: '100%', maxWidth: 576, flexDirection: 'column', paddingInline: 20, color: '#fff' }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: narrow ? 176 : 284 }}>
              <span style={{ display: 'grid', placeItems: 'center', height: narrow ? 84 : 98, width: narrow ? 84 : 98, borderRadius: narrow ? 24 : 29, background: LOCK_TILE, boxShadow: `inset 0 0 0 1px ${LOCK_RIM}` }}>
                <DsLockBig size={narrow ? 44 : 52} />
              </span>
              <h1 style={{ ...title(narrow ? 24 : 28), letterSpacing: '-0.036em', color: '#fff', marginTop: narrow ? 18 : 24 }}>GSU Connect is locked</h1>
              <p style={{ ...SUB, fontSize: narrow ? 15 : 18, lineHeight: narrow ? '19px' : '22px', color: 'rgba(255,255,255,0.86)', marginTop: narrow ? 8 : 12 }}>Look at your phone to unlock</p>
              <div style={{ marginTop: narrow ? 24 : 40 }}>
                <FaceMark size={narrow ? 56 : 67} stroke={2.6} colour="#fff" dots square />
              </div>
            </div>
            <div style={{ marginTop: 'auto', paddingBottom: narrow ? 20 : 52 }}>
              <div>
                <Btn tone="white" onClick={() => go('role')}>
                  <span style={{ ...BTN_TEXT, fontSize: narrow ? 19 : 21 }}>Try Face ID again</span>
                </Btn>
                <button
                  type="button"
                  onClick={() => go('forgot')}
                  style={{ ...ROW, justifyContent: 'center', width: '100%', height: narrow ? 44 : 48, marginTop: narrow ? 8 : 12, border: 'none', background: 'transparent', color: 'rgba(255,255,255,0.82)', fontFamily: FONT, fontSize: narrow ? 16 : 18, fontWeight: 500, cursor: 'pointer' }}
                >
                  Use passcode
                </button>
              </div>
            </div>
          </div>
        </div>
      );

    /* ---- 18 · Reset your password ---------------------------------- */
    case 'forgot':
      return (
        <Screen onBack={() => go('locked')} foot={<Btn onClick={() => go('reset-sent')} disabled={!record.resetId.trim()}>Send reset link</Btn>}>
          <h1 style={{ ...title(35), marginTop: 4 }}>Reset your password</h1>
          <p style={{ ...SUB, marginTop: 10 }}>Enter your matric or staff ID. We’ll email the recovery address you added at sign-up.</p>
          <RingField
            icon={<DsIdCard size={22} />}
            label="Matric / Staff ID"
            value={record.resetId}
            onChange={(v) => patch({ resetId: v })}
            labelMt={21}
            autoFocus
          />
        </Screen>
      );

    /* ---- 19 · Check your email ------------------------------------- */
    case 'reset-sent':
      return (
        <Screen
          onBack={() => go('forgot')}
          footStyle={{ paddingTop: 0, paddingBottom: 21 }}
          foot={
            <>
              <Btn onClick={() => go('new-password')} icon={<DsEnvelope size={22} colour="#fff" />}>
                Open Mail
              </Btn>
              <div style={{ marginTop: 12 }}>
                <Btn tone="link" onClick={() => go('forgot')}>
                  Back to sign in
                </Btn>
              </div>
              <p style={{ ...HELP, textAlign: 'center', marginTop: 12 }}>Resend available in 0:24</p>
            </>
          }
        >
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', paddingTop: 80 }}>
            <span style={{ display: 'grid', placeItems: 'center', height: 104, width: 104, borderRadius: 30, background: TILE_GRADIENT, boxShadow: '0 10px 24px rgba(10,122,79,0.28)' }}>
              <svg width="62" height="62" viewBox="0 0 48 48" fill="none" stroke="#fff" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M29 38H10a5 5 0 0 1-5-5V15a5 5 0 0 1 5-5h28a5 5 0 0 1 5 5v5" />
                <path d="m8 14 16 11 16-11" />
                <path d="m27 33 5 5 9-9" />
              </svg>
            </span>
            <h1 style={{ ...title(28.3), marginTop: 22 }}>Check your email</h1>
            <p style={{ ...SUB, marginTop: 13, maxWidth: 335 }}>
              We sent a reset link to <span style={{ color: INK }}>i•••••@gmail.com</span>.<br />
              It expires in 30 minutes.
            </p>
          </div>
        </Screen>
      );

    /* ---- 20 · Choose a new password -------------------------------- */
    case 'new-password':
      return (
        <Screen
          onBack={() => go('reset-sent')}
          foot={narrow ? <Btn onClick={() => go('role')} disabled={password.length > 0 || record.password !== record.confirm}>Save password</Btn> : undefined}
        >
          <h1 style={{ ...title(narrow ? 29 : 35), marginTop: 4 }}>Choose a new password</h1>
          <p style={{ ...SUB, fontSize: narrow ? 15 : 18, lineHeight: narrow ? '19px' : '22px', marginTop: narrow ? 6 : 10 }}>Make it one you haven’t used before.</p>
          <RingField
            icon={<DsLock size={22} />}
            label="New password"
            value={record.password}
            onChange={(v) => patch({ password: v })}
            type={showPassword ? 'text' : 'password'}
            labelMt={narrow ? 12 : 20}
            height={narrow ? 48 : 54}
            autoFocus
            trailing={<EyeToggle on={showPassword} onToggle={() => setShowPassword((v) => !v)} />}
          />
          <div style={{ display: 'flex', gap: 4, marginTop: 6 }}>
            <span style={{ height: 6, width: '31.2%', borderRadius: 3, background: RED }} />
            <span style={{ height: 6, flex: 1, borderRadius: 3, background: 'var(--fill-2)' }} />
          </div>
          <p style={{ fontFamily: FONT, fontSize: 16, lineHeight: '21px', fontWeight: 400, color: RED, marginTop: 8 }}>
            Too weak, add more characters
          </p>
          <ul style={{ listStyle: 'none', margin: narrow ? '10px 0 0' : '14px 0 0', padding: 0, display: 'flex', flexDirection: 'column', gap: narrow ? 4 : 6 }}>
            {[
              ['At least 8 characters', false],
              ['A number', true],
              ['A letter', true],
            ].map(([rule, done]) => (
              <li key={rule as string} style={{ display: 'flex', alignItems: 'center', gap: 10, fontFamily: FONT, fontSize: 16, color: done ? BRAND : '#8e8e93' }}>
                {done ? (
                  <span style={{ display: 'grid', placeItems: 'center', height: 15, width: 15, borderRadius: '50%', border: `1.5px solid ${BRAND}`, color: BRAND }}>
                    <Check size={9} strokeWidth={3} aria-hidden="true" />
                  </span>
                ) : (
                  <span style={{ height: 15, width: 15, borderRadius: '50%', border: '1.5px solid var(--line-strong)' }} />
                )}
                {rule as string}
              </li>
            ))}
          </ul>
          <RingField
            icon={<DsLock size={22} />}
            label="Confirm new password"
            value={record.confirm}
            onChange={(v) => patch({ confirm: v })}
            type="password"
            error
            labelMt={narrow ? 16 : 26}
            height={narrow ? 48 : 54}
            trailing={<EyeToggle on={showPassword} onToggle={() => setShowPassword((v) => !v)} />}
          />
          <p style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: narrow ? 8 : 10, fontFamily: FONT, fontSize: 16, fontWeight: 500, color: RED }}>
            <Info size={18} aria-hidden="true" /> Passwords don’t match yet
          </p>
          {narrow ? null : (
            <div style={{ marginTop: 20 }}>
              <Btn onClick={() => go('role')} disabled={password.length > 0 || record.password !== record.confirm}>
                Save password
              </Btn>
            </div>
          )}
        </Screen>
      );

    /* ---- 21 · Who are you at GSU? ---------------------------------- */
    case 'role': {
      const roles = [
        { key: 'student', title: 'Student', sub: 'Matric number · reviewed in under 24h', icon: DsCap, subW: 196 },
        { key: 'lecturer', title: 'Lecturer', sub: 'Staff ID · approved by admin', icon: DsBoard },
        { key: 'staff', title: 'Staff or office', sub: 'Registry, Bursary, ICT, Security', icon: DsOfficeBlock },
        { key: 'applicant', title: 'Applicant', sub: 'Not admitted yet? Wait in a read-\u00ADonly space', icon: DsSparkle },
      ] as const;
      const chosen = roles[0];
      return (
        <>
          <Screen onBack={() => go('new-password')} count="1 of 6" foot={<Btn onClick={() => go('matric')}>Continue</Btn>}>
            <style>{NEUTRAL_CSS}</style>
            <Bar segments={6} done={1} mt={0} />
            <h1 style={{ ...title(narrow ? 28 : 35), marginTop: narrow ? 14 : 22 }}>Who are you at GSU?</h1>
            <p style={{ ...SUB, fontSize: narrow ? 15 : 18, lineHeight: narrow ? '19px' : '22px', marginTop: narrow ? 5 : 8, maxWidth: 316 }}>This sets up your verified badge and what you can do.</p>
            <div style={{ ...COL, gap: narrow ? 6 : 12, marginTop: narrow ? 10 : 24 }}>
              {roles.map((role) => {
                const Icon = role.icon;
                const on = role.key === chosen.key;
                return (
                  <button
                    key={role.key}
                    type="button"
                    aria-pressed={on}
                    className={on ? 'hit-44' : 'hit-44 su-n'}
                    onClick={() => (role.key === 'student' ? go('matric') : go(`role-${role.key}` as SignupState))}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 11,
                      width: '100%',
                      borderRadius: 20,
                      paddingBlock: narrow ? 6 : 14,
                      paddingInline: narrow ? 10 : 12,
                      textAlign: 'left',
                      cursor: 'pointer',
                      border: 'none',
                      background: on ? 'var(--brand-soft)' : undefined,
                      boxShadow: on ? `0 0 0 2px ${BRAND}` : 'none',
                    }}
                  >
                    <span style={{ display: 'grid', placeItems: 'center', height: narrow ? 42 : 52, width: narrow ? 42 : 52, flexShrink: 0, borderRadius: narrow ? 13 : 16, background: on ? BRAND : 'var(--surface)', color: on ? '#fff' : INK2 }}>
                      <Icon size={narrow ? 23 : 28} />
                    </span>
                    <span style={{ minWidth: 0, flex: 1, maxWidth: narrow ? 190 : 215 }}>
                      <span style={{ display: 'block', fontFamily: FONT, fontSize: narrow ? 17 : 19, fontWeight: 600, lineHeight: narrow ? '21px' : '24px', color: INK }}>{role.title}</span>
                      <span style={{ display: 'block', marginTop: 2, maxWidth: narrow && 'subW' in role ? 176 : (('subW' in role && role.subW) || undefined), fontFamily: FONT, fontSize: narrow ? 14 : 15, letterSpacing: '-0.01em', lineHeight: narrow ? '18px' : '20px', color: INK2 }}>{role.sub}</span>
                    </span>
                    <span
                      style={{
                        display: 'grid',
                        placeItems: 'center',
                        height: 22,
                        width: 22,
                        flexShrink: 0,
                        borderRadius: '50%',
                        background: on ? BRAND : 'transparent',
                        boxShadow: on ? '0 0 0 2px #fff' : 'inset 0 0 0 2px var(--line-strong)',
                        color: '#fff',
                      }}
                    >
                      {on ? <Check size={13} strokeWidth={3} aria-hidden="true" /> : null}
                    </span>
                  </button>
                );
              })}
            </div>
          </Screen>
        </>
      );
    }

    /* ---- 22 · Tell us about your teaching -------------------------- */
    case 'role-lecturer':
      return (
        <Screen onBack={() => go('role')} header="Lecturer" foot={<Btn onClick={() => go('matric')}>Continue</Btn>}>
          <h1 style={{ ...title(35), marginTop: 4 }}>Tell us about your teaching</h1>
          <Bar segments={4} done={2} mt={2} />
          <Field icon={<DsIdCard size={22} />} label="Staff ID" value={record.matric} onChange={(v) => patch({ matric: v.toUpperCase() })} labelMt={17} />
          <Field icon={<DsOfficeBlock size={22} />} label="Department" value={record.department} onChange={(v) => patch({ department: v })} />
          <Field icon={<DsBook size={22} />} label="Courses you teach" value={record.handle} onChange={(v) => patch({ handle: v })} />
          <p style={{ ...HELP, marginTop: 10 }}>Students in these courses will see you as their lecturer</p>
        </Screen>
      );

    /* ---- 23 · Which office are you with? --------------------------- */
    case 'role-staff':
      return (
        <Screen onBack={() => go('role')} header="Staff or office" foot={<Btn onClick={() => go('staff-email')}>Send confirmation link</Btn>}>
          <h1 style={{ ...title(35), marginTop: 4 }}>Which office are you with?</h1>
          <Bar segments={4} done={2} mt={2} />
          <Field icon={<DsOffice size={22} />} label="Office" value={record.office} onChange={(v) => patch({ office: v })} labelMt={17} />
          <Field icon={<DsIdCard size={22} />} label="Staff ID" value={record.officeId} onChange={(v) => patch({ officeId: v.toUpperCase() })} />
          <Field icon={<DsEnvelope size={22} />} label="Work email" value={record.recoveryEmail} onChange={(v) => patch({ recoveryEmail: v })} />
        </Screen>
      );

    /* ---- 24 · Welcome, future Gombe student ------------------------ */
    case 'role-applicant':
      return (
        <Screen onBack={() => go('role')} header="Applicant" foot={<Btn onClick={() => go('matric')}>Continue</Btn>}>
          <h1 style={{ ...title(narrow ? 29 : 35), marginTop: 4 }}>Welcome, future Gombe student</h1>
          <p style={{ ...SUB, fontSize: narrow ? 16 : 18, lineHeight: narrow ? '20px' : '22px', marginTop: narrow ? 6 : 10 }}>No matric number needed. You’ll get a limited account until you’re admitted.</p>
          <Bar segments={4} done={2} mt={narrow ? 10 : 4} />
          <Field icon={<DsPerson size={22} />} label="Full name" value={record.fullName} onChange={(v) => patch({ fullName: v })} labelMt={narrow ? 10 : 17} />
          <Field icon={<DsDoc size={22} />} label="JAMB / application number" value={record.invite || '2025 4421 7788 AB'} onChange={(v) => patch({ invite: v })} labelMt={narrow ? 10 : undefined} hint="Optional, helps us confirm you" />
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, marginTop: narrow ? 8 : 18, borderRadius: 16, padding: narrow ? 10 : 12, background: 'rgba(88,86,214,0.12)' }}>
            <DsLock size={22} style={{ flexShrink: 0, color: 'var(--indigo)', marginTop: 1 }} />
            <p style={{ ...CARD_BODY, color: 'var(--indigo)' }}>
              Applicants can read public posts and messages from the admissions office. No chatting with students, no anonymous feed.
            </p>
          </div>
        </Screen>
      );

    default:
      return (
        <Screen>
          <h1 style={{ ...title(35), marginTop: 4 }}>Not built yet</h1>
        </Screen>
      );
  }
};

type IconShape = React.ComponentType<{ size?: number; className?: string; style?: React.CSSProperties; colour?: string }>;

/* ------------------------------------------------------------------ */
/* The record and the checks the flow enforces                       */
/* ------------------------------------------------------------------ */

export const SIGNUP_STATES = [
  'faceid-offer', 'faceid-why', 'locked', 'forgot', 'reset-sent', 'new-password',
  'role', 'role-lecturer', 'role-staff', 'role-applicant', 'role-graduate',
  'matric', 'matric-wrong', 'matric-taken',
  'details', 'photo', 'departments', 'levels', 'handle',
  'recovery', 'code', 'code-wrong', 'code-expired',
  'password', 'age',
  'proof', 'proof-camera', 'proof-review', 'vouch', 'under18', 'invite', 'invite-errors',
  'pending', 'not-approved', 'more-info', 'edit-while-waiting', 'approved',
  'under16', 'vouch-waiting', 'vouch-no', 'staff-email', 'staff-email-expired',
] as const;

export type SignupState = (typeof SIGNUP_STATES)[number];

export interface SignupRecord {
  role: 'student' | 'lecturer' | 'staff' | 'applicant' | 'graduate';
  matric: string;
  fullName: string;
  department: string;
  level: string;
  handle: string;
  recoveryEmail: string;
  password: string;
  birthday: string;
  invite: string;
  proof: 'none' | 'camera' | 'review';
  confirm: string;
  office: string;
  officeId: string;
  resetId: string;
}

/** A GSU matric number: four digits, two or three letters, three digits. */
export function matricProblem(value: string): 'empty' | 'shape' | null {
  if (!value.trim()) return 'empty';
  return /^\d{4}[A-Z]{2,4}\d{3}$/i.test(value.trim()) ? null : 'shape';
}

export function passwordProblems(value: string): string[] {
  const out: string[] = [];
  if (value.length < 8) out.push('At least 8 characters');
  if (!/[A-Z]/.test(value)) out.push('One capital letter');
  if (!/[0-9]/.test(value)) out.push('One number');
  return out;
}

/** Invite codes are GSU- plus four characters; GSU-0000 is the spent example. */
export function inviteProblem(value: string): 'shape' | 'used' | null {
  const code = value.trim().toUpperCase();
  if (!code) return null;
  if (!/^GSU-[A-Z0-9]{4}$/.test(code)) return 'shape';
  return code === 'GSU-0000' ? 'used' : null;
}

export default SignupFlow;
