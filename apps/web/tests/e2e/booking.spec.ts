import { test, expect } from '@playwright/test';

test.describe('Booking Flow', () => {
  test.beforeEach(async ({ page }) => {
    // Mock availability API
    await page.route('**/api/availability', async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          pricePerNight: 3500,
          occupied: [], // No occupied dates for this test
        }),
      });
    });

    // Go to booking page (landing page contains the booking section)
    await page.goto('/cs');
  });

  test('should show validation errors for empty form', async ({ page }) => {
    // Wait for calendar to load
    await expect(page.locator('.calendar-month').first()).toBeVisible({ timeout: 10000 });

    // Find first few available days (bg-stone-100 is the class for free days)
    const availableDays = page.locator('.calendar-month div.bg-stone-100');
    
    // Select a range
    await availableDays.nth(5).click();
    await page.waitForTimeout(500);
    await availableDays.nth(7).click();

    // After selecting dates, the form should appear
    const form = page.locator('form');
    await expect(form).toBeVisible({ timeout: 10000 });

    // Wait for button to be enabled
    const submitBtn = form.getByRole('button', { name: 'Potvrdit rezervaci' });
    await expect(submitBtn).toBeEnabled();
    await submitBtn.click();

    // Check for validation errors
    await expect(page.locator('text=Jméno je povinné.')).toBeVisible();
    await expect(page.locator('text=Příjmení je povinné.')).toBeVisible();
    await expect(page.locator('text=Zadejte platnou e-mailovou adresu.')).toBeVisible();
    await expect(page.locator('text=Vyberte počet ubytovaných osob.')).toBeVisible();
  });

  test('should successfully submit booking with valid data', async ({ page }) => {
    // Mock booking API success
    await page.route('**/api/booking', async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true }),
      });
    });

    // Wait for calendar
    await expect(page.locator('.calendar-month').first()).toBeVisible();

    // Select dates
    const availableDays = page.locator('.calendar-month div.bg-stone-100');
    await availableDays.nth(10).click();
    await page.waitForTimeout(500); // Small wait for state update
    await availableDays.nth(12).click();

    const form = page.locator('form');
    await expect(form).toBeVisible();

    // Fill form
    await page.fill('#firstName', 'Jan');
    await page.fill('#lastName', 'Novák');
    await page.fill('#email', 'jan.novak@example.com');
    await page.fill('#phone', '+420 777 666 555');
    await page.selectOption('#guests', '4');

    // Wait for button to be enabled (it is disabled until endDate is selected)
    const submitBtn = form.getByRole('button', { name: 'Potvrdit rezervaci' });
    await expect(submitBtn).toBeEnabled({ timeout: 10000 });
    await submitBtn.click();

    // Check success message
    await expect(page.locator('text=Rezervace byla úspěšně odeslána!')).toBeVisible({ timeout: 15000 });
  });
});
