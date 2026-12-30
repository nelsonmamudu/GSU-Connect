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
/** The shell's own stacking context (`#root > div`), the only layer below the tab dock. */
function appShell(): HTMLElement {
  const shell = document.querySelector<HTMLElement>('#root > div');
  return shell ?? document.getElementById('root') ?? document.body;
}

export function OverlayPortal({
  children,
  /** `app` mounts inside the app shell (z-1) so the shell's own tab bar (z-40) paints above. */
  layer = 'body',
}: {
  children: ReactNode;
  layer?: 'body' | 'app';
}) {
  const [host, setHost] = useState<HTMLElement | null>(() =>
    typeof document === 'undefined'
      ? null
      : layer === 'app'
        ? appShell()
        : document.body,
  );

  useEffect(() => {
    setHost(layer === 'app' ? appShell() : document.body);
  }, [layer]);

  if (!host) return null;
  return createPortal(children, host);
}
