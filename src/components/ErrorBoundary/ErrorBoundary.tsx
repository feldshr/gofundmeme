import { Component, type ReactNode } from "react";

export type ErrorFallbackProps = {
  error: unknown;
  reset: () => void;
};

type ErrorBoundaryProps = {
  children: ReactNode;
  fallback: (props: ErrorFallbackProps) => ReactNode;
};

type ErrorBoundaryState = { error: unknown; hasError: boolean };

const initialState: ErrorBoundaryState = { error: null, hasError: false };

/**
 * Catches render errors in its subtree and shows `fallback` instead.
 * React 19 already reports caught errors via `createRoot`'s `onCaughtError`
 * (console.error by default), so there is no componentDidCatch here.
 */
export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state = initialState;

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return { error, hasError: true };
  }

  reset = () => this.setState(initialState);

  render() {
    if (this.state.hasError) {
      return this.props.fallback({ error: this.state.error, reset: this.reset });
    }
    return this.props.children;
  }
}
