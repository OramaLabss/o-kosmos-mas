import { APP_VERSION, supabase } from '../lib/supabase';
import {
  ALLOWED_HATS,
  ALLOWED_PROPS,
  type HatType,
  type PropType,
  type RoomState,
} from '../types/room';

export type CustomizeRoomResult =
  | {
      ok: true;
      nextState: RoomState;
      summary: string;
      source: string;
    }
  | {
      ok: false;
      fallback: true;
      code?: string;
    };

function isValidRoomState(candidate: unknown): candidate is RoomState {
  if (!candidate || typeof candidate !== 'object') return false;
  const state = candidate as RoomState;

  if (typeof state.wallColor !== 'string' || typeof state.floorColor !== 'string') {
    return false;
  }
  if (
    state.character?.hat !== null &&
    !ALLOWED_HATS.includes(state.character?.hat as HatType)
  ) {
    return false;
  }
  if (!Array.isArray(state.props)) return false;

  for (const prop of state.props) {
    if (!ALLOWED_PROPS.includes(prop.type as PropType)) {
      return false;
    }
  }

  return true;
}

/**
 * Calls the Cloudflare Pages serverless endpoint (`POST /api/customize-room`),
 * which runs `gemini-3.5-flash-lite` server-side without ever exposing API keys to the client.
 */
export async function customizeRoomViaWorker(
  transcript: string,
  currentState: RoomState
): Promise<CustomizeRoomResult> {
  try {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 8500);

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'X-App-Version': APP_VERSION,
    };
    if (supabase) {
      const { data: sessionData } = await supabase.auth.getSession();
      const accessToken = sessionData.session?.access_token;
      if (accessToken) {
        headers.Authorization = `Bearer ${accessToken}`;
      }
    }

    const response = await fetch('/api/customize-room', {
      method: 'POST',
      headers,
      body: JSON.stringify({ transcript, currentState }),
      signal: controller.signal,
    });

    window.clearTimeout(timeoutId);

    if (!response.ok) {
      return { ok: false, fallback: true, code: `HTTP_${response.status}` };
    }

    const data = (await response.json()) as {
      ok?: boolean;
      nextState?: unknown;
      summary?: string;
      source?: string;
      code?: string;
    };

    if (!data.ok || !isValidRoomState(data.nextState)) {
      return { ok: false, fallback: true, code: data.code ?? 'FALLBACK' };
    }

    return {
      ok: true,
      nextState: data.nextState,
      summary: typeof data.summary === 'string' ? data.summary : '✨ Magic Room!',
      source: data.source ?? 'gemini-3.5-flash-lite',
    };
  } catch {
    return { ok: false, fallback: true, code: 'NETWORK_ERROR' };
  }
}
