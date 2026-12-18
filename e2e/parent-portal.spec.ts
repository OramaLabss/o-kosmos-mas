import { expect, test } from '@playwright/test';
import { mockAuthenticatedSupabase } from './helpers/supabaseMock';

test.describe('Authenticated Parent & Child Hub Flow (Tier 1 Mocked Supabase)', () => {
  test('hydrates child profiles, enters Kid Hub, and unlocks Parent Corner with PIN', async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await mockAuthenticatedSupabase(page, 'parent');
    await page.goto('/profiles');

    // Hydrated child profile from mocked Supabase renders on profile switcher
    await expect(page.getByText('Elena')).toBeVisible({ timeout: 10_000 });

    // Select child to enter Kid Hub
    await page.getByText('Elena').first().click();
    await expect(page).toHaveURL(/\/kid/);
    await expect(page.getByText(/Odyssey Map|Story Time/i).first()).toBeVisible();

    // Navigate to Parent Portal and unlock via Parent Gate PIN (1234)
    await page.goto('/parent');
    await expect(page.getByText(/Parent Corner Gate|Enter.*PIN/i).first()).toBeVisible();

    for (const digit of ['1', '2', '3', '4']) {
      await page.getByRole('button', { name: digit, exact: true }).click();
    }

    await expect(
      page.getByText(/St\. Sophia Greek School|Maria Papadopoulou|Elena/i).locator('visible=true').first(),
    ).toBeVisible({
      timeout: 10_000,
    });
    expect(pageErrors).toEqual([]);
  });
});
