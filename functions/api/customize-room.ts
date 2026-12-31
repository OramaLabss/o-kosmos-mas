import {
  ALLOWED_HATS,
  ALLOWED_PROPS,
  type HatType,
  type PropItem,
  type PropType,
  type RoomState,
  type ThemeId,
} from '../../src/types/room.ts';

export interface Env {
  GEMINI_API_KEY?: string;
  GEMINI_API_BASE_URL?: string;
  ALLOW_LOCAL_TEST_URLS?: string;
}

export interface CustomizeRoomOptions {
  geminiApiBaseUrl?: string;
  allowLocalTestUrls?: boolean;
  fetchImpl?: typeof fetch;
}

export interface PagesFunctionContext {
  request: Request;
  env: Env;
}

const GEMINI_MODEL = 'gemini-3.5-flash-lite';
const GEMINI_API_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

const PRIVATE_HOST_PATTERNS: readonly RegExp[] = [
  /^localhost$/i,
  /^127\./,
  /^10\./,
  /^169\.254\./,
  /^192\.168\./,
  /^172\.(1[6-9]|2\d|3[0-1])\./,
  /^\[?::1\]?$/,
  /^0\.0\.0\.0$/,
];

export function resolveGeminiApiUrl(options?: CustomizeRoomOptions): string | null {
  const rawBase = options?.geminiApiBaseUrl?.trim();
  if (!rawBase) return GEMINI_API_URL;
  try {
    const parsed = new URL(rawBase);
    if (parsed.username || parsed.password || !parsed.hostname) return null;
    const isLocalTestLoopback =
      options?.allowLocalTestUrls === true &&
      parsed.protocol === 'http:' &&
      parsed.hostname === '127.0.0.1';
    const isSafeHttps =
      parsed.protocol === 'https:' &&
      !PRIVATE_HOST_PATTERNS.some((re) => re.test(parsed.hostname));
    if (!isLocalTestLoopback && !isSafeHttps) return null;
    const cleanBase = rawBase.replace(/\/+$/, '');
    return `${cleanBase}/v1beta/models/${GEMINI_MODEL}:generateContent`;
  } catch {
    return null;
  }
}

const ALLOWED_THEMES: readonly ThemeId[] = ['cozy', 'space', 'dino', 'disco'];

/**
 * Curated collision-free 3D placements so AI-selected props never clip into walls,
 * the kitchen counter, the window, or the [2.5, 0.02, 2.5] Play Corner rug.
 */
const SAFE_PROP_SLOTS: Record<PropType, Array<{ position: [number, number, number]; rotation: number; defaultColor: string }>> = {
  sofa: [
    { position: [4.8, 0, 0.95], rotation: Math.PI, defaultColor: '#64748b' },
  ],
  dinosaur: [
    { position: [2.1, 0, -1.8], rotation: 0.45, defaultColor: '#10b981' },
    { position: [-1.2, 0, 5.4], rotation: 0.65, defaultColor: '#34d399' },
  ],
  beanbag: [
    { position: [6.4, 0, -2.3], rotation: -0.6, defaultColor: '#a855f7' },
    { position: [-1.8, 0, 3.2], rotation: 0.55, defaultColor: '#38bdf8' },
  ],
  disco_ball: [
    { position: [3.6, 3.45, -0.6], rotation: 0, defaultColor: '#f8fafc' },
  ],
  plant: [
    { position: [7.8, 0, -6.8], rotation: 0.4, defaultColor: '#22c55e' },
    { position: [-0.8, 0, 6.6], rotation: 1.1, defaultColor: '#16a34a' },
  ],
  toy_chest: [
    { position: [6.8, 0, -4.4], rotation: -Math.PI / 2, defaultColor: '#ef4444' },
  ],
};

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

/**
 * Validates hex colors and lifts overly dark/gloomy shades so a 5-year-old's room
 * always stays bright, warm, and non-frightening.
 */
export function sanitizeKidHexColor(candidate: unknown, fallback: string): string {
  if (typeof candidate !== 'string' || !HEX_COLOR_RE.test(candidate.trim())) {
    return fallback;
  }
  const hex = candidate.trim().toLowerCase();
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const luminance = 0.299 * r + 0.587 * g + 0.114 * b;

  // Lift pitch-black or gloomy shades (< 42/255) into a friendly starlight indigo
  if (luminance < 42) {
    const lift = (channel: number, floor: number) =>
      Math.min(255, Math.round(channel * 0.4 + floor)).toString(16).padStart(2, '0');
    return `#${lift(r, 99)}${lift(g, 102)}${lift(b, 241)}`;
  }

  return hex;
}

interface RawGeminiRoomPatch {
  theme?: string;
  wallColor?: string;
  floorColor?: string;
  rugColor?: string;
  hat?: string;
  outfitColor?: string;
  interactables?: {
    blindsOpen?: boolean;
    ovenOn?: boolean;
    sinkRunning?: boolean;
    fridgeDispensing?: boolean;
    tvOn?: boolean;
    treeLightsOn?: boolean;
    discoActive?: boolean;
  };
  props?: Array<{
    type?: string;
    color?: string;
  }>;
  spokenSummary?: string;
}

/**
 * Strictly enforces allowlisted enums, safe coordinates, and JSON-serializable RoomState.
 */
export function buildSanitizedRoomState(
  raw: RawGeminiRoomPatch,
  baseState: RoomState
): { nextState: RoomState; summary: string } {
  const theme: ThemeId = ALLOWED_THEMES.includes(raw.theme as ThemeId)
    ? (raw.theme as ThemeId)
    : baseState.theme;

  let hat: HatType | null = baseState.character.hat;
  if (raw.hat === 'none') {
    hat = null;
  } else if (ALLOWED_HATS.includes(raw.hat as HatType)) {
    hat = raw.hat as HatType;
  }

  const sanitizedProps: PropItem[] = [];
  if (Array.isArray(raw.props)) {
    const slotUsageCount: Partial<Record<PropType, number>> = {};

    for (const item of raw.props) {
      if (!item || !ALLOWED_PROPS.includes(item.type as PropType)) {
        continue;
      }
      const propType = item.type as PropType;
      const availableSlots = SAFE_PROP_SLOTS[propType];
      const usedCount = slotUsageCount[propType] ?? 0;
      if (usedCount >= availableSlots.length) {
        continue;
      }
      const slot = availableSlots[usedCount];
      slotUsageCount[propType] = usedCount + 1;

      sanitizedProps.push({
        id: `${propType}-${usedCount + 1}`,
        type: propType,
        position: [...slot.position] as [number, number, number],
        rotation: slot.rotation,
        color: sanitizeKidHexColor(item.color, slot.defaultColor),
      });
    }
  } else {
    sanitizedProps.push(...baseState.props);
  }

  const nextState: RoomState = {
    theme,
    wallColor: sanitizeKidHexColor(raw.wallColor, baseState.wallColor),
    floorColor: sanitizeKidHexColor(raw.floorColor, baseState.floorColor),
    rugColor: sanitizeKidHexColor(raw.rugColor, baseState.rugColor),
    interactables: {
      blindsOpen:
        typeof raw.interactables?.blindsOpen === 'boolean'
          ? raw.interactables.blindsOpen
          : baseState.interactables.blindsOpen,
      ovenOn:
        typeof raw.interactables?.ovenOn === 'boolean'
          ? raw.interactables.ovenOn
          : baseState.interactables.ovenOn,
      sinkRunning:
        typeof raw.interactables?.sinkRunning === 'boolean'
          ? raw.interactables.sinkRunning
          : baseState.interactables.sinkRunning,
      fridgeDispensing:
        typeof raw.interactables?.fridgeDispensing === 'boolean'
          ? raw.interactables.fridgeDispensing
          : baseState.interactables.fridgeDispensing,
      tvOn:
        typeof raw.interactables?.tvOn === 'boolean'
          ? raw.interactables.tvOn
          : baseState.interactables.tvOn,
      treeLightsOn:
        typeof raw.interactables?.treeLightsOn === 'boolean'
          ? raw.interactables.treeLightsOn
          : baseState.interactables.treeLightsOn,
      discoActive:
        typeof raw.interactables?.discoActive === 'boolean'
          ? raw.interactables.discoActive
          : baseState.interactables.discoActive,
    },
    character: {
      position: [...baseState.character.position] as [number, number, number],
      hat,
      outfitColor: sanitizeKidHexColor(raw.outfitColor, baseState.character.outfitColor),
    },
    props: sanitizedProps,
  };

  const summary =
    typeof raw.spokenSummary === 'string' && raw.spokenSummary.trim().length > 0
      ? raw.spokenSummary.trim().slice(0, 48)
      : '✨ Magic Room!';

  return { nextState, summary };
}

const SYSTEM_INSTRUCTION = `You are a cheerful, gentle imagination helper for a 5-year-old child customizing their 3D dollhouse playroom.
Convert what the child says into a complete updated room JSON matching the response schema.

STRICT CHILD-SAFETY & KINDNESS RULES:
1. Only use hats from ["none", "space_helmet", "wizard_hat", "pirate_hat", "dino_hood"].
2. Only use props from ["sofa", "dinosaur", "beanbag", "disco_ball", "plant", "toy_chest"].
3. Transform ANY scary, spooky, monster, ghost, zombie, weapon, battle, fire, creepy, or dark request into a cute, cozy, friendly, playful alternative! Examples:
   - Scary monster / dragon / dinosaur attack -> friendly green "dinosaur" toy, "dino_hood", sunny yellow/mint colors,spokenSummary "🦕 Friendly Dino Buddy!"
   - Ghost / haunted / spooky dark cave -> magical sparkly "wizard_hat", "disco_ball", cozy lavender/starlight indigo walls, spokenSummary "🧙 Sparkly Magic Room!"
   - Fire / explosion -> warm cozy baking "ovenOn": true, sunny orange "sofa", spokenSummary "🍪 Warm Cozy Kitchen!"
   - Pirate fight / sharks -> playful "pirate_hat", "toy_chest" treasure, bright ocean sky blue walls, spokenSummary "🏴‍☠️ Treasure Adventure!"
4. Keep existing colors, props, hat, and interactables from currentState unless the child's request asks to change them or asks for a full room theme makeover.
5. All colors MUST be bright, cheerful 6-digit hex strings (#RRGGBB). Never use pitch black or scary dark shades.
6. spokenSummary MUST be 2 to 4 simple words with 1-2 joyful emojis suitable for a 5-year-old.`;

const RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    theme: {
      type: 'STRING',
      enum: ['cozy', 'space', 'dino', 'disco'],
    },
    wallColor: { type: 'STRING' },
    floorColor: { type: 'STRING' },
    rugColor: { type: 'STRING' },
    hat: {
      type: 'STRING',
      enum: ['none', 'space_helmet', 'wizard_hat', 'pirate_hat', 'dino_hood'],
    },
    outfitColor: { type: 'STRING' },
    interactables: {
      type: 'OBJECT',
      properties: {
        blindsOpen: { type: 'BOOLEAN' },
        ovenOn: { type: 'BOOLEAN' },
        sinkRunning: { type: 'BOOLEAN' },
        fridgeDispensing: { type: 'BOOLEAN' },
        tvOn: { type: 'BOOLEAN' },
        treeLightsOn: { type: 'BOOLEAN' },
        discoActive: { type: 'BOOLEAN' },
      },
      required: [
        'blindsOpen',
        'ovenOn',
        'sinkRunning',
        'fridgeDispensing',
        'tvOn',
        'treeLightsOn',
        'discoActive',
      ],
    },
    props: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          type: {
            type: 'STRING',
            enum: ['sofa', 'dinosaur', 'beanbag', 'disco_ball', 'plant', 'toy_chest'],
          },
          color: { type: 'STRING' },
        },
        required: ['type', 'color'],
      },
    },
    spokenSummary: { type: 'STRING' },
  },
  required: [
    'theme',
    'wallColor',
    'floorColor',
    'rugColor',
    'hat',
    'outfitColor',
    'interactables',
    'props',
    'spokenSummary',
  ],
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

export const onRequestOptions = async (): Promise<Response> => {
  return new Response(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  });
};

export async function handleCustomizeRoomRequest(
  request: Request,
  rawApiKey?: string,
  options?: CustomizeRoomOptions
): Promise<Response> {
  const apiKey = rawApiKey?.trim();
  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    return jsonResponse({
      ok: false,
      fallback: true,
      code: 'MISSING_API_KEY',
      message: 'GEMINI_API_KEY is not configured in serverless environment.',
    });
  }

  const geminiEndpoint = resolveGeminiApiUrl(options);
  if (!geminiEndpoint) {
    return jsonResponse(
      {
        ok: false,
        fallback: true,
        code: 'INVALID_GEMINI_BASE_URL',
      },
      500
    );
  }

  let payload: { transcript?: unknown; currentState?: RoomState };
  try {
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return jsonResponse({ ok: false, fallback: true, code: 'INVALID_JSON' }, 400);
    }
    payload = parsed as { transcript?: unknown; currentState?: RoomState };
  } catch {
    return jsonResponse({ ok: false, fallback: true, code: 'INVALID_JSON' }, 400);
  }

  const transcript =
    typeof payload.transcript === 'string' ? payload.transcript.trim().slice(0, 280) : '';
  const currentState = payload.currentState;

  if (
    !transcript ||
    !currentState ||
    typeof currentState !== 'object' ||
    Array.isArray(currentState)
  ) {
    return jsonResponse({ ok: false, fallback: true, code: 'MISSING_INPUT' }, 400);
  }

  const compactContext = {
    theme: currentState.theme,
    wallColor: currentState.wallColor,
    floorColor: currentState.floorColor,
    rugColor: currentState.rugColor,
    hat: currentState.character?.hat ?? 'none',
    outfitColor: currentState.character?.outfitColor ?? '#38bdf8',
    interactables: currentState.interactables,
    props: (currentState.props ?? []).map((p) => ({ type: p.type, color: p.color ?? '#ffffff' })),
  };

  const fetchFn = options?.fetchImpl ?? fetch;

  try {
    const geminiRes = await fetchFn(geminiEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: SYSTEM_INSTRUCTION }],
        },
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: `Current room JSON:\n${JSON.stringify(compactContext)}\n\nChild said: "${transcript}"`,
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.35,
          maxOutputTokens: 600,
          responseMimeType: 'application/json',
          responseSchema: RESPONSE_SCHEMA,
        },
      }),
    });

    if (!geminiRes.ok) {
      return jsonResponse({
        ok: false,
        fallback: true,
        code: 'UPSTREAM_GEMINI_ERROR',
        upstreamStatus: geminiRes.status,
      });
    }

    const geminiData = (await geminiRes.json()) as {
      candidates?: Array<{
        content?: {
          parts?: Array<{ text?: string }>;
        };
      }>;
    };

    const rawJsonText = geminiData.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawJsonText) {
      return jsonResponse({
        ok: false,
        fallback: true,
        code: 'EMPTY_MODEL_RESPONSE',
      });
    }

    const parsedPatch = JSON.parse(rawJsonText) as RawGeminiRoomPatch;
    const { nextState, summary } = buildSanitizedRoomState(parsedPatch, currentState);

    return jsonResponse({
      ok: true,
      source: GEMINI_MODEL,
      summary,
      nextState,
    });
  } catch {
    return jsonResponse({
      ok: false,
      fallback: true,
      code: 'WORKER_EXCEPTION',
    });
  }
}

export const onRequestPost = async (context: PagesFunctionContext): Promise<Response> =>
  handleCustomizeRoomRequest(context.request, context.env.GEMINI_API_KEY, {
    geminiApiBaseUrl: context.env.GEMINI_API_BASE_URL,
    allowLocalTestUrls: context.env.ALLOW_LOCAL_TEST_URLS === 'true',
  });
