import { test, expect } from '@playwright/test';

test.describe('test-all', () => {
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

  // Click action 3 - using ID selector: button-1
  await page.locator('#button-1').click();
  await page.waitForTimeout(500); // Wait for UI updates

  // Select action 4 - changing select value to: 2
  await page.locator('#select-1').selectOption('2');
  await page.waitForTimeout(500); // Wait for UI updates

  // Click action 5 - using selector: main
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
  await expect(page.locator('main')).toHaveScreenshot('test-all-checkpoint-1.png', {
    maxDiffPixels: 100,
    threshold: 0.2,
  });

  // Input action 7 - filling text input with: sadsad
  await page.locator('#text-input-1').fill('sadsad');
  await page.waitForTimeout(500); // Wait for UI updates

  // Input action 8 - filling email input with: s
  await page.locator('#email-input-1').fill('s');
  await page.waitForTimeout(500); // Wait for UI updates

  // Input action 9 - filling email input with: shlior777@gmail.com
  await page.locator('#email-input-1').fill('shlior777@gmail.com');
  await page.waitForTimeout(500); // Wait for UI updates

  // Click action 10 - using selector: main
  await page.locator('main').click();
  await page.waitForTimeout(500); // Wait for UI updates


  // Screenshot checkpoint 2 - Element: main
  // Blur any focused elements to avoid hover states
  await page.evaluate(() => {
    if (document.activeElement && document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  });
  await page.waitForTimeout(200);
  await expect(page.locator('main')).toHaveScreenshot('test-all-checkpoint-2.png', {
    maxDiffPixels: 100,
    threshold: 0.2,
  });

  // Input action 12 - filling number input with: 3
  await page.locator('#number-input-1').fill('3');
  await page.waitForTimeout(500); // Wait for UI updates

  // Click action 13 - using ID selector: textarea-1
  await page.locator('#textarea-1').click();
  await page.waitForTimeout(500); // Wait for UI updates

  // Click action 14 - using ID selector: checkbox-1
  await page.locator('#checkbox-1').click();
  await page.waitForTimeout(500); // Wait for UI updates

  // Checkbox action 15 - checking checkbox
  await page.locator('#checkbox-1').check();
  await page.waitForTimeout(500); // Wait for UI updates

  // Click action 16 - using ID selector: file-upload-1
  await page.locator('#file-upload-1').click();
  await page.waitForTimeout(500); // Wait for UI updates

  // File upload action 17 - uploading: replicate-prediction-6wmc4r0rxdrg80ct8wmtrv3th8.png
  await page.locator('#file-upload-1').setInputFiles(__dirname + '/uploads/replicate-prediction-6wmc4r0rxdrg80ct8wmtrv3th8.png');
  await page.waitForTimeout(500); // Wait for upload processing

  // Click action 18 - using selector: main
  await page.locator('main').click();
  await page.waitForTimeout(500); // Wait for UI updates

  // Click action 19 - using selector: div >> nth=0
  await page.locator('div >> nth=0').click();
  await page.waitForTimeout(500); // Wait for UI updates


  // Screenshot checkpoint 3 - Element: main
  // Blur any focused elements to avoid hover states
  await page.evaluate(() => {
    if (document.activeElement && document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  });
  await page.waitForTimeout(200);
  await expect(page.locator('main')).toHaveScreenshot('test-all-checkpoint-3.png', {
    maxDiffPixels: 100,
    threshold: 0.2,
  });

  // Click action 21 - using selector: div >> nth=0
  await page.locator('div >> nth=0').click();
  await page.waitForTimeout(500); // Wait for UI updates

  // Click action 22 - using ID selector: radio-2
  await page.locator('#radio-2').click();
  await page.waitForTimeout(500); // Wait for UI updates

  // Radio action 23 - selecting radio button with value: option2
  await page.locator('#radio-2').check();
  await page.waitForTimeout(500); // Wait for UI updates

  // Radio action 24 - selecting radio button with value: option1
  await page.locator('#radio-1').check();
  await page.waitForTimeout(500); // Wait for UI updates

  // Radio action 25 - selecting radio button with value: option3
  await page.locator('#radio-3').check();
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
    await expect(page).toHaveScreenshot('test-all.png', {
      fullPage: true,
      maxDiffPixels: 100,
      threshold: 0.2,
    });
  });
});
