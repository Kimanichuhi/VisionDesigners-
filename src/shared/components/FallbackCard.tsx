'use client';

import { useEffect } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { logger } from '../lib/logger';

interface FallbackCardProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
  /** If given, the error is reported through the logger once. */
  error?: unknown;
  scope?: string;
}

/** Friendly "Module unavailable — retry" card. */
export function FallbackCard({
  title = 'Module unavailable',
  message = 'This section hit a problem. The rest of the site still works.',
  onRetry,
  error,
  scope = 'ui',
}: FallbackCardProps) {
  useEffect(() => {
    if (error) logger.error(scope, error);
  }, [error, scope]);

  return (
    <div role="alert" className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 soft-card-shadow text-center max-w-lg mx-auto my-6">
      <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-orangebrand-soft text-orangebrand flex items-center justify-center">
        <AlertTriangle className="w-5 h-5" />
      </div>
      <h2 className="text-lg font-bold text-jungle mb-1">{title}</h2>
      <p className="text-xs text-slateink leading-relaxed mb-5">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-jungle hover:bg-jungle-dark text-white text-xs font-bold uppercase tracking-wider transition"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Retry
        </button>
      )}
    </div>
  );
}
