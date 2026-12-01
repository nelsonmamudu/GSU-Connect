import React, { useState } from 'react';
import { ImageOff } from 'lucide-react';
import { useLiteMode } from '../lib/liteMode';
import { mediaKeyFromUrl, mediaUrlFor, useMediaAsset } from '../lib/mediaAssets';

interface MediaImageProps {
  src: string;
  alt: string;
  className?: string;
  /** Display width used to pick the 400px or 1080px file. Defaults to 400. */
  displayWidth?: number;
}

/**
 * A photo from the media CDN, rendered the way a phone wants it.
 *
 *  - The 400px thumbnail is served to small slots and the 1080px original is
 *    offered above 400px, so a feed of photos is not a feed of 1080px files.
 *  - The stored blur placeholder and the real dimensions fill the box before the
 *    photo arrives: no layout shift, and something to look at while it loads.
 *  - In Lite Mode the photo only downloads when tapped. What is shown instead is
 *    the blur, at full size, labelled so the choice is obvious.
 *
 * Anything without recorded metadata (older uploads, private signed URLs) falls
 * back to a plain lazy image.
 */
export const MediaImage: React.FC<MediaImageProps> = ({
  src,
  alt,
  className = '',
  displayWidth = 400,
}) => {
  const key = mediaKeyFromUrl(src);
  const asset = useMediaAsset(key);
  const { lite } = useLiteMode();
  const [revealed, setRevealed] = useState(!lite);
  const [failed, setFailed] = useState(false);

  const thumbUrl = asset?.thumbKey ? mediaUrlFor(asset.thumbKey) : null;
  const ratio = asset ? `${asset.width} / ${asset.height}` : undefined;
  const frameStyle: React.CSSProperties = {
    aspectRatio: ratio,
    backgroundImage: asset?.blur ? `url(${asset.blur})` : undefined,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    backgroundColor: asset?.blur ? undefined : 'var(--color-sunken)',
  };

  if (failed) {
    return (
      <div
        className={`flex items-center justify-center bg-sunken text-ink-muted ${className}`}
        style={frameStyle}
        role="img"
        aria-label={alt}
      >
        <ImageOff className="h-5 w-5" aria-hidden="true" />
      </div>
    );
  }

  if (lite && !revealed) {
    return (
      <button
        type="button"
        onClick={() => setRevealed(true)}
        className={`relative flex items-center justify-center overflow-hidden ${className}`}
        style={frameStyle}
        aria-label={`Load photo: ${alt}`}
      >
        <span className="rounded-full bg-black/55 px-3 py-1 text-[12px] font-semibold text-white">
          Tap to load photo
        </span>
      </button>
    );
  }

  return (
    <img
      src={displayWidth <= 480 && thumbUrl ? thumbUrl : src}
      srcSet={thumbUrl ? `${thumbUrl} 400w, ${src} 1080w` : undefined}
      sizes={thumbUrl ? `(max-width: 640px) 100vw, ${displayWidth}px` : undefined}
      alt={alt}
      width={asset?.width}
      height={asset?.height}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      className={className}
      style={frameStyle}
    />
  );
};
