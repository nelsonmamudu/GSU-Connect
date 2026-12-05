import { useEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

/**
 * Mounts full-screen overlays (bottom sheets, moment viewer, modal scrims) on
 * `document.body`.
 *
 * Overlays rendered inside a tab panel can otherwise be trapped by an
 * ancestor's `transform`, `filter`, `overflow` or `z-index` stacking context —
 * which let the shell's `z-40` floating tab bar paint over `z-50` dialogs
 * (interface tour finding A). Portaling keeps them in the root stacking context
 * while still inheriting `html.dark` theme tokens.
 */
export function OverlayPortal({ children }: { children: ReactNode }) {
  const [host, setHost] = useState<HTMLElement | null>(() =>
    typeof document === 'undefined' ? null : document.body,
  );

  useEffect(() => {
    setHost(document.body);
  }, []);

  if (!host) return null;
  return createPortal(children, host);
}
