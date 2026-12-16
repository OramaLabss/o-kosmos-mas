import { supabase } from '../lib/supabase';
import { isUuid } from './platformSupabase';
import { useCookieConsentStore } from '../store/useCookieConsentStore';
import { usePlatformStore } from '../store/usePlatformStore';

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

export function isAdultAnalyticsPermitted(route: string): boolean {
  if (useCookieConsentStore.getState().choice !== 'all') return false;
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

  const { authUser, accountRole } = usePlatformStore.getState();
  const isAuthAdult = Boolean(authUser && isUuid(authUser.userId) && (accountRole === 'parent' || accountRole === 'teacher'));

  void supabase
    .from('app_analytics_events')
    .insert({
      user_id: isAuthAdult ? authUser!.userId : null,
      account_role: isAuthAdult ? accountRole : 'guest',
      event_name: eventName,
      route,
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
  if (!supabase) return;
  const { authUser } = usePlatformStore.getState();
  if (!authUser || !isUuid(params.childId)) return;

  void supabase
    .from('child_learning_events')
    .insert({
      child_id: params.childId,
      classroom_id: isUuid(params.classroomId) ? params.classroomId : null,
      event_type: params.eventType,
      target_id: params.targetId,
      metadata: params.metadata ?? {},
    })
    .then(() => {
      // Non-blocking educational telemetry
    });
}
