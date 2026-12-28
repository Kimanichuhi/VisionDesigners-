'use client';

import { Component, type ErrorInfo, type ReactNode } from 'react';
import { isEnabled, type FeatureName } from '../config/features';
import { logger } from '../lib/logger';
import { FallbackCard } from './FallbackCard';

interface ModuleErrorBoundaryProps {
  /** Human name shown in the fallback, e.g. "Payments". */
  name: string;
  /** If this feature flag is off, render the "switched off" card instead of the children. */
  feature?: FeatureName;
  /** Render nothing on failure (for non-essential widgets like toasts or install prompts). */
  silent?: boolean;
  fallback?: ReactNode;
  children: ReactNode;
}

interface State {
  error: Error | null;
}

/** Widget-level crash catcher: a failure inside stays inside, the rest of the page keeps working. */
export class ModuleErrorBoundary extends Component<ModuleErrorBoundaryProps, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    logger.error(`module:${this.props.name}`, error, { componentStack: info.componentStack ?? undefined });
  }

  private reset = () => this.setState({ error: null });

  render() {
    const { name, feature, silent, fallback, children } = this.props;

    if (feature && !isEnabled(feature)) {
      return silent ? null : (
        <FallbackCard title={`${name} is temporarily unavailable`} message="This section has been switched off for maintenance. Please check back soon." />
      );
    }
    if (this.state.error) {
      if (silent) return null;
      return fallback ?? <FallbackCard title={`${name} unavailable`} onRetry={this.reset} />;
    }
    return children;
  }
}
