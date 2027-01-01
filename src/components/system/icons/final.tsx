/* The Final design prototype icon paths. Kept behind the lucide-compatible
   API so existing screens share one measured 24px, 1.9pt icon family. */
import React from 'react';

const GLYPHS: Record<string, string> = {
  pulse: "<path d=\"M3 12h4l3-8 4 16 3-8h4\"/>",
  message: "<path d=\"M21 12a8 8 0 0 1-11.5 7.2L4 20l1-4.6A8 8 0 1 1 21 12z\"/>",
  messageoff: "<path d=\"M21 12a8 8 0 0 1-11.5 7.2L4 20l1-4.6A8 8 0 1 1 21 12z\"/><path d=\"M3 3l18 18\"/>",
  grad: "<path d=\"M22 10 12 5 2 10l10 5 10-5z\"/><path d=\"M6 12v5c3 2.5 9 2.5 12 0v-5\"/>",
  compass: "<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"m15.5 8.5-2 5-5 2 2-5z\"/>",
  plus: "<path d=\"M12 5v14M5 12h14\"/>",
  search: "<circle cx=\"11\" cy=\"11\" r=\"7\"/><path d=\"m20 20-3.5-3.5\"/>",
  bell: "<path d=\"M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8z\"/><path d=\"M10 20a2 2 0 0 0 4 0\"/>",
  back: "<path d=\"m15 5-7 7 7 7\"/>",
  chev: "<path d=\"m9 5 7 7-7 7\"/>",
  x: "<path d=\"M6 6l12 12M18 6 6 18\"/>",
  check: "<path d=\"m5 12.5 4.5 4.5L19 7.5\"/>",
  camera: "<path d=\"M4 8h3l2-3h6l2 3h3v11H4z\"/><circle cx=\"12\" cy=\"13\" r=\"3.5\"/>",
  image: "<rect x=\"3\" y=\"4\" width=\"18\" height=\"16\" rx=\"3\"/><circle cx=\"9\" cy=\"10\" r=\"1.6\"/><path d=\"m21 16-5-5-9 9\"/>",
  mic: "<rect x=\"9\" y=\"3\" width=\"6\" height=\"12\" rx=\"3\"/><path d=\"M5 11a7 7 0 0 0 14 0M12 18v3\"/>",
  clip: "<path d=\"m20 11-8.5 8.5a5 5 0 0 1-7-7L13 4a3.3 3.3 0 0 1 4.7 4.7L9.2 17.2a1.7 1.7 0 0 1-2.4-2.4L14.5 7\"/>",
  up: "<path d=\"M12 19V5M6 11l6-6 6 6\"/>",
  heart: "<path d=\"M12 20s-8-4.7-8-10.5A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 8 2.5C20 15.3 12 20 12 20z\"/>",
  reply: "<path d=\"M9 8 4 13l5 5\"/><path d=\"M4 13h10a6 6 0 0 1 6 6v1\"/>",
  repeat: "<path d=\"m17 3 4 4-4 4\"/><path d=\"M3 11V9a2 2 0 0 1 2-2h16M7 21l-4-4 4-4\"/><path d=\"M21 13v2a2 2 0 0 1-2 2H3\"/>",
  bookmark: "<path d=\"M6 4h12v17l-6-4-6 4z\"/>",
  share: "<path d=\"M12 15V3M7 8l5-5 5 5\"/><path d=\"M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7\"/>",
  more: "<circle cx=\"5\" cy=\"12\" r=\"1.2\" fill=\"currentColor\"/><circle cx=\"12\" cy=\"12\" r=\"1.2\" fill=\"currentColor\"/><circle cx=\"19\" cy=\"12\" r=\"1.2\" fill=\"currentColor\"/>",
  flame: "<path d=\"M12 22c4 0 7-2.8 7-7 0-3-1.8-5-3-7-1 2-2 2.5-3 2.5C13 8 12.5 4 10 2c0 4-5 6-5 12 0 4.5 3 8 7 8z\"/>",
  calendar: "<rect x=\"3\" y=\"5\" width=\"18\" height=\"16\" rx=\"3\"/><path d=\"M3 10h18M8 3v4M16 3v4\"/>",
  clock: "<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M12 7v5l3 2\"/>",
  book: "<path d=\"M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z\"/><path d=\"M4 19V5\"/>",
  bookopen: "<path d=\"M12 6.5C10.5 5.2 8.6 4.6 6 4.6H3v13h3c2.6 0 4.5.6 6 1.9M12 6.5c1.5-1.3 3.4-1.9 6-1.9h3v13h-3c-2.6 0-4.5.6-6 1.9M12 6.5v13\"/>",
  calc: "<rect x=\"5\" y=\"3\" width=\"14\" height=\"18\" rx=\"3\"/><path d=\"M8 7h8M8 12h2M14 12h2M8 16h2M14 16h2\"/>",
  users: "<circle cx=\"9\" cy=\"8\" r=\"3.5\"/><path d=\"M2.5 20a6.5 6.5 0 0 1 13 0\"/><circle cx=\"17\" cy=\"9\" r=\"2.5\"/><path d=\"M17 14a5 5 0 0 1 4.5 5\"/>",
  user: "<circle cx=\"12\" cy=\"8\" r=\"4\"/><path d=\"M4 21a8 8 0 0 1 16 0\"/>",
  gear: "<circle cx=\"12\" cy=\"12\" r=\"3\"/><path d=\"M12 2v3M12 19v3M4.9 4.9 7 7M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1 7 17M17 7l2.1-2.1\"/>",
  lock: "<rect x=\"5\" y=\"11\" width=\"14\" height=\"10\" rx=\"3\"/><path d=\"M8 11V8a4 4 0 0 1 8 0v3\"/>",
  shield: "<path d=\"M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z\"/><path d=\"m9 12 2 2 4-4\"/>",
  moon: "<path d=\"M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z\"/>",
  sun: "<circle cx=\"12\" cy=\"12\" r=\"4\"/><path d=\"M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M5 19l1.5-1.5M17.5 6.5 19 5\"/>",
  textsize: "<path d=\"M3 19 8 6l5 13M5 14h6M15 19l3-7 3 7M16 17h4\"/>",
  eye: "<path d=\"M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z\"/><circle cx=\"12\" cy=\"12\" r=\"3\"/>",
  eyeoff: "<path d=\"M3 3l18 18M10.6 6.1A9 9 0 0 1 12 6c6 0 10 6 10 6a17 17 0 0 1-3.2 3.7M6.6 7.6A17 17 0 0 0 2 12s4 6 10 6a9.5 9.5 0 0 0 3.4-.6\"/>",
  pin: "<path d=\"M20 10c0 4.99-5.54 10.19-7.4 11.8a1 1 0 0 1-1.2 0C9.54 20.19 4 14.99 4 10a8 8 0 0 1 16 0\"/><circle cx=\"12\" cy=\"10\" r=\"3\"/>",
  pinoff: "<path d=\"M20 10c0 4.99-5.54 10.19-7.4 11.8a1 1 0 0 1-1.2 0C9.54 20.19 4 14.99 4 10a8 8 0 0 1 16 0\"/><circle cx=\"12\" cy=\"10\" r=\"3\"/><path d=\"M3 3l18 18\"/>",
  thumbtack: "<path d=\"M12 17v5\"/><path d=\"M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z\"/>",
  send: "<path d=\"M14.5 21.7a.5.5 0 0 0 .94-.02l6.5-19a.5.5 0 0 0-.63-.64l-19 6.5a.5.5 0 0 0-.03.94l7.93 3.18a2 2 0 0 1 1.11 1.11z\"/><path d=\"M21.85 2.15 10.9 13.1\"/>",
  refresh: "<path d=\"M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8\"/><path d=\"M21 3v5h-5\"/><path d=\"M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16\"/><path d=\"M8 16H3v5\"/>",
  mute: "<path d=\"M6 8a6 6 0 0 1 9.5-4.9M18 11c0 5 3 5 3 5H5\"/><path d=\"M3 3l18 18M10 20a2 2 0 0 0 4 0\"/>",
  trash: "<path d=\"M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6\"/>",
  copy: "<rect x=\"8\" y=\"8\" width=\"12\" height=\"12\" rx=\"3\"/><path d=\"M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2\"/>",
  edit: "<path d=\"M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z\"/>",
  star: "<path d=\"m12 3 2.8 5.8 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.3l1.1-6.2L3 9.7l6.2-.9z\"/>",
  flag: "<path d=\"M5 21V4M5 4h11l-2 4 2 4H5\"/>",
  filter: "<path d=\"M4 6h16M7 12h10M10 18h4\"/>",
  pinmap: "<path d=\"M12 21s7-6 7-11a7 7 0 0 0-14 0c0 5 7 11 7 11z\"/><circle cx=\"12\" cy=\"10\" r=\"2.5\"/>",
  file: "<path d=\"M6 3h8l5 5v13H6z\"/><path d=\"M14 3v5h5\"/>",
  download: "<path d=\"M12 4v11M7 11l5 5 5-5M5 20h14\"/>",
  upload: "<path d=\"M12 16V5M7 9l5-5 5 5M5 20h14\"/>",
  /* Row 087 (design p.87): the video card's expand/collapse pair. Drawn on the same 24 grid
     and 1.9 pt weight as the rest of the family — corners that open outward, and the same
     corners pulled inward. Nothing else in the set says "full screen", and reusing the share
     mark for a different verb is how row 094's plate got a button that meant the wrong thing. */
  expand: "<path d=\"M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7\"/>",
  collapse: "<path d=\"M4 10V4h6M20 14v6h-6M10 10 4 4M14 14l6 6\"/>",
  qr: "<rect x=\"4\" y=\"4\" width=\"6\" height=\"6\" rx=\"1\"/><rect x=\"14\" y=\"4\" width=\"6\" height=\"6\" rx=\"1\"/><rect x=\"4\" y=\"14\" width=\"6\" height=\"6\" rx=\"1\"/><path d=\"M14 14h3v3M20 14v6M14 20h3\"/>",
  wifioff: "<path d=\"M3 3l18 18M8.5 16.4a5 5 0 0 1 7 0M5 12.9a10 10 0 0 1 3.4-2M10 5.2A15 15 0 0 1 22 9M2 9a15 15 0 0 1 3-2M12 20h.01\"/>",
  hourglass: "<path d=\"M6 3h12M6 21h12M7 3c0 6 5 6 5 9s-5 3-5 9M17 3c0 6-5 6-5 9s5 3 5 9\"/>",
  /* Row 089 (design p.89): the deal tile's price tag. This family already draws a
     shopping bag — that is the market listing's tile, three cards away in the same
     five-card row — and the panel gives the deal a tag, a different shape and a
     different hue. Reusing one glyph across two tiles of one family is exactly the
     shortcut row 087 refused for expand/collapse. */
  tag: "<path d=\"M11.2 2H4.6A2.6 2.6 0 0 0 2 4.6v6.6c0 .7.3 1.3.8 1.8l8.2 8.2a2.4 2.4 0 0 0 3.4 0l6.6-6.6a2.4 2.4 0 0 0 0-3.4l-8.2-8.2a2.6 2.6 0 0 0-1.6-.8Z\"/><circle cx=\"7.4\" cy=\"7.4\" r=\"1.5\"/>",
  ban: "<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"m5.6 5.6 12.8 12.8\"/>",
  mail: "<rect x=\"3\" y=\"5\" width=\"18\" height=\"14\" rx=\"3\"/><path d=\"m4 8 8 6 8-6\"/>",
  key: "<circle cx=\"8\" cy=\"15\" r=\"4\"/><path d=\"m11 12 9-9M16 7l3 3\"/>",
  logout: "<path d=\"M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4M15 8l4 4-4 4M19 12H9\"/>",
  phone: "<rect x=\"6\" y=\"2\" width=\"12\" height=\"20\" rx=\"3\"/><path d=\"M11 18h2\"/>",
  sparkle: "<path d=\"M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z\"/>",
  globe: "<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18\"/>",
  megaphone: "<path d=\"M3 11v3l12 5V6zM15 8c3 0 5 1.5 5 4s-2 4-5 4M6 14l1 6h3l-1-5\"/>",
  poll: "<path d=\"M5 20V10M12 20V4M19 20v-7\"/>",
  calplus: "<rect x=\"3\" y=\"5\" width=\"18\" height=\"16\" rx=\"3\"/><path d=\"M3 10h18M8 3v4M16 3v4M12 13v5M9.5 15.5h5\"/>",
  ghost: "<path d=\"M5 21V11a7 7 0 0 1 14 0v10l-3-2-2 2-2-2-2 2-2-2z\"/><circle cx=\"9.5\" cy=\"11\" r=\"1\"/><circle cx=\"14.5\" cy=\"11\" r=\"1\"/>",
  play: "<path d=\"M7 4.5v15l12.5-7.5z\" fill=\"currentColor\"/>",
  pause: "<path d=\"M8 5v14M16 5v14\" stroke-width=\"3\"/>",
  timer: "<circle cx=\"12\" cy=\"13\" r=\"8\"/><path d=\"M12 9v4l2 2M9 2h6\"/>",
  info: "<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M12 11v6M12 7.5v.01\"/>",
  triangle: "<path d=\"M12 3 2 21h20z\"/><path d=\"M12 10v5M12 18v.01\"/>",
  checkc: "<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"m8 12.5 3 3 5-6\"/>",
  at: "<circle cx=\"12\" cy=\"12\" r=\"4\"/><path d=\"M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-4 8\"/>",
  list: "<path d=\"M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01\"/>",
  smile: "<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M8 14s1.5 2.5 4 2.5S16 14 16 14M9 9.5v.01M15 9.5v.01\"/>",
  arch: "<rect x=\"3\" y=\"4\" width=\"18\" height=\"5\" rx=\"1.5\"/><path d=\"M5 9v10h14V9M10 13h4\"/>",
  fwd: "<path d=\"m15 5 5 5-5 5\"/><path d=\"M20 10H10a6 6 0 0 0-6 6v3\"/>",
  badge: "<circle cx=\"12\" cy=\"9\" r=\"6\"/><path d=\"m8.5 14-1.5 7 5-3 5 3-1.5-7\"/>",
  trend: "<path d=\"m3 17 6-6 4 4 8-8M15 7h6v6\"/>",
  cart: "<path d=\"M3 4h2l2.5 11h10L20 7H6\"/><circle cx=\"9\" cy=\"19\" r=\"1.5\"/><circle cx=\"17\" cy=\"19\" r=\"1.5\"/>",
  car: "<path d=\"M5 16V11l2-5h10l2 5v5M3 16h18M7.5 19v-3M16.5 19v-3M5 11h14\"/>",
  share2: "<circle cx=\"6\" cy=\"12\" r=\"2.5\"/><circle cx=\"18\" cy=\"6\" r=\"2.5\"/><circle cx=\"18\" cy=\"18\" r=\"2.5\"/><path d=\"m8.2 10.8 7.6-3.6M8.2 13.2l7.6 3.6\"/>",
  target: "<circle cx=\"12\" cy=\"12\" r=\"9\"/><circle cx=\"12\" cy=\"12\" r=\"5\"/><circle cx=\"12\" cy=\"12\" r=\"1.2\"/>",
  wifi: "<path d=\"M2 9a15 15 0 0 1 20 0M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0M12 20h.01\"/>",
  drop: "<path d=\"M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z\"/>",
  home: "<path d=\"m3 11 9-8 9 8M5 10v10h14V10\"/>",
  link: "<path d=\"M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4L11.5 6M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1.5-1.5\"/>",
  extlink: "<path d=\"M15 3h6v6\"/><path d=\"M10 14 21 3\"/><path d=\"M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6\"/>",
  apple: "<path d=\"M16.5 3c0 2-1.6 3.6-3.4 3.6-.2-1.9 1.5-3.6 3.4-3.6zM12 7.5c1.2 0 2.2.7 3.3.7 1 0 2-.7 3.2-.7-1.8 1-2.5 2.6-2.5 4.4 0 2.2 1.6 3.4 2.8 3.9-.9 2.7-2.6 5.2-4.2 5.2-1 0-1.5-.6-2.6-.6s-1.600.6-2.600.6c-1.800 0-4.900-3.600-4.900-8.200 0-3 1.900-4.700 3.800-4.700 1.200 0 2.200.9 3.700.9z\"/>",
  calcheck: "<rect x=\"3\" y=\"5\" width=\"18\" height=\"16\" rx=\"3\"/><path d=\"M3 10h18M8 3v4M16 3v4M9 15l2 2 4-4\"/>",
  sheet: "<path d=\"M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7z\"/><path d=\"M14 2v5h5\"/><path d=\"M8 13h2\"/><path d=\"M14 13h2\"/><path d=\"M8 17h2\"/><path d=\"M14 17h2\"/>",
  userplus: "<circle cx=\"9\" cy=\"8\" r=\"3.6\"/><path d=\"M3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5M18 8v6M15 11h6\"/>",
  pie: "<path d=\"M21.2 15.9A10 10 0 1 1 8 2.8\"/><path d=\"M22 12A10 10 0 0 0 12 2v10z\"/>",
  scanqr: "<path d=\"M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2\"/><path d=\"M8 8h3v3H8zM14 8h2M14 11h2M8 14h2M8 17h2M13 14h3v3h-3z\"/>",
  android: "<path d=\"M5 17V10a7 7 0 0 1 14 0v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2zM8 4 6.5 2M16 4l1.500-2M9.500 10v.01M14.500 10v.01\"/>",
};

type FinalIconProps = Omit<React.SVGProps<SVGSVGElement>, 'children'> & { size?: number | string };

function icon(name: string, glyph: string, rotate?: number) {
  const Icon = React.forwardRef<SVGSVGElement, FinalIconProps>(({ size = 24, strokeWidth = 1.9, style, ...props }, ref) => (
    <svg ref={ref} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width={size} height={size}
      fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round"
      aria-hidden="true" focusable="false" data-final-icon={name}
      style={rotate ? { ...style, transform: `${style?.transform ?? ''} rotate(${rotate}deg)` } : style}
      dangerouslySetInnerHTML={{ __html: GLYPHS[glyph] }} {...props} />
  ));
  Icon.displayName = `Final${name}`;
  return Icon;
}


export const Activity = icon('Activity', 'pulse');
export const ChartPie = icon('ChartPie', 'pie');
export const Maximize2 = icon('Maximize2', 'expand');
export const Minimize2 = icon('Minimize2', 'collapse');
export const ScanQrCode = icon('ScanQrCode', 'scanqr');
export const AlertCircle = icon('AlertCircle', 'info');
export const AlertTriangle = icon('AlertTriangle', 'info');
export const Archive = icon('Archive', 'arch');
export const ArchiveRestore = icon('ArchiveRestore', 'arch');
export const ArrowDown = icon('ArrowDown', 'up', 180);
export const ArrowLeft = icon('ArrowLeft', 'back');
export const ArrowUpRight = icon('ArrowUpRight', 'share');
export const Atom = icon('Atom', 'sparkle');
export const Award = icon('Award', 'badge');
export const BadgeCheck = icon('BadgeCheck', 'badge');
export const Ban = icon('Ban', 'ban');
export const BarChart3 = icon('BarChart3', 'trend');
export const Bell = icon('Bell', 'bell');
export const BellOff = icon('BellOff', 'mute');
export const BellRing = icon('BellRing', 'bell');
export const Bike = icon('Bike', 'car');
export const BookOpen = icon('BookOpen', 'bookopen');
export const Bookmark = icon('Bookmark', 'bookmark');
export const Briefcase = icon('Briefcase', 'arch');
export const Building2 = icon('Building2', 'home');
export const Calculator = icon('Calculator', 'calc');
export const CalendarDays = icon('CalendarDays', 'calendar');
export const CalendarCheck = icon('CalendarCheck', 'calcheck');
export const Camera = icon('Camera', 'camera');
export const Car = icon('Car', 'car');
export const Check = icon('Check', 'check');
export const CheckCheck = icon('CheckCheck', 'check');
export const CheckCircle2 = icon('CheckCircle2', 'checkc');
export const ChevronDown = icon('ChevronDown', 'chev', 90);
export const ChevronLeft = icon('ChevronLeft', 'back');
export const ChevronRight = icon('ChevronRight', 'chev');
export const ChevronUp = icon('ChevronUp', 'chev', -90);
export const Clock = icon('Clock', 'clock');
export const Compass = icon('Compass', 'compass');
export const Contact = icon('Contact', 'user');
export const Contrast = icon('Contrast', 'eye');
export const Copy = icon('Copy', 'copy');
export const Cpu = icon('Cpu', 'gear');
export const Crown = icon('Crown', 'star');
export const Download = icon('Download', 'download');
export const Edit3 = icon('Edit3', 'edit');
export const ExternalLink = icon('ExternalLink', 'extlink');
export const Eye = icon('Eye', 'eye');
export const EyeOff = icon('EyeOff', 'eyeoff');
export const FileText = icon('FileText', 'file');
export const FileSpreadsheet = icon('FileSpreadsheet', 'sheet');
export const Filter = icon('Filter', 'filter');
export const Flag = icon('Flag', 'flag');
export const Flame = icon('Flame', 'flame');
export const Folder = icon('Folder', 'file');
export const Forward = icon('Forward', 'fwd');
export const Ghost = icon('Ghost', 'ghost');
export const Globe = icon('Globe', 'globe');
export const GraduationCap = icon('GraduationCap', 'grad');
export const Home = icon('Home', 'home');
export const HandHeart = icon('HandHeart', 'heart');
export const HardDriveDownload = icon('HardDriveDownload', 'download');
export const Heart = icon('Heart', 'heart');
export const HeartPulse = icon('HeartPulse', 'heart');
export const Hourglass = icon('Hourglass', 'hourglass');
export const IdCard = icon('IdCard', 'badge');
export const Image = icon('Image', 'image');
export const ImageOff = icon('ImageOff', 'image');
export const ImagePlus = icon('ImagePlus', 'image');
export const Info = icon('Info', 'info');
export const KeyRound = icon('KeyRound', 'key');
export const LifeBuoy = icon('LifeBuoy', 'target');
export const Link2 = icon('Link2', 'link');
export const Loader2 = icon('Loader2', 'repeat');
export const Lock = icon('Lock', 'lock');
export const LockKeyhole = icon('LockKeyhole', 'lock');
export const LogOut = icon('LogOut', 'logout');
export const Mail = icon('Mail', 'mail');
export const MailCheck = icon('MailCheck', 'checkc');
export const MapPin = icon('MapPin', 'pinmap');
export const Megaphone = icon('Megaphone', 'megaphone');
export const MessageCircle = icon('MessageCircle', 'message');
export const MessageCircleOff = icon('MessageCircleOff', 'messageoff');
export const MessageSquare = icon('MessageSquare', 'message');
export const Mic = icon('Mic', 'mic');
export const MicOff = icon('MicOff', 'mic');
export const Video = icon('Video', 'camera');
export const VideoOff = icon('VideoOff', 'camera');
export const PhoneOff = icon('PhoneOff', 'phone');
export const PhoneIncoming = icon('PhoneIncoming', 'phone');
export const SwitchCamera = icon('SwitchCamera', 'repeat');
export const Moon = icon('Moon', 'moon');
export const MoreHorizontal = icon('MoreHorizontal', 'more');
export const Paperclip = icon('Paperclip', 'clip');
export const Pause = icon('Pause', 'pause');
export const PenLine = icon('PenLine', 'edit');
export const Pencil = icon('Pencil', 'edit');
export const Phone = icon('Phone', 'phone');
export const PhoneCall = icon('PhoneCall', 'phone');
export const PhoneMissed = icon('PhoneMissed', 'phone');
export const Pin = icon('Pin', 'pin');
export const PinOff = icon('PinOff', 'pinoff');
export const ThumbTack = icon('ThumbTack', 'thumbtack');
export const Play = icon('Play', 'play');
export const Plus = icon('Plus', 'plus');
export const QrCode = icon('QrCode', 'qr');
export const Radio = icon('Radio', 'pulse');
export const RefreshCw = icon('RefreshCw', 'refresh');
export const Repeat2 = icon('Repeat2', 'refresh');
export const Reply = icon('Reply', 'reply');
export const Rotate3d = icon('Rotate3d', 'target');
export const RotateCcw = icon('RotateCcw', 'repeat');
export const Scale = icon('Scale', 'target');
export const Search = icon('Search', 'search');
export const Send = icon('Send', 'send');
export const Settings = icon('Settings', 'gear');
export const Share = icon('Share', 'share');
export const Share2 = icon('Share2', 'share2');
export const Shield = icon('Shield', 'shield');
export const ShieldAlert = icon('ShieldAlert', 'shield');
export const ShieldCheck = icon('ShieldCheck', 'checkc');
export const ShoppingBag = icon('ShoppingBag', 'cart');
export const SlidersHorizontal = icon('SlidersHorizontal', 'filter');
export const SmilePlus = icon('SmilePlus', 'smile');
export const Sparkles = icon('Sparkles', 'sparkle');
export const Square = icon('Square', 'file');
export const SquarePen = icon('SquarePen', 'edit');
export const Star = icon('Star', 'star');
export const Sun = icon('Sun', 'sun');
export const Tag = icon('Tag', 'tag');
export const Target = icon('Target', 'target');
export const ThumbsUp = icon('ThumbsUp', 'check');
export const Timer = icon('Timer', 'timer');
export const Trash2 = icon('Trash2', 'trash');
export const TrendingUp = icon('TrendingUp', 'trend');
export const TriangleAlert = icon('TriangleAlert', 'triangle');
export const Trophy = icon('Trophy', 'badge');
export const Upload = icon('Upload', 'upload');
export const UserCheck = icon('UserCheck', 'user');
export const UserPlus = icon('UserPlus', 'userplus');
export const UserRound = icon('UserRound', 'user');
export const UserX = icon('UserX', 'ban');
export const Users = icon('Users', 'users');
export const Vibrate = icon('Vibrate', 'phone');
export const Volume2 = icon('Volume2', 'megaphone');
export const VolumeX = icon('VolumeX', 'mute');
export const WifiOff = icon('WifiOff', 'wifioff');
export const X = icon('X', 'x');
export const XCircle = icon('XCircle', 'x');
export const Zap = icon('Zap', 'sparkle');
export const ZoomIn = icon('ZoomIn', 'search');
