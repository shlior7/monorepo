import { test, expect } from '@playwright/test';

test.describe('test-1', () => {
  test('visual test', async ({ page }) => {
    // Navigate to the page
    await page.goto('http://localhost:3000');

    // Wait for page to load and be stable
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1000); // Extra wait for stability

  // Click action 1 - using ID selector: button-1
  await page.locator('#button-1').click();
  await page.waitForTimeout(500); // Wait for UI updates

  // Click action 2 - using ID selector: button-1
  await page.locator('#button-1').click();
  await page.waitForTimeout(500); // Wait for UI updates

  // Click action 3 - using selector: main
  await page.locator('main').click();
  await page.waitForTimeout(500); // Wait for UI updates


  // Screenshot checkpoint 1 - Element: main
  // Blur any focused elements to avoid hover states
  await page.evaluate(() => {
    if (document.activeElement && document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  });
  await page.waitForTimeout(200);
  await expect(page.locator('main')).toHaveScreenshot('test-1-checkpoint-1.png', {
    maxDiffPixels: 100,
    threshold: 0.2,
  });

  // Select action 5 - changing select value to: 2
  await page.locator('#select-1').selectOption('2');
  await page.waitForTimeout(500); // Wait for UI updates

    // Blur any focused elements to avoid hover states
    await page.evaluate(() => {
      if (document.activeElement && document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
    });
    
    // Small delay to ensure elements are blurred
    await page.waitForTimeout(200);

    // Take screenshot and compare with baseline
    await expect(page).toHaveScreenshot('test-1.png', {
      fullPage: true,
      maxDiffPixels: 100,
      threshold: 0.2,
    });
  });
});
