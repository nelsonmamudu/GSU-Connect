/**
 * Chapter 08 · «Moments, Notices & Clips» — screen ids, tab-bar rows, parent
 * map and the `?moments=<id>` door. CSS-free so the eager shell reads the door
 * only. Optional `&state=` picks one of a multi-state row's states.
 */

/** The 25 Chapter 08 screens, in Book row order (195–219). */
export const MOMENTS08_SCREEN_IDS = [
  'moments-viewer',
  'moment-reply',
  'moment-menu',
  'moments-mine',
  'moment-mine-play',
  'moment-noviewers',
  'moment-reply-sent',
  'moment-video',
  'moments-history',
  'moment-states',
  'notice-story',
  'notice-react',
  'clips-viewer',
  'clip-menu',
  'sound-page',
  'tip-sheet',
  'tip-sent',
  'tip-failed',
  'clip-comment-box',
  'clips-tabs-states',
  'clips-intro',
  'clips-how',
  'clips-create',
  'clips-publish',
  'clips-comments',
] as const;

export type Moments08ScreenId = (typeof MOMENTS08_SCREEN_IDS)[number];

/** Rows that sit on the real tab bar (the frames' `hasBar`). */
export const MOMENTS08_TAB_SCREENS: ReadonlySet<Moments08ScreenId> = new Set<Moments08ScreenId>(['clips-viewer']);

/** Which primary tab the frame shows active on each tab row. */
export const MOMENTS08_TAB_TARGET: Partial<Record<Moments08ScreenId, 'pulse' | 'explore' | 'campus'>> = {
  'clips-viewer': 'explore',
};

/** Where back goes when the chapter's own stack is empty. */
export const MOMENTS08_PARENT: Record<Moments08ScreenId, Moments08ScreenId | null> = {
  'moments-viewer': null,
  'moment-reply': 'moments-viewer',
  'moment-menu': 'moments-viewer',
  'moments-mine': 'moment-mine-play',
  'moment-mine-play': null,
  'moment-noviewers': 'moment-mine-play',
  'moment-reply-sent': 'moment-reply',
  'moment-video': null,
  'moments-history': null,
  'moment-states': null,
  'notice-story': null,
  'notice-react': 'notice-story',
  'clips-viewer': null,
  'clip-menu': 'clips-viewer',
  'sound-page': 'clips-viewer',
  'tip-sheet': 'clip-menu',
  'tip-sent': 'tip-sheet',
  'tip-failed': 'clip-menu',
  'clip-comment-box': 'clips-viewer',
  'clips-tabs-states': null,
  'clips-intro': null,
  'clips-how': 'clips-intro',
  'clips-create': null,
  'clips-publish': 'clips-create',
  'clips-comments': 'clips-viewer',
};

/** Multi-state rows accept `&state=`; these are the valid states. */
export const MOMENTS08_STATES: Partial<Record<Moments08ScreenId, readonly string[]>> = {
  'moment-states': ['loading', 'failed', 'ended'],
  'clips-tabs-states': ['empty', 'loading'],
};

export function isMoments08ScreenId(value: string | null): value is Moments08ScreenId {
  return Boolean(value && (MOMENTS08_SCREEN_IDS as readonly string[]).includes(value));
}

/** Reads `?moments=<id>` (and `&state=`) from the current URL. */
export function readMoments08Door(): { id: Moments08ScreenId; state: string } | null {
  try {
    const params = new URLSearchParams(window.location.search);
    const id = params.get('moments');
    if (!isMoments08ScreenId(id)) return null;
    const state = params.get('state') || '';
    const valid = MOMENTS08_STATES[id];
    return { id, state: valid && valid.includes(state) ? state : '' };
  } catch {
    return null;
  }
}
