// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

type InsertFn = (payload: Record<string, unknown>) => Promise<{ error: unknown }>;
type QueryResult = { data: unknown; error: unknown };

const mockState = vi.hoisted(() => {
  const insertFn = vi.fn<InsertFn>(async () => ({ error: null }));
  const limitFn = vi.fn<() => Promise<QueryResult>>(async () => ({ data: [], error: null }));
  const orderFn = vi.fn<() => { limit: typeof limitFn }>(() => ({ limit: limitFn }));
  const inFn = vi.fn<() => { order: typeof orderFn }>(() => ({ order: orderFn }));
  const selectFn = vi.fn<() => { in: typeof inFn }>(() => ({ in: inFn }));
  const fromFn = vi.fn<() => { insert: typeof insertFn; select: typeof selectFn }>(() => ({
    insert: insertFn,
    select: selectFn,
  }));

  const client = { from: fromFn };
  return {
    supabase: null as typeof client | null,
    client,
    fromFn,
    insertFn,
    selectFn,
    inFn,
    orderFn,
    limitFn,
  };
});

vi.mock('../../lib/supabase', () => ({
  APP_VERSION: 'test-1.2.3',
  get supabase() {
    return mockState.supabase;
  },
}));

vi.mock('../platformSupabase', () => ({
  isUuid: vi.fn<(val: unknown) => boolean>(
    (val: unknown) => typeof val === 'string' && /^[0-9a-f-]{36}$/i.test(val),
  ),
}));

import {
  clearLocalChildLearningEvents,
  configureAnalyticsContext,
  fetchChildLearningEvents,
  isAdultAnalyticsPermitted,
  resetAnalyticsContextForTests,
  trackAdultProductEvent,
  trackChildLearningEvent,
} from '../analyticsTracker';

const PARENT_UUID = '11111111-1111-4111-8111-111111111111';
const CHILD_UUID = '22222222-2222-4222-8222-222222222222';
const CHILD_UUID_2 = '33333333-3333-4333-8333-333333333333';
const CLASSROOM_UUID = '44444444-4444-4444-8444-444444444444';
const STORAGE_KEY = 'mythiko_local_child_learning_events';

const flushMicrotasks = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

describe('analyticsTracker', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
    clearLocalChildLearningEvents();
    resetAnalyticsContextForTests();
    mockState.supabase = null;
    mockState.insertFn.mockResolvedValue({ error: null });
    mockState.limitFn.mockResolvedValue({ data: [], error: null });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
    resetAnalyticsContextForTests();
    clearLocalChildLearningEvents();
    mockState.supabase = null;
  });

  describe('consent gate (isAdultAnalyticsPermitted)', () => {
    it('defaults to OFF before explicit adult opt-in (unset)', () => {
      expect(isAdultAnalyticsPermitted('/welcome')).toBe(false);
      expect(isAdultAnalyticsPermitted('/parent')).toBe(false);
      expect(isAdultAnalyticsPermitted('/teacher')).toBe(false);
    });

    it('keeps product analytics OFF when essential only is selected', () => {
      configureAnalyticsContext({
        getConsentChoice: () => 'essential',
        getAuthContext: () => ({ userId: null, accountRole: null }),
      });
      expect(isAdultAnalyticsPermitted('/welcome')).toBe(false);
      expect(isAdultAnalyticsPermitted('/parent')).toBe(false);
    });

    it('allows adult routes after opt-in and always blocks /kid/* routes', () => {
      configureAnalyticsContext({
        getConsentChoice: () => 'all',
        getAuthContext: () => ({ userId: null, accountRole: null }),
      });
      expect(isAdultAnalyticsPermitted('/welcome')).toBe(true);
      expect(isAdultAnalyticsPermitted('/parent')).toBe(true);
      expect(isAdultAnalyticsPermitted('/teacher')).toBe(true);
      expect(isAdultAnalyticsPermitted('/kid')).toBe(false);
      expect(isAdultAnalyticsPermitted('/kid/stories')).toBe(false);
      expect(isAdultAnalyticsPermitted('/kid/map')).toBe(false);
    });

    it('respects explicit consentChoice override parameter', () => {
      expect(isAdultAnalyticsPermitted('/parent', 'all')).toBe(true);
      expect(isAdultAnalyticsPermitted('/parent', 'essential')).toBe(false);
      expect(isAdultAnalyticsPermitted('/kid/games', 'all')).toBe(false);
    });
  });

  describe('trackAdultProductEvent', () => {
    it('no-ops without consent, on /kid routes, or when supabase is null', () => {
      mockState.supabase = mockState.client;
      trackAdultProductEvent('page_view', '/parent');
      expect(mockState.fromFn).not.toHaveBeenCalled();

      configureAnalyticsContext({
        getConsentChoice: () => 'all',
        getAuthContext: () => ({ userId: PARENT_UUID, accountRole: 'parent' }),
      });
      trackAdultProductEvent('page_view', '/kid/map');
      expect(mockState.fromFn).not.toHaveBeenCalled();

      mockState.supabase = null;
      trackAdultProductEvent('page_view', '/parent');
      expect(mockState.fromFn).not.toHaveBeenCalled();
    });

    it('records authenticated adult event with user_id, role, and app_version', async () => {
      mockState.supabase = mockState.client;
      configureAnalyticsContext({
        getConsentChoice: () => 'all',
        getAuthContext: () => ({ userId: PARENT_UUID, accountRole: 'teacher' }),
      });

      trackAdultProductEvent('cta_click', '/teacher', { button: 'invite' });
      await flushMicrotasks();

      expect(mockState.fromFn).toHaveBeenCalledWith('app_analytics_events');
      expect(mockState.insertFn).toHaveBeenCalledWith({
        user_id: PARENT_UUID,
        account_role: 'teacher',
        event_name: 'cta_click',
        route: '/teacher',
        app_version: 'test-1.2.3',
        metadata: { button: 'invite' },
      });
    });

    it('records guest event when user is unauthenticated, non-UUID, or non-adult role', async () => {
      mockState.supabase = mockState.client;
      configureAnalyticsContext({
        getConsentChoice: () => 'all',
        getAuthContext: () => ({ userId: 'not-a-uuid', accountRole: 'parent' }),
      });

      trackAdultProductEvent('landing_view', '/welcome');
      await flushMicrotasks();

      expect(mockState.insertFn).toHaveBeenCalledWith({
        user_id: null,
        account_role: 'guest',
        event_name: 'landing_view',
        route: '/welcome',
        app_version: 'test-1.2.3',
        metadata: {},
      });
    });
  });

  describe('trackChildLearningEvent & localStorage resilience', () => {
    it('stores events locally even when supabase is null and caps at 200 per child', async () => {
      for (let i = 0; i < 205; i += 1) {
        trackChildLearningEvent({
          childId: 'local-child',
          eventType: 'word_tapped',
          targetId: `word-${i}`,
        });
      }

      const events = await fetchChildLearningEvents(['local-child', '  local-child  ', '  ']);
      expect(events).toHaveLength(200);
      expect(events[0]?.targetId).toBe('word-204');
      expect(mockState.fromFn).not.toHaveBeenCalled();
    });

    it('skips local storage when childId or targetId is empty/blank', async () => {
      trackChildLearningEvent({ childId: '   ', eventType: 'word_tapped', targetId: 'gata' });
      trackChildLearningEvent({ childId: null, eventType: 'word_tapped', targetId: 'gata' });
      trackChildLearningEvent({ childId: 'local-child', eventType: 'word_tapped', targetId: '' });

      expect(await fetchChildLearningEvents(['local-child'])).toEqual([]);
    });

    it('skips remote insert when userId missing or childId is not a UUID', () => {
      mockState.supabase = mockState.client;
      // Exercises DEFAULT_ANALYTICS_CONTEXT.getAuthContext() before any configureAnalyticsContext call
      trackChildLearningEvent({
        childId: CHILD_UUID,
        eventType: 'word_tapped',
        targetId: 'gata',
      });
      expect(mockState.fromFn).not.toHaveBeenCalled();

      configureAnalyticsContext({
        getConsentChoice: () => 'unset',
        getAuthContext: () => ({ userId: PARENT_UUID, accountRole: 'parent' }),
      });
      trackChildLearningEvent({
        childId: 'local-child',
        eventType: 'word_tapped',
        targetId: 'gata',
      });
      expect(mockState.fromFn).not.toHaveBeenCalled();
    });

    it('sends remote insert with validated classroom_id and default metadata', async () => {
      mockState.supabase = mockState.client;
      configureAnalyticsContext({
        getConsentChoice: () => 'unset',
        getAuthContext: () => ({ userId: PARENT_UUID, accountRole: 'parent' }),
      });

      trackChildLearningEvent({
        childId: CHILD_UUID,
        classroomId: CLASSROOM_UUID,
        eventType: 'story_chapter',
        targetId: 'ch-1',
        metadata: { score: 100 },
      });
      trackChildLearningEvent({
        childId: CHILD_UUID,
        classroomId: 'invalid-room',
        eventType: 'island_step',
        targetId: 'step-2',
      });
      await flushMicrotasks();

      expect(mockState.fromFn).toHaveBeenCalledWith('child_learning_events');
      expect(mockState.insertFn).toHaveBeenNthCalledWith(1, {
        child_id: CHILD_UUID,
        classroom_id: CLASSROOM_UUID,
        event_type: 'story_chapter',
        target_id: 'ch-1',
        app_version: 'test-1.2.3',
        metadata: { score: 100 },
      });
      expect(mockState.insertFn).toHaveBeenNthCalledWith(2, {
        child_id: CHILD_UUID,
        classroom_id: null,
        event_type: 'island_step',
        target_id: 'step-2',
        app_version: 'test-1.2.3',
        metadata: {},
      });
    });

    it('swallows localStorage quota errors on persist and clear', () => {
      vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw new Error('QuotaExceededError');
      });
      vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
        throw new Error('SecurityError');
      });

      expect(() =>
        trackChildLearningEvent({
          childId: 'child-q',
          eventType: 'mini_game_round',
          targetId: 'game-1',
        }),
      ).not.toThrow();
      expect(() => clearLocalChildLearningEvents()).not.toThrow();
    });

    it('handles missing window.localStorage gracefully', async () => {
      const originalDescriptor = Object.getOwnPropertyDescriptor(window, 'localStorage');
      Object.defineProperty(window, 'localStorage', { configurable: true, value: undefined });

      try {
        vi.resetModules();
        const mod = await import('../analyticsTracker');
        // Cold read when window.localStorage is missing
        expect(await mod.fetchChildLearningEvents(['no-storage-child'])).toEqual([]);
        mod.clearLocalChildLearningEvents();
        mod.trackChildLearningEvent({
          childId: 'no-storage-child',
          eventType: 'village_interaction',
          targetId: 'npc-1',
        });
        const events = await mod.fetchChildLearningEvents(['no-storage-child']);
        expect(events).toHaveLength(1);
      } finally {
        if (originalDescriptor) {
          Object.defineProperty(window, 'localStorage', originalDescriptor);
        }
      }
    });

    it('recovers from empty, corrupt JSON, non-object JSON, and malformed entries on cold load', async () => {
      // 0. Missing/empty localStorage key on cold load
      window.localStorage.removeItem(STORAGE_KEY);
      vi.resetModules();
      let mod = await import('../analyticsTracker');
      expect(await mod.fetchChildLearningEvents(['child-a'])).toEqual([]);

      // 1. Corrupt JSON
      window.localStorage.setItem(STORAGE_KEY, '{not-valid-json');
      vi.resetModules();
      mod = await import('../analyticsTracker');
      expect(await mod.fetchChildLearningEvents(['child-a'])).toEqual([]);

      // 2. Non-object (array) JSON
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(['bad']));
      vi.resetModules();
      mod = await import('../analyticsTracker');
      expect(await mod.fetchChildLearningEvents(['child-a'])).toEqual([]);

      // 3. Mixed valid/malformed entries and non-array child value
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          'child-bad': 'not-an-array',
          'child-empty': [],
          'child-a': [
            null,
            { childId: 123, eventType: 'word_tapped', targetId: 'x', createdAt: '2026-01-01T00:00:00Z' },
            {
              childId: 'child-a',
              eventType: 'word_tapped',
              targetId: 'thalassa',
              createdAt: '2026-01-01T00:00:00.000Z',
            },
          ],
        }),
      );
      vi.resetModules();
      mod = await import('../analyticsTracker');
      expect(await mod.fetchChildLearningEvents(['child-bad', 'child-empty'])).toEqual([]);
      const valid = await mod.fetchChildLearningEvents(['child-a']);
      expect(valid).toHaveLength(1);
      expect(valid[0]?.targetId).toBe('thalassa');
    });
  });

  describe('fetchChildLearningEvents merge & deduplication', () => {
    it('returns empty array when no valid childIds are provided', async () => {
      expect(await fetchChildLearningEvents([])).toEqual([]);
      expect(await fetchChildLearningEvents(['', '   '])).toEqual([]);
    });

    it('merges remote and local events, dedupes within 15s window, handles metadata & sorting', async () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2026-12-27T10:00:00.000Z'));

      // Duplicate of remote event (5s apart -> within 15s window -> deduped)
      trackChildLearningEvent({
        childId: CHILD_UUID,
        eventType: 'word_tapped',
        targetId: 'gata',
      });

      // Same word but 20s later -> outside 15s window -> kept
      vi.setSystemTime(new Date('2026-12-27T10:00:25.000Z'));
      trackChildLearningEvent({
        childId: CHILD_UUID,
        eventType: 'word_tapped',
        targetId: 'gata',
      });

      // Different target within same window -> kept
      trackChildLearningEvent({
        childId: CHILD_UUID_2,
        eventType: 'story_hotspot',
        targetId: 'owl',
      });

      mockState.supabase = mockState.client;
      mockState.limitFn.mockResolvedValue({
        error: null,
        data: [
          {
            id: 'rem-1',
            child_id: CHILD_UUID,
            classroom_id: CLASSROOM_UUID,
            event_type: 'word_tapped',
            target_id: 'gata',
            metadata: { lang: 'el' },
            created_at: '2026-12-27T10:00:05.000Z',
          },
          // Duplicate remote id should be skipped
          {
            id: 'rem-1',
            child_id: CHILD_UUID,
            classroom_id: null,
            event_type: 'word_tapped',
            target_id: 'gata',
            metadata: null,
            created_at: '2026-12-27T10:00:05.000Z',
          },
          {
            id: 'rem-2',
            child_id: CHILD_UUID,
            classroom_id: null,
            event_type: 'island_step',
            target_id: 'harbor',
            metadata: ['invalid-array'],
            created_at: 'not-a-date',
          },
        ],
      });

      const merged = await fetchChildLearningEvents([CHILD_UUID, CHILD_UUID_2]);
      expect(merged).toHaveLength(4);
      // Sorted newest first; invalid date parsed as 0 sits at the end
      expect(merged[0]?.createdAt).toBe('2026-12-27T10:00:25.000Z');
      expect(merged[2]?.id).toBe('rem-1');
      expect(merged[2]?.metadata).toEqual({ lang: 'el' });
      expect(merged[2]?.classroomId).toBe(CLASSROOM_UUID);
      expect(merged[3]?.id).toBe('rem-2');
      expect(merged[3]?.metadata).toBeUndefined();
      expect(merged[3]?.classroomId).toBeNull();
    });

    it('falls back to local events on Supabase error or network rejection', async () => {
      trackChildLearningEvent({
        childId: CHILD_UUID,
        eventType: 'word_tapped',
        targetId: 'ilios',
      });

      mockState.supabase = mockState.client;
      mockState.limitFn.mockResolvedValueOnce({ data: null, error: { message: 'RLS denied' } });
      const onError = await fetchChildLearningEvents([CHILD_UUID]);
      expect(onError).toHaveLength(1);
      expect(onError[0]?.targetId).toBe('ilios');

      mockState.limitFn.mockRejectedValueOnce(new Error('Network offline'));
      const onReject = await fetchChildLearningEvents([CHILD_UUID]);
      expect(onReject).toHaveLength(1);
      expect(onReject[0]?.targetId).toBe('ilios');
    });
  });
});
