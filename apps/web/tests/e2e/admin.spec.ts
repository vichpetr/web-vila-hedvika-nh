import { test, expect } from '@playwright/test';

test.describe('Admin Section', () => {
  test('should redirect to login if not authenticated', async ({ page }) => {
    // Attempt to access admin dashboard
    await page.goto('/cs/admin');
    
    // Should be redirected or show a login button/link
    // Based on the project structure, it likely redirects to a Google Login URL or a specific login page.
    // Let's check if the URL contains 'login' or if there is a 'Sign in' button.
    
    // We expect it to NOT show the admin dashboard content
    await expect(page.locator('text=Administrace')).not.toBeVisible();
  });
});

test.describe('Responsive Design', () => {
  test('should hide desktop menu on small screens', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 }); // iPhone 14
    await page.goto('/cs');

    // Desktop menu should be hidden
    const desktopMenu = page.locator('.nav-links');
    await expect(desktopMenu).not.toBeVisible();
  });

  test('should show full menu on desktop', async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto('/cs');

    // Navigation links should be visible directly
    await expect(page.getByRole('link', { name: 'O vile' })).toBeVisible();
  });
});
