import { useEffect, useMemo, useState } from 'react';
import { chooseImageSource, type ImageSourceChoice } from '../lib/dataSaverImage';
import { useLiteMode } from '../lib/liteMode';
import { mediaKeyFromUrl, mediaUrlFor, useMediaAsset } from '../lib/mediaAssets';

/**
 * Resolves an image URL to its ≤480px B2/Cloudflare thumbnail when Lite Mode is
 * on (or the slot is avatar-sized), and falls back to the original URL once if
 * a recorded thumbnail 404s — so a stale metadata row never blanks a photo.
 */
export function useOptimizedImage(
  src: string | null | undefined,
  displayWidth = 480,
): ImageSourceChoice & {
  lite: boolean;
  usingVariant: boolean;
  onError: () => void;
} {
  const cleanSrc = (src || '').trim();
  const key = mediaKeyFromUrl(cleanSrc);
  const asset = useMediaAsset(key);
  const { lite } = useLiteMode();
  const [fellBack, setFellBack] = useState(false);

  useEffect(() => {
    setFellBack(false);
  }, [cleanSrc]);

  const thumbUrl = asset?.thumbKey ? mediaUrlFor(asset.thumbKey) : null;
  const choice = useMemo(
    () =>
      fellBack
        ? { src: cleanSrc }
        : chooseImageSource({ src: cleanSrc, thumbUrl, lite, displayWidth }),
    [cleanSrc, thumbUrl, lite, displayWidth, fellBack],
  );

  return {
    ...choice,
    lite,
    usingVariant: Boolean(choice.src && choice.src !== cleanSrc),
    onError: () => {
      if (choice.src !== cleanSrc) setFellBack(true);
    },
  };
}
