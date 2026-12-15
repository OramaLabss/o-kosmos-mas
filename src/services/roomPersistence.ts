import { supabase } from '../lib/supabase';
import {
  ALLOWED_HATS,
  ALLOWED_PROPS,
  type HatType,
  type PropItem,
  type PropType,
  type RoomState,
  type ThemeId,
} from '../types/room';

const LOCAL_STORAGE_PREFIX = 'mythiko_child_room_v1_';
const LEGACY_LOCAL_KEY = 'family_world_room_state_v2';
const ALLOWED_THEMES: readonly ThemeId[] = ['cozy', 'space', 'dino', 'disco'];
const HEX_RE = /^#[0-9a-fA-F]{6}$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isFiniteTriple(val: unknown): val is [number, number, number] {
  return (
    Array.isArray(val) &&
    val.length === 3 &&
    val.every((n) => typeof n === 'number' && Number.isFinite(n))
  );
}

/**
 * Validates and sanitizes persisted JSON from Supabase or localStorage
 * so saved data strictly conforms to `RoomState` in `src/types/room.ts`.
 */
export function sanitizePersistedRoomState(
  candidate: unknown,
  fallback: RoomState,
): RoomState | null {
  if (!candidate || typeof candidate !== 'object') return null;
  const raw = candidate as Partial<RoomState>;

  const theme: ThemeId = ALLOWED_THEMES.includes(raw.theme as ThemeId)
    ? (raw.theme as ThemeId)
    : fallback.theme;

  const wallColor =
    typeof raw.wallColor === 'string' && HEX_RE.test(raw.wallColor)
      ? raw.wallColor
      : fallback.wallColor;
  const floorColor =
    typeof raw.floorColor === 'string' && HEX_RE.test(raw.floorColor)
      ? raw.floorColor
      : fallback.floorColor;
  const rugColor =
    typeof raw.rugColor === 'string' && HEX_RE.test(raw.rugColor)
      ? raw.rugColor
      : fallback.rugColor;

  const hat: HatType | null =
    raw.character?.hat === null
      ? null
      : ALLOWED_HATS.includes(raw.character?.hat as HatType)
        ? (raw.character?.hat as HatType)
        : fallback.character.hat;

  const charPos: [number, number, number] = isFiniteTriple(raw.character?.position)
    ? [raw.character.position[0], 0, raw.character.position[2]]
    : [...fallback.character.position];

  const outfitColor =
    typeof raw.character?.outfitColor === 'string' && HEX_RE.test(raw.character.outfitColor)
      ? raw.character.outfitColor
      : fallback.character.outfitColor;

  const props: PropItem[] = Array.isArray(raw.props)
    ? raw.props
        .filter(
          (p): p is PropItem =>
            Boolean(p) &&
            ALLOWED_PROPS.includes(p.type as PropType) &&
            isFiniteTriple(p.position) &&
            typeof p.rotation === 'number' &&
            Number.isFinite(p.rotation),
        )
        .map((p, idx) => ({
          id: typeof p.id === 'string' && p.id.length > 0 ? p.id : `${p.type}-${idx}`,
          type: p.type,
          position: [p.position[0], p.position[1], p.position[2]],
          rotation: p.rotation,
          color: typeof p.color === 'string' && HEX_RE.test(p.color) ? p.color : undefined,
        }))
    : fallback.props;

  return {
    theme,
    wallColor,
    floorColor,
    rugColor,
    interactables: {
      blindsOpen:
        typeof raw.interactables?.blindsOpen === 'boolean'
          ? raw.interactables.blindsOpen
          : fallback.interactables.blindsOpen,
      ovenOn:
        typeof raw.interactables?.ovenOn === 'boolean'
          ? raw.interactables.ovenOn
          : fallback.interactables.ovenOn,
      sinkRunning:
        typeof raw.interactables?.sinkRunning === 'boolean'
          ? raw.interactables.sinkRunning
          : fallback.interactables.sinkRunning,
      fridgeDispensing:
        typeof raw.interactables?.fridgeDispensing === 'boolean'
          ? raw.interactables.fridgeDispensing
          : fallback.interactables.fridgeDispensing,
      tvOn:
        typeof raw.interactables?.tvOn === 'boolean'
          ? raw.interactables.tvOn
          : fallback.interactables.tvOn,
      treeLightsOn:
        typeof raw.interactables?.treeLightsOn === 'boolean'
          ? raw.interactables.treeLightsOn
          : fallback.interactables.treeLightsOn,
      discoActive:
        typeof raw.interactables?.discoActive === 'boolean'
          ? raw.interactables.discoActive
          : fallback.interactables.discoActive,
    },
    character: {
      position: charPos,
      hat,
      outfitColor,
    },
    props,
  };
}

export function loadLocalRoomState(fallback: RoomState, childId?: string): RoomState | null {
  if (typeof window === 'undefined') return null;
  try {
    const key = childId ? `${LOCAL_STORAGE_PREFIX}${childId}` : LEGACY_LOCAL_KEY;
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    return sanitizePersistedRoomState(JSON.parse(raw), fallback);
  } catch {
    return null;
  }
}

export function saveLocalRoomState(state: RoomState, childId?: string): void {
  if (typeof window === 'undefined') return;
  try {
    const key = childId ? `${LOCAL_STORAGE_PREFIX}${childId}` : LEGACY_LOCAL_KEY;
    window.localStorage.setItem(key, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Loads a child's 3D Open-World village room from EU Supabase `public.child_rooms`.
 */
export async function loadCloudRoomState(
  childId: string,
  fallback: RoomState,
): Promise<RoomState | null> {
  if (!supabase || !UUID_RE.test(childId)) return null;
  try {
    const { data, error } = await supabase
      .from('child_rooms')
      .select('room_state')
      .eq('child_id', childId)
      .maybeSingle();

    if (error || !data?.room_state) {
      return null;
    }
    return sanitizePersistedRoomState(data.room_state, fallback);
  } catch {
    return null;
  }
}

/**
 * Saves a child's 3D Open-World village room to EU Supabase `public.child_rooms`.
 */
export async function saveCloudRoomState(childId: string, state: RoomState): Promise<boolean> {
  if (!supabase || !UUID_RE.test(childId)) return false;
  try {
    const { error } = await supabase.from('child_rooms').upsert(
      {
        child_id: childId,
        room_state: state,
      },
      { onConflict: 'child_id' },
    );
    return !error;
  } catch {
    return false;
  }
}
