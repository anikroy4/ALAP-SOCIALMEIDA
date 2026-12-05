import { Component } from 'react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('[Alap UI Error]', error, info);
  }

  render() {
    if (this.state.error) {
      return (
        <div className="flex min-h-dvh items-center justify-center bg-canvas p-6 text-ink">
          <div className="w-full max-w-md space-y-4 rounded-3xl border border-line bg-card p-7 shadow-sm">
            <h1 className="font-display text-xl font-bold text-ink">Something went wrong</h1>
            <p className="text-xs leading-relaxed text-secondary">
              {this.state.error?.message || 'An unexpected rendering error occurred.'}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-xl bg-ink px-4 py-2 text-xs font-semibold text-card hover:opacity-90"
            >
              Reload Alap
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
