// Image variants for public media.
//
// A photo uploaded through the app is stored three times: the 1080px "medium"
// at the original path, a 480px thumbnail beside it, and a tiny (24px) blurred
// data URI recorded on the owning object. The blur is what a card shows while
// the real image downloads, so a list never jumps as photos arrive and no
// layout shift is paid for it.
//
// Everything happens on a canvas, in the browser, before the upload: no server
// image service, no dependency, and the bytes that leave the phone are already
// the bytes the reader needs.

export interface ImageVariants {
  medium: Blob;
  thumb: Blob;
  width: number;
  height: number;
  blur: string;
}

const VARIANT_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif']);
const MEDIUM_MAX = 1080;
// Blueprint §15: data saver loads ≤480px images. Older 400px thumbs also qualify.
const THUMB_MAX = 480;
const BLUR_WIDTH = 24;
const MEDIUM_QUALITY = 0.82;
const THUMB_QUALITY = 0.7;
const BLUR_QUALITY = 0.45;

/** SVG and GIF are left alone: one is not a photo, the other may be animated. */
export function canMakeVariants(blob: Blob): boolean {
  return VARIANT_TYPES.has((blob.type || '').toLowerCase());
}

type Drawable = ImageBitmap | HTMLImageElement;

async function decode(blob: Blob): Promise<Drawable> {
  if (typeof createImageBitmap === 'function') {
    try {
      return await createImageBitmap(blob);
    } catch {
      // Safari can refuse some formats here; the <img> path below copes.
    }
  }
  const url = URL.createObjectURL(blob);
  try {
    return await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('That image could not be read.'));
      image.src = url;
    });
  } finally {
    window.setTimeout(() => URL.revokeObjectURL(url), 2000);
  }
}

function naturalSize(source: Drawable): { width: number; height: number } {
  if (source instanceof HTMLImageElement) {
    return { width: source.naturalWidth, height: source.naturalHeight };
  }
  return { width: source.width, height: source.height };
}

function draw(source: Drawable, maxSide: number): HTMLCanvasElement {
  const { width, height } = naturalSize(source);
  const scale = Math.min(1, maxSide / Math.max(width, height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const context = canvas.getContext('2d');
  if (!context) throw new Error('This browser cannot resize images.');
  // JPEG has no alpha: without a base coat, transparent PNGs come out black.
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.imageSmoothingQuality = 'high';
  context.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas;
}

function toBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('This image could not be prepared.'))),
      'image/jpeg',
      quality
    );
  });
}

/** Roughly how many bytes the blur adds to a row, kept well under 2 KB. */
function toDataUrl(canvas: HTMLCanvasElement): string {
  try {
    return canvas.toDataURL('image/jpeg', BLUR_QUALITY);
  } catch {
    return '';
  }
}

export async function prepareImageVariants(blob: Blob): Promise<ImageVariants> {
  const source = await decode(blob);
  try {
    const { width, height } = naturalSize(source);
    const [medium, thumb] = await Promise.all([
      toBlob(draw(source, MEDIUM_MAX), MEDIUM_QUALITY),
      toBlob(draw(source, THUMB_MAX), THUMB_QUALITY),
    ]);
    const blur = toDataUrl(draw(source, BLUR_WIDTH));
    return { medium, thumb, width, height, blur };
  } finally {
    if (source instanceof ImageBitmap) source.close();
  }
}

/** `avatars/u/photo.jpg` -> `avatars/u/photo-thumb.jpg` */
export function thumbPathFor(path: string): string {
  const slash = path.lastIndexOf('/');
  const dot = path.lastIndexOf('.');
  const stemEnd = dot > slash ? dot : path.length;
  return `${path.slice(0, stemEnd)}-thumb.jpg`;
}
