import { APP_VERSION, supabase } from '../lib/supabase';

export type AppErrorSeverity = 'warning' | 'error' | 'critical';

export function detectDisplayMode(): 'standalone' | 'browser' {
  if (typeof window === 'undefined') return 'browser';
  const navStandalone = (navigator as Navigator & { standalone?: boolean }).standalone === true;
  const mediaStandalone = window.matchMedia?.('(display-mode: standalone)').matches === true;
  return navStandalone || mediaStandalone ? 'standalone' : 'browser';
}

export interface ReportAppErrorInput {
  action: string;
  error: unknown;
  errorCode?: string | null;
  severity?: AppErrorSeverity;
  userRole?: string | null;
  context?: Record<string, unknown>;
}

const recentFingerprints = new Map<string, number>();
const DEDUPE_WINDOW_MS = 10_000;

function extractErrorDetails(err: unknown, fallbackCode?: string | null): {
  message: string;
  code: string | null;
} {
  if (err && typeof err === 'object') {
    const rec = err as { message?: unknown; code?: unknown; details?: unknown; hint?: unknown };
    const parts: string[] = [];
    if (typeof rec.message === 'string' && rec.message.trim()) parts.push(rec.message.trim());
    if (typeof rec.details === 'string' && rec.details.trim()) parts.push(`details: ${rec.details.trim()}`);
    if (typeof rec.hint === 'string' && rec.hint.trim()) parts.push(`hint: ${rec.hint.trim()}`);
    const code =
      (typeof rec.code === 'string' && rec.code.trim()) ||
      (fallbackCode && fallbackCode.trim()) ||
      null;
    if (parts.length > 0) {
      return { message: parts.join(' | '), code };
    }
  }
  if (typeof err === 'string' && err.trim()) {
    return { message: err.trim(), code: fallbackCode ?? null };
  }
  return { message: 'Unknown application error', code: fallbackCode ?? null };
}

/**
 * Reports an operational or unexpected runtime error to:
 *  1. Supabase `public.app_error_logs` (visible in /admin -> Errors & Alerts)
 *  2. Cloudflare Worker `POST /api/report-error` (logged in Workers Observability
 *     and emailed immediately via Resend when RESEND_API_KEY is configured).
 * Never throws and never blocks the UI.
 */
export function reportAppError(input: ReportAppErrorInput): void {
  try {
    const { message, code } = extractErrorDetails(input.error, input.errorCode);
    const route = typeof window !== 'undefined' ? window.location.pathname : null;
    const userAgent = typeof navigator !== 'undefined' ? navigator.userAgent : null;
    const severity: AppErrorSeverity = input.severity ?? 'error';
    const appVersion = APP_VERSION;
    const displayMode = detectDisplayMode();
    const enrichedContext: Record<string, unknown> = {
      appVersion,
      displayMode,
      ...(input.context ?? {}),
    };

    // Deduplicate identical rapid-fire errors in the same tab
    const fingerprint = `${input.action}::${code ?? ''}::${message.slice(0, 120)}`;
    const now = Date.now();
    const lastSent = recentFingerprints.get(fingerprint);
    if (lastSent && now - lastSent < DEDUPE_WINDOW_MS) {
      return;
    }
    recentFingerprints.set(fingerprint, now);

    // 1. Persist in Supabase app_error_logs (server resolves auth.uid & email)
    if (supabase) {
      void Promise.resolve(
        supabase.rpc('report_app_error', {
          p_action: input.action,
          p_error_message: message,
          p_error_code: code,
          p_severity: severity,
          p_route: route,
          p_user_role: input.userRole ?? null,
          p_context: enrichedContext,
          p_user_agent: userAgent,
          p_app_version: appVersion,
        }),
      ).catch(() => {
        // Swallow reporting errors
      });
    }

    // 2. Forward to Cloudflare Worker for Observability logs & instant alerts
    if (typeof fetch === 'function' && typeof window !== 'undefined') {
      void fetch('/api/report-error', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-App-Version': appVersion,
        },
        keepalive: true,
        body: JSON.stringify({
          action: input.action,
          errorMessage: message,
          errorCode: code,
          severity,
          route,
          userRole: input.userRole ?? null,
          appVersion,
          displayMode,
          context: enrichedContext,
          userAgent,
        }),
      }).catch(() => {
        // Swallow network errors when offline
      });
    }
  } catch {
    // Never let error reporting break user flow
  }
}

let globalHandlersInstalled = false;

export function installGlobalErrorHandlers(): void {
  if (globalHandlersInstalled || typeof window === 'undefined') return;
  globalHandlersInstalled = true;

  window.addEventListener('error', (event) => {
    const err = event.error ?? event.message ?? 'Uncaught window error';
    reportAppError({
      action: 'unhandled_window_error',
      error: err,
      severity: 'critical',
      context: {
        filename: event.filename || undefined,
        lineno: event.lineno || undefined,
        colno: event.colno || undefined,
      },
    });
  });

  window.addEventListener('unhandledrejection', (event) => {
    reportAppError({
      action: 'unhandled_promise_rejection',
      error: event.reason ?? 'Unhandled promise rejection',
      severity: 'error',
    });
  });
}
