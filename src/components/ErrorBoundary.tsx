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
        <div className="min-h-screen bg-ink-950 flex items-center justify-center p-6 text-ink-100 font-sans">
          <Card className="max-w-md w-full p-8 text-center space-y-5 border-rose-500/30 bg-ink-900 shadow-2xl">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-500/15 text-rose-400">
              <AlertTriangle size={28} />
            </div>
            <div className="space-y-1">
              <h2 className="font-serif text-2xl text-white">Something went wrong</h2>
              <p className="text-xs text-ink-400 leading-relaxed">
                FocusFlow encountered an unexpected error. Your stored session records and tasks remain safe in IndexedDB.
              </p>
            </div>
            <div className="pt-2 flex justify-center gap-3">
              <Button
                variant="primary"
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
