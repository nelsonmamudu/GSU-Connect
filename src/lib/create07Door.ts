/**
 * Chapter 07 · «Create» — the camera, the edit studio and the post details
 * (rows 153–194). Screen ids and the `?create07=<id>` door. CSS-free so the
 * eager shell reads the door only; every screen's own CSS rides in the
 * chapter's lazy chunk.
 *
 * Pass 1 (rows 153–169) is the camera and the edit studio: all 15 rows are
 * "always dark" — the camera, the edit studio and the Clips recorder paint
 * dark in both themes, like row 114.
 *
 * Pass 2 (rows 170–185) is the post details, the audience and the fun tools:
 * these rows are theme-aware (light + dark) unless the design says always-dark
 * (176 voice-review, 179 details-anon-on, 184 meme-edit).
 *
 * Pass 3 (rows 186–194) is the composers, the posting lifecycle and the create
 * menu: text, poll, voice and gallery composers, the uploading/posted feed
 * states, the discard action sheet, the content-types help sheet and the
 * create menu. 186 create-text and 188 create-voice are always-dark (like row
 * 114); the rest are theme-aware.
 */

export const CREATE07_SCREEN_IDS = [
  // Pass 1 · the camera and the edit studio (rows 153–169)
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
  // Pass 2 · the post details, audience and fun tools (rows 170–185)
  'create-share',
  'place-search',
  'tag-people',
  'close-friends',
  'class-group-pick',
  'moment-audience',
  'voice-review',
  'drafts',
  'upload-failed',
  'details-anon-on',
  'event-create-2',
  'topic-pick',
  'quick-poll',
  'meme-templates',
  'meme-edit',
  'create-audience',
  // Pass 3 · the composers, the posting lifecycle and the create menu (rows 186–194)
  'create-text',
  'create-poll',
  'create-voice',
  'create-gallery',
  'create-uploading',
  'create-posted',
  'create-discard',
  'content-types',
  'create-menu',
] as const;

export type Create07ScreenId = (typeof CREATE07_SCREEN_IDS)[number];

/**
 * Where Back goes when the chapter's own stack is empty. The camera is the
 * root; the edit studio and the Clips recorder hang off it. Rows whose design
 * way-in is from a screen outside this chapter (gallery, upload-failed,
 * voice-review, event-create-2, quick-poll, meme-templates) still open on
 * their own door and close straight back to where they came from.
 */
export const CREATE07_PARENT: Record<Create07ScreenId, Create07ScreenId | null> = {
  // Pass 1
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
  // Pass 2
  'create-share': null,
  'place-search': 'create-share',
  'tag-people': 'create-share',
  'close-friends': 'moment-audience',
  'class-group-pick': 'create-audience',
  'moment-audience': 'event-create-2',
  'voice-review': null,
  'drafts': 'upload-failed',
  'upload-failed': null,
  'details-anon-on': 'create-share',
  'event-create-2': null,
  'topic-pick': 'create-share',
  'quick-poll': null,
  'meme-templates': null,
  'meme-edit': 'meme-templates',
  'create-audience': 'create-share',
  // Pass 3
  'create-text': 'create-camera',
  'create-poll': 'create-camera',
  'create-voice': 'create-camera',
  'create-gallery': 'create-camera',
  'create-uploading': 'create-share',
  'create-posted': 'create-share',
  'create-discard': null,
  'content-types': 'create-menu',
  'create-menu': null,
};

/** Every screen in this pass is Always-dark, so none is a tab-bar row. */
export const CREATE07_TAB_SCREENS: ReadonlySet<Create07ScreenId> = new Set<Create07ScreenId>();

/**
 * The screens that rise as a bottom sheet over their parent rather than push.
 * Pass 1: the edit-studio sheets (stickers, music). Pass 2: the place search,
 * class-group picker, moment-audience, topic picker and audience sheet.
 */
export const CREATE07_SHEET_SCREENS: ReadonlySet<Create07ScreenId> = new Set<Create07ScreenId>([
  'edit-stickers',
  'edit-music',
  'place-search',
  'class-group-pick',
  'moment-audience',
  'topic-pick',
  'create-audience',
  // Pass 3: the content-types help sheet and the create menu rise over the
  // camera; the discard action sheet rises over the composer.
  'content-types',
  'create-menu',
  'create-discard',
]);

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
