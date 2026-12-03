/**
 * Look variants.
 *
 * A temporary switch used only while choosing the interface's type and chrome.
 * The variant is read from the URL once at boot and written onto <html> as
 * `data-look`, so a screenshot run can shoot any variant at any screen without
 * a rebuild and without global state leaking into components.
 *
 *   ?look=a     friendlier chrome, system type, tuned scale
 *   ?look=b     the same chrome, self-hosted display face
 *   (absent)    the shipped design, untouched
 *
 * Styles live at the end of index.css. When a variant is chosen, the losing
 * branches are deleted and this module goes with them: it is a scaffold, not a
 * feature.
 */

export type LookVariant = 'baseline' | 'a' | 'b';

const LOOKS: readonly LookVariant[] = ['baseline', 'a', 'b'];

export function resolveLook(): LookVariant {
  if (typeof location === 'undefined') return 'baseline';

  const requested = new URLSearchParams(location.search).get('look');
  if (requested && (LOOKS as readonly string[]).includes(requested)) {
    return requested as LookVariant;
  }

  return 'baseline';
}

/** Stamp the variant onto <html>; no-op for the shipped design. */
export function applyLook(): LookVariant {
  const look = resolveLook();
  if (look !== 'baseline') {
    document.documentElement.dataset.look = look;
  }
  return look;
}
