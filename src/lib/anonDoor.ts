/**
 * Chapter 06 · «Anonymous» — screen ids, tab-bar rows, parent map and the
 * `?anon=<id>` door. CSS-free so the eager shell reads the door only.
 */

/** The 24 Chapter 06 screens, in Book row order (129–152). */
export const ANON06_SCREEN_IDS = [
  'pulse-feed',
  'pulse-detail',
  'pulse-compose',
  'gists-mine',
  'gist-menu-other',
  'gist-menu-own',
  'gist-delete-confirm',
  'gist-attach',
  'gist-media-feed',
  'gist-react',
  'gist-under18',
  'anon-staff-view',
  'gist-blocked',
  'gist-sent',
  'anon-comments-off',
  'anon-comment-menu',
  'anon-near-you',
  'anon-states',
  'anon-off',
  'anon-search',
  'pulse-explainer',
  'pulse-trending',
  'pulse-hidden',
  'pulse-voice',
] as const;

export type Anon06ScreenId = (typeof ANON06_SCREEN_IDS)[number];

/** Rows that sit on the real tab bar (the frames' `hasBar`). */
export const ANON06_TAB_SCREENS: ReadonlySet<Anon06ScreenId> = new Set<Anon06ScreenId>([
  'pulse-feed',
  'gist-media-feed',
  'pulse-trending',
  'pulse-hidden',
  'pulse-voice',
]);

/** Which primary tab the frame shows active on each tab row. */
export const ANON06_TAB_TARGET: Partial<Record<Anon06ScreenId, 'pulse' | 'explore'>> = {
  'pulse-feed': 'explore',
  'gist-media-feed': 'pulse',
  'pulse-trending': 'explore',
  'pulse-hidden': 'explore',
  'pulse-voice': 'explore',
};

/** Where back goes when the chapter's own stack is empty. */
export const ANON06_PARENT: Record<Anon06ScreenId, Anon06ScreenId | null> = {
  'pulse-feed': null,
  'pulse-detail': 'pulse-feed',
  'pulse-compose': 'pulse-feed',
  'gists-mine': 'pulse-feed',
  'gist-menu-other': 'pulse-detail',
  'gist-menu-own': 'gists-mine',
  'gist-delete-confirm': 'gist-menu-own',
  'gist-attach': 'pulse-compose',
  'gist-media-feed': null,
  'gist-react': 'pulse-detail',
  'gist-under18': 'pulse-feed',
  'anon-staff-view': null,
  'gist-blocked': 'pulse-compose',
  'gist-sent': 'pulse-compose',
  'anon-comments-off': 'pulse-detail',
  'anon-comment-menu': 'pulse-detail',
  'anon-near-you': 'pulse-feed',
  'anon-states': 'pulse-feed',
  'anon-off': 'pulse-feed',
  'anon-search': 'pulse-feed',
  'pulse-explainer': 'pulse-feed',
  'pulse-trending': 'pulse-feed',
  'pulse-hidden': null,
  'pulse-voice': null,
};

export function isAnon06ScreenId(value: unknown): value is Anon06ScreenId {
  return typeof value === 'string' && (ANON06_SCREEN_IDS as readonly string[]).includes(value);
}

/** `?anon=<id>` — the door a capture (or a link) uses to open one Chapter 06 screen. */
export function readAnon06Door(search?: string): Anon06ScreenId | null {
  if (typeof window === 'undefined') return null;
  const raw = (search ?? window.location.search).replace(/^\?/, '');
  const params = new URLSearchParams(raw);
  const id = params.get('anon');
  return isAnon06ScreenId(id) ? id : null;
}
