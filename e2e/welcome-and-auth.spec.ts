import { expect, test } from '@playwright/test';

test.describe('Welcome, Cookie Consent, Auth Gate & Legal Routes', () => {
  test('renders /welcome with zero uncaught page errors and persists cookie consent', async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.goto('/welcome');

    await expect(
      page.getByRole('heading', { name: /Greek Adventures & Bedtime Aesop/i }),
    ).toBeVisible();

    const banner = page.getByRole('region', { name: 'Cookie and storage preferences' });
    await expect(banner).toBeVisible();

    await banner.getByRole('button', { name: 'Essential Only' }).click();
    await expect(banner).toBeHidden();

    // Choice persists across full reload
    await page.reload();
    await expect(banner).toBeHidden();
    expect(pageErrors).toEqual([]);
  });

  test('switches Parent / Teacher roles and reveals Adult Verification (18+) on Sign Up', async ({
    page,
  }) => {
    await page.goto('/welcome');

    const banner = page.getByRole('region', { name: 'Cookie and storage preferences' });
    if (await banner.isVisible()) {
      await banner.getByRole('button', { name: 'Essential Only' }).click();
    }

    await page.getByRole('button', { name: /Create Account|Sign Up/i }).first().click();
    await expect(page.getByText(/Adult Verification \(18\+\)/i)).toBeVisible();

    // Switch to Teacher role
    await page.getByRole('tab', { name: /Teacher/i }).click();
    await expect(page.getByRole('tab', { name: /Teacher/i })).toHaveAttribute(
      'aria-selected',
      'true',
    );
  });

  test('serves legal and school privacy pages cleanly', async ({ page }) => {
    for (const route of ['/privacy', '/terms', '/cookies', '/schools-privacy']) {
      await page.goto(route);
      await expect(page.getByRole('heading').first()).toBeVisible();
    }
  });
});
