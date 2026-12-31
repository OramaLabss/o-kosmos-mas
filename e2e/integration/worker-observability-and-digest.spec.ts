import { expect, test } from '@playwright/test';
import {
  bootstrapParentFamily,
  callRpc,
  createLocalUser,
  deleteLocalUser,
  getLocalStackConfig,
  getRecordedStubRequests,
  queryRest,
  resetStubServer,
  signInLocalUser,
  uniqueTag,
} from './helpers/localStack';

const BASE_ROOM_STATE = {
  theme: 'cozy',
  wallColor: '#fef3c7',
  floorColor: '#fde68a',
  rugColor: '#93c5fd',
  interactables: {
    blindsOpen: true,
    ovenOn: false,
    sinkRunning: false,
    fridgeDispensing: false,
    tvOn: false,
    treeLightsOn: true,
    discoActive: false,
  },
  character: {
    position: [0, 0, 0],
    hat: null,
    outfitColor: '#38bdf8',
  },
  props: [],
};

test.describe('Worker Observability, PII Scrubbing, Gemini Stub & Weekly Digest Cron', () => {
  const createdUserIds: string[] = [];

  test.beforeEach(async () => {
    await resetStubServer();
  });

  test.afterAll(async () => {
    for (const id of createdUserIds) {
      await deleteLocalUser(id);
    }
  });

  test('persists report_app_error with app_version and delivers PII-scrubbed alerts to Slack & Resend stubs', async ({
    request,
  }) => {
    const cfg = getLocalStackConfig();
    const tag = uniqueTag('err');
    const appVersion = `it-${tag}`;
    const action = `integration_error_${tag}`;

    const user = await createLocalUser({
      email: `parent-${tag}@secret.local`,
      password: 'LocalPassword!2026',
      role: 'parent',
      displayName: 'SecretParentName',
    });
    createdUserIds.push(user.id);
    const session = await signInLocalUser(user.email, user.password);
    await bootstrapParentFamily({
      userId: user.id,
      accessToken: session.access_token,
      displayName: user.displayName,
    });

    // 1. Report error to local Wrangler Worker with deliberate PII that must be scrubbed
    const workerRes = await request.post(`${cfg.integrationBaseUrl}/api/report-error`, {
      headers: {
        Origin: cfg.integrationBaseUrl,
        'Content-Type': 'application/json',
        'X-App-Version': appVersion,
      },
      data: {
        action,
        errorMessage: 'Failed for contact alice@secret.example during sync',
        errorCode: 'ERR_IT_SYNC',
        severity: 'error',
        route: '/parent',
        userRole: 'parent',
        displayMode: 'browser',
        context: {
          email: 'kid@secret.example',
          childName: 'SecretKidName',
          safeMetric: 42,
        },
      },
    });
    expect(workerRes.ok()).toBe(true);
    expect(await workerRes.json()).toEqual({ ok: true });

    // 2. Call Supabase report_app_error RPC and confirm app_version stored in local Postgres
    const rpcRes = await callRpc<{ ok: boolean; id?: string }>(
      'report_app_error',
      {
        p_action: action,
        p_error_message: 'RPC integration test error',
        p_error_code: 'ERR_IT_RPC',
        p_severity: 'error',
        p_route: '/parent',
        p_user_role: 'parent',
        p_context: { appVersion },
        p_user_agent: 'PlaywrightIntegration',
        p_app_version: appVersion,
      },
      session.access_token,
    );
    expect(rpcRes.ok).toBe(true);

    const dbErrors = await queryRest<{ action: string; app_version: string | null }>(
      'app_error_logs',
      `action=eq.${encodeURIComponent(action)}`,
    );
    expect(dbErrors.length).toBeGreaterThanOrEqual(1);
    expect(dbErrors[0].app_version).toBe(appVersion);

    // 3. Assert local Slack webhook & Resend stubs captured scrubbed alerts (zero raw PII)
    await expect
      .poll(
        async () => {
          const rec = await getRecordedStubRequests();
          return rec.slackWebhook.length > 0 && rec.resend.length > 0;
        },
        { timeout: 10_000, message: 'Expected Slack & Resend stub captures' },
      )
      .toBe(true);

    const recorded = await getRecordedStubRequests();
    const slackRaw = recorded.slackWebhook.map((e) => e.rawBody).join('\n');
    const resendRaw = recorded.resend.map((e) => e.rawBody).join('\n');

    for (const payload of [slackRaw, resendRaw]) {
      expect(payload).toContain(appVersion);
      expect(payload).not.toContain('alice@secret.example');
      expect(payload).not.toContain('kid@secret.example');
      expect(payload).not.toContain('SecretKidName');
      expect(payload).toContain('REDACTED');
    }
  });

  test('requires JWT on POST /api/customize-room and routes valid request to local Gemini stub', async ({
    request,
  }) => {
    const cfg = getLocalStackConfig();
    const tag = uniqueTag('room');

    // Unauthenticated call must fail fast with 401
    const unauthRes = await request.post(`${cfg.integrationBaseUrl}/api/customize-room`, {
      headers: {
        Origin: cfg.integrationBaseUrl,
        'Content-Type': 'application/json',
      },
      data: {
        transcript: 'Make a space room!',
        currentState: BASE_ROOM_STATE,
      },
    });
    expect(unauthRes.status()).toBe(401);

    // Authenticated call must hit local Gemini stub & return sanitized RoomState
    const user = await createLocalUser({
      email: `room-${tag}@mythiko.local`,
      password: 'LocalPassword!2026',
      role: 'parent',
      displayName: `RoomParent ${tag}`,
    });
    createdUserIds.push(user.id);
    const session = await signInLocalUser(user.email, user.password);

    const res = await request.post(`${cfg.integrationBaseUrl}/api/customize-room`, {
      headers: {
        Origin: cfg.integrationBaseUrl,
        Authorization: `Bearer ${session.access_token}`,
        'Content-Type': 'application/json',
        'X-App-Version': `it-${tag}`,
      },
      data: {
        transcript: 'Make a space dinosaur room!',
        currentState: BASE_ROOM_STATE,
      },
    });
    expect(res.ok()).toBe(true);

    const body = (await res.json()) as {
      ok: boolean;
      summary?: string;
      nextState?: {
        theme: string;
        character: { hat: string | null };
        props: Array<{ type: string; position: number[] }>;
      };
    };
    expect(body.ok).toBe(true);
    expect(body.nextState?.theme).toBe('space');
    expect(body.nextState?.character.hat).toBe('space_helmet');
    expect(Array.isArray(body.nextState?.props)).toBe(true);
    expect(body.nextState!.props.length).toBeGreaterThan(0);

    const recorded = await getRecordedStubRequests();
    expect(recorded.gemini.length).toBeGreaterThanOrEqual(1);
    expect(recorded.gemini[0].rawBody).toContain('Make a space dinosaur room!');
  });

  test('executes scheduled() Weekly Pulse cron and delivers zero-PII aggregate digest to Slack stub', async ({
    request,
  }) => {
    const cfg = getLocalStackConfig();

    const cronRes = await request.get(
      `${cfg.integrationBaseUrl}/__scheduled?cron=0+6+*+*+SAT`,
    );
    expect(cronRes.ok()).toBe(true);

    await expect
      .poll(
        async () => {
          const rec = await getRecordedStubRequests();
          return rec.slackWebhook.some((entry) =>
            entry.rawBody.includes('MYTHIKO_WEEKLY_DIGEST'),
          );
        },
        {
          timeout: 15_000,
          message: 'Expected MYTHIKO_WEEKLY_DIGEST payload delivered to local Slack stub',
        },
      )
      .toBe(true);

    const recorded = await getRecordedStubRequests();
    const digestEntry = recorded.slackWebhook.find((e) =>
      e.rawBody.includes('MYTHIKO_WEEKLY_DIGEST'),
    );
    expect(digestEntry).toBeDefined();

    const digest = digestEntry!.body as Record<string, unknown>;
    expect(digest.type).toBe('MYTHIKO_WEEKLY_DIGEST');
    expect(typeof digest.totalPlayers).toBe('number');
    expect(typeof digest.activePlayers7d).toBe('number');
    expect(typeof digest.newSignups7d).toBe('number');
    expect(typeof digest.gamesPlayed7d).toBe('number');
    expect(typeof digest.openErrors).toBe('number');
    expect(typeof digest.newErrors7d).toBe('number');

    // Zero PII guarantee: digest must never contain emails or personal names
    const raw = digestEntry!.rawBody;
    expect(raw).not.toMatch(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
    expect(raw).not.toContain('SecretParentName');
    expect(raw).not.toContain('SecretKidName');
  });
});
