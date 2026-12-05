// Blueprint §15 data-saver image selection.
//
// Every B2/Cloudflare upload already has a ≤480px `-thumb.jpg` recorded in
// `media_assets.thumb_key`. The trap on modern phones is `srcSet` + `100vw`:
// a 390px phone at DPR 3 asks for 1170px and downloads the 1080px original even
// when a thumbnail is offered. So in Lite Mode (and always for tiny avatars)
// we serve the thumbnail directly with NO 1080w candidate in `srcSet`.
//
// URLs with no recorded thumbnail (older uploads, signed private URLs, blob/data
// previews) keep their original URL untouched so nothing ever breaks.

export const DATA_SAVER_IMAGE_WIDTH = 480;

export interface ImageSourceChoice {
  src: string;
  srcSet?: string;
  sizes?: string;
}

/** Resize Google OAuth avatars (`lh3.googleusercontent.com/...=s96-c`) without guessing paths. */
export function sizedGoogleAvatarUrl(url: string, size: number): string | null {
  if (!/^https:\/\/lh\d*\.googleusercontent\.com\//i.test(url)) return null;
  const clean = url.split('#')[0];
  const base = clean.replace(/=[a-z]\d.*$/i, '');
  return `${base}=s${Math.max(32, Math.round(size))}-c`;
}

export function chooseImageSource(args: {
  src: string;
  thumbUrl?: string | null;
  lite: boolean;
  displayWidth?: number;
}): ImageSourceChoice {
  const { src, thumbUrl, lite, displayWidth = DATA_SAVER_IMAGE_WIDTH } = args;
  if (!src) return { src };
  // Local object/data URLs are already on the device: never rewrite them.
  if (/^(data|blob):/i.test(src)) return { src };

  const smallSlot = displayWidth <= 128;

  // Lite mode or a 24–96px avatar slot: one ≤480px request, no 1080w fallback.
  if (thumbUrl && (lite || smallSlot)) {
    return { src: thumbUrl };
  }

  if (!thumbUrl && (lite || smallSlot)) {
    const google = sizedGoogleAvatarUrl(src, smallSlot ? 96 : DATA_SAVER_IMAGE_WIDTH);
    if (google) return { src: google };
  }

  if (thumbUrl) {
    return {
      src: displayWidth <= DATA_SAVER_IMAGE_WIDTH ? thumbUrl : src,
      srcSet: `${thumbUrl} ${DATA_SAVER_IMAGE_WIDTH}w, ${src} 1080w`,
      sizes: `(max-width: 640px) 100vw, ${displayWidth}px`,
    };
  }

  return { src };
}
