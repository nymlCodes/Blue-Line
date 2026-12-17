'use client';

import { Component, type ReactNode } from 'react';
import { WebGLFallback } from '@/canvas/WebGLFallback';

interface WebGLErrorBoundaryProps {
  children: ReactNode;
  onError?: (error: Error) => void;
}

interface WebGLErrorBoundaryState {
  hasError: boolean;
  errorMessage: string | null;
}

/**
 * Isolates R3F Canvas initialization and runtime rendering failures so an
 * unavailable GPU context or shader error falls back cleanly without crashing
 * the surrounding Next.js navigation or route content.
 */
export class WebGLErrorBoundary extends Component<
  WebGLErrorBoundaryProps,
  WebGLErrorBoundaryState
> {
  state: WebGLErrorBoundaryState = {
    hasError: false,
    errorMessage: null,
  };

  static getDerivedStateFromError(error: Error): WebGLErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'WebGL initialization failed',
    };
  }

  componentDidCatch(error: Error): void {
    this.props.onError?.(error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <WebGLFallback
          reason="error"
          detail="Interactive 3D rendering encountered an initialization error. Continuing in static studio mode."
        />
      );
    }

    return this.props.children;
  }
}
