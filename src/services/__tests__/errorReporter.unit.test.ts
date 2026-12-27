// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mockState = vi.hoisted(() => {
  const rpcFn = vi.fn<(fn: string, params: Record<string, unknown>) => Promise<{ error: unknown }>>(
    async () => ({ error: null }),
  );
  const client = { rpc: rpcFn };
  return {
    supabase: client as typeof client | null,
    client,
    rpcFn,
  };
});

vi.mock('../../lib/supabase', () => ({
  APP_VERSION: 'test-2.0.0',
  get supabase() {
    return mockState.supabase;
  },
}));

import {
  detectDisplayMode,
  installGlobalErrorHandlers,
  reportAppError,
} from '../errorReporter';

describe('errorReporter', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-27T12:00:00.000Z'));
    mockState.supabase = mockState.client;
    mockState.rpcFn.mockResolvedValue({ error: null });
    Object.defineProperty(navigator, 'standalone', { configurable: true, value: false });
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: vi.fn<(q: string) => { matches: boolean }>(() => ({ matches: false })),
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  describe('detectDisplayMode', () => {
    it('detects browser vs standalone mode via navigator.standalone and matchMedia', () => {
      expect(detectDisplayMode()).toBe('browser');

      Object.defineProperty(navigator, 'standalone', { configurable: true, value: true });
      expect(detectDisplayMode()).toBe('standalone');

      Object.defineProperty(navigator, 'standalone', { configurable: true, value: false });
      Object.defineProperty(window, 'matchMedia', {
        configurable: true,
        value: vi.fn<(q: string) => { matches: boolean }>(() => ({ matches: true })),
      });
      expect(detectDisplayMode()).toBe('standalone');

      Object.defineProperty(window, 'matchMedia', { configurable: true, value: undefined });
      expect(detectDisplayMode()).toBe('browser');
    });

    it('returns browser when window is undefined', () => {
      const origWindow = globalThis.window;
      vi.stubGlobal('window', undefined);
      try {
        expect(detectDisplayMode()).toBe('browser');
      } finally {
        vi.stubGlobal('window', origWindow);
      }
    });
  });

  describe('reportAppError', () => {
    it('reports enriched payload to Supabase RPC and Worker /api/report-error, and dedupes within 10s', () => {
      const fetchSpy = vi
        .spyOn(globalThis, 'fetch')
        .mockResolvedValue(new Response('{"ok":true}', { status: 200 }));

      reportAppError({
        action: 'unit_test_crash',
        error: new Error('Boom in test'),
        severity: 'critical',
        userRole: 'parent',
        context: { screen: 'home' },
      });

      expect(mockState.rpcFn).toHaveBeenCalledTimes(1);
      expect(mockState.rpcFn).toHaveBeenCalledWith(
        'report_app_error',
        expect.objectContaining({
          p_action: 'unit_test_crash',
          p_error_message: 'Boom in test',
          p_error_code: null,
          p_severity: 'critical',
          p_user_role: 'parent',
          p_app_version: 'test-2.0.0',
          p_context: { appVersion: 'test-2.0.0', displayMode: 'browser', screen: 'home' },
        }),
      );

      expect(fetchSpy).toHaveBeenCalledTimes(1);
      const [url, init] = fetchSpy.mock.calls[0]!;
      expect(url).toBe('/api/report-error');
      const headers = init?.headers as Record<string, string>;
      expect(headers['X-App-Version']).toBe('test-2.0.0');
      const body = JSON.parse(String(init?.body)) as Record<string, unknown>;
      expect(body.action).toBe('unit_test_crash');
      expect(body.appVersion).toBe('test-2.0.0');
      expect(body.displayMode).toBe('browser');

      // Duplicate within 10s window is suppressed
      vi.advanceTimersByTime(5_000);
      reportAppError({
        action: 'unit_test_crash',
        error: new Error('Boom in test'),
        severity: 'critical',
        userRole: 'parent',
      });
      expect(fetchSpy).toHaveBeenCalledTimes(1);

      // After 10s dedupe window expires, error is reported again
      vi.advanceTimersByTime(5_001);
      reportAppError({
        action: 'unit_test_crash',
        error: new Error('Boom in test'),
        severity: 'critical',
        userRole: 'parent',
      });
      expect(fetchSpy).toHaveBeenCalledTimes(2);
    });

    it('extracts message, details, hint, and code across object, string, null, number, and empty inputs', () => {
      const fetchSpy = vi
        .spyOn(globalThis, 'fetch')
        .mockResolvedValue(new Response('{"ok":true}', { status: 200 }));

      // 1. Object with message, details, hint, and code
      reportAppError({
        action: 'extract_full_obj',
        error: {
          message: '  Query failed  ',
          details: '  Column missing ',
          hint: ' Run migration ',
          code: ' 42703 ',
        },
        errorCode: 'FALLBACK',
      });
      let body = JSON.parse(String(fetchSpy.mock.calls[0]?.[1]?.body)) as Record<string, unknown>;
      expect(body.errorMessage).toBe('Query failed | details: Column missing | hint: Run migration');
      expect(body.errorCode).toBe('42703');
      expect(body.severity).toBe('error');

      // 2. Object with message only and fallbackCode
      reportAppError({
        action: 'extract_fallback_code',
        error: { message: 'Timeout' },
        errorCode: '  ETIMEDOUT ',
      });
      body = JSON.parse(String(fetchSpy.mock.calls[1]?.[1]?.body)) as Record<string, unknown>;
      expect(body.errorMessage).toBe('Timeout');
      expect(body.errorCode).toBe('ETIMEDOUT');

      // 3. String error
      reportAppError({
        action: 'extract_string',
        error: '  plain failure  ',
        errorCode: 'STR_ERR',
      });
      body = JSON.parse(String(fetchSpy.mock.calls[2]?.[1]?.body)) as Record<string, unknown>;
      expect(body.errorMessage).toBe('plain failure');
      expect(body.errorCode).toBe('STR_ERR');

      // 4. Null, number, empty object, whitespace string -> Unknown application error
      reportAppError({ action: 'extract_null', error: null });
      reportAppError({ action: 'extract_num', error: 404 });
      reportAppError({ action: 'extract_empty_obj', error: { message: '   ' } });
      reportAppError({ action: 'extract_empty_str', error: '   ' });

      expect(JSON.parse(String(fetchSpy.mock.calls[3]?.[1]?.body)).errorMessage).toBe(
        'Unknown application error',
      );
      expect(JSON.parse(String(fetchSpy.mock.calls[4]?.[1]?.body)).errorMessage).toBe(
        'Unknown application error',
      );
      expect(JSON.parse(String(fetchSpy.mock.calls[5]?.[1]?.body)).errorMessage).toBe(
        'Unknown application error',
      );
      expect(JSON.parse(String(fetchSpy.mock.calls[6]?.[1]?.body)).errorMessage).toBe(
        'Unknown application error',
      );
    });

    it('swallows RPC failure and fetch rejection without throwing', async () => {
      mockState.rpcFn.mockRejectedValueOnce(new Error('Supabase unreachable'));
      const fetchSpy = vi
        .spyOn(globalThis, 'fetch')
        .mockRejectedValueOnce(new Error('Offline'));

      expect(() =>
        reportAppError({
          action: 'swallow_test',
          error: 'Network dropped',
        }),
      ).not.toThrow();

      await vi.runAllTimersAsync();
      expect(mockState.rpcFn).toHaveBeenCalledTimes(1);
      expect(fetchSpy).toHaveBeenCalledTimes(1);
    });

    it('skips RPC when supabase is null and skips fetch when unavailable', () => {
      mockState.supabase = null;
      vi.stubGlobal('fetch', undefined);

      expect(() =>
        reportAppError({
          action: 'no_sinks_test',
          error: new Error('No sinks'),
        }),
      ).not.toThrow();
      expect(mockState.rpcFn).not.toHaveBeenCalled();
    });

    it('swallows unexpected synchronous throws inside reportAppError', () => {
      const badContext: Record<string, unknown> = {};
      Object.defineProperty(badContext, 'boom', {
        enumerable: true,
        get() {
          throw new Error('getter explosion');
        },
      });

      expect(() =>
        reportAppError({
          action: 'outer_catch_test',
          error: 'boom',
          context: badContext,
        }),
      ).not.toThrow();
    });
  });

  describe('installGlobalErrorHandlers', () => {
    it('installs once and forwards window error and unhandledrejection events', () => {
      const fetchSpy = vi
        .spyOn(globalThis, 'fetch')
        .mockResolvedValue(new Response('{"ok":true}', { status: 200 }));

      installGlobalErrorHandlers();
      // Calling again should be a no-op (no duplicate listener registration)
      installGlobalErrorHandlers();

      const errEvent = new ErrorEvent('error', {
        message: 'Script blew up',
        error: new Error('Uncaught boom'),
        filename: 'app.js',
        lineno: 10,
        colno: 5,
      });
      window.dispatchEvent(errEvent);

      expect(fetchSpy).toHaveBeenCalledTimes(1);
      const errBody = JSON.parse(String(fetchSpy.mock.calls[0]?.[1]?.body)) as Record<string, unknown>;
      expect(errBody.action).toBe('unhandled_window_error');
      expect(errBody.severity).toBe('critical');
      expect(errBody.errorMessage).toBe('Uncaught boom');
      expect((errBody.context as Record<string, unknown>).filename).toBe('app.js');

      const fallbackErrEvent = new ErrorEvent('error', {
        message: 'Fallback message only',
      });
      window.dispatchEvent(fallbackErrEvent);
      expect(fetchSpy).toHaveBeenCalledTimes(2);
      expect(JSON.parse(String(fetchSpy.mock.calls[1]?.[1]?.body)).errorMessage).toBe(
        'Fallback message only',
      );

      const rejEvent = new Event('unhandledrejection') as PromiseRejectionEvent;
      Object.defineProperty(rejEvent, 'reason', { value: new Error('Async boom') });
      window.dispatchEvent(rejEvent);

      expect(fetchSpy).toHaveBeenCalledTimes(3);
      const rejBody = JSON.parse(String(fetchSpy.mock.calls[2]?.[1]?.body)) as Record<string, unknown>;
      expect(rejBody.action).toBe('unhandled_promise_rejection');
      expect(rejBody.severity).toBe('error');
      expect(rejBody.errorMessage).toBe('Async boom');

      const emptyRejEvent = new Event('unhandledrejection') as PromiseRejectionEvent;
      window.dispatchEvent(emptyRejEvent);
      expect(fetchSpy).toHaveBeenCalledTimes(4);
      expect(JSON.parse(String(fetchSpy.mock.calls[3]?.[1]?.body)).errorMessage).toBe(
        'Unhandled promise rejection',
      );
    });
  });
});
