import { expect, test } from '@playwright/test';

test.describe('Free Bedtime Fable Preview & Protected Route Gating', () => {
  test('opens free bedtime fable preview from /welcome with no horizontal overflow', async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.goto('/welcome');

    const banner = page.getByRole('region', { name: 'Cookie and storage preferences' });
    if (await banner.isVisible()) {
      await banner.getByRole('button', { name: 'Essential Only' }).click();
    }

    await page.getByRole('button', { name: /Listen Free Now/i }).click();
    await expect(page).toHaveURL(/\/(preview|kid\/stories)/);

    // Cookie banner must never appear on child story screens
    await expect(
      page.getByRole('region', { name: 'Cookie and storage preferences' }),
    ).toBeHidden();

    // Verify Greek fable title renders
    await expect(page.getByText(/Η Χελώνα και ο Λαγός|Tortoise/i).first()).toBeVisible();

    // Verify no horizontal overflow on desktop or mobile viewports
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 2,
    );
    expect(hasOverflow).toBe(false);
    expect(pageErrors).toEqual([]);
  });

  test('redirects signed-out visitors away from protected /parent and /teacher portals', async ({
    page,
  }) => {
    await page.goto('/teacher');
    await expect(page).toHaveURL(/\/welcome/);

    await page.goto('/parent');
    await expect(page).toHaveURL(/\/welcome/);
  });
});
