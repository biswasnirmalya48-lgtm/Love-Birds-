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
        <div className="min-h-screen bg-[#141416] text-white flex items-center justify-center p-6">
          <div className="max-w-md w-full text-center">
            <h1 className="font-cartoon text-4xl font-bold text-[#F9D45C]">
              Something paused
            </h1>
            <p className="mt-3 text-base leading-relaxed text-white/75">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={this.handleReset}
              className="mt-6 inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-3 rounded-full bg-[#FA664B] text-[#141416] cartoon-btn text-sm font-bold hover:bg-[#FF7F68] whitespace-nowrap"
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
