import React from 'react';
import { RefreshCw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let readable = error.message || 'Something went wrong in this view.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string; operationType?: string };
      if (parsed?.error) {
        readable = `Sync paused during ${parsed.operationType || 'data request'}: ${parsed.error}`;
      }
    } catch {
      // Plain error message
    }
    return { hasError: true, message: readable };
  }

  componentDidCatch(error: Error) {
    console.error('LoveBirds boundary caught error:', error);
  }

  handleReset = () => {
    this.setState({ hasError: false, message: '' });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F67772] text-[#353334] poster-grain flex items-center justify-center p-6">
          <div className="max-w-md w-full text-center">
            <h1 className="font-poster text-4xl sm:text-5xl uppercase text-[#353334]">
              SOMETHING PAUSED
            </h1>
            <p className="mt-3 text-base font-medium italic text-[#353334]/85 leading-relaxed">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={this.handleReset}
              className="mt-6 ink-btn inline-flex items-center justify-center gap-2 min-h-[50px] px-7 py-3 rounded-[10px] text-sm font-bold uppercase tracking-wider whitespace-nowrap"
            >
              <RefreshCw className="w-4 h-4" />
              Reload LoveBirds
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
