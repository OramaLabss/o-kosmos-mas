import { Component, type ErrorInfo, type ReactNode } from 'react';
import {
  checkForAppUpdate,
  clearCachesAndRestart,
  isStaleBundleError,
} from '../../services/appVersionService';
import { reportAppError } from '../../services/errorReporter';

interface AppErrorBoundaryProps {
  children: ReactNode;
}

interface AppErrorBoundaryState {
  hasError: boolean;
  isUpdateRequired: boolean;
  isRestarting: boolean;
}

/**
 * Top-level React Error Boundary that captures unexpected render crashes,
 * detects outdated cached bundles after a deployment, reports to the
 * observability pipeline, and renders a clear recovery or update dialog.
 */
export class AppErrorBoundary extends Component<AppErrorBoundaryProps, AppErrorBoundaryState> {
  state: AppErrorBoundaryState = {
    hasError: false,
    isUpdateRequired: false,
    isRestarting: false,
  };

  static getDerivedStateFromError(error: unknown): Partial<AppErrorBoundaryState> {
    return {
      hasError: true,
      isUpdateRequired: isStaleBundleError(error),
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    const staleError = isStaleBundleError(error);

    reportAppError({
      action: staleError ? 'stale_bundle_error' : 'react_error_boundary',
      error,
      severity: staleError ? 'warning' : 'critical',
      context: {
        componentStack: info.componentStack?.slice(0, 600) ?? null,
      },
    });

    if (!staleError) {
      void checkForAppUpdate().then((result) => {
        if (result.updateAvailable && this.state.hasError) {
          this.setState({ isUpdateRequired: true });
        }
      });
    } else {
      void checkForAppUpdate().then((result) => {
        if (
          !result.updateAvailable &&
          result.deployedVersion !== null &&
          this.state.hasError
        ) {
          this.setState({ isUpdateRequired: false });
        }
      });
    }
  }

  private handleRestart = (): void => {
    this.setState({ isRestarting: true });
    void clearCachesAndRestart();
  };

  render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const { isUpdateRequired, isRestarting } = this.state;

    return (
      <div
        role="alert"
        className="flex min-h-dvh w-full flex-col items-center justify-center bg-gradient-to-b from-aegean-sky-soft to-aegean-mist px-6 text-center"
      >
        <div className="myth-panel-static max-w-md rounded-[28px] p-8">
          <p className="text-xs font-extrabold uppercase tracking-wider text-aegean-cobalt">
            {isUpdateRequired
              ? 'Απαιτείται Ενημέρωση • Update Required'
              : 'Μυθικό Χωριό • Mythiko Chorio'}
          </p>
          <h1 className="mt-2 text-2xl font-black text-aegean-navy">
            {isUpdateRequired
              ? 'You must load the latest version'
              : 'Something unexpected happened'}
          </h1>
          <p className="mt-2 text-sm font-semibold leading-relaxed text-aegean-navy-muted">
            {isUpdateRequired
              ? 'A newer version of Mythiko Chorio is live and this older cached version can no longer continue. Tap below to clear the cache and restart — your progress is safely saved.'
              : "We've been notified automatically. Tap below to reload safely — your progress is saved."}
          </p>
          <button
            type="button"
            disabled={isRestarting}
            onClick={this.handleRestart}
            className="myth-tactile myth-btn-cobalt mt-6 inline-flex min-h-[46px] items-center justify-center rounded-[14px] px-6 py-2.5 text-[15px] font-extrabold"
          >
            {isRestarting
              ? 'Clearing Cache & Restarting...'
              : isUpdateRequired
                ? 'Restart & Load Latest Version'
                : 'Reload Mythiko Chorio'}
          </button>
        </div>
      </div>
    );
  }
}
