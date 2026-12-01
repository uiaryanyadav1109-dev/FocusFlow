import { Component, type ReactNode, type ErrorInfo } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Card, Button } from './ui';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public override state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public override componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('FocusFlow ErrorBoundary caught:', error, errorInfo);
  }

  public override render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[var(--background)] flex items-center justify-center p-6 text-[var(--foreground)] font-sans">
          <Card className="max-w-md w-full p-8 text-center space-y-5 border-rose-500/30 bg-[var(--surface)] shadow-2xl">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-500/15 text-rose-400">
              <AlertTriangle size={28} />
            </div>
            <div className="space-y-2">
              <h2 className="font-serif text-2xl">Something went wrong</h2>
              <p className="text-xs text-[var(--muted-foreground)] leading-relaxed">
                FocusFlow encountered an unexpected error. Your stored session records and tasks remain safe in local storage.
              </p>
              {this.state.error?.message && (
                <p className="rounded-lg bg-[var(--surface-elevated)] border border-[var(--border)] px-3 py-2 text-[11px] font-mono text-rose-400 break-words">
                  {this.state.error.message}
                </p>
              )}
            </div>
            <div className="pt-2 flex flex-wrap justify-center gap-2.5">
              <Button
                variant="primary"
                onClick={() => {
                  this.setState({ hasError: false, error: null });
                }}
                className="text-xs py-2 px-4"
              >
                Try Again
              </Button>
              <Button
                variant="subtle"
                onClick={() => {
                  if (typeof window !== 'undefined') {
                    window.location.hash = '';
                  }
                  this.setState({ hasError: false, error: null });
                }}
                className="text-xs py-2 px-4"
              >
                Return to Dashboard
              </Button>
              <Button
                variant="ghost"
                onClick={() => {
                  this.setState({ hasError: false, error: null });
                  window.location.reload();
                }}
                className="text-xs py-2 px-4"
              >
                <RefreshCw size={14} /> Reload Workspace
              </Button>
            </div>
          </Card>
        </div>
      );
    }

    return this.props.children;
  }
}

interface RouteErrorBoundaryProps {
  children: ReactNode;
  routeName?: string;
  onReturnToDashboard?: () => void;
}

interface RouteErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

export class RouteErrorBoundary extends Component<RouteErrorBoundaryProps, RouteErrorBoundaryState> {
  public state: RouteErrorBoundaryState = { hasError: false, error: null };

  public static getDerivedStateFromError(error: Error): RouteErrorBoundaryState {
    return { hasError: true, error };
  }

  public override componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error(`[RouteErrorBoundary:${this.props.routeName ?? 'view'}]`, error, errorInfo);
  }

  public override render() {
    if (this.state.hasError) {
      const msg = this.state.error?.message || '';
      const isChunkError =
        msg.includes('dynamically imported module') ||
        msg.includes('ChunkLoadError') ||
        msg.includes('Loading chunk');

      return (
        <Card className="p-6 max-w-lg mx-auto my-8 text-center space-y-4 border-rose-500/30 bg-[var(--surface)]">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-500/15 text-rose-400">
            <AlertTriangle size={24} />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-semibold text-[var(--foreground)]">
              Unable to load {this.props.routeName ?? 'this section'}
            </h3>
            <p className="text-xs text-[var(--muted-foreground)]">
              {isChunkError
                ? 'A newer version of FocusFlow was deployed. Reload the page to fetch the latest modules.'
                : msg || 'An unexpected rendering error occurred.'}
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            <Button
              variant="primary"
              className="text-xs py-1.5 px-3"
              onClick={() => {
                if (isChunkError && typeof window !== 'undefined') {
                  window.location.reload();
                  return;
                }
                this.setState({ hasError: false, error: null });
              }}
            >
              {isChunkError ? 'Reload Latest Version' : 'Retry Section'}
            </Button>
            {this.props.onReturnToDashboard && (
              <Button
                variant="subtle"
                className="text-xs py-1.5 px-3"
                onClick={() => {
                  this.setState({ hasError: false, error: null });
                  this.props.onReturnToDashboard?.();
                }}
              >
                Return to Overview
              </Button>
            )}
          </div>
        </Card>
      );
    }

    return this.props.children;
  }
}
