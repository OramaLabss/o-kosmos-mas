import type { Page, Route } from '@playwright/test';

export type MockRole = 'parent' | 'teacher';

const MOCK_SUPABASE_HOST = 'https://mock.supabase.co';
const MOCK_AUTH_STORAGE_KEY = 'sb-mock-auth-token';

const PARENT_USER_ID = '11111111-1111-4111-8111-111111111111';
const TEACHER_USER_ID = '22222222-2222-4222-8222-222222222222';
const FAMILY_ID = '33333333-3333-4333-8333-333333333333';
const SCHOOL_ID = '44444444-4444-4444-8444-444444444444';
const CLASSROOM_ID = '55555555-5555-4555-8555-555555555555';
const CHILD_ID = '66666666-6666-4666-8666-666666666666';

function buildFakeJwt(userId: string, email: string): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const payload = Buffer.from(
    JSON.stringify({
      sub: userId,
      email,
      role: 'authenticated',
      exp: Math.floor(Date.now() / 1000) + 3600,
    }),
  ).toString('base64url');
  return `${header}.${payload}.mock-signature`;
}

function fulfillJson(route: Route, data: unknown, status = 200) {
  return route.fulfill({
    status,
    contentType: 'application/json; charset=utf-8',
    body: JSON.stringify(data),
  });
}

function isSingleObjectRequest(route: Route): boolean {
  const accept = route.request().headers()['accept'] ?? '';
  return accept.includes('application/vnd.pgrst.object+json');
}

/**
 * Installs a deterministic Tier-1 Playwright network mock for Supabase Auth, PostgREST,
 * and RPC endpoints, plus seeds the localStorage session before page scripts run.
 */
export async function mockAuthenticatedSupabase(page: Page, role: MockRole): Promise<void> {
  const userId = role === 'parent' ? PARENT_USER_ID : TEACHER_USER_ID;
  const email = role === 'parent' ? 'parent.e2e@mythiko.test' : 'teacher.e2e@school.test';
  const displayName = role === 'parent' ? 'Maria Papadopoulou' : 'Ms. Eleni Kosta';
  const accessToken = buildFakeJwt(userId, email);

  const mockUser = {
    id: userId,
    aud: 'authenticated',
    role: 'authenticated',
    email,
    email_confirmed_at: '2026-01-01T10:00:00Z',
    user_metadata: { account_role: role, display_name: displayName },
    app_metadata: { provider: 'email' },
    created_at: '2026-01-01T10:00:00Z',
  };

  const mockSession = {
    access_token: accessToken,
    token_type: 'bearer',
    expires_in: 3600,
    expires_at: Math.floor(Date.now() / 1000) + 3600,
    refresh_token: 'mock-refresh-token',
    user: mockUser,
  };

  await page.addInitScript(
    ({ key, session }) => {
      window.localStorage.setItem(key, JSON.stringify(session));
      window.localStorage.setItem(
        'mythiko-cookie-consent-v1',
        JSON.stringify({ choice: 'essential', updatedAt: '2026-01-01T00:00:00Z' }),
      );
    },
    { key: MOCK_AUTH_STORAGE_KEY, session: mockSession },
  );

  await page.route(`${MOCK_SUPABASE_HOST}/**`, async (route) => {
    const reqUrl = new URL(route.request().url());
    const pathname = reqUrl.pathname;
    const single = isSingleObjectRequest(route);

    // Auth endpoints
    if (pathname.startsWith('/auth/v1/user')) {
      return fulfillJson(route, mockUser);
    }
    if (pathname.startsWith('/auth/v1/token')) {
      return fulfillJson(route, mockSession);
    }
    if (pathname.startsWith('/auth/v1/logout')) {
      return fulfillJson(route, {});
    }

    // RPC endpoints
    if (pathname === '/rest/v1/rpc/check_platform_admin') {
      return fulfillJson(route, false);
    }
    if (pathname === '/rest/v1/rpc/get_parent_pin_status') {
      return fulfillJson(route, { ok: true, pinSet: true });
    }
    if (pathname === '/rest/v1/rpc/verify_parent_pin') {
      const body = route.request().postDataJSON() as { p_pin?: string } | null;
      const valid = body?.p_pin === '1234';
      return fulfillJson(route, valid ? { ok: true } : { ok: false, error: 'Incorrect PIN' });
    }
    if (pathname === '/rest/v1/rpc/resolve_teacher_school_access') {
      return fulfillJson(route, {
        ok: true,
        matched: true,
        autoLinked: false,
        school: {
          id: SCHOOL_ID,
          name: 'St. Sophia Greek School',
          countryCode: 'GB',
          joinCode: 'SOPHIA26',
          logoUrl: null,
          memberRole: 'school_admin',
        },
        pendingRequest: null,
      });
    }
    if (pathname === '/rest/v1/rpc/list_school_staff') {
      return fulfillJson(route, {
        ok: true,
        staff: [
          {
            user_id: TEACHER_USER_ID,
            display_name: displayName,
            email,
            member_role: 'school_admin',
            status: 'active',
            created_at: '2026-01-10T10:00:00Z',
          },
        ],
      });
    }

    // Shared catalog tables (return empty so client uses fast built-in curriculum defaults)
    if (
      pathname === '/rest/v1/curriculum_levels' ||
      pathname === '/rest/v1/stories' ||
      pathname === '/rest/v1/story_nodes' ||
      pathname === '/rest/v1/vocabulary_words'
    ) {
      return fulfillJson(route, []);
    }

    // Account & School tables
    if (pathname === '/rest/v1/app_memberships') {
      const row = { user_id: userId, role, display_name: displayName };
      return fulfillJson(route, single ? row : [row]);
    }
    if (pathname === '/rest/v1/schools') {
      const row = {
        id: SCHOOL_ID,
        name: 'St. Sophia Greek School',
        country_code: 'GB',
        join_code: 'SOPHIA26',
        logo_url: null,
      };
      return fulfillJson(route, single ? row : [row]);
    }
    if (pathname === '/rest/v1/families') {
      const row = {
        id: FAMILY_ID,
        parent_user_id: PARENT_USER_ID,
        parent_name: 'Maria Papadopoulou',
        daily_limit_minutes: 45,
        daily_limit_enabled: true,
        bedtime_story_time: '19:30',
        bedtime_mode_enabled: true,
      };
      return fulfillJson(route, single ? row : [row]);
    }
    if (pathname === '/rest/v1/classrooms') {
      const row = {
        id: CLASSROOM_ID,
        school_id: SCHOOL_ID,
        teacher_user_id: TEACHER_USER_ID,
        school_name: 'St. Sophia Greek School',
        class_name: 'Year 2 — Aegean Explorers',
        teacher_display_name: 'Ms. Eleni Kosta',
        class_code: 'AEG-2026',
        active_term: 1,
      };
      return fulfillJson(route, single ? row : [row]);
    }
    if (pathname === '/rest/v1/child_profiles') {
      const row = {
        id: CHILD_ID,
        family_id: FAMILY_ID,
        classroom_id: CLASSROOM_ID,
        display_name: 'Elena',
        age: 6,
        greek_wearable: 'laurel_wreath',
        mythic_companion: 'athena_owl',
        star_balance: 35,
        laurel_points: 12,
        daily_minutes_today: 10,
      };
      return fulfillJson(route, single ? row : [row]);
    }
    if (pathname === '/rest/v1/class_level_releases') {
      return fulfillJson(route, [
        {
          classroom_id: CLASSROOM_ID,
          level_id: 'level-1',
          status: 'unlocked',
          release_at: '2026-01-15T08:00:00Z',
          due_at: '2026-12-30T18:00:00Z',
        },
        {
          classroom_id: CLASSROOM_ID,
          level_id: 'alpha-01',
          status: 'unlocked',
          release_at: '2026-01-15T08:00:00Z',
          due_at: '2026-12-30T18:00:00Z',
        },
      ]);
    }
    if (pathname === '/rest/v1/child_level_progress') {
      return fulfillJson(route, [
        {
          child_id: CHILD_ID,
          level_id: 'level-1',
          completed: true,
          stars_earned: 3,
          best_score: 100,
          completed_at: '2026-02-01T16:00:00Z',
        },
      ]);
    }

    // Default empty array/object for remaining tables (souvenirs, quests, stories, analytics)
    return fulfillJson(route, single ? null : []);
  });
}
