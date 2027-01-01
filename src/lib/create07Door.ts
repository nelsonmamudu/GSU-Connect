/**
 * Chapter 07 · «Create» Pass 1 — the camera and the edit studio (rows 153–169).
 * Screen ids and the `?create07=<id>` door. CSS-free so the eager shell reads
 * the door only; every screen's own CSS rides in the chapter's lazy chunk.
 *
 * All 15 rows in this pass are "always dark": the camera, the edit studio and
 * the Clips recorder paint dark in both themes, like row 114.
 */

export const CREATE07_SCREEN_IDS = [
  'create-camera',
  'cam-tools',
  'edit-text',
  'edit-stickers',
  'edit-draw',
  'edit-music',
  'edit-crop',
  'create-multi',
  'gallery-albums',
  'video-trim',
  'clip-tools',
  'clip-recording',
  'clip-review',
  'create-video',
  'create-captured',
] as const;

export type Create07ScreenId = (typeof CREATE07_SCREEN_IDS)[number];

/**
 * Where Back goes when the chapter's own stack is empty. The camera is the
 * root; the edit studio and the Clips recorder hang off it. Rows whose design
 * way-in is from a screen outside this pass (gallery, upload-failed) still
 * open on their own door and close straight back to where they came from.
 */
export const CREATE07_PARENT: Record<Create07ScreenId, Create07ScreenId | null> = {
  'create-camera': null,
  'create-video': 'create-camera',
  'create-captured': 'create-camera',
  'cam-tools': 'create-camera',
  'edit-text': 'create-captured',
  'edit-stickers': 'create-captured',
  'edit-draw': 'create-captured',
  'edit-music': 'create-captured',
  'edit-crop': 'create-captured',
  'create-multi': null,
  'gallery-albums': null,
  'video-trim': null,
  'clip-tools': null,
  'clip-recording': 'clip-tools',
  'clip-review': 'clip-recording',
};

/** Every screen in this pass is Always-dark, so none is a tab-bar row. */
export const CREATE07_TAB_SCREENS: ReadonlySet<Create07ScreenId> = new Set<Create07ScreenId>();

/** No static screens: every row runs the Standard-tier page motion. */
export const CREATE07_STATIC_SCREENS: ReadonlySet<Create07ScreenId> = new Set<Create07ScreenId>();

export function isCreate07ScreenId(value: unknown): value is Create07ScreenId {
  return typeof value === 'string' && (CREATE07_SCREEN_IDS as readonly string[]).includes(value);
}

/** `?create07=<id>` — the door a capture (or a link) uses to open one Chapter 07 screen. */
export function readCreate07Door(search?: string): Create07ScreenId | null {
  if (typeof window === 'undefined') return null;
  const raw = (search ?? window.location.search).replace(/^\?/, '');
  const params = new URLSearchParams(raw);
  const id = params.get('create07');
  return isCreate07ScreenId(id) ? id : null;
}
