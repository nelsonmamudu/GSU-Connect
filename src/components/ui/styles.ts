// Shared class tokens, resolved from the role tokens in `src/styles/tokens.css`.
//
// Nothing here hardcodes a colour: every class reads a role (`surface`, `ink`,
// `brand`, `danger`…), so dark mode is a token swap and never a second stylesheet.
//
// Final §3.3 / §5 radius scale:
//   badge/role chip 7 · control 14 · card & inset group 22 · notice 24 ·
//   hero 28 · sheet 38 · one-line buttons/fields/chips = height / 2 (capsule).

export const radius = {
  badge: 'rounded-[7px]',
  input: 'rounded-[14px]',
  button: 'rounded-full',
  card: 'rounded-[22px]',
  alert: 'rounded-[14px]',
  notice: 'rounded-[24px]',
  hero: 'rounded-[28px]',
  sheet: 'rounded-[38px]',
} as const;

// 2px ring, 2px offset, and a solid colour that clears 3:1 on both themes.
// `:focus-visible` keeps pointer clicks clean and keyboard tabs ringed.
export const focusRing =
  'focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-surface focus-visible:ring-focus';

// Inputs stay at 16px+: anything smaller makes iOS Safari zoom the whole page
// when the field is focused. Final §5: quiet `--fill` well, 14px radius, no
// heavy inset shadow; the only focus cue is the tint hairline + ring.
export const inputClass =
  'w-full min-h-[48px] px-4 rounded-[14px] border bg-fill text-ink placeholder:text-ink-3 text-[16px] transition-colors focus:bg-surface focus:outline-none disabled:opacity-60 disabled:cursor-not-allowed focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-surface';

export function inputTone(invalid?: boolean): string {
  return invalid
    ? 'border-danger focus:border-danger focus-visible:ring-danger'
    : 'border-line focus:border-brand focus-visible:ring-focus';
}

export const controlClass =
  'min-h-[48px] px-4 pr-10 rounded-[14px] border bg-fill text-[16px] font-medium text-ink transition-colors focus:bg-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-surface focus-visible:ring-focus disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer appearance-none';

export const labelClass =
  'block text-[14px] font-semibold text-ink-2 mb-1.5';

// 12px is the caption floor for content text (§10.4.3 / undersized-ui-text).
export const hintClass =
  'mt-1.5 text-[13px] text-ink-muted leading-relaxed';

export const errorTextClass = 'mt-1.5 text-[13px] font-medium text-danger';

// Only hero cards and floating overlays carry elevation in Final (§3.3).
// Content cards & inset groups are 0.5px hairlines with zero drop shadow.
export const elevation = {
  resting: 'shadow-none',
  raised: 'shadow-raised',
  overlay: 'shadow-overlay',
  hero: 'shadow-resting',
} as const;
