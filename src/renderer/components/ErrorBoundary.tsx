import { Component, ErrorInfo, ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

/**
 * Global React Error Boundary.
 * Catches any render error in the component tree and displays
 * a friendly, brutalist-styled recovery screen.
 */
export default class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error('[EVM] Uncaught render error:', error, errorInfo);
  }

  handleReload = (): void => {
    window.location.reload();
  };

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#1A1A2E] flex flex-col font-sans">
          {/* Top saffron strip */}
          <div className="h-[8px] bg-[#FF6200] w-full shrink-0" />

          <div className="flex-1 flex items-center justify-center p-8">
            <div className="max-w-lg w-full bg-white border border-[#D4C9B0] p-12 text-center flex flex-col items-center gap-6">
              {/* Error icon */}
              <div className="w-16 h-16 bg-[#FF6200] flex items-center justify-center">
                <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="square" strokeLinejoin="miter" d="M12 9v2m0 4h.01M5.07 19h13.86c1.54 0 2.5-1.67 1.73-3L13.73 4c-.77-1.33-2.69-1.33-3.46 0L3.34 16c-.77 1.33.19 3 1.73 3z" />
                </svg>
              </div>

              <h1 className="font-serif text-2xl font-bold text-[#1A1A2E] uppercase tracking-wider">
                Something went wrong
              </h1>

              <p className="font-sans text-base text-[#6B7280] leading-relaxed">
                An unexpected error occurred. Please restart the application.
              </p>

              {/* Error details (collapsed by default for admin debugging) */}
              {this.state.error && (
                <details className="w-full text-left border border-[#D4C9B0] p-4 bg-[#F5F0E8]">
                  <summary className="font-sans text-xs font-bold text-[#6B7280] uppercase tracking-wider cursor-pointer">
                    Error Details
                  </summary>
                  <pre className="mt-2 font-mono text-xs text-red-700 whitespace-pre-wrap break-words">
                    {this.state.error.message}
                  </pre>
                </details>
              )}

              <button
                onClick={this.handleReload}
                className="w-full h-[48px] bg-[#FF6200] text-white font-sans text-sm font-bold uppercase tracking-wider hover:bg-[#E65800] transition-colors"
              >
                Reload Application
              </button>
            </div>
          </div>

          {/* Bottom green strip */}
          <div className="h-[8px] bg-[#138808] w-full shrink-0" />
        </div>
      );
    }

    return this.props.children;
  }
}
