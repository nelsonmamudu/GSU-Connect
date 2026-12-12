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
  reply: DsReply,
  check: DsCheck,
  checks: DsChecks,
  message: DsMessage,
  users: DsUsers,
  graduation: DsGraduation,
} as const;

export type DsIconName = keyof typeof DS_ICONS;
