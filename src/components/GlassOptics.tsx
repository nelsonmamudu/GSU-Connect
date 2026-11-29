import { useEffect, useRef } from 'react';

/**
 * The optical layer behind every glass surface.
 *
 * A backdrop-filter samples the page behind a pane, bends that sample by a
 * bevel cut from a rounded-rect signed distance field, and splits it into three
 * passes so red, green and blue refract by slightly different amounts — the
 * coloured fringe at the rim of a thick lens.
 *
 * The shape has to match the pane, so a map is built per distinct geometry
 * (width, height, radius, bevel) rather than stretched from one square. A wide
 * nav bar and a capsule pill have very different corners, and a stretched
 * square turns both into ellipses. Maps are shared between panes that measure
 * the same, capped, and only rebuilt when a pane's layout actually changes —
 * nothing here runs per frame.
 *
 * Chrome/Android WebView supports url() in backdrop-filter; Safari and older
 * engines do not, so `data-lens` on <html> tells the CSS whether to take the
 * filter or keep the plain blur + saturate frost.
 */

const NS = 'http://www.w3.org/2000/svg';

/** Floating surfaces only. Content panes and wells get frost + specular, not a
 *  per-element displacement map (one filter per geometry adds up). */
const TARGETS = [
  '.glass-pill',
  '.glass-toggle',
  '.glass-chrome',
  '.glass-sheet',
  '.glass-hero',
  '.glass-pop',
  '.auth-stack-card',
  '.gx-tabbar',
  '.gx-chrome',
  '.gx-capsule',
  '.gx-sheet',
  '.gx-seg',
].join(', ');

/** Longest side of a displacement map, in px. Smaller maps upscale smoothly. */
const MAX_MAP = 192;
/** Distinct filters to keep alive. Beyond this, panes keep their frost. */
const MAX_FILTERS = 28;
/** How far apart the red and blue passes sit, as a fraction of the bend.
 *  Small on purpose: past a couple of pixels the fringe stops reading as a
 *  thick lens and starts reading as a blue border. */
const DISPERSION = 0.05;
/** The background comes back more saturated than it went in. */
const SATURATE = 1.7;

type Family = 'pill' | 'toggle' | 'chrome' | 'sheet' | 'hero' | 'pop' | 'stack' | 'tabbar';

/** Bevel depth (px), peak rim bend (px) and the frost inside the filter. */
const FAMILY: Record<Family, { bevel: number; amp: number; blur: number }> = {
  pill: { bevel: 14, amp: 6, blur: 2 },
  toggle: { bevel: 12, amp: 5, blur: 2 },
  chrome: { bevel: 16, amp: 5, blur: 2 },
  sheet: { bevel: 26, amp: 9, blur: 3 },
  hero: { bevel: 28, amp: 10, blur: 3.5 },
  pop: { bevel: 20, amp: 8, blur: 2.5 },
  stack: { bevel: 22, amp: 8, blur: 3 },
  tabbar: { bevel: 22, amp: 9, blur: 2 },
};

const CLASS_FAMILY: Array<[string, Family]> = [
  ['gx-tabbar', 'tabbar'],
  ['gx-sheet', 'sheet'],
  ['gx-chrome', 'chrome'],
  ['gx-capsule', 'pill'],
  ['gx-seg', 'toggle'],
  ['glass-sheet', 'sheet'],
  ['glass-hero', 'hero'],
  ['glass-chrome', 'chrome'],
  ['glass-pop', 'pop'],
  ['glass-pill', 'pill'],
  ['glass-toggle', 'toggle'],
  ['auth-stack-card', 'stack'],
];

/** Rounded-rect signed distance: 0 on the edge, positive inside. */
function sdRoundRect(x: number, y: number, w: number, h: number, radius: number) {
  const qx = Math.abs(x - w / 2) - (w / 2 - radius);
  const qy = Math.abs(y - h / 2) - (h / 2 - radius);
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - radius;
}

/**
 * Encodes, per pixel, the direction and strength the backdrop should be sampled
 * from: R and G carry the offset vector around neutral 128. The rim profile is
 * u = 1 - clamp(depth / bevel), bend = 1 - sqrt(1 - u²), so the pull is strongest
 * at the edge and dies out to nothing across the bevel.
 */
function buildMap(w: number, h: number, radius: number, bevel: number) {
  const scale = Math.min(1, MAX_MAP / Math.max(w, h));
  const mw = Math.max(8, Math.round(w * scale));
  const mh = Math.max(8, Math.round(h * scale));
  const mr = Math.max(0, Math.min(radius * scale, Math.min(mw, mh) / 2));
  const mb = Math.max(2, bevel * scale);

  const canvas = document.createElement('canvas');
  canvas.width = mw;
  canvas.height = mh;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const image = ctx.createImageData(mw, mh);
  const data = image.data;

  for (let y = 0; y < mh; y++) {
    for (let x = 0; x < mw; x++) {
      const i = (y * mw + x) * 4;
      // Depth inside the shape: positive in the body, negative outside.
      const depth = -sdRoundRect(x + 0.5, y + 0.5, mw, mh, mr);
      const u = 1 - Math.min(Math.max(depth / mb, 0), 1);
      const bend = 1 - Math.sqrt(Math.max(0, 1 - u * u));

      // SDF gradient points outward; the sample is pushed inward.
      const gx = sdRoundRect(x + 1, y, mw, mh, mr) - sdRoundRect(x - 1, y, mw, mh, mr);
      const gy = sdRoundRect(x, y + 1, mw, mh, mr) - sdRoundRect(x, y - 1, mw, mh, mr);
      const len = Math.hypot(gx, gy) || 1;

      const nx = -(gx / len) * bend;
      const ny = -(gy / len) * bend;

      data[i] = Math.round(128 + nx * 127);
      data[i + 1] = Math.round(128 + ny * 127);
      data[i + 2] = 128;
      data[i + 3] = 255;
    }
  }

  ctx.putImageData(image, 0, 0);
  return canvas.toDataURL('image/png');
}

function supportsLens() {
  if (typeof CSS === 'undefined' || !CSS.supports) return false;
  return (
    CSS.supports('backdrop-filter', 'url(#gsu-lens)') ||
    CSS.supports('-webkit-backdrop-filter', 'url(#gsu-lens)')
  );
}

function familyOf(el: Element): Family | null {
  for (const [className, family] of CLASS_FAMILY) {
    if (el.classList.contains(className)) return family;
  }
  return null;
}

/** Three displacement passes, one per colour channel, then a saturation lift. */
function filterMarkup(map: string, amp: number, blur: number) {
  const peak = amp * 2;

  return (
    `<feGaussianBlur in="SourceGraphic" stdDeviation="${blur}" result="frost"/>` +
    `<feImage href="${map}" x="0" y="0" width="100%" height="100%" preserveAspectRatio="none" result="map"/>` +
    `<feDisplacementMap in="frost" in2="map" scale="${(peak * (1 + DISPERSION)).toFixed(2)}" xChannelSelector="R" yChannelSelector="G" result="dr"/>` +
    `<feColorMatrix in="dr" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="red"/>` +
    `<feDisplacementMap in="frost" in2="map" scale="${peak.toFixed(2)}" xChannelSelector="R" yChannelSelector="G" result="dg"/>` +
    `<feColorMatrix in="dg" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="green"/>` +
    `<feDisplacementMap in="frost" in2="map" scale="${(peak * (1 - DISPERSION)).toFixed(2)}" xChannelSelector="R" yChannelSelector="G" result="db"/>` +
    `<feColorMatrix in="db" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="blue"/>` +
    `<feBlend in="red" in2="green" mode="screen" result="redGreen"/>` +
    `<feBlend in="redGreen" in2="blue" mode="screen" result="rgb"/>` +
    `<feColorMatrix in="rgb" type="saturate" values="${SATURATE}"/>`
  );
}

export function GlassOptics() {
  const defsRef = useRef<SVGDefsElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    const defs = defsRef.current;
    if (!defs) return;

    if (!supportsLens()) {
      root.dataset.lens = 'off';
      return () => {
        delete root.dataset.lens;
      };
    }
    root.dataset.lens = 'on';

    /** Geometry key -> filter id, and the filters themselves. */
    const ids = new Map<string, string>();
    const nodes = new Map<string, SVGFilterElement>();
    const observed = new WeakSet<Element>();
    let counter = 0;
    let timer: number | undefined;

    const sync = () => {
      const used = new Set<string>();
      const surfaces = document.querySelectorAll<HTMLElement>(TARGETS);

      for (const el of surfaces) {
        const family = familyOf(el);
        if (!family) continue;

        // Layout size, not the bounding box: the welcome stack is rotated and a
        // transformed box would not match the pane's own bevel.
        const w = el.offsetWidth;
        const h = el.offsetHeight;
        if (w < 12 || h < 12) continue;

        const conf = FAMILY[family];
        const style = getComputedStyle(el);
        const radius = Math.min(parseFloat(style.borderTopLeftRadius) || 0, Math.min(w, h) / 2);
        const bevel = el.dataset.bevel
          ? Number(el.dataset.bevel)
          : Math.min(conf.bevel, Math.max(radius, 8));
        const amp = Number(el.dataset.amp) || conf.amp;
        const key = `${w}x${h}x${Math.round(radius)}x${Math.round(bevel)}x${amp}x${conf.blur}`;

        if (!ids.has(key)) {
          if (ids.size >= MAX_FILTERS) continue;
          const map = buildMap(w, h, radius, bevel);
          if (!map) continue;

          const id = `gsu-lens-${++counter}`;
          const filter = document.createElementNS(NS, 'filter');
          filter.setAttribute('id', id);
          // A wider region than the pane: displacement samples near the edge
          // must have real pixels to land on, or the rim picks up a colour
          // fringe from the transparent margin.
          filter.setAttribute('x', '-10%');
          filter.setAttribute('y', '-10%');
          filter.setAttribute('width', '120%');
          filter.setAttribute('height', '120%');
          filter.setAttribute('color-interpolation-filters', 'sRGB');
          filter.innerHTML = filterMarkup(map, amp, conf.blur);
          defs.appendChild(filter);

          ids.set(key, id);
          nodes.set(id, filter);
        }

        const id = ids.get(key)!;
        used.add(id);
        if (el.style.getPropertyValue('--lens-url') !== `url(#${id})`) {
          el.style.setProperty('--lens-url', `url(#${id})`);
        }

        if (!observed.has(el)) {
          observed.add(el);
          resizeObserver.observe(el);
        }
      }

      // A closed modal's filter is dead weight until it opens again.
      for (const [id, node] of nodes) {
        if (used.has(id)) continue;
        node.remove();
        nodes.delete(id);
        for (const [key, value] of ids) {
          if (value === id) ids.delete(key);
        }
      }
    };

    const schedule = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        window.requestAnimationFrame(sync);
      }, 120);
    };

    const resizeObserver = new ResizeObserver(schedule);
    const mutationObserver = new MutationObserver(schedule);
    mutationObserver.observe(document.body, { childList: true, subtree: true });

    schedule();
    void document.fonts?.ready.then(schedule);

    return () => {
      window.clearTimeout(timer);
      resizeObserver.disconnect();
      mutationObserver.disconnect();
      for (const node of nodes.values()) node.remove();
      nodes.clear();
      ids.clear();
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
      <defs ref={defsRef} />
    </svg>
  );
}
