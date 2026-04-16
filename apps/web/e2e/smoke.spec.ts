import { test, expect } from '@playwright/test';

test.describe('Pages publiques', () => {
  test('page d\'accueil se charge', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(/mnemo/i);
  });

  test('la page login est accessible', async ({ page }) => {
    const response = await page.goto('/login');
    expect(response?.status()).toBe(200);
  });

  test('la page signup est accessible', async ({ page }) => {
    const response = await page.goto('/signup');
    expect(response?.status()).toBe(200);
  });
});
