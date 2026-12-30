import React from 'react';

/**
 * Final §5 icon squircle (`.ti`): vivid system fills for list rows, toolkit and
 * Create tiles. Light fills (gold, orange, teal) pair with dark ink so the icon
 * glyph always clears 3:1; deep fills (green, red, blue, purple, dark) use white.
 */
export type IconTileTone =
  | 'green'
  | 'red'
  | 'blue'
  | 'orange'
  | 'purple'
  | 'teal'
  | 'gold'
  | 'dark'
  | 'gray'
  | 'soft';

export type IconTileSize = 'sm' | 'md' | 'lg' | 'attach' | 'xl';

const tones: Record<IconTileTone, string> = {
  green: 'bg-brand-fill text-on-brand',
  red: 'bg-[#ff3b30] text-white',
  blue: 'bg-[#0a84ff] text-white',
  orange: 'bg-[#ff9f0a] text-[#3a2200]',
  purple: 'bg-[#af52de] text-white',
  teal: 'bg-[#30b0c7] text-[#063a44]',
  gold: 'bg-gold text-[#3a2a00]',
  dark: 'bg-[#1c1f1d] text-white dark:bg-[#2b302d]',
  gray: 'bg-[#8e8e93] text-white',
  soft: 'bg-tint-bg text-brand',
};

const sizes: Record<IconTileSize, { box: string; icon: string }> = {
  sm: { box: 'h-[30px] w-[30px] rounded-[8px]', icon: 'h-4 w-4' },
  md: { box: 'h-[38px] w-[38px] rounded-[11px]', icon: 'h-5 w-5' },
  lg: { box: 'h-11 w-11 rounded-[12px]', icon: 'h-[22px] w-[22px]' },
  attach: { box: 'h-[58px] w-[58px] rounded-[18px]', icon: 'h-[26px] w-[26px]' },
  xl: { box: 'h-[76px] w-[76px] rounded-[26px]', icon: 'h-8 w-8' },
};

export interface IconTileProps {
  icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean | 'true' | 'false' }>;
  tone?: IconTileTone;
  size?: IconTileSize;
  className?: string;
}

export function IconTile({ icon: Icon, tone = 'green', size = 'md', className = '' }: IconTileProps) {
  const s = sizes[size];
  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none grid shrink-0 place-items-center ${s.box} ${tones[tone]} ${className}`}
    >
      <Icon className={s.icon} aria-hidden="true" />
    </span>
  );
}
