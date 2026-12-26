import { Component, type ErrorInfo, type ReactNode } from 'react';
import { reportCrash } from '../../lib/crash';

/**
 * The last net: a render crash shows a reload card instead of a blank page, and
 * the crash is reported.
 *
 * It lives beside the entry rather than inside the shell (where it was), so a
 * failure to *load* the shell — a deploy that deleted a chunk, a bad network —
 * is caught by the same boundary as a failure inside it.
 */
interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class AppErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error.message };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('GSU Connect ErrorBoundary:', error, info);
    // A render crash is the one that blanks the app: report it, then let the
    // recovery screen below offer a reload.
    reportCrash('render', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen app-shell flex items-center justify-center p-4">
          <div className="max-w-md w-full glass-hero p-6 text-center space-y-3">
            <h1 className="text-lg font-bold text-ink">Something went wrong</h1>
            {/* Plain, friendly copy only: the raw error string is internal
                detail (it is reported to the crash log, never shown here). */}
            <p className="text-sm text-ink-body dark:text-ink-soft leading-relaxed">
              This screen hit an unexpected problem. Your account and data are
              safe — reload the app to continue.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="min-h-[44px] px-5 rounded-xl bg-brand text-on-brand text-sm font-semibold cursor-pointer"
            >
              Reload App
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
