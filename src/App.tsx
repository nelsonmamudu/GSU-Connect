import React from 'react';
import { AppErrorBoundary } from './components/system/AppErrorBoundary';
import { ToastProvider } from './components/system/Toast';
import { BootScreen } from './components/ui/BootScreen';
import { lazyChunk } from './lib/lazyChunk';

/**
 * The shell is fetched, not bundled.
 *
 * Everything a student sees — the launch flow, the sign-in room, the feed, the
 * tabs — lives in `src/components/shell/MainShell.tsx`, and the first-load
 * budget is what a low-end phone has to parse before the first paint. The boot
 * screen does not need any of it, so the entry carries the boot screen, the
 * toast provider and this one boundary, and the shell arrives in a chunk of its
 * own. The chunk is requested the moment this renders, so it downloads while
 * the boot screen is on screen.
 *
 * The doors (`?screen=`, `?signup=`, `?post=`) live in the shell with the
 * screens they open, which is why a capture waits for it like any first visit.
 */
const LazyMainShell = lazyChunk(() =>
  import('./components/shell/MainShell').then((m) => ({ default: m.MainShell })),
);

export default function App() {
  return (
    <AppErrorBoundary>
      <ToastProvider>
        <React.Suspense fallback={<BootScreen />}>
          <LazyMainShell />
        </React.Suspense>
      </ToastProvider>
    </AppErrorBoundary>
  );
}
