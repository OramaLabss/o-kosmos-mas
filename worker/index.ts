import {
  handleCustomizeRoomRequest,
  onRequestOptions,
} from '../functions/api/customize-room';

export interface WorkerEnv {
  ASSETS: {
    fetch(request: Request): Promise<Response>;
  };
  GEMINI_API_KEY?: string;
}

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/api/customize-room') {
      if (request.method === 'OPTIONS') {
        return onRequestOptions();
      }
      if (request.method !== 'POST') {
        return new Response(
          JSON.stringify({ ok: false, fallback: true, code: 'METHOD_NOT_ALLOWED' }),
          {
            status: 405,
            headers: { 'Content-Type': 'application/json; charset=utf-8' },
          },
        );
      }
      return handleCustomizeRoomRequest(request, env.GEMINI_API_KEY);
    }

    return env.ASSETS.fetch(request);
  },
};
