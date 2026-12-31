import { expect, test } from '@playwright/test';
import {
  bootstrapParentFamily,
  createLocalUser,
  deleteLocalUser,
  dismissCookieBanner,
  getLocalStackConfig,
  getSupabaseStorageKey,
  queryRest,
  signInViaUi,
  uniqueTag,
} from './helpers/localStack';

test.describe('Full-Stack Auth & Family Persistence (Local GoTrue + Postgres)', () => {
  const createdUserIds: string[] = [];

  test.afterAll(async () => {
    for (const id of createdUserIds) {
      await deleteLocalUser(id);
    }
  });

  test('signs up a real parent account via /welcome and persists membership + family in Postgres', async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    const tag = uniqueTag('signup');
    const email = `${tag}@mythiko.local`;
    const password = 'LocalPassword!2026';
    const parentName = `Maria ${tag}`;

    await page.goto('/welcome');
    await dismissCookieBanner(page);

    await page.getByRole('button', { name: /Create Account \(Sign Up\)/i }).click();
    await page.locator('#auth-display-name').fill(parentName);
    await page.locator('#auth-email').fill(email);
    await page.locator('#auth-password').fill(password);
    await page.locator('#auth-birth-year').fill('1988');

    const questionText = (await page.locator('label[for="auth-adult-check"]').textContent()) ?? '';
    const mathMatch = /(\d+)\s*[×x*]\s*(\d+)/.exec(questionText);
    expect(mathMatch, `Unexpected adult gate prompt: "${questionText}"`).not.toBeNull();
    const answer = String(Number(mathMatch![1]) * Number(mathMatch![2]));
    await page.locator('#auth-adult-check').fill(answer);

    await page.getByRole('checkbox').check();
    await page.getByRole('button', { name: /Create Parent Account/i }).click();

    await expect(page).toHaveURL(/\/profiles/, { timeout: 15_000 });
    await expect(page.getByText(/Add Your First Explorer/i)).toBeVisible({ timeout: 10_000 });

    const families = await queryRest<{ id: string; owner_user_id: string; parent_name: string }>(
      'families',
      `parent_name=eq.${encodeURIComponent(parentName)}`,
    );
    expect(families.length).toBe(1);
    createdUserIds.push(families[0].owner_user_id);

    const memberships = await queryRest<{ role: string }>(
      'app_memberships',
      `user_id=eq.${families[0].owner_user_id}`,
    );
    expect(memberships.some((m) => m.role === 'parent')).toBe(true);
    expect(pageErrors).toEqual([]);
  });

  test('logs in, creates child profile, persists across reload, enters Kid Hub, and signs out', async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    const tag = uniqueTag('family');
    const user = await createLocalUser({
      email: `${tag}@mythiko.local`,
      password: 'LocalPassword!2026',
      role: 'parent',
      displayName: `Nikos ${tag}`,
    });
    createdUserIds.push(user.id);

    const cfg = getLocalStackConfig();
    const authRes = await fetch(`${cfg.supabaseUrl}/auth/v1/token?grant_type=password`, {
      method: 'POST',
      headers: {
        apikey: cfg.supabaseAnonKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email: user.email, password: user.password }),
    });
    expect(authRes.ok).toBe(true);
    const session = (await authRes.json()) as { access_token: string };
    const { familyId } = await bootstrapParentFamily({
      userId: user.id,
      accessToken: session.access_token,
      displayName: user.displayName,
    });

    await signInViaUi(page, {
      email: user.email,
      password: user.password,
      role: 'parent',
    });

    await expect(page).toHaveURL(/\/profiles/, { timeout: 15_000 });
    await expect(page.getByText(/Add Your First Explorer/i)).toBeVisible({ timeout: 10_000 });

    const childName = `Sophia${tag.slice(-4)}`;
    await page.locator('#first-explorer-name').fill(childName);
    await page.locator('#first-explorer-age').selectOption('6');
    await page.getByRole('button', { name: /Create First Explorer/i }).click();

    await expect(page.getByText(childName, { exact: true }).first()).toBeVisible({ timeout: 10_000 });

    // Confirm real Postgres persistence
    const dbChildren = await queryRest<{ id: string; family_id: string; display_name: string }>(
      'child_profiles',
      `family_id=eq.${familyId}`,
    );
    expect(dbChildren.length).toBe(1);
    expect(dbChildren[0].display_name).toBe(childName);

    // Reload page and confirm true Postgres hydration
    await page.reload();
    await expect(page.getByText(childName, { exact: true }).first()).toBeVisible({ timeout: 12_000 });

    // Switch into child profile -> Kid Hub
    await page.getByText(childName).first().click();
    await expect(page).toHaveURL(/\/kid/, { timeout: 10_000 });
    await expect(page.getByText(childName).first()).toBeVisible({ timeout: 10_000 });

    // Return to /profiles and sign out cleanly
    await page.goto('/profiles');
    await expect(page.getByRole('button', { name: /Sign Out/i })).toBeVisible({ timeout: 10_000 });
    await page.getByRole('button', { name: /Sign Out/i }).click();

    await expect(page).toHaveURL(/\/welcome/, { timeout: 10_000 });

    const storageKey = getSupabaseStorageKey(cfg.supabaseUrl);
    const remainingToken = await page.evaluate((key) => window.localStorage.getItem(key), storageKey);
    expect(remainingToken).toBeNull();
    expect(pageErrors).toEqual([]);
  });
});
