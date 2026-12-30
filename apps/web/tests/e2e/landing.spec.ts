import { test, expect } from '@playwright/test';

const languages = ['cs', 'en'];

for (const lang of languages) {
  test.describe(`Landing Page - ${lang}`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/${lang}`);
    });

    test('should have correct title and basic sections', async ({ page }) => {
      // Check title
      if (lang === 'cs') {
        await expect(page).toHaveTitle(/Vila Hedvika | Luxusní ubytování v Nových Hradech/);
      } else {
        await expect(page).toHaveTitle(/Vila Hedvika | Luxury accommodation in the heart of Nové Hrady/);
      }

      // Check lang attribute
      const html = page.locator('html');
      await expect(html).toHaveAttribute('lang', lang);

      // Check Hero section
      const hero = page.locator('#home');
      await expect(hero).toBeVisible();

      // Check About section
      const about = page.locator('#about');
      await expect(about).toBeVisible();

      // Check Gallery section
      const gallery = page.locator('#gallery');
      await expect(gallery).toBeVisible();

      // Check Booking section
      const booking = page.locator('#booking');
      await expect(booking).toBeVisible();
    });

    test('should navigate between sections via navbar', async ({ page, isMobile }) => {
      if (isMobile) {
        test.skip(true, 'Navbar links are hidden on mobile');
      }
      const navbar = page.locator('nav');
      
      // Click on About link
      const aboutLink = navbar.getByRole('link', { name: lang === 'cs' ? 'O vile' : 'About' });
      await aboutLink.click();
      await expect(page).toHaveURL(new RegExp(`#about$`));

      // Click on Gallery link
      const galleryLink = navbar.getByRole('link', { name: lang === 'cs' ? 'Galerie' : 'Gallery' });
      await galleryLink.click();
      await expect(page).toHaveURL(new RegExp(`#gallery$`));

      // Click on Booking link
      const bookingLink = navbar.getByRole('link', { name: lang === 'cs' ? 'Vybrat termín' : 'Choose dates' });
      await bookingLink.click();
      await expect(page).toHaveURL(new RegExp(`#booking$`));
    });
  });
}

test('should redirect to default language', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL(/\/cs/);
});
