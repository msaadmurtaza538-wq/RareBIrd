import React from 'react';
import { ConfusedBird } from './arcade/BirdLogo';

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
      message: error.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('RareBird UI Error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="min-h-dvh flex items-center justify-center p-6 bg-[var(--rg-bg)] text-white">
          <div className="rg-surface w-full max-w-md p-6 sm:p-8 space-y-5 text-center anim-modal-pop">
            <div className="flex justify-center">
              <ConfusedBird size={80} />
            </div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-white">
              Oops! A bird hit a cloud
            </h1>
            <p className="text-sm font-semibold text-[var(--rg-ink-muted)] leading-relaxed break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              className="rg-btn-pink rg-sweep w-full text-base"
              onClick={() => window.location.reload()}
            >
              Reload page
            </button>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}
