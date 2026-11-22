import { useEffect, useMemo, useState } from 'react';

/**
 * The optical layer behind every glass surface.
 *
 * A backdrop-filter that samples the page behind it, bends that sample by a
 * bevel made from a rounded-rect signed distance field, and splits it into
 * three passes so red, green and blue refract by slightly different amounts —
 * the coloured fringe you see at the rim of a thick lens.
 *
 * The displacement map is generated once on a canvas per surface family (pill,
 * sheet, bar) and handed to the SVG filters as a data URI. Nothing here runs
 * per frame: the maps are three 256px images that live for the lifetime of the
 * document, and the filters only ever re-sample them.
 *
 * Chrome/Android WebView supports url() in backdrop-filter; Safari and older
 * engines do not, so `data-lens` on <html> tells the CSS whether to use the
 * filter or the plain blur + saturate fallback.
 */

type Family = 'pill' | 'sheet' | 'bar';

/** Rim bevel depth, as a fraction of the map size. */
const BEVEL: Record<Family, number> = { pill: 0.12, sheet: 0.085, bar: 0.2 };
/** Corner radius, as a fraction of the map size. 0.5 = a capsule. */
const RADIUS: Record<Family, number> = { pill: 0.5, sheet: 0.1, bar: 0.03 };
/** Peak displacement in px at the very rim. Subtle on purpose: a lens you can
 *  see bending is a lens bending too much. */
const SCALE: Record<Family, number> = { pill: 7, sheet: 9, bar: 6 };
/** How far apart the red and blue passes sit, as a fraction of SCALE. */
const DISPERSION = 0.12;

const MAP_SIZE = 256;

function sdRoundRect(x: number, y: number, size: number, radius: number) {
  const half = size / 2;
  const qx = Math.abs(x - half) - (half - radius);
  const qy = Math.abs(y - half) - (half - radius);
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - radius;
}

/**
 * Encodes, per pixel, the direction and strength the backdrop should be sampled
 * from: R and G carry the offset vector around neutral 128, B is unused. The
 * rim profile is the one from the spec — u = 1 - clamp(depth/bevel), offset =
 * (1 - sqrt(1 - u²)) — so the bend is strongest exactly at the edge and dies
 * out to nothing across the bevel.
 */
function buildMap(family: Family): string {
  const canvas = document.createElement('canvas');
  canvas.width = MAP_SIZE;
  canvas.height = MAP_SIZE;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const image = ctx.createImageData(MAP_SIZE, MAP_SIZE);
  const bevel = BEVEL[family] * MAP_SIZE;
  const radius = RADIUS[family] * MAP_SIZE;

  for (let y = 0; y < MAP_SIZE; y++) {
    for (let x = 0; x < MAP_SIZE; x++) {
      const i = (y * MAP_SIZE + x) * 4;
      // Depth inside the shape: positive in the body, negative outside.
      const depth = -sdRoundRect(x + 0.5, y + 0.5, MAP_SIZE, radius);
      const inside = Math.min(Math.max(depth / bevel, 0), 1);
      const u = 1 - inside;
      const bend = 1 - Math.sqrt(Math.max(0, 1 - u * u));

      // SDF gradient points outward; the sample is pushed inward.
      const gx = sdRoundRect(x + 1, y, MAP_SIZE, radius) - sdRoundRect(x - 1, y, MAP_SIZE, radius);
      const gy = sdRoundRect(x, y + 1, MAP_SIZE, radius) - sdRoundRect(x, y - 1, MAP_SIZE, radius);
      const len = Math.hypot(gx, gy) || 1;

      const nx = -(gx / len) * bend;
      const ny = -(gy / len) * bend;

      image.data[i] = Math.round(128 + nx * 127);
      image.data[i + 1] = Math.round(128 + ny * 127);
      image.data[i + 2] = 128;
      image.data[i + 3] = 255;
    }
  }

  ctx.putImageData(image, 0, 0);
  return canvas.toDataURL('image/png');
}

function supportsLens() {
  if (typeof CSS === 'undefined' || !CSS.supports) return false;
  return (
    CSS.supports('backdrop-filter', 'url(#gsu-lens-sheet)') ||
    CSS.supports('-webkit-backdrop-filter', 'url(#gsu-lens-sheet)')
  );
}

/** Three displacement passes, one per colour channel, then a saturation lift. */
function LensFilter({ id, map, scale }: { id: string; map: string; scale: number }) {
  const r = scale * (1 + DISPERSION);
  const g = scale;
  const b = scale * (1 - DISPERSION);

  return (
    <filter
      id={id}
      x="0"
      y="0"
      width="100%"
      height="100%"
      colorInterpolationFilters="sRGB"
    >
      <feImage href={map} x="0" y="0" width="100%" height="100%" preserveAspectRatio="none" result="map" />

      <feDisplacementMap in="SourceGraphic" in2="map" scale={r} xChannelSelector="R" yChannelSelector="G" result="dispRed" />
      <feColorMatrix
        in="dispRed"
        type="matrix"
        values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"
        result="red"
      />

      <feDisplacementMap in="SourceGraphic" in2="map" scale={g} xChannelSelector="R" yChannelSelector="G" result="dispGreen" />
      <feColorMatrix
        in="dispGreen"
        type="matrix"
        values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0"
        result="green"
      />

      <feDisplacementMap in="SourceGraphic" in2="map" scale={b} xChannelSelector="R" yChannelSelector="G" result="dispBlue" />
      <feColorMatrix
        in="dispBlue"
        type="matrix"
        values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0"
        result="blue"
      />

      <feBlend in="red" in2="green" mode="screen" result="withGreen" />
      <feBlend in="withGreen" in2="blue" mode="screen" result="rgb" />

      {/* The background comes back more saturated than it went in, so the
          pane reads as a lens rather than a dimmer switch. */}
      <feColorMatrix in="rgb" type="saturate" values="1.72" />
    </filter>
  );
}

export function GlassOptics() {
  const [maps, setMaps] = useState<Record<Family, string> | null>(null);

  const families = useMemo<Family[]>(() => ['pill', 'sheet', 'bar'], []);

  useEffect(() => {
    const enabled = supportsLens();
    if (enabled) {
      setMaps({
        pill: buildMap('pill'),
        sheet: buildMap('sheet'),
        bar: buildMap('bar'),
      });
    }
    const root = document.documentElement;
    root.dataset.lens = enabled ? 'on' : 'off';
    return () => {
      delete root.dataset.lens;
    };
  }, []);

  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width="0"
      height="0"
      style={{ position: 'absolute', width: 0, height: 0, overflow: 'hidden' }}
    >
      <defs>
        {maps &&
          families.map((family) => (
            <LensFilter
              key={family}
              id={`gsu-lens-${family}`}
              map={maps[family]}
              scale={SCALE[family]}
            />
          ))}
      </defs>
    </svg>
  );
}
