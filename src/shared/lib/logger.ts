/**
 * Error reporting hook. Logs to the console, and forwards every event to a reporter
 * (Sentry, LogRocket, a webhook...) registered with setErrorReporter(). Never throws.
 */
export type LogLevel = 'error' | 'warn' | 'info';

export interface LogEvent {
  level: LogLevel;
  scope: string;
  message: string;
  error?: unknown;
  context?: Record<string, unknown>;
}

type Reporter = (event: LogEvent) => void;
let reporter: Reporter | null = null;

export function setErrorReporter(fn: Reporter | null): void {
  reporter = fn;
}

export function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === 'string') return error;
  try {
    return JSON.stringify(error);
  } catch {
    return 'Unknown error';
  }
}

function emit(event: LogEvent): void {
  try {
    const out = event.level === 'error' ? console.error : event.level === 'warn' ? console.warn : console.info;
    out(`[${event.scope}] ${event.message}`, ...(event.error !== undefined ? [event.error] : []), ...(event.context ? [event.context] : []));
  } catch {
    /* console unavailable */
  }
  try {
    reporter?.(event);
  } catch {
    /* a broken reporter must never break the app */
  }
}

export const logger = {
  error(scope: string, error: unknown, context?: Record<string, unknown>) {
    emit({ level: 'error', scope, message: errorMessage(error), error, context });
  },
  warn(scope: string, message: string, context?: Record<string, unknown>) {
    emit({ level: 'warn', scope, message, context });
  },
  info(scope: string, message: string, context?: Record<string, unknown>) {
    emit({ level: 'info', scope, message, context });
  },
};
