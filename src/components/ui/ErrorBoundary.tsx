import { Component, type ReactNode, type ErrorInfo } from 'react';
import { ErrorStateView } from './ErrorStateView';

function isChunkOrNetworkError(error: Error | null): boolean {
  const msg = error?.message || '';
  return (
    msg.includes('dynamically imported module') ||
    msg.includes('ChunkLoadError') ||
    msg.includes('Loading chunk') ||
    msg.includes('Failed to fetch') ||
    msg.includes('NetworkError')
  );
}

interface Props {
  children: ReactNode;
  onReturnHome?: () => void;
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
    console.error('FocusFlow ErrorBoundary caught:', error.name, errorInfo.componentStack);
  }

  public override render() {
    if (this.state.hasError) {
      const chunkOrNet = isChunkOrNetworkError(this.state.error);
      return (
        <ErrorStateView
          variant={chunkOrNet ? 'network' : '500'}
          title={chunkOrNet ? 'Unable to load updated workspace module' : 'Something went wrong'}
          description={
            chunkOrNet
              ? 'A connection issue occurred or a newer version of FocusFlow was deployed. Retry to reload cleanly — your local tasks and timers are safe.'
              : this.state.error?.message
          }
          onRetry={() => {
            if (chunkOrNet && typeof window !== 'undefined') {
              window.location.reload();
              return;
            }
            this.setState({ hasError: false, error: null });
          }}
          onGoHome={() => {
            this.setState({ hasError: false, error: null });
            if (this.props.onReturnHome) {
              this.props.onReturnHome();
            } else if (typeof window !== 'undefined') {
              window.location.hash = '';
              window.location.assign('/');
            }
          }}
          onContinueOffline={() => {
            this.setState({ hasError: false, error: null });
          }}
        />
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
  public override state: RouteErrorBoundaryState = { hasError: false, error: null };

  public static getDerivedStateFromError(error: Error): RouteErrorBoundaryState {
    return { hasError: true, error };
  }

  public override componentDidUpdate(prevProps: RouteErrorBoundaryProps) {
    if (this.state.hasError && prevProps.routeName !== this.props.routeName) {
      this.setState({ hasError: false, error: null });
    }
  }

  public override componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error(
      `[RouteErrorBoundary:${this.props.routeName ?? 'view'}]`,
      error.name,
      errorInfo.componentStack,
    );
  }

  public override render() {
    if (this.state.hasError) {
      const isChunkError = isChunkOrNetworkError(this.state.error);

      return (
        <ErrorStateView
          compact
          variant={isChunkError ? 'network' : '500'}
          title={`Unable to load ${this.props.routeName ?? 'this section'}`}
          description={
            isChunkError
              ? 'A newer version of FocusFlow was deployed or the connection dropped. Reload or retry to continue.'
              : this.state.error?.message
          }
          isAuthenticated={Boolean(this.props.onReturnToDashboard)}
          onRetry={() => {
            if (isChunkError && typeof window !== 'undefined') {
              window.location.reload();
              return;
            }
            this.setState({ hasError: false, error: null });
          }}
          onGoHome={() => {
            this.setState({ hasError: false, error: null });
            if (this.props.onReturnToDashboard) {
              this.props.onReturnToDashboard();
            } else if (typeof window !== 'undefined') {
              window.location.assign('/');
            }
          }}
        />
      );
    }

    return this.props.children;
  }
}
