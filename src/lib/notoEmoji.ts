/**
 * Google Noto Emoji Animation helpers.
 *
 * The static first frame is bundled from src/assets/emoji. The Lottie JSON is
 * fetched on demand from the Google Fonts host, cached per emoji, and only for
 * the reactions this app actually uses.
 */
export const NOTO_EMOJI_BASE = 'https://fonts.gstatic.com/s/e/notoemoji/latest';

/** Convert a stored Unicode reaction key into the Noto asset code, e.g. 2764_fe0f. */
export function emojiKeyToHex(key: string): string {
  return [...key].map((char) => (char.codePointAt(0) ?? 0).toString(16)).join('_');
}

export function notoEmojiLottieUrl(key: string): string {
  return `${NOTO_EMOJI_BASE}/${emojiKeyToHex(key)}/lottie.json`;
}

export interface NotoEmojiAnimation {
  play: () => void;
  pause: () => void;
  destroy: () => void;
  addEventListener: (eventName: string, callback: () => void) => void;
}

export interface LottiePlayer {
  loadAnimation: (config: Record<string, unknown>) => NotoEmojiAnimation;
}

const lottieDataCache = new Map<string, Promise<unknown>>();

/** Fetch and cache one emoji's Lottie JSON. A failed load is not cached. */
export function loadNotoEmojiLottie(key: string): Promise<unknown> {
  const cached = lottieDataCache.get(key);
  if (cached) return cached;
  const request = fetch(notoEmojiLottieUrl(key), { credentials: 'omit' })
    .then((response) => {
      if (!response.ok) throw new Error(`Noto emoji ${response.status}`);
      return response.json() as Promise<unknown>;
    })
    .catch((error: unknown) => {
      lottieDataCache.delete(key);
      throw error;
    });
  lottieDataCache.set(key, request);
  return request;
}

let lottiePlayerPromise: Promise<LottiePlayer> | null = null;

/** Load the SVG-only lottie-web player once, only when an animation is needed. */
export function loadLottiePlayer(): Promise<LottiePlayer> {
  if (!lottiePlayerPromise) {
    lottiePlayerPromise = import('lottie-web/build/player/lottie_light.min.js')
      .then((module) => (module.default ?? module) as unknown as LottiePlayer)
      .catch((error: unknown) => {
        lottiePlayerPromise = null;
        throw error;
      });
  }
  return lottiePlayerPromise;
}
