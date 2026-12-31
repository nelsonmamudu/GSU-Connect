/**
 * The cosmetic side of GSU Plus.
 *
 * Core features are never gated. Only appearance is: profile themes, profile
 * frames, card styles, sticker packs and badges. Emerald (theme and card),
 * Plain and Department frames, and the free sticker packs stay free. A free
 * user sees the locked items with a Plus mark and can tap to the Plus sheet.
 *
 * Selecting a Plus item never breaks the free look: when entitlement is lost,
 * `resolveActiveCosmetic` falls back to the free default.
 */
export type CosmeticKind = 'theme' | 'frame' | 'card_style' | 'sticker_pack' | 'badge';

export interface CosmeticItem {
  id: string;
  name: string;
  plusOnly: boolean;
  subtitle?: string;
  className?: string;
}

export const PROFILE_THEMES: CosmeticItem[] = [
  { id: 'emerald', name: 'Emerald', plusOnly: false, className: 'pf-theme-green' },
  { id: 'sunset', name: 'Sunset', plusOnly: true, className: 'pf-theme-sunset' },
  { id: 'ocean', name: 'Ocean', plusOnly: true, className: 'pf-theme-ocean' },
  { id: 'midnight', name: 'Midnight', plusOnly: true, className: 'pf-theme-midnight' },
];

export const PROFILE_FRAMES: CosmeticItem[] = [
  { id: 'plain', name: 'Plain', plusOnly: false, subtitle: 'Free', className: 'pf-ring-plain' },
  { id: 'department', name: 'Department', plusOnly: false, subtitle: 'Free', className: 'pf-ring-dept' },
  { id: 'gold', name: 'Gold', plusOnly: true, subtitle: 'Plus', className: 'pf-ring-gold' },
  { id: 'aurora', name: 'Aurora', plusOnly: true, subtitle: 'Plus', className: 'pf-ring-aurora' },
  { id: 'flame', name: 'Flame', plusOnly: true, subtitle: 'Plus', className: 'pf-ring-flame' },
  { id: 'connector', name: 'Connector', plusOnly: false, subtitle: 'Earned', className: 'pf-ring-conn' },
];

export const CARD_STYLES: CosmeticItem[] = [
  { id: 'emerald', name: 'Emerald', plusOnly: false, className: '' },
  { id: 'midnight', name: 'Midnight', plusOnly: true, className: 'midnight' },
  { id: 'sunrise', name: 'Sunrise', plusOnly: true, className: 'sunrise' },
  { id: 'gold', name: 'Gold', plusOnly: true, className: 'gold' },
];

export const STICKER_PACKS: CosmeticItem[] = [
  { id: 'campus-slang', name: 'Campus slang', plusOnly: false, subtitle: '24 stickers · Free' },
  { id: 'exam-season', name: 'Exam season', plusOnly: false, subtitle: '18 stickers · Free' },
  { id: 'faculty-week', name: 'Faculty Week', plusOnly: false, subtitle: '16 stickers · Free' },
  { id: 'naija-vibes', name: 'Naija vibes', plusOnly: true, subtitle: '30 stickers · Plus' },
  { id: 'night-class', name: 'Night class', plusOnly: true, subtitle: '20 stickers · Plus' },
];

/** Badges that only Plus members hold. The rest are earned by activity or free. */
export const PLUS_BADGES: CosmeticItem[] = [
  { id: 'plus-founder', name: 'Plus Founder', plusOnly: true, subtitle: 'Plus' },
  { id: 'plus-gold', name: 'Gold Member', plusOnly: true, subtitle: 'Plus' },
];

const CATALOGUES: Record<CosmeticKind, CosmeticItem[]> = {
  theme: PROFILE_THEMES,
  frame: PROFILE_FRAMES,
  card_style: CARD_STYLES,
  sticker_pack: STICKER_PACKS,
  badge: PLUS_BADGES,
};

const FREE_DEFAULT: Record<CosmeticKind, string> = {
  theme: 'emerald',
  frame: 'plain',
  card_style: 'emerald',
  sticker_pack: 'campus-slang',
  badge: '',
};

export const COSMETIC_LIMITS = {
  streakShieldsPerMonth: 2,
  badgeSlots: 3,
} as const;

export interface CosmeticOption extends CosmeticItem {
  locked: boolean;
}

export function catalogue(kind: CosmeticKind): CosmeticItem[] {
  return CATALOGUES[kind];
}

export function findCosmetic(kind: CosmeticKind, id: string | null | undefined): CosmeticItem | null {
  if (!id) return null;
  return CATALOGUES[kind].find((item) => item.id === id) ?? null;
}

/** A Plus-only item is locked for a free user. Free items are never locked. */
export function isCosmeticLocked(item: CosmeticItem, isPlus: boolean): boolean {
  return item.plusOnly && !isPlus;
}

export function canUseCosmetic(item: CosmeticItem, isPlus: boolean): boolean {
  return !isCosmeticLocked(item, isPlus);
}

/** The catalogue as the UI draws it: every item, with its lock state. */
export function catalogueFor(kind: CosmeticKind, isPlus: boolean): CosmeticOption[] {
  return CATALOGUES[kind].map((item) => ({ ...item, locked: isCosmeticLocked(item, isPlus) }));
}

/**
 * The item actually applied right now. A Plus choice falls back to the free
 * default as soon as the student no longer has Plus, so the free theme never
 * disappears and the app never keeps a paid look without a paid plan.
 */
export function resolveActiveCosmetic(
  kind: CosmeticKind,
  selectedId: string | null | undefined,
  isPlus: boolean,
): CosmeticItem | null {
  const selected = findCosmetic(kind, selectedId);
  if (selected && canUseCosmetic(selected, isPlus)) return selected;
  const fallback = findCosmetic(kind, FREE_DEFAULT[kind]);
  if (fallback) return fallback;
  return CATALOGUES[kind][0] ?? null;
}

const STORAGE_PREFIX = 'gsu_plus_cosmetic_v1_';
const STORAGE_EVENT = 'gsu:plus-cosmetic-changed';

export function readCosmeticChoice(kind: CosmeticKind): string | null {
  try {
    return window.localStorage.getItem(`${STORAGE_PREFIX}${kind}`);
  } catch {
    return null;
  }
}

export function writeCosmeticChoice(kind: CosmeticKind, id: string): void {
  try {
    window.localStorage.setItem(`${STORAGE_PREFIX}${kind}`, id);
    window.dispatchEvent(new Event(STORAGE_EVENT));
  } catch {
    // A browser with storage blocked still sees the in-screen selection.
  }
}

export function cosmeticStorageEvent(): string {
  return STORAGE_EVENT;
}
