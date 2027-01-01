import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test, webkit } from '@playwright/test';
import {
  bootstrapParentFamily,
  callRpc,
  createLocalUser,
  deleteLocalUser,
  getLocalStackConfig,
  insertRest,
  queryRest,
  seedBrowserSession,
  signInLocalUser,
  uniqueTag,
} from './helpers/localStack';

async function seedParentAndChild(prefix: string) {
  const tag = uniqueTag(prefix);
  const user = await createLocalUser({
    email: `${tag}@mythiko.local`,
    password: 'LocalPassword!2026',
    role: 'parent',
    displayName: `Parent ${tag}`,
  });
  const session = await signInLocalUser(user.email, user.password);
  const { familyId } = await bootstrapParentFamily({
    userId: user.id,
    accessToken: session.access_token,
    displayName: user.displayName,
  });
  const child = await insertRest<{ id: string; display_name: string; star_balance: number }>(
    'child_profiles',
    {
      family_id: familyId,
      display_name: `Alex${tag.slice(-4)}`,
      age: 6,
      greek_wearable: 'laurel_wreath',
      mythic_companion: 'athena_owl',
      star_balance: 0,
    },
    session.access_token,
  );
  return { user, session, familyId, child };
}

test.describe('Full-Stack Gameplay Persistence & Offline Play Mode', () => {
  const createdUserIds: string[] = [];

  test.afterAll(async () => {
    for (const id of createdUserIds) {
      await deleteLocalUser(id);
    }
  });

  test('completes Listen & Match mini-game, persists score/stars, and logs child_learning_events.app_version', async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    const { user, session, child } = await seedParentAndChild('play');
    createdUserIds.push(user.id);

    await seedBrowserSession(page, session);
    await page.goto('/profiles');
    await expect(page.getByText(child.display_name)).toBeVisible({ timeout: 12_000 });
    await page.getByText(child.display_name).first().click();
    await expect(page).toHaveURL(/\/kid/, { timeout: 10_000 });

    // Start Listen & Match mini-game with a fixed theme
    await page.goto('/kid/games?game=listen_match&theme=colors');
    await expect(page.getByText(/Ακούω & Βρίσκω/i).first()).toBeVisible({ timeout: 10_000 });

    // Play through all 5 rounds (wrong choices disable safely without failing the round)
    for (let roundIdx = 0; roundIdx < 5; roundIdx += 1) {
      const nextBtn = page.getByRole('button', { name: /Επόμενη Λέξη|Δες Αστέρια/i });
      const cards = page.getByRole('button', { name: 'Choice picture card' });
      const cardCount = await cards.count();

      for (let i = 0; i < cardCount; i += 1) {
        if (await nextBtn.isVisible().catch(() => false)) break;
        const candidate = cards.nth(i);
        if ((await candidate.isVisible().catch(() => false)) && (await candidate.isEnabled().catch(() => false))) {
          await candidate.click();
        }
      }

      await expect(nextBtn).toBeVisible({ timeout: 5_000 });
      await nextBtn.click();
    }

    // Confirm game_scores and updated star_balance in real local Postgres
    await expect
      .poll(
        async () => {
          const rows = await queryRest<{ game_type: string; score: number }>(
            'game_scores',
            `child_id=eq.${child.id}`,
          );
          return rows.some((r) => r.game_type === 'listen_match');
        },
        { timeout: 15_000, message: 'Expected listen_match row in public.game_scores' },
      )
      .toBe(true);

    const updatedChildren = await queryRest<{ star_balance: number }>(
      'child_profiles',
      `id=eq.${child.id}`,
    );
    expect(updatedChildren[0]?.star_balance ?? 0).toBeGreaterThan(0);

    // Tap a real Story Time hotspot to trigger child_learning_events with app_version
    await page.goto('/kid/stories');
    const hotspotBtn = page.getByRole('button', { name: /Tap to hear in Greek/i }).first();
    await expect(hotspotBtn).toBeVisible({ timeout: 12_000 });
    await hotspotBtn.click();

    await expect
      .poll(
        async () => {
          const events = await queryRest<{
            event_type: string;
            app_version: string | null;
          }>('child_learning_events', `child_id=eq.${child.id}`);
          return events.find((e) => e.event_type === 'story_hotspot')?.app_version ?? '';
        },
        {
          timeout: 15_000,
          message: 'Expected child_learning_events row with non-empty app_version',
        },
      )
      .not.toBe('');

    expect(pageErrors).toEqual([]);
  });

  test('verifies no-store headers, enables Offline Play Mode, serves cached shell offline, and reconnects', async ({
    page: defaultPage,
    context: defaultContext,
    request,
    browserName,
  }, testInfo) => {
    const cfg = getLocalStackConfig();

    // WebKit's ephemeral browser.newContext() (private-browsing WKWebsiteDataStore) drops
    // window.caches entries across full top-level navigations. Use a persistent WebKit context
    // with an isolated temp userDataDir so the test exercises real Safari / iOS PWA Cache Storage.
    let persistentUserDataDir: string | null = null;
    let context = defaultContext;
    let page = defaultPage;

    if (browserName === 'webkit') {
      persistentUserDataDir = mkdtempSync(join(tmpdir(), 'mythiko-webkit-offline-'));
      context = await webkit.launchPersistentContext(persistentUserDataDir, {
        baseURL: cfg.integrationBaseUrl,
        viewport: testInfo.project.use.viewport,
        userAgent: testInfo.project.use.userAgent,
        isMobile: testInfo.project.use.isMobile,
        hasTouch: testInfo.project.use.hasTouch,
        deviceScaleFactor: testInfo.project.use.deviceScaleFactor,
      });
      page = context.pages()[0] ?? (await context.newPage());
    }

    try {
    // 1. Verify critical no-store cache headers on Worker responses
    for (const path of ['/', '/offline-manifest.json', '/boot-guard.js']) {
      const res = await request.get(`${cfg.integrationBaseUrl}${path}`);
      expect(res.ok(), `Expected 200 for ${path}`).toBe(true);
      const cacheControl = (res.headers()['cache-control'] ?? '').toLowerCase();
      expect(cacheControl, `Expected no-store on ${path}`).toContain('no-store');
    }

    // 2. Verify real /offline-manifest.json payload served by local Wrangler
    const manifestRes = await request.get(`${cfg.integrationBaseUrl}/offline-manifest.json`);
    const manifest = (await manifestRes.json()) as {
      version?: string;
      builtAt?: string;
      totalBytes?: number;
      assets?: string[];
    };
    expect(typeof manifest.version).toBe('string');
    expect(Array.isArray(manifest.assets)).toBe(true);
    expect(manifest.assets).toContain('/');
    expect(manifest.assets).toContain('/boot-guard.js');
    expect(manifest.assets!.some((a) => a.startsWith('/assets/') && a.endsWith('.js'))).toBe(true);

    // 3. Seed parent + child + Parent Gate PIN ('1234') and unlock Parent Corner
    const { user, session, child } = await seedParentAndChild('offline');
    createdUserIds.push(user.id);
    await callRpc('set_parent_pin', { p_new_pin: '1234' }, session.access_token);

    await seedBrowserSession(page, session);
    await page.goto('/parent?tab=bedtime');

    for (const digit of ['1', '2', '3', '4']) {
      await page.getByRole('button', { name: digit, exact: true }).click();
    }

    await expect(page.getByText(/Offline Play Mode/i)).toBeVisible({ timeout: 12_000 });

    // Enable Offline Play Mode (downloads real /offline-manifest.json pack into Cache Storage)
    const offlineToggle = page.getByRole('switch', { name: /Enable Offline Play Mode/i });
    await offlineToggle.click();
    await expect(page.getByText(/Ready Offline/i)).toBeVisible({ timeout: 45_000 });
    await expect(page.getByText(/files cached/i)).toBeVisible();

    // Ensure Service Worker is controlling the page before switching offline
    const hasController = await page.evaluate(async () => {
      if (!('serviceWorker' in navigator)) return false;
      await navigator.serviceWorker.ready;
      return Boolean(navigator.serviceWorker.controller);
    });
    if (!hasController) {
      await page.reload();
      await page.evaluate(async () => {
        if ('serviceWorker' in navigator) {
          await navigator.serviceWorker.ready;
        }
      });
    }

    // Enter child profile while online so the active explorer is loaded in memory
    await page.goto('/profiles');
    await expect(page.getByText(child.display_name)).toBeVisible({ timeout: 12_000 });
    await page.getByText(child.display_name).first().click();
    await expect(page).toHaveURL(/\/kid/, { timeout: 10_000 });

    // 4. Switch browser offline: verify in-app navigation into lazy-loaded Story Time
    //    AND a cold offline reload of /preview/story both serve cleanly from Cache Storage
    await context.setOffline(true);
    try {
      await page.getByRole('button', { name: /Ώρα Παραμυθιού/i }).click();
      await expect(page).toHaveURL(/\/kid\/stories/, { timeout: 10_000 });
      await expect(page.getByRole('button', { name: /Tap to hear in Greek/i }).first()).toBeVisible({
        timeout: 10_000,
      });

      await page.goto(`${cfg.integrationBaseUrl}/preview/story`, { waitUntil: 'domcontentloaded' });
      await expect(page.getByRole('button', { name: /Tap to hear in Greek/i }).first()).toBeVisible({
        timeout: 10_000,
      });
    } finally {
      await context.setOffline(false);
    }

    // 5. Verify reconnect event fires and Parent Corner sync control works
    await page.evaluate(() => {
      window.dispatchEvent(new Event('online'));
    });
    await page.goto('/parent?tab=bedtime');
    await expect(page.getByText(/Parent Corner Gate/i)).toBeVisible({ timeout: 12_000 });
    for (const digit of ['1', '2', '3', '4']) {
      await page.getByRole('button', { name: digit, exact: true }).click();
    }
    await expect(page.getByRole('button', { name: /Sync & Check Updates/i })).toBeVisible({
      timeout: 15_000,
    });
    await page.getByRole('button', { name: /Sync & Check Updates/i }).click();
    await expect(page.getByText(/Offline pack is up to date|Offline pack updated/i)).toBeVisible({
      timeout: 15_000,
    });
    } finally {
      if (persistentUserDataDir) {
        await context.close();
        rmSync(persistentUserDataDir, { recursive: true, force: true });
      }
    }
  });
});
