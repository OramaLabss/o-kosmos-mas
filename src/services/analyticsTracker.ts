import { APP_VERSION, supabase } from '../lib/supabase';
import { isUuid } from './platformSupabase';

export type AnalyticsConsentChoice = 'unset' | 'essential' | 'all';

export interface AnalyticsContextProvider {
  getConsentChoice: () => AnalyticsConsentChoice;
  getAuthContext: () => { userId: string | null; accountRole: string | null };
}

const DEFAULT_ANALYTICS_CONTEXT: AnalyticsContextProvider = {
  getConsentChoice: () => 'unset',
  getAuthContext: () => ({ userId: null, accountRole: null }),
};

let analyticsContext: AnalyticsContextProvider = DEFAULT_ANALYTICS_CONTEXT;

export function configureAnalyticsContext(provider: AnalyticsContextProvider): void {
  analyticsContext = provider;
}

export function resetAnalyticsContextForTests(): void {
  analyticsContext = DEFAULT_ANALYTICS_CONTEXT;
}

/**
 * Mythiko Chorio Privacy-First Event Tracker
 * - Strictly separates:
 *   1) Adult/Guest Product Analytics (`app_analytics_events`) — OFF by default; requires explicit
 *      opt-in ('all') on the Cookie Banner and NEVER fires on child gameplay routes (`/kid/*`).
 *   2) Educational Learning Telemetry (`child_learning_events`) — Strictly educational actions
 *      for authenticated children (linked to `child_profiles.id`), visible only to the parent
 *      and the child's currently linked classroom teacher, cascading on erasure.
 */

export type ChildLearningEventType =
  | 'word_tapped'
  | 'story_hotspot'
  | 'story_chapter'
  | 'island_step'
  | 'mini_game_round'
  | 'village_interaction';

export interface ChildLearningEventRecord {
  id: string;
  childId: string;
  classroomId: string | null;
  eventType: ChildLearningEventType;
  targetId: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
}

interface LocalChildLearningEvent {
  childId: string;
  eventType: ChildLearningEventType;
  targetId: string;
  createdAt: string;
}

const LOCAL_EVENTS_STORAGE_KEY = 'mythiko_local_child_learning_events';
const MAX_LOCAL_EVENTS_PER_CHILD = 200;
const DEDUPE_WINDOW_MS = 15_000;

let localEventsMemory: Record<string, LocalChildLearningEvent[]> | null = null;

function readLocalEventsMap(): Record<string, LocalChildLearningEvent[]> {
  if (localEventsMemory !== null) {
    return localEventsMemory;
  }
  const empty: Record<string, LocalChildLearningEvent[]> = {};
  if (typeof window === 'undefined' || !window.localStorage) {
    localEventsMemory = empty;
    return localEventsMemory;
  }
  try {
    const raw = window.localStorage.getItem(LOCAL_EVENTS_STORAGE_KEY);
    if (!raw) {
      localEventsMemory = empty;
      return localEventsMemory;
    }
    const parsed = JSON.parse(raw) as unknown;
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      const clean: Record<string, LocalChildLearningEvent[]> = {};
      for (const [childId, list] of Object.entries(parsed as Record<string, unknown>)) {
        if (!Array.isArray(list)) continue;
        clean[childId] = list
          .filter(
            (item): item is LocalChildLearningEvent =>
              Boolean(
                item &&
                  typeof item === 'object' &&
                  typeof (item as LocalChildLearningEvent).childId === 'string' &&
                  typeof (item as LocalChildLearningEvent).eventType === 'string' &&
                  typeof (item as LocalChildLearningEvent).targetId === 'string' &&
                  typeof (item as LocalChildLearningEvent).createdAt === 'string',
              ),
          )
          .slice(0, MAX_LOCAL_EVENTS_PER_CHILD);
      }
      localEventsMemory = clean;
      return localEventsMemory;
    }
  } catch {
    // Ignore corrupt or blocked localStorage
  }
  localEventsMemory = empty;
  return localEventsMemory;
}

function persistLocalEventsMap(map: Record<string, LocalChildLearningEvent[]>): void {
  localEventsMemory = map;
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(LOCAL_EVENTS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota or privacy-mode errors
  }
}

/**
 * Purges locally cached child learning telemetry on sign-out so shared family
 * or school tablets never retain a previous student's activity.
 */
export function clearLocalChildLearningEvents(): void {
  localEventsMemory = {};
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.removeItem(LOCAL_EVENTS_STORAGE_KEY);
  } catch {
    // Ignore storage quota or privacy-mode errors
  }
}

function recordLocalChildLearningEvent(event: LocalChildLearningEvent): void {
  const map = readLocalEventsMap();
  const existing = map[event.childId] ?? [];
  const nextList = [event, ...existing].slice(0, MAX_LOCAL_EVENTS_PER_CHILD);
  persistLocalEventsMap({
    ...map,
    [event.childId]: nextList,
  });
}

function getLocalEventsForChildren(childIds: string[]): ChildLearningEventRecord[] {
  const map = readLocalEventsMap();
  const records: ChildLearningEventRecord[] = [];
  for (const childId of childIds) {
    const list = map[childId];
    if (!list || list.length === 0) continue;
    for (let i = 0; i < list.length; i += 1) {
      const item = list[i];
      records.push({
        id: `local:${item.childId}:${item.eventType}:${item.targetId}:${item.createdAt}:${i}`,
        childId: item.childId,
        classroomId: null,
        eventType: item.eventType,
        targetId: item.targetId,
        createdAt: item.createdAt,
      });
    }
  }
  return records;
}

export function isAdultAnalyticsPermitted(
  route: string,
  consentChoice: AnalyticsConsentChoice = analyticsContext.getConsentChoice(),
): boolean {
  if (consentChoice !== 'all') return false;
  if (route.startsWith('/kid')) return false;
  return true;
}

/**
 * Records a first-party, non-PII adult/guest product analytics event ONLY when:
 * - The adult explicitly opted in (`choice === 'all'`), AND
 * - The route is NOT a child gameplay route (`/kid/*`).
 */
export function trackAdultProductEvent(
  eventName: string,
  route: string,
  metadata: Record<string, unknown> = {},
): void {
  if (!isAdultAnalyticsPermitted(route) || !supabase) return;

  const { userId, accountRole } = analyticsContext.getAuthContext();
  const isAuthAdult = Boolean(
    userId && isUuid(userId) && (accountRole === 'parent' || accountRole === 'teacher'),
  );

  void supabase
    .from('app_analytics_events')
    .insert({
      user_id: isAuthAdult ? userId : null,
      account_role: isAuthAdult ? accountRole : 'guest',
      event_name: eventName,
      route,
      app_version: APP_VERSION,
      metadata,
    })
    .then(() => {
      // Non-blocking first-party telemetry
    });
}

/**
 * Records an educational learning action for an authenticated child profile
 * (both school-linked students and family-mode children under parental consent).
 * Silently no-ops for signed-out guests or non-UUID test profiles.
 */
export function trackChildLearningEvent(params: {
  childId?: string | null;
  classroomId?: string | null;
  eventType: ChildLearningEventType;
  targetId: string;
  metadata?: Record<string, unknown>;
}): void {
  const childId = typeof params.childId === 'string' ? params.childId.trim() : '';
  if (childId && params.targetId) {
    recordLocalChildLearningEvent({
      childId,
      eventType: params.eventType,
      targetId: params.targetId,
      createdAt: new Date().toISOString(),
    });
  }

  if (!supabase) return;
  const { userId } = analyticsContext.getAuthContext();
  if (!userId || !isUuid(params.childId)) return;

  void supabase
    .from('child_learning_events')
    .insert({
      child_id: params.childId,
      classroom_id: isUuid(params.classroomId) ? params.classroomId : null,
      event_type: params.eventType,
      target_id: params.targetId,
      app_version: APP_VERSION,
      metadata: params.metadata ?? {},
    })
    .then(() => {
      // Non-blocking educational telemetry
    });
}

function parseTimestampMs(iso: string): number {
  const ms = Date.parse(iso);
  return Number.isNaN(ms) ? 0 : ms;
}

/**
 * Fetches educational learning events for the given child profile IDs from EU Supabase
 * (`child_learning_events`), merges and deduplicates with any locally cached ring-buffer
 * events, and returns them sorted newest-first. Degrades gracefully to local events if
 * offline or if the remote query fails.
 */
export async function fetchChildLearningEvents(
  childIds: string[],
): Promise<ChildLearningEventRecord[]> {
  const uniqueChildIds = Array.from(
    new Set(childIds.map((id) => id.trim()).filter((id) => id.length > 0)),
  );
  if (uniqueChildIds.length === 0) return [];

  const localEvents = getLocalEventsForChildren(uniqueChildIds);
  const validUuids = uniqueChildIds.filter((id) => isUuid(id));

  let remoteEvents: ChildLearningEventRecord[] = [];
  if (supabase && validUuids.length > 0) {
    try {
      const { data, error } = await supabase
        .from('child_learning_events')
        .select('id, child_id, classroom_id, event_type, target_id, metadata, created_at')
        .in('child_id', validUuids)
        .order('created_at', { ascending: false })
        .limit(400);

      if (!error && Array.isArray(data)) {
        remoteEvents = data.map((row) => ({
          id: String(row.id),
          childId: String(row.child_id),
          classroomId: row.classroom_id ? String(row.classroom_id) : null,
          eventType: row.event_type as ChildLearningEventType,
          targetId: String(row.target_id),
          metadata:
            row.metadata && typeof row.metadata === 'object' && !Array.isArray(row.metadata)
              ? (row.metadata as Record<string, unknown>)
              : undefined,
          createdAt: String(row.created_at),
        }));
      }
    } catch {
      // Offline or transient network error — degrade gracefully to local events
    }
  }

  const merged: ChildLearningEventRecord[] = [];
  const seenIds = new Set<string>();

  for (const evt of remoteEvents) {
    if (seenIds.has(evt.id)) continue;
    seenIds.add(evt.id);
    merged.push(evt);
  }

  for (const localEvt of localEvents) {
    if (seenIds.has(localEvt.id)) continue;
    const localMs = parseTimestampMs(localEvt.createdAt);
    const matchesRemote = remoteEvents.some(
      (remote) =>
        remote.childId === localEvt.childId &&
        remote.eventType === localEvt.eventType &&
        remote.targetId === localEvt.targetId &&
        Math.abs(parseTimestampMs(remote.createdAt) - localMs) <= DEDUPE_WINDOW_MS,
    );
    if (matchesRemote) continue;
    seenIds.add(localEvt.id);
    merged.push(localEvt);
  }

  merged.sort((a, b) => parseTimestampMs(b.createdAt) - parseTimestampMs(a.createdAt));
  return merged;
}
