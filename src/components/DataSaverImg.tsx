import React from 'react';
import { useOptimizedImage } from '../hooks/useOptimizedImage';

interface DataSaverImgProps
  extends Omit<React.ImgHTMLAttributes<HTMLImageElement>, 'src' | 'srcSet' | 'sizes' | 'onError'> {
  src: string;
  /** Rendered slot width in px; ≤128 always uses the thumbnail, any width does in Lite Mode. */
  displayWidth?: number;
  onError?: React.ReactEventHandler<HTMLImageElement>;
}

/**
 * Drop-in `<img>` that serves the ≤480px B2 thumbnail in Lite Mode without
 * changing layout, and falls back to the original URL if no thumbnail exists.
 */
export const DataSaverImg: React.FC<DataSaverImgProps> = ({
  src,
  displayWidth = 480,
  onError,
  loading = 'lazy',
  decoding = 'async',
  ...rest
}) => {
  const optimized = useOptimizedImage(src, displayWidth);
  return (
    <img
      {...rest}
      src={optimized.src}
      srcSet={optimized.srcSet}
      sizes={optimized.sizes}
      loading={loading}
      decoding={decoding}
      onError={(event) => {
        if (optimized.usingVariant) {
          optimized.onError();
          return;
        }
        onError?.(event);
      }}
    />
  );
};
