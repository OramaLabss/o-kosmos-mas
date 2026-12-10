import {
  handleCustomizeRoomRequest,
  onRequestOptions,
} from '../../functions/api/customize-room.ts';

interface GlobalRuntimeEnv {
  Netlify?: {
    env?: {
      get?: (key: string) => string | undefined;
    };
  };
  process?: {
    env?: Record<string, string | undefined>;
  };
}

/**
 * Netlify Functions v2 endpoint serving `POST /api/customize-room`.
 * Calls `gemini-3.5-flash-lite` server-side using `GEMINI_API_KEY` configured in Netlify Site Settings.
 */
export default async (request: Request): Promise<Response> => {
  if (request.method === 'OPTIONS') {
    return onRequestOptions();
  }

  if (request.method !== 'POST') {
    return new Response(
      JSON.stringify({ ok: false, fallback: true, code: 'METHOD_NOT_ALLOWED' }),
      {
        status: 405,
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
      }
    );
  }

  const runtime = globalThis as unknown as GlobalRuntimeEnv;
  const apiKey =
    runtime.Netlify?.env?.get?.('GEMINI_API_KEY') ??
    runtime.process?.env?.GEMINI_API_KEY;

  return handleCustomizeRoomRequest(request, apiKey);
};

export const config = {
  path: '/api/customize-room',
};
