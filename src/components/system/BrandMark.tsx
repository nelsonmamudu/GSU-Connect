import React from 'react';

/**
 * The design's app mark: a green squircle holding two overlapping white circles
 * with the accent dot in the seam (`blocks.tsx` → `Logo`).
 *
 * Sizes come from the design: 22px in the Home header, 34px on the member card.
 * `bg-brand` follows the theme, so the mark turns mint in the dark exactly like
 * every other accent surface.
 */
export const BrandMark: React.FC<{ size?: number; className?: string }> = ({ size = 22, className = '' }) => (
  <span
    aria-hidden="true"
    className={`grid shrink-0 place-items-center bg-brand ${className}`}
    style={{ width: size, height: size, borderRadius: size * 0.27 }}
  >
    <svg width={size * 0.62} height={size * 0.62} viewBox="0 0 64 64" fill="none">
      <circle cx="25" cy="32" r="16" fill="#fff" fillOpacity={0.95} />
      <circle cx="40" cy="32" r="11.5" stroke="#fff" strokeWidth="5" />
      <circle cx="32.5" cy="32" r="4.5" fill="var(--brand)" />
    </svg>
  </span>
);

export default BrandMark;
