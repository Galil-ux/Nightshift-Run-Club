import React from 'react';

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
    let readable = error.message || 'An unexpected application error occurred.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string; operationType?: string; path?: string };
      if (parsed && parsed.error) {
        readable = `${parsed.error}${parsed.path ? ` (${parsed.operationType ?? 'op'} on ${parsed.path})` : ''}`;
      }
    } catch {
      // keep raw message
    }
    return { hasError: true, message: readable };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#090A0D] text-[#F4F5F7] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-[#12141A] border border-[#242834] rounded-xl p-8">
            <p className="text-xs font-mono text-[#F87171] mb-2">Application Recovery</p>
            <h1 className="font-display text-3xl font-bold tracking-tight mb-3">
              Something interrupted the run board
            </h1>
            <p className="text-sm text-[#9CA3AF] leading-relaxed mb-6 break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-lg bg-[#C8FF00] text-[#090A0D] text-sm font-semibold hover:bg-[#d6ff40] transition-colors cursor-pointer"
            >
              Reload Club Board
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
