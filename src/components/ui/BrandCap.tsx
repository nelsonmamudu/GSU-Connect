import React from 'react';
import { BRAND_CAP_BOARD_PATH, BRAND_CAP_CROWN_PATH, BRAND_TASSEL_PATH } from './brandPaths';

/**
 * GSU Connect graduation cap with the gold tassel (`--gold` #f6b91a).
 *
 * Same geometry as the launcher icon / splash mark so the Welcome hero and the
 * Android home-screen icon read as one brand instead of a generic Lucide glyph.
 * `cap` is white on the green squircle (Welcome) or brand green on a white chat
 * bubble (launcher icon); the tassel is always gold.
 */
export function BrandCap({
  className = '',
  cap = 'currentColor',
  tassel = 'var(--gold, #f6b91a)',
  title,
}: {
  className?: string;
  cap?: string;
  tassel?: string;
  title?: string;
}) {
  return (
    <svg
      viewBox="184 360 656 340"
      fill="none"
      className={className}
      role={title ? 'img' : 'presentation'}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      focusable="false"
    >
      {title ? <title>{title}</title> : null}
      <path d={BRAND_CAP_CROWN_PATH} fill={cap} />
      <path d={BRAND_CAP_BOARD_PATH} fill={cap} />
      <path d={BRAND_TASSEL_PATH} fill={tassel} />
    </svg>
  );
}
