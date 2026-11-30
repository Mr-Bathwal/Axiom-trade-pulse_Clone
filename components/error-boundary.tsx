// FILE: components/error-boundary.tsx - A REACT ERROR BOUNDARY (class component) + a reusable
// ErrorFallback
// KEYWORDS: error boundary = a component that CATCHES errors thrown while rendering its CHILD tree
// and shows a fallback UI instead of unmounting the whole app; static getDerivedStateFromError
// (update state), componentDidCatch (side effects: logging), reset by clearing state.
// WHY A CLASS (cross-Q): React only supports error boundaries as CLASS components (there is no hook
// equivalent); everything else in this codebase uses function components.
// WHAT IT DOES NOT CATCH: errors in event handlers, async code (promises / setTimeout) and errors
// thrown in the boundary itself - those need try/catch.
// HONEST NOTE: this component is not wrapped around anything in the current pages (available, not
// wired).
/**
 * Error Boundary Component
 * 
 * Catches JavaScript errors anywhere in the child component tree,
 * logs those errors, and displays a fallback UI instead of crashing.
 * 
 * @usage
 * ```tsx
 * <ErrorBoundary fallback={<ErrorFallback />}>
 *   <YourComponent />
 * </ErrorBoundary>
 * ```
 * 
 * @implements React Error Boundary pattern for production-grade error handling
 * @see https://react.dev/reference/react/Component#catching-rendering-errors-with-an-error-boundary
 */

// 'use client': class components with state still need the client boundary in the App Router.
'use client';

// Component base class and ReactNode type.
import React, { Component, ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
// Button for the retry action.
import { Button } from '@/components/ui/button';

// Props: the children to protect, an optional custom fallback element, and an optional onError
// callback (for reporting, e.g. to Sentry).
interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
  onError?: (error: Error, errorInfo: React.ErrorInfo) => void;
}

// State: did an error occur, and which one.
interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

/**
 * Error Boundary Component Class
 * 
 * Implements getDerivedStateFromError and componentDidCatch lifecycle methods
 * to catch and handle errors in child components gracefully.
 */
// ErrorBoundary extends Component<Props, State>: generics give typed props and state.
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  // Constructor: start with no error.
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  /**
   * Update state when an error is caught
   * @param error - The error that was thrown
   * @returns Updated state object
   */
  // getDerivedStateFromError: STATIC and called during rendering after a child throws; it must be
  // pure and returns the new state, which makes the next render show the fallback.
  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  /**
   * Log error details to error reporting service
   * @param error - The error that was thrown
   * @param errorInfo - Information about component stack
   */
  // componentDidCatch: called after the fallback is committed; the place for SIDE EFFECTS like
  // logging (errorInfo.componentStack shows which components were involved).
  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    // Log to error reporting service (e.g., Sentry, LogRocket)
    console.error('ErrorBoundary caught an error:', error, errorInfo);
    
    // Call optional error handler
    // Optional parent-supplied reporter (`?.()` = only if provided).
    this.props.onError?.(error, errorInfo);
  }

  /**
   * Reset error boundary state to allow retry
   */
  // handleReset: an arrow function property (keeps `this` bound) that clears the error so the
  // children are tried again.
  handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  // render(): choose between the fallback and the normal children.
  render() {
    // An error was caught...
    if (this.state.hasError) {
      // Use custom fallback if provided, otherwise use default
      // ...a custom fallback element wins...
      if (this.props.fallback) {
        return this.props.fallback;
      }

      // ...otherwise the built-in message card with the error text and a Try Again button.
      return (
        <div className="flex items-center justify-center min-h-[400px] p-8">
          {/* Card (red-tinted) centred in at least 400px of height. */}
          <div className="max-w-md w-full bg-red-500/10 border border-red-500/20 rounded-lg p-6 text-center">
            {/* Alert icon. */}
            <AlertTriangle className="w-12 h-12 text-red-500 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-white mb-2">
              Something went wrong
            </h2>
            {/* The error message (or a generic one). */}
            <p className="text-white/70 mb-4">
              {this.state.error?.message || 'An unexpected error occurred'}
            </p>
            {/* Try Again button calls handleReset. */}
            <Button
              onClick={this.handleReset}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Try Again
            </Button>
          </div>
        </div>
      );
    }

    // No error: render the children untouched.
    return this.props.children;
  }
}

// ErrorFallback: a smaller functional fallback that callers can pass as `fallback`, or use on its
// own with their own error/reset.
/**
 * Default Error Fallback Component
 * 
 * A reusable fallback UI for error states
 */
export function ErrorFallback({ 
  error, 
  resetError 
}: { 
  error?: Error; 
  resetError?: () => void;
}) {
  // RENDER: compact red card.
  return (
    <div className="flex items-center justify-center min-h-[200px] p-4">
      <div className="max-w-sm w-full bg-red-500/10 border border-red-500/20 rounded-lg p-4 text-center">
        {/* Icon and heading. */}
        <AlertTriangle className="w-10 h-10 text-red-500 mx-auto mb-3" />
        <h3 className="text-lg font-semibold text-white mb-1">
          Error Loading Data
        </h3>
        {/* Message text. */}
        <p className="text-sm text-white/70 mb-3">
          {error?.message || 'Failed to load content'}
        </p>
        {/* Retry button only when a reset function was supplied. */}
        {resetError && (
          <Button
            size="sm"
            onClick={resetError}
            className="bg-red-600 hover:bg-red-700 text-white"
          >
            Retry
          </Button>
        )}
      </div>
    </div>
  );
}
