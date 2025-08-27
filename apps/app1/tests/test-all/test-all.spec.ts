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

  // Select action 3 - changing select value to: 2
  await page.locator('#select-1').selectOption('2');
  await page.waitForTimeout(500); // Wait for UI updates

  // Click action 4 - using selector: main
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

  // Input action 6 - filling text input with: 1
  await page.locator('#text-input-1').fill('1');
  await page.waitForTimeout(500); // Wait for UI updates

  // Input action 7 - filling text input with: 12
  await page.locator('#text-input-1').fill('12');
  await page.waitForTimeout(500); // Wait for UI updates

  // Input action 8 - filling text input with: 123
  await page.locator('#text-input-1').fill('123');
  await page.waitForTimeout(500); // Wait for UI updates

  // Input action 9 - filling text input with: 1232
  await page.locator('#text-input-1').fill('1232');
  await page.waitForTimeout(500); // Wait for UI updates

  // Input action 10 - filling text input with: 12321
  await page.locator('#text-input-1').fill('12321');
  await page.waitForTimeout(500); // Wait for UI updates

  // Input action 11 - filling text input with: 123213
  await page.locator('#text-input-1').fill('123213');
  await page.waitForTimeout(500); // Wait for UI updates

  // Input action 12 - filling text input with: 1232131
  await page.locator('#text-input-1').fill('1232131');
  await page.waitForTimeout(500); // Wait for UI updates

  // Input action 13 - filling email input with: s
  await page.locator('#email-input-1').fill('s');
  await page.waitForTimeout(500); // Wait for UI updates

  // Input action 14 - filling email input with: sa
  await page.locator('#email-input-1').fill('sa');
  await page.waitForTimeout(500); // Wait for UI updates

  // Input action 15 - filling email input with: sad
  await page.locator('#email-input-1').fill('sad');
  await page.waitForTimeout(500); // Wait for UI updates

  // Input action 16 - filling email input with: sada
  await page.locator('#email-input-1').fill('sada');
  await page.waitForTimeout(500); // Wait for UI updates

  // Input action 17 - filling email input with: sadas
  await page.locator('#email-input-1').fill('sadas');
  await page.waitForTimeout(500); // Wait for UI updates

  // Input action 18 - filling number input with: 2
  await page.locator('#number-input-1').fill('2');
  await page.waitForTimeout(500); // Wait for UI updates

  // Input action 19 - filling number input with: 22
  await page.locator('#number-input-1').fill('22');
  await page.waitForTimeout(500); // Wait for UI updates

  // Input action 20 - filling number input with: 222
  await page.locator('#number-input-1').fill('222');
  await page.waitForTimeout(500); // Wait for UI updates

  // Click action 21 - using selector: main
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

  // Textarea action 23 - filling textarea with: a
  await page.locator('#textarea-1').fill('a');
  await page.waitForTimeout(500); // Wait for UI updates

  // Textarea action 24 - filling textarea with: as
  await page.locator('#textarea-1').fill('as');
  await page.waitForTimeout(500); // Wait for UI updates

  // Textarea action 25 - filling textarea with: asd
  await page.locator('#textarea-1').fill('asd');
  await page.waitForTimeout(500); // Wait for UI updates

  // Textarea action 26 - filling textarea with: asda
  await page.locator('#textarea-1').fill('asda');
  await page.waitForTimeout(500); // Wait for UI updates

  // Textarea action 27 - filling textarea with: asdas
  await page.locator('#textarea-1').fill('asdas');
  await page.waitForTimeout(500); // Wait for UI updates

  // Textarea action 28 - filling textarea with: asdasd
  await page.locator('#textarea-1').fill('asdasd');
  await page.waitForTimeout(500); // Wait for UI updates

  // Textarea action 29 - filling textarea with: asdasda
  await page.locator('#textarea-1').fill('asdasda');
  await page.waitForTimeout(500); // Wait for UI updates

  // Textarea action 30 - filling textarea with: asdasdas
  await page.locator('#textarea-1').fill('asdasdas');
  await page.waitForTimeout(500); // Wait for UI updates

  // Textarea action 31 - filling textarea with: asdasdasd
  await page.locator('#textarea-1').fill('asdasdasd');
  await page.waitForTimeout(500); // Wait for UI updates


  // Screenshot checkpoint 3 - Element: #textarea-1
  // Blur any focused elements to avoid hover states
  await page.evaluate(() => {
    if (document.activeElement && document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  });
  await page.waitForTimeout(200);
  await expect(page.locator('#textarea-1')).toHaveScreenshot('test-all-checkpoint-3.png', {
    maxDiffPixels: 100,
    threshold: 0.2,
  });

  // Click action 33 - using ID selector: checkbox-1
  await page.locator('#checkbox-1').click();
  await page.waitForTimeout(500); // Wait for UI updates

  // Checkbox action 34 - checking checkbox
  await page.locator('#checkbox-1').check();
  await page.waitForTimeout(500); // Wait for UI updates

  // Click action 35 - using ID selector: radio-2
  await page.locator('#radio-2').click();
  await page.waitForTimeout(500); // Wait for UI updates

  // Radio action 36 - selecting radio button with value: option2
  await page.locator('#radio-2').check();
  await page.waitForTimeout(500); // Wait for UI updates

  // Radio action 37 - selecting radio button with value: option1
  await page.locator('#radio-1').check();
  await page.waitForTimeout(500); // Wait for UI updates

  // Radio action 38 - selecting radio button with value: option3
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
