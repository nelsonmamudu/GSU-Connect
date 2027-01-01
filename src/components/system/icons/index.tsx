/**
 * GSU Connect's own icon set.
 *
 * One 24×24 grid, 2px stroke, round caps and joins, optical weight kept even by
 * drawing at the same scale. These are our paths, not a copy of SF Symbols.
 * Every screen imports icons from `../system` (or this barrel), never from an
 * icon package, so the set can grow without changing call sites.
 *
 * A filled variant is provided only where the control has a selected state
 * (tab bar, pin, star). Outline is the default.
 */
import React from 'react';

export interface DsIconProps extends Omit<React.SVGProps<SVGSVGElement>, 'children'> {
  /** Pixel size. The grid is always 24×24. */
  size?: number;
  /** Filled variant for selected states. */
  filled?: boolean;
}

type Shape = React.ReactNode;

function makeIcon(name: string, outline: Shape, solid?: Shape) {
  const Icon = ({ size = 24, filled = false, className, ...rest }: DsIconProps) => (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={className}
      data-ds-icon={name}
      {...rest}
    >
      {filled && solid ? solid : outline}
    </svg>
  );
  Icon.displayName = `Ds${name}`;
  return Icon;
}

/* ---- Navigation ---------------------------------------------------------- */

export const DsChevronLeft = makeIcon(
  'chevron-left',
  <>
    <path d="M15 5 8 12l7 7" />
  </>,
);

export const DsChevronRight = makeIcon(
  'chevron-right',
  <>
    <path d="m9 5 7 7-7 7" />
  </>,
);

export const DsChevronUp = makeIcon(
  'chevron-up',
  <>
    <path d="m5 15 7-7 7 7" />
  </>,
);

export const DsChevronDown = makeIcon(
  'chevron-down',
  <>
    <path d="m5 9 7 7 7-7" />
  </>,
);

export const DsClose = makeIcon(
  'close',
  <>
    <path d="m6 6 12 12M18 6 6 18" />
  </>,
);

/* ---- Composer ------------------------------------------------------------ */

export const DsPlus = makeIcon(
  'plus',
  <>
    <path d="M12 5v14M5 12h14" />
  </>,
);

export const DsSend = makeIcon(
  'send',
  <>
    <path d="M4.5 11.5 20 4l-6 16-3.6-6.4L4.5 11.5Z" />
  </>,
);

export const DsMic = makeIcon(
  'mic',
  <>
    <rect x="9" y="3.5" width="6" height="10.5" rx="3" />
    <path d="M6 11a6 6 0 0 0 12 0M12 17v3.5" />
  </>,
);

export const DsCamera = makeIcon(
  'camera',
  <>
    <path d="M4 8.5h3L9 6h6l2 2.5h3v10.5H4V8.5Z" />
    <circle cx="12" cy="13.5" r="3.2" />
  </>,
);

export const DsSmilePlus = makeIcon(
  'smile-plus',
  <>
    <path d="M20 12a8 8 0 1 1-4.6-7.2" />
    <path d="M9 14.5c1.8 1.6 4.2 1.6 6 0M9.5 10.2v.1M14.5 10.2v.1M18 4v6M15 7h6" />
  </>,
);

/* ---- Chat chrome --------------------------------------------------------- */

export const DsSearch = makeIcon(
  'search',
  <>
    <circle cx="11" cy="11" r="7" />
    <path d="m16.4 16.4 4.1 4.1" />
  </>,
);

export const DsBell = makeIcon(
  'bell',
  <>
    <path d="M18 9a6 6 0 1 0-12 0c0 4-1.6 5.3-2 6.3h16C19.6 14.3 18 13 18 9Z" />
    <path d="M10 19.5a2.2 2.2 0 0 0 4 0" />
  </>,
  <>
    <path
      d="M18 9a6 6 0 1 0-12 0c0 4-1.6 5.3-2 6.3h16C19.6 14.3 18 13 18 9Z"
      fill="currentColor"
      stroke="none"
    />
    <path d="M10 19.5a2.2 2.2 0 0 0 4 0" fill="currentColor" stroke="none" />
  </>,
);

export const DsBellOff = makeIcon(
  'bell-off',
  <>
    <path d="M18 9a6 6 0 0 0-9.4-4.9M6 9c0 4-1.6 5.3-2 6.3h13" />
    <path d="M10 19.5a2.2 2.2 0 0 0 4 0M4 4l16 16" />
  </>,
);

export const DsMore = makeIcon(
  'more',
  <>
    <circle cx="5.5" cy="12" r="1.35" fill="currentColor" stroke="none" />
    <circle cx="12" cy="12" r="1.35" fill="currentColor" stroke="none" />
    <circle cx="18.5" cy="12" r="1.35" fill="currentColor" stroke="none" />
  </>,
);

export const DsPin = makeIcon(
  'pin',
  <>
    <path d="M9.5 3.5h5l-1 6 4.5 3.2H6l4.5-3.2-1-6Z" />
    <path d="M12 12.7V20" />
  </>,
  <>
    <path
      d="M9.5 3.5h5l-1 6 4.5 3.2H6l4.5-3.2-1-6Z"
      fill="currentColor"
      stroke="none"
    />
    <path d="M12 12.7V20" />
  </>,
);

/** Celebration: a party popper with streamers and confetti (design p.61). */
export const DsConfetti = makeIcon(
  'confetti',
  <>
    <path d="M4.5 19.5 9 9l6 6-10.5 4.5Z" />
    <path d="M13.5 4.5v2M18 6l-1.4 1.4M19.5 11h-2M17 15.5l-1.4-1.4" />
    <path d="M11 4.5c1.2 1 2 1.6 3.2 1.6" />
  </>,
);

export const DsStar = makeIcon(
  'star',
  <>
    <path d="m12 4 2.4 4.9 5.4.8-3.9 3.8.9 5.4L12 16.4 7.2 18.9l.9-5.4L4.2 9.7l5.4-.8L12 4Z" />
  </>,
  <>
    <path
      d="m12 4 2.4 4.9 5.4.8-3.9 3.8.9 5.4L12 16.4 7.2 18.9l.9-5.4L4.2 9.7l5.4-.8L12 4Z"
      fill="currentColor"
      stroke="none"
    />
  </>,
);

export const DsReply = makeIcon(
  'reply',
  <>
    <path d="M9 7 4 12l5 5" />
    <path d="M4 12h9a6 6 0 0 1 6 6v1" />
  </>,
);

export const DsCheck = makeIcon(
  'check',
  <>
    <path d="m5 12.5 4.5 4.5L19 7" />
  </>,
);

export const DsChecks = makeIcon(
  'checks',
  <>
    <path d="m2 12.5 4 4L14.5 8" />
    <path d="m9.5 12.5 4 4L22 8" />
  </>,
);

/* ---- Pulse --------------------------------------------------------------- */

export const DsArrowUp = makeIcon(
  'arrow-up',
  <>
    <path d="M12 20V5M5.5 11.5 12 5l6.5 6.5" />
  </>,
);

export const DsRadio = makeIcon(
  'radio',
  <>
    <circle cx="12" cy="12" r="2.2" />
    <path d="M7.8 7.8a6 6 0 0 0 0 8.4M16.2 16.2a6 6 0 0 0 0-8.4" />
    <path d="M4.9 4.9a10 10 0 0 0 0 14.2M19.1 19.1a10 10 0 0 0 0-14.2" />
  </>,
);

export const DsMegaphone = makeIcon(
  'megaphone',
  <>
    <path d="M4 10v4l12 5V5L4 10Z" />
    <path d="M16 9h3v6h-3M7 15v4h3v-3" />
  </>,
);

export const DsHeart = makeIcon(
  'heart',
  <>
    <path d="M12 20s-7-4.2-7-9a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 4.8-7 9-7 9Z" />
  </>,
  <>
    <path
      d="M12 20s-7-4.2-7-9a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 4.8-7 9-7 9Z"
      fill="currentColor"
      stroke="none"
    />
  </>,
);

export const DsBookmark = makeIcon(
  'bookmark',
  <>
    <path d="M6 4h12v17l-6-4.5L6 21V4Z" />
  </>,
  <>
    <path d="M6 4h12v17l-6-4.5L6 21V4Z" fill="currentColor" stroke="none" />
  </>,
);

export const DsRepeat = makeIcon(
  'repeat',
  <>
    <path d="M4 9V7.5A2.5 2.5 0 0 1 6.5 5H18l-3-3M20 15v1.5A2.5 2.5 0 0 1 17.5 19H6l3 3" />
  </>,
);

export const DsUpload = makeIcon(
  'upload',
  <>
    <path d="M12 16V4M7.5 8.5 12 4l4.5 4.5" />
    <path d="M4 15v4.5h16V15" />
  </>,
);

/** Cloud arrow: a cloud that holds an up arrow, as row 367 draws it. */
export const DsCloudUpload = makeIcon(
  'cloud-upload',
  <>
    <path d="M4 14.9A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.24" />
    <path d="M12 12v9" />
    <path d="m8.6 15.4 3.4-3.4 3.4 3.4" />
  </>,
);

export const DsChart = makeIcon(
  'chart',
  <>
    <path d="M4 20h16M7 20v-6M12 20V8M17 20v-9" />
  </>,
);

export const DsEyeOff = makeIcon(
  'eye-off',
  <>
    <path d="M3 3l18 18M10.6 6.3A9.6 9.6 0 0 1 12 6c5 0 8.5 4.5 9.5 6-.5.8-1.6 2.2-3.2 3.4M6.4 7.6C4.6 9 3.3 10.7 2.5 12c1 1.5 4.5 6 9.5 6 1.6 0 3-.5 4.2-1.2" />
    <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
  </>,
);

export const DsFlag = makeIcon(
  'flag',
  <>
    <path d="M6 21V4h11l-2 4 2 4H6" />
  </>,
);

export const DsPen = makeIcon(
  'pen',
  <>
    <path d="M4 20h4l11-11-4-4L4 16v4Z" />
    <path d="m14 6 4 4" />
  </>,
);

export const DsLock = makeIcon(
  'lock',
  <>
    <rect x="5" y="10.5" width="14" height="9.5" rx="2.5" />
    <path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" />
  </>,
);

/** Archive: a lid with the box under it, and the two lines a stored post folds
    into (Chapter 04 row 97). */
export const DsArchive = makeIcon(
  'archive',
  <>
    <rect x="3.5" y="4" width="17" height="4.5" rx="1.5" />
    <path d="M5.5 8.5v9a2.5 2.5 0 0 0 2.5 2.5h8a2.5 2.5 0 0 0 2.5-2.5v-9" />
    <path d="M10 12h4" />
  </>,
);

export const DsCalendar = makeIcon(
  'calendar',
  <>
    <rect x="4" y="6" width="16" height="14" rx="3" />
    <path d="M8 3.5V7M16 3.5V7M4 11h16" />
  </>,
);

export const DsImage = makeIcon(
  'image',
  <>
    <rect x="4" y="4.5" width="16" height="15" rx="3" />
    <circle cx="9" cy="9.5" r="1.5" />
    <path d="m5 17 5-5 4 4 2.5-2.5L20 17" />
  </>,
);

export const DsPhone = makeIcon(
  'phone',
  <>
    <path d="M6.5 4h3l1.5 4-2 1.5a10 10 0 0 0 5.5 5.5L16 13l4 1.5v3a2 2 0 0 1-2.2 2A15.5 15.5 0 0 1 4.5 6.2 2 2 0 0 1 6.5 4Z" />
  </>,
);

/* ---- People and rooms ---------------------------------------------------- */

export const DsMessage = makeIcon(
  'message',
  <>
    <path d="M4.5 6.5h15v10h-8L7 20v-3.5H4.5v-10Z" />
  </>,
  <>
    <path
      d="M4.5 6.5h15v10h-8L7 20v-3.5H4.5v-10Z"
      fill="currentColor"
      stroke="none"
    />
  </>,
);

export const DsUsers = makeIcon(
  'users',
  <>
    <circle cx="9.5" cy="8.5" r="3.5" />
    <path d="M3 19c0-3.3 2.9-5.5 6.5-5.5S16 15.7 16 19" />
    <path d="M16.5 5.4a3.4 3.4 0 0 1 0 6.2M17.8 13.9c1.9.7 3.2 2.3 3.2 4.6" />
  </>,
);

export const DsGraduation = makeIcon(
  'graduation',
  <>
    <path d="M3 9.2 12 5l9 4.2-9 4.2L3 9.2Z" />
    <path d="M7 11.3v4.8c0 1.6 2.2 2.9 5 2.9s5-1.3 5-2.9v-4.8" />
    <path d="M21 9.2v5" />
  </>,
);

/* The registry gives later screens a stable list to audit and document. */
export const DS_ICONS = {
  chevronLeft: DsChevronLeft,
  chevronRight: DsChevronRight,
  chevronUp: DsChevronUp,
  chevronDown: DsChevronDown,
  close: DsClose,
  plus: DsPlus,
  send: DsSend,
  mic: DsMic,
  camera: DsCamera,
  smilePlus: DsSmilePlus,
  search: DsSearch,
  bell: DsBell,
  bellOff: DsBellOff,
  more: DsMore,
  pin: DsPin,
  star: DsStar,
  confetti: DsConfetti,
  reply: DsReply,
  check: DsCheck,
  checks: DsChecks,
  message: DsMessage,
  users: DsUsers,
  graduation: DsGraduation,
  arrowUp: DsArrowUp,
  radio: DsRadio,
  megaphone: DsMegaphone,
  heart: DsHeart,
  bookmark: DsBookmark,
  repeat: DsRepeat,
  upload: DsUpload,
  cloudUpload: DsCloudUpload,
  chart: DsChart,
  eyeOff: DsEyeOff,
  flag: DsFlag,
  pen: DsPen,
  lock: DsLock,
  calendar: DsCalendar,
  image: DsImage,
  phone: DsPhone,
} as const;

export type DsIconName = keyof typeof DS_ICONS;
