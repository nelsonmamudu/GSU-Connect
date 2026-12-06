import postcss from 'postcss';

const PX = /^(\d*\.\d+|\d+)px$/;
const REM = /^(\d*\.\d+|\d+)rem$/;
const DEV_CSS_RE = /(const __vite__css = )("(?:[^"\\]|\\.)*")/;

function scaleTypeCss(code, file) {
  if (!code.includes('font-size') && !code.includes('line-height') && !code.includes('--text-')) {
    return null;
  }
  const root = postcss.parse(code, { from: file });
  let changed = false;
  root.walkDecls((decl) => {
    if (decl.value.includes('--ts')) return;
    const value = decl.value.trim();
    const prop = decl.prop;

    if (prop === 'font-size' || prop === 'line-height') {
      const px = PX.exec(value);
      if (px && Number(px[1]) >= 8) {
        decl.value = `calc(${px[1]}px * var(--ts, 1))`;
        changed = true;
        return;
      }
      const rem = REM.exec(value);
      if (rem && Number(rem[1]) >= 0.5) {
        decl.value = `calc(${rem[1]}rem * var(--ts, 1))`;
        changed = true;
      }
      return;
    }

    if (prop.startsWith('--text-')) {
      const rem = REM.exec(value);
      if (rem && Number(rem[1]) >= 0.5) {
        decl.value = `calc(${rem[1]}rem * var(--ts, 1))`;
        changed = true;
      }
    }
  });
  return changed ? root.toString() : null;
}

/**
 * Final §3.2 Dynamic Type: `--ts` scales typography (S 0.9 · M 1 · L 1.12 · XL 1.25),
 * never layout boxes. Scaling root `font-size` used to inflate every `rem` padding,
 * width and radius while leaving `text-[15px]` (962 call sites) unchanged and
 * double-scaling `calc(Nrem * var(--ts))` utilities.
 *
 * `@tailwindcss/vite` finishes generating utilities inside Vite's CSS post step:
 * in dev that hands `enforce: 'post'` plugins a JS style module wrapping the
 * compiled CSS string; in build the final stylesheet is emitted as a `.css`
 * bundle asset. Handling both keeps dev and production identical without
 * touching any of the 962 component call sites.
 */
export function dynamicTypeCss() {
  return {
    name: 'gsu-dynamic-type-css',
    enforce: 'post',
    transform(code, id) {
      const file = id.split('?', 1)[0];
      if (!file.endsWith('.css')) return null;
      const match = DEV_CSS_RE.exec(code);
      if (!match) return null;
      const scaled = scaleTypeCss(JSON.parse(match[2]), file);
      if (!scaled) return null;
      return {
        code:
          code.slice(0, match.index) +
          match[1] +
          JSON.stringify(scaled) +
          code.slice(match.index + match[0].length),
        map: null,
      };
    },
    generateBundle(_options, bundle) {
      for (const [fileName, asset] of Object.entries(bundle)) {
        if (!fileName.endsWith('.css') || asset.type !== 'asset') continue;
        const scaled = scaleTypeCss(String(asset.source), fileName);
        if (scaled) asset.source = scaled;
      }
    },
  };
}
