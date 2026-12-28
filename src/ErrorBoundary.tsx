import { Component, type ErrorInfo, type ReactNode } from "react";

export interface ErrorBoundaryProps {
  children: ReactNode;
  onReload?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

/** Root recovery boundary: catches unexpected render errors and offers a calm one-tap reload. */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo): void {
    // Error stays contained on-device (no third-party crash reporting for COPPA safety).
  }

  private handleReload = () => {
    if (this.props.onReload) this.props.onReload();
    else window.location.reload();
  };

  render(): ReactNode {
    if (!this.state.hasError) return this.props.children;
    return (
      <main
        data-testid="error-boundary"
        className="flex min-h-[100dvh] w-full items-center justify-center bg-[#f4efe3] p-6 text-jg-ink"
      >
        <div className="flex max-w-sm flex-col items-center gap-4 rounded-3xl border-[3px] border-jg-ink bg-white p-6 text-center shadow-[0_6px_0_rgba(43,35,64,0.2)]">
          <h1 className="m-0 text-2xl font-black leading-tight">Oops! Something bumped the jungle.</h1>
          <p className="m-0 text-base font-bold opacity-80">Tap below to start fresh right where you were.</p>
          <button
            type="button"
            data-testid="error-reload"
            onClick={this.handleReload}
            className="cursor-pointer rounded-2xl border-[3px] border-jg-ink bg-[#E69F00] px-5 py-3 text-base font-black text-jg-ink shadow-[0_3px_0_rgba(43,35,64,0.3)]"
          >
            Reload Wonderlings
          </button>
        </div>
      </main>
    );
  }
}
