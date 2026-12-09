import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'An unexpected application error occurred.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen dark-command-canvas flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-[#161F33] border border-[#F43F5E]/35 rounded-xl p-8">
            <h1 className="text-xl font-bold text-[#F8FAFC]">CampusOS Encountered an Error</h1>
            <p className="mt-2 text-sm text-[#CBD5E1] leading-relaxed">
              A view failed to render cleanly. Your workspace data remains safe.
            </p>
            <div className="mt-4 p-3 rounded-lg bg-[#111827] border border-[#FB7185]/25 text-xs font-mono text-[#FB7185] break-words">
              {this.state.message}
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 px-4 py-2 rounded-lg bg-[#8B5CF6] text-white text-sm font-medium hover:bg-[#7C3AED] transition-colors"
            >
              Reload Workspace
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
