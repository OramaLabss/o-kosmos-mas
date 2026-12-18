import { expect, test } from '@playwright/test';
import { mockAuthenticatedSupabase } from './helpers/supabaseMock';

test.describe('Authenticated Teacher Portal Flow (Tier 1 Mocked Supabase)', () => {
  test('loads school classroom workspace and switches across core tabs cleanly', async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await mockAuthenticatedSupabase(page, 'teacher');
    await page.goto('/teacher');

    // Workspace header & hydrated school render (works on both desktop sidebar and mobile header)
    await expect(page.getByText(/St\. Sophia Greek School/i).locator('visible=true').first()).toBeVisible({
      timeout: 10_000,
    });

    // Switch to Invite Codes tab and verify class code renders
    await page.getByRole('button', { name: /Invite/i }).locator('visible=true').first().click();
    await expect(page.getByText(/AEG-2026/).locator('visible=true').first()).toBeVisible();

    // Switch to Weekly Quests tab
    await page.getByRole('button', { name: /Quest/i }).locator('visible=true').first().click();
    await expect(page.getByText(/Weekly Quest/i).locator('visible=true').first()).toBeVisible();

    expect(pageErrors).toEqual([]);
  });
});
