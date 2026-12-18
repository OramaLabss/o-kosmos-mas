import { Component, type ErrorInfo, type ReactNode } from 'react';
import { reportAppError } from '../../services/errorReporter';

interface AppErrorBoundaryProps {
  children: ReactNode;
}

interface AppErrorBoundaryState {
  hasError: boolean;
}

/**
 * Top-level React Error Boundary that captures unexpected render crashes,
 * reports them to the observability pipeline, and renders a calm recovery screen.
 */
export class AppErrorBoundary extends Component<AppErrorBoundaryProps, AppErrorBoundaryState> {
  state: AppErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): AppErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    reportAppError({
      action: 'react_error_boundary',
      error,
      severity: 'critical',
      context: {
        componentStack: info.componentStack?.slice(0, 600) ?? null,
      },
    });
  }

  private handleReload = (): void => {
    this.setState({ hasError: false });
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div
        role="alert"
        className="flex min-h-dvh w-full flex-col items-center justify-center bg-gradient-to-b from-aegean-sky-soft to-aegean-mist px-6 text-center"
      >
        <div className="myth-panel-static max-w-md rounded-[28px] p-8">
          <p className="text-xs font-extrabold uppercase tracking-wider text-aegean-cobalt">
            Μυθικό Χωριό • Mythiko Chorio
          </p>
          <h1 className="mt-2 text-2xl font-black text-aegean-navy">
            Something unexpected happened
          </h1>
          <p className="mt-2 text-sm font-semibold text-aegean-navy-muted">
            We&apos;ve been notified automatically. Tap below to reload safely — your progress is
            saved.
          </p>
          <button
            type="button"
            onClick={this.handleReload}
            className="myth-tactile myth-btn-cobalt mt-6 inline-flex min-h-[46px] items-center justify-center rounded-[14px] px-6 py-2.5 text-[15px] font-extrabold"
          >
            Reload Mythiko Chorio
          </button>
        </div>
      </div>
    );
  }
}
