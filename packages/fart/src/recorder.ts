import fs from 'fs';
import path from 'path';
import { EventType, eventWithTime, IncrementalSource, MouseInteractions } from 'rrweb';
import { FartConfig, loadConfig, resolveTestDir } from './config';

// Helper function to check if an element is part of FART UI
function isFartUIElement(elementInfo: any): boolean {
  // PRIMARY CHECK: If the element is inside the fart-recorder-container, skip it
  if (elementInfo.isInFartContainer) {
    return true;
  }

  // FALLBACK CHECKS: For cases where container tracking might not work

  // Direct FART elements
  if (elementInfo.id === 'fart-recorder' || elementInfo.id === 'fart-screenshot' || elementInfo.id === 'fart-recorder-container') {
    return true;
  }

  // SVG icons with 'icon' class (FART UI icons)
  if (elementInfo.tagName === 'svg' && elementInfo.className === 'icon') {
    return true;
  }

  // Child elements of SVG icons (path, rect, circle, etc.) - these often don't have IDs
  if (['path', 'rect', 'circle', 'line', 'polygon', 'polyline', 'ellipse'].includes(elementInfo.tagName) && !elementInfo.id) {
    return true;
  }

  // Any element with FART-related classes
  if (elementInfo.className && elementInfo.className.includes('fart-')) {
    return true;
  }

  // Radix UI tooltip elements (data-state attributes are common in Radix)
  if (elementInfo.attributes && elementInfo.attributes['data-state']) {
    return true;
  }

  // Generic SVG elements without specific identification (likely UI components)
  if (
    elementInfo.tagName === 'svg' &&
    !elementInfo.id &&
    !elementInfo.testId &&
    elementInfo.selector &&
    !elementInfo.selector.includes('#') &&
    !elementInfo.selector.includes('[data-testid')
  ) {
    return true;
  }

  return false;
}

export async function generateVitestTest(data: any, appDir?: string): Promise<string> {
  const { url, events, screenshots = [], testName = 'recorded-test' } = data;

  console.log('📊 Processing recording data:', {
    events: events?.length || 0,
    screenshots: screenshots?.length || 0,
    testName,
  });

  // Load FART configuration from the app directory
  const targetAppDir = appDir || process.env.FART_APP_DIR;
  const { config, configDir } = await loadConfig(undefined, targetAppDir);
  const testsDir = resolveTestDir(config, configDir);

  // Convert rrweb events to meaningful Playwright actions with better selectors
  let actions = '';
  let actionCount = 0;
  let hasIdBasedSelector = false;
  let eventIndex = 0;

  events.forEach((event: eventWithTime) => {
    // Mouse interactions
    if (event.type === EventType.IncrementalSnapshot && event.data.source === IncrementalSource.MouseInteraction) {
      if (event.data.type === MouseInteractions.Click) {
        // Click event - but check if it's a form element that should be handled by Input events
        const elementInfo = extractElementInfoFromEvent(event, events);
        console.log('Extracted element info:', elementInfo);

        // Skip if element info is null or invalid
        if (!elementInfo || !elementInfo.selector) {
          console.warn('⚠️ Skipping click - could not extract element info or selector is missing');
          return;
        }

        // Skip clicks on any FART UI elements (buttons, icons, child elements)
        if (isFartUIElement(elementInfo)) {
          const containerInfo = elementInfo.isInFartContainer ? ' [IN CONTAINER]' : '';
          const parentInfo =
            elementInfo.parentPath && elementInfo.parentPath.length > 0 ? ` [PARENTS: ${elementInfo.parentPath.join(' > ')}]` : '';
          console.log(
            `⏭️ Skipping click on FART UI element: ${elementInfo.tagName}${elementInfo.id ? '#' + elementInfo.id : ''}${
              elementInfo.className ? '.' + elementInfo.className : ''
            }${containerInfo}${parentInfo}`
          );
          return;
        }

        // Skip clicks on form elements that will have corresponding Input events
        if (shouldSkipClickForFormElement(elementInfo, events, event)) {
          console.log(`⏭️ Skipping click on ${elementInfo.tagName} - will be handled by input event`);
          return;
        }

        actionCount++;
        actions += generateClickAction(actionCount, elementInfo);
        if (elementInfo.id || elementInfo.testId) hasIdBasedSelector = true;
      }
    }

    // Input/Form interactions
    else if (event.type === EventType.IncrementalSnapshot && event.data.source === IncrementalSource.Input) {
      // Input events (text, select, checkbox, radio, etc.)
      const elementInfo = extractElementInfoFromEvent(event, events);

      // Skip if element info is null or invalid
      if (!elementInfo || !elementInfo.selector) {
        console.warn('⚠️ Skipping input - could not extract element info or selector is missing');
        return;
      }

      // Skip input events on any FART UI elements
      if (isFartUIElement(elementInfo)) {
        const containerInfo = elementInfo.isInFartContainer ? ' [IN CONTAINER]' : '';
        const parentInfo =
          elementInfo.parentPath && elementInfo.parentPath.length > 0 ? ` [PARENTS: ${elementInfo.parentPath.join(' > ')}]` : '';
        console.log(
          `⏭️ Skipping input on FART UI element: ${elementInfo.tagName}${elementInfo.id ? '#' + elementInfo.id : ''}${
            elementInfo.className ? '.' + elementInfo.className : ''
          }${containerInfo}${parentInfo}`
        );
        return;
      }

      actionCount++;
      const inputAction = generateInputAction(actionCount, elementInfo, event.data);
      if (inputAction) {
        actions += inputAction;
        if (elementInfo.id || elementInfo.testId) hasIdBasedSelector = true;
      }
    }

    // Keyboard interactions
    else if (event.type === EventType.IncrementalSnapshot && event.data.source === IncrementalSource.Input) {
      // Keyboard eventsE
      const keyAction = generateKeyboardAction(event.data);
      if (keyAction) {
        actionCount++;
        actions += keyAction;
      }
    }

    // Check if there's a screenshot checkpoint after this event
    const screenshotCheckpoint = screenshots.find((screenshot: any) => screenshot.eventIndex === eventIndex);
    if (screenshotCheckpoint) {
      actionCount++;
      const checkpointNumber = screenshots.indexOf(screenshotCheckpoint) + 1;
      actions += `\n  // Screenshot checkpoint ${checkpointNumber}`;

      if (screenshotCheckpoint.element && config.playwright?.screenshot?.elementSpecific) {
        actions += ` - Element: ${screenshotCheckpoint.element.selector}`;

        // Use element-specific screenshot instead of full page
        const selector = screenshotCheckpoint.element.selector;
        actions += `\n  // Blur any focused elements to avoid hover states\n`;
        actions += `  await page.evaluate(() => {\n`;
        actions += `    if (document.activeElement && document.activeElement instanceof HTMLElement) {\n`;
        actions += `      document.activeElement.blur();\n`;
        actions += `    }\n`;
        actions += `  });\n`;
        actions += `  await page.waitForTimeout(200);\n`;

        // Generate element locator based on selector type
        let locatorCode = '';
        if (selector && selector.startsWith('text="')) {
          const text = selector.slice(6, -1);
          locatorCode = `page.getByText('${text.replace(/'/g, "\\'")}')`;
        } else if (selector) {
          locatorCode = `page.locator('${selector}')`;
        } else {
          // Fallback to page screenshot if no selector
          locatorCode = 'page';
        }

        if (locatorCode === 'page') {
          // Fallback to full page screenshot
          actions += `  await expect(${locatorCode}).toHaveScreenshot('${testName}-checkpoint-${checkpointNumber}.png', {\n`;
          actions += `    fullPage: true,\n`;
          actions += `    maxDiffPixels: ${config.playwright?.screenshot?.maxDiffPixels || 100},\n`;
          actions += `    threshold: ${config.playwright?.screenshot?.threshold || 0.2},\n`;
          actions += `  });\n\n`;
        } else {
          // Element-specific screenshot
          actions += `  await expect(${locatorCode}).toHaveScreenshot('${testName}-checkpoint-${checkpointNumber}.png', {\n`;
          actions += `    maxDiffPixels: ${config.playwright?.screenshot?.maxDiffPixels || 100},\n`;
          actions += `    threshold: ${config.playwright?.screenshot?.threshold || 0.2},\n`;
          actions += `  });\n\n`;
        }
      } else {
        // No element info, fallback to full page screenshot
        actions += `\n  // Blur any focused elements to avoid hover states\n`;
        actions += `  await page.evaluate(() => {\n`;
        actions += `    if (document.activeElement && document.activeElement instanceof HTMLElement) {\n`;
        actions += `      document.activeElement.blur();\n`;
        actions += `    }\n`;
        actions += `  });\n`;
        actions += `  await page.waitForTimeout(200);\n`;
        actions += `  await expect(page).toHaveScreenshot('${testName}-checkpoint-${checkpointNumber}.png', {\n`;
        actions += `    fullPage: true,\n`;
        actions += `    maxDiffPixels: ${config.playwright?.screenshot?.maxDiffPixels || 100},\n`;
        actions += `    threshold: ${config.playwright?.screenshot?.threshold || 0.2},\n`;
        actions += `  });\n\n`;
      }
    }

    eventIndex++;
  });

  // Validate that we have proper selectors
  if (actionCount > 0 && !hasIdBasedSelector) {
    throw new Error(
      `Test generation failed: Interactive components need unique IDs for reliable testing. Please add id attributes to clickable elements.`
    );
  }

  if (actions.trim() === '') {
    actions = `  // No specific interactions recorded, testing page load\n  await page.waitForLoadState('networkidle');\n\n`;
  }

  const testCode = `import { test, expect } from '@playwright/test';

test.describe('${testName}', () => {
  test('visual test', async ({ page }) => {
    // Navigate to the page
    await page.goto('${config.baseUrl || 'http://localhost:3000'}');

    // Wait for page to load and be stable
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1000); // Extra wait for stability

${actions}    // Blur any focused elements to avoid hover states
    await page.evaluate(() => {
      if (document.activeElement && document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
    });
    
    // Small delay to ensure elements are blurred
    await page.waitForTimeout(200);

    // Take screenshot and compare with baseline
    await expect(page).toHaveScreenshot('${testName}.png', {
      fullPage: ${config.playwright?.screenshot?.fullPage ?? true},
      maxDiffPixels: ${config.playwright?.screenshot?.maxDiffPixels ?? 100},
      threshold: ${config.playwright?.screenshot?.threshold ?? 0.2},
    });
  });
});
`;

  // Create dedicated folder for this test
  const testDir = path.join(testsDir, testName);

  console.log(`📁 Config directory: ${configDir}`);
  console.log(`📁 Tests directory: ${testsDir}`);
  console.log(`📁 Writing test to: ${testDir}`);

  if (!fs.existsSync(testDir)) {
    fs.mkdirSync(testDir, { recursive: true });
  }

  const filePath = path.join(testDir, `${testName}.spec.ts`);
  fs.writeFileSync(filePath, testCode);

  // Generate baseline screenshots with optimized Playwright simulation (only for checkpoints and final)
  await generateOptimizedBaselineScreenshots(config, testDir, events, screenshots, testName);

  console.log(`✅ Test generated: ${filePath}`);
  return filePath;
}

// DEPRECATED: Function to save client-side captured screenshots (no longer used)
/* 
async function saveClientSideScreenshots(testDir: string, screenshots: any[], testName: string, config: FartConfig) {
  const snapshotsDir = path.join(testDir, `${testName}.spec.ts-snapshots`);

  if (!fs.existsSync(snapshotsDir)) {
    fs.mkdirSync(snapshotsDir, { recursive: true });
  }

  for (let i = 0; i < screenshots.length; i++) {
    const screenshot = screenshots[i];

    if (screenshot.screenshotData) {
      try {
        // Extract base64 data from data URL
        const base64Data = screenshot.screenshotData.replace(/^data:image\/png;base64,/, '');
        const browserType = config.playwright?.browser || 'chromium';
        const platformType = config.playwright?.platform || 'darwin';

        // Save checkpoint screenshot
        const checkpointPath = path.join(snapshotsDir, `${testName}-checkpoint-${i + 1}-${browserType}-${platformType}.png`);

        fs.writeFileSync(checkpointPath, base64Data, 'base64');
        console.log(`📸 Saved client-side screenshot: ${checkpointPath}`);

        // Also save element info if available
        if (screenshot.element) {
          const elementInfoPath = path.join(snapshotsDir, `${testName}-checkpoint-${i + 1}-element.json`);
          fs.writeFileSync(elementInfoPath, JSON.stringify(screenshot.element, null, 2));
          console.log(`📄 Saved element info: ${elementInfoPath}`);
        }
      } catch (error) {
        console.error(`❌ Failed to save screenshot ${i + 1}:`, error);
      }
    }
  }
}
*/

// Generate optimized baseline screenshots - only what's needed
async function generateOptimizedBaselineScreenshots(
  config: FartConfig,
  testDir: string,
  events: eventWithTime[],
  screenshots: any[],
  testName: string
) {
  if (!screenshots || screenshots.length === 0) {
    console.log('📸 No screenshot checkpoints to generate, skipping baseline generation');
    return;
  }

  try {
    console.log(`📸 Generating ${screenshots.length} baseline screenshot(s) with optimized Playwright simulation...`);

    const { chromium } = await import('@playwright/test');
    const browser = await chromium.launch({ headless: true });
    const page = await browser.newPage();

    // Navigate to the base URL
    await page.goto(config.baseUrl || 'http://localhost:3000');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1000); // Wait for stability

    // Hide ALL FART UI elements
    await page.evaluate(() => {
      // Hide main FART container
      const fartContainer = document.getElementById('fart-recorder-container');
      if (fartContainer) {
        fartContainer.style.display = 'none';
      }

      // Call global hide function if available
      if (typeof (window as any).fartHideUI === 'function') {
        (window as any).fartHideUI();
      }
    });

    await page.waitForTimeout(200);

    const snapshotsDir = path.join(testDir, `${testName}.spec.ts-snapshots`);
    if (!fs.existsSync(snapshotsDir)) {
      fs.mkdirSync(snapshotsDir, { recursive: true });
    }

    const browserType = config.playwright?.browser || 'chromium';
    const platformType = config.playwright?.platform || 'darwin';

    // Simulate interactions up to each screenshot checkpoint
    let lastEventIndex = -1;

    for (let i = 0; i < screenshots.length; i++) {
      const screenshot = screenshots[i];
      const checkpointEventIndex = screenshot.eventIndex;

      console.log(`📸 Processing checkpoint ${i + 1} at event ${checkpointEventIndex}`);

      // Simulate events from last checkpoint to current checkpoint
      for (let eventIndex = lastEventIndex + 1; eventIndex < checkpointEventIndex && eventIndex < events.length; eventIndex++) {
        const event = events[eventIndex];

        try {
          // Mouse clicks
          if (
            event.type === EventType.IncrementalSnapshot &&
            event.data.source === IncrementalSource.MouseInteraction &&
            event.data.type === MouseInteractions.Click
          ) {
            const elementInfo = extractElementInfoFromEvent(event, events);

            // Skip FART UI elements
            if (!elementInfo || !elementInfo.selector || isFartUIElement(elementInfo)) {
              continue;
            }

            await simulateClickAction(page, eventIndex, elementInfo);
          }

          // Form inputs
          else if (event.type === EventType.IncrementalSnapshot && event.data.source === IncrementalSource.Input) {
            const elementInfo = extractElementInfoFromEvent(event, events);

            // Skip FART UI elements
            if (!elementInfo || !elementInfo.selector || isFartUIElement(elementInfo)) {
              continue;
            }

            await simulateInputAction(page, eventIndex, elementInfo, event.data);
          }
        } catch (error) {
          console.warn(`⚠️ Error simulating event ${eventIndex}:`, error);
          // Continue with other events
        }
      }

      // Take checkpoint screenshot
      const checkpointPath = path.join(snapshotsDir, `${testName}-checkpoint-${i + 1}-${browserType}-${platformType}.png`);

      // Take element-specific screenshot if element selector is available and config allows it
      if (screenshot.element && screenshot.element.selector && config.playwright?.screenshot?.elementSpecific) {
        try {
          // Blur any focused elements to avoid hover states
          await page.evaluate(() => {
            if (document.activeElement && document.activeElement instanceof HTMLElement) {
              document.activeElement.blur();
            }
          });
          await page.waitForTimeout(200);

          const selector = screenshot.element.selector;
          let locator;

          if (selector.startsWith('text="')) {
            const text = selector.slice(6, -1);
            locator = page.getByText(text);
          } else {
            locator = page.locator(selector);
          }

          await locator.screenshot({
            path: checkpointPath,
          });

          console.log(`✅ Element checkpoint ${i + 1} baseline saved: ${checkpointPath}`);
        } catch (error) {
          console.warn(`⚠️ Failed to take element screenshot for checkpoint ${i + 1}, falling back to full page:`, error);
          // Fallback to full page screenshot
          await page.screenshot({
            path: checkpointPath,
            fullPage: config.playwright?.screenshot?.fullPage ?? true,
          });
          console.log(`✅ Fallback checkpoint ${i + 1} baseline saved: ${checkpointPath}`);
        }
      } else {
        // No element info, take full page screenshot
        await page.screenshot({
          path: checkpointPath,
          fullPage: config.playwright?.screenshot?.fullPage ?? true,
        });
        console.log(`✅ Full page checkpoint ${i + 1} baseline saved: ${checkpointPath}`);
      }

      lastEventIndex = checkpointEventIndex - 1;
    }

    // Simulate remaining events for final screenshot
    for (let eventIndex = lastEventIndex + 1; eventIndex < events.length; eventIndex++) {
      const event = events[eventIndex];

      try {
        // Mouse clicks
        if (
          event.type === EventType.IncrementalSnapshot &&
          event.data.source === IncrementalSource.MouseInteraction &&
          event.data.type === MouseInteractions.Click
        ) {
          const elementInfo = extractElementInfoFromEvent(event, events);

          // Skip FART UI elements
          if (!elementInfo || !elementInfo.selector || isFartUIElement(elementInfo)) {
            continue;
          }

          await simulateClickAction(page, eventIndex, elementInfo);
        }

        // Form inputs
        else if (event.type === EventType.IncrementalSnapshot && event.data.source === IncrementalSource.Input) {
          const elementInfo = extractElementInfoFromEvent(event, events);

          // Skip FART UI elements
          if (!elementInfo || !elementInfo.selector || isFartUIElement(elementInfo)) {
            continue;
          }

          await simulateInputAction(page, eventIndex, elementInfo, event.data);
        }
      } catch (error) {
        console.warn(`⚠️ Error simulating final event ${eventIndex}:`, error);
        // Continue with other events
      }
    }

    // Take final screenshot
    await page.evaluate(() => {
      if (document.activeElement && document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
    });
    await page.waitForTimeout(200);

    const finalPath = path.join(snapshotsDir, `${testName}-${browserType}-${platformType}.png`);
    await page.screenshot({
      path: finalPath,
      fullPage: config.playwright?.screenshot?.fullPage ?? true,
    });

    console.log(`✅ Final baseline screenshot saved: ${finalPath}`);
    await browser.close();
  } catch (error) {
    console.error('⚠️ Failed to generate baseline screenshots:', error);
    console.log('💡 You may need to run the test manually to generate baseline screenshots');
  }
}

// DEPRECATED: Simple baseline screenshot function (no longer used)
/*
async function generateSimpleBaselineScreenshot(config: FartConfig, testDir: string, testName: string) {
  try {
    console.log('📸 Generating simple baseline screenshot...');

    const { chromium } = await import('@playwright/test');
    const browser = await chromium.launch({ headless: true });
    const page = await browser.newPage();

    // Navigate to the base URL
    await page.goto(config.baseUrl || 'http://localhost:3000');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1000); // Wait for stability

    // Hide ALL FART UI elements if present
    await page.evaluate(() => {
      // Hide main FART container
      const fartContainer = document.getElementById('fart-recorder-container');
      if (fartContainer) {
        fartContainer.style.display = 'none';
      }

      // Hide individual FART elements (fallback)
      const fartElements = ['fart-recorder', 'fart-screenshot', 'fart-element-selector-overlay'];

      fartElements.forEach((id) => {
        const element = document.getElementById(id);
        if (element) {
          element.style.display = 'none';
        }
      });

      // Hide any elements with FART-related classes
      const fartClassElements = document.querySelectorAll('[class*="fart-"]');
      fartClassElements.forEach((element) => {
        (element as HTMLElement).style.display = 'none';
      });

      // Call global hide function if available
      if (typeof (window as any).fartHideUI === 'function') {
        (window as any).fartHideUI();
      }
    });

    await page.waitForTimeout(200);

    // Take the baseline screenshot
    const browserType = config.playwright?.browser || 'chromium';
    const platformType = config.playwright?.platform || 'darwin';
    const snapshotsDir = path.join(testDir, `${testName}.spec.ts-snapshots`);

    if (!fs.existsSync(snapshotsDir)) {
      fs.mkdirSync(snapshotsDir, { recursive: true });
    }

    const screenshotPath = path.join(snapshotsDir, `${testName}-${browserType}-${platformType}.png`);

    await page.screenshot({
      path: screenshotPath,
      fullPage: config.playwright?.screenshot?.fullPage ?? true,
    });

    console.log(`✅ Simple baseline screenshot saved: ${screenshotPath}`);
    await browser.close();
  } catch (error) {
    console.error('⚠️ Failed to generate simple baseline screenshot:', error);
    console.log('💡 You may need to run the test manually to generate baseline screenshots');
  }
}
*/

// DEPRECATED: This function is no longer used as it's too slow and complex
/* 
async function takeBaselineScreenshot(config: FartConfig, testDir: string, events: eventWithTime[], screenshots: any[], testName: string) {
  try {
    // Use Playwright to capture baseline
    const { chromium } = await import('@playwright/test');
    const browser = await chromium.launch({ headless: true });
    const page = await browser.newPage();

    // Navigate and wait for load
    await page.goto(config.baseUrl || 'http://localhost:3000');
    await page.waitForLoadState('networkidle');

    // Extract and simulate all interactions from events
    let actionCount = 0;
    for (const event of events) {
      try {
        // Mouse clicks
        if (
          event.type === EventType.IncrementalSnapshot &&
          event.data.source === IncrementalSource.MouseInteraction &&
          event.data.type === MouseInteractions.Click
        ) {
          const elementInfo = extractElementInfoFromEvent(event, events);

          // Skip clicks on any FART UI elements during baseline screenshot generation
          if (isFartUIElement(elementInfo)) {
            const containerInfo = elementInfo.isInFartContainer ? ' [IN CONTAINER]' : '';
            const parentInfo =
              elementInfo.parentPath && elementInfo.parentPath.length > 0 ? ` [PARENTS: ${elementInfo.parentPath.join(' > ')}]` : '';
            console.log(
              `⏭️ Skipping click on FART UI element during baseline: ${elementInfo.tagName}${elementInfo.id ? '#' + elementInfo.id : ''}${
                elementInfo.className ? '.' + elementInfo.className : ''
              }${containerInfo}${parentInfo}`
            );
            continue;
          }

          actionCount++;
          await simulateClickAction(page, actionCount, elementInfo);
        }

        // Form inputs
        else if (event.type === EventType.IncrementalSnapshot && event.data.source === IncrementalSource.Input) {
          const elementInfo = extractElementInfoFromEvent(event, events);

          // Skip input events on any FART UI elements during baseline screenshot generation
          if (isFartUIElement(elementInfo)) {
            const containerInfo = elementInfo.isInFartContainer ? ' [IN CONTAINER]' : '';
            const parentInfo =
              elementInfo.parentPath && elementInfo.parentPath.length > 0 ? ` [PARENTS: ${elementInfo.parentPath.join(' > ')}]` : '';
            console.log(
              `⏭️ Skipping input on FART UI element during baseline: ${elementInfo.tagName}${elementInfo.id ? '#' + elementInfo.id : ''}${
                elementInfo.className ? '.' + elementInfo.className : ''
              }${containerInfo}${parentInfo}`
            );
            continue;
          }

          actionCount++;
          await simulateInputAction(page, actionCount, elementInfo, event.data);
        }
      } catch (error) {
        console.error(`Error during action simulation:`, error);
      }
    }

    // Hide the FART recording UI and blur focused elements before taking screenshot
    await page.evaluate(() => {
      // Hide FART UI if present
      if (typeof (window as any).fartHideUI === 'function') {
        (window as any).fartHideUI();
        console.log('🙈 Hiding FART UI for clean screenshot');
      }

      // Blur any focused elements to avoid hover states
      if (document.activeElement && document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
    });

    // Small delay to ensure UI is hidden and elements are blurred
    await page.waitForTimeout(200);

    // Take the baseline screenshot
    const browserType = config.playwright?.browser || 'chromium';
    const platformType = config.playwright?.platform || 'darwin';
    const screenshotPath = path.join(testDir, `${testName}.spec.ts-snapshots`, `${testName}-${browserType}-${platformType}.png`);
    console.log(`📸 Saving baseline screenshot to: ${screenshotPath}`);
    await page.screenshot({
      path: screenshotPath,
      fullPage: config.playwright?.screenshot?.fullPage ?? true,
    });

    console.log(`✅ Baseline screenshot saved to: ${screenshotPath}`);

    // Generate checkpoint baseline screenshots if any exist
    if (screenshots && screenshots.length > 0) {
      console.log(`📸 Generating ${screenshots.length} checkpoint baseline(s)...`);

      for (let i = 0; i < screenshots.length; i++) {
        const screenshot = screenshots[i];
        const checkpointNum = i + 1;

        // Re-simulate actions up to this checkpoint
        let actionCount = 0;
        let eventIndex = 0;

        for (const event of events) {
          if (eventIndex >= screenshot.eventIndex) break;

          try {
            // Mouse clicks
            if (
              event.type === EventType.IncrementalSnapshot &&
              event.data.source === IncrementalSource.MouseInteraction &&
              event.data.type === MouseInteractions.Click
            ) {
              const elementInfo = extractElementInfoFromEvent(event, events);

              // Skip FART UI elements
              if (isFartUIElement(elementInfo)) {
                eventIndex++;
                continue;
              }

              actionCount++;
              await simulateClickAction(page, actionCount, elementInfo);
            }

            // Form inputs
            else if (event.type === EventType.IncrementalSnapshot && event.data.source === IncrementalSource.Input) {
              const elementInfo = extractElementInfoFromEvent(event, events);

              // Skip FART UI elements
              if (isFartUIElement(elementInfo)) {
                eventIndex++;
                continue;
              }

              actionCount++;
              await simulateInputAction(page, actionCount, elementInfo, event.data);
            }
          } catch (error) {
            console.error(`Error during checkpoint ${checkpointNum} simulation:`, error);
          }

          eventIndex++;
        }

        // Hide UI and blur elements before taking checkpoint screenshot
        await page.evaluate(() => {
          if (typeof (window as any).fartHideUI === 'function') {
            (window as any).fartHideUI();
          }
          if (document.activeElement && document.activeElement instanceof HTMLElement) {
            document.activeElement.blur();
          }
        });
        await page.waitForTimeout(200);

        // Take checkpoint baseline screenshot
        const checkpointPath = path.join(
          testDir,
          `${testName}.spec.ts-snapshots`,
          `${testName}-checkpoint-${checkpointNum}-${browserType}-${platformType}.png`
        );
        console.log(`📸 Saving checkpoint ${checkpointNum} baseline to: ${checkpointPath}`);
        await page.screenshot({
          path: checkpointPath,
          fullPage: config.playwright?.screenshot?.fullPage ?? true,
        });
        console.log(`✅ Checkpoint ${checkpointNum} baseline saved`);
      }
    }

    await browser.close();
  } catch (error) {
    console.error('Error taking baseline screenshot:', error);
  }
}
*/

// Helper function to extract element information from rrweb event
function extractElementInfoFromEvent(event: eventWithTime, allEvents: eventWithTime[]): any {
  const elementId = (event.data as any)?.id as number;

  // Find the DOM snapshot that contains this element
  let elementInfo = {
    id: null,
    testId: null,
    tagName: null,
    selector: null,
    attributes: {},
    type: null,
    value: null,
  };

  // Look through all events to find DOM information
  for (const domEvent of allEvents) {
    // Full snapshot event (type 2) contains complete DOM structure
    if (domEvent.type === EventType.FullSnapshot && domEvent.data && domEvent.data.node) {
      const foundElement = findElementInSnapshot(domEvent.data.node, elementId);
      if (foundElement) {
        elementInfo = foundElement;
        break;
      }
    }

    // Incremental snapshot (type 3) with adds
    if (domEvent.type === EventType.IncrementalSnapshot && domEvent.data && (domEvent.data as any).adds) {
      for (const add of (domEvent.data as any)?.adds) {
        const foundElement = findElementInSnapshot(add.node, elementId);
        if (foundElement) {
          elementInfo = foundElement;
          break;
        }
      }
    }
  }

  return elementInfo;
}

// Check if a click event should be skipped because it will be handled by an input event
function shouldSkipClickForFormElement(elementInfo: any, allEvents: any[], clickEvent: any): boolean {
  // Form elements that should use input events instead of clicks
  const formElements = ['select', 'input', 'textarea'];

  if (!formElements.includes(elementInfo.tagName?.toLowerCase())) {
    return false; // Not a form element, don't skip the click
  }

  // For select elements, always skip the click if there's a corresponding input event
  if (elementInfo.tagName?.toLowerCase() === 'select') {
    // Check if there's a corresponding input event for this element
    const hasInputEvent = allEvents.some(
      (event) =>
        event.type === EventType.IncrementalSnapshot &&
        event.data.source === IncrementalSource.Input && // Input source
        event.data.id === clickEvent.data.id
    );

    if (hasInputEvent) {
      console.log(`📝 Found input event for select #${elementInfo.id || elementInfo.tagName}, skipping click`);
      return true;
    }
  }

  // For input elements, only skip for certain types
  if (elementInfo.tagName?.toLowerCase() === 'input') {
    const inputType = elementInfo.attributes?.type?.toLowerCase();

    // Skip clicks for input types that will have input events
    const inputTypesToSkip = ['text', 'email', 'password', 'number', 'tel', 'url', 'search'];

    if (inputTypesToSkip.includes(inputType)) {
      // Check if there's a corresponding input event
      const hasInputEvent = allEvents.some(
        (event) =>
          event.type === EventType.IncrementalSnapshot &&
          event.data.source === IncrementalSource.Input && // Input source
          event.data.id === clickEvent.data.id &&
          (event.data.text || event.data.value) // Has actual input content
      );

      if (hasInputEvent) {
        console.log(`📝 Found input event for input[type="${inputType}"] #${elementInfo.id}, skipping click`);
        return true;
      }
    }
  }

  // For textarea, skip if there's input content
  if (elementInfo.tagName?.toLowerCase() === 'textarea') {
    const hasInputEvent = allEvents.some(
      (event) =>
        event.type === 3 &&
        event.data.source === 5 && // Input source
        event.data.id === clickEvent.data.id &&
        (event.data.text || event.data.value) // Has actual input content
    );

    if (hasInputEvent) {
      console.log(`📝 Found input event for textarea #${elementInfo.id}, skipping click`);
      return true;
    }
  }

  return false; // Don't skip the click
}

// Generate click action code
function generateClickAction(actionCount: number, elementInfo: any): string {
  let action = '';
  const selector = elementInfo.selector;

  // Determine the best description for the action comment
  let selectorDescription = 'selector';
  if (elementInfo.id) {
    selectorDescription = `ID selector: ${elementInfo.id}`;
  } else if (elementInfo.testId) {
    selectorDescription = `test-id: ${elementInfo.testId}`;
  } else if (elementInfo.textContent) {
    selectorDescription = `text: "${elementInfo.textContent}"`;
  } else if (elementInfo.ariaLabel) {
    selectorDescription = `aria-label: "${elementInfo.ariaLabel}"`;
  } else {
    selectorDescription = `selector: ${selector}`;
  }

  action += `  // Click action ${actionCount} - using ${selectorDescription}\n`;

  // Handle different selector types
  if (selector && selector.startsWith('text="')) {
    // Text-based selector
    const text = selector.slice(6, -1); // Remove 'text="' and '"'
    action += `  await page.getByText('${text.replace(/'/g, "\\'")}').click();\n`;
  } else if (selector && selector.includes(':has-text(')) {
    // has-text selector
    action += `  await page.locator('${selector}').click();\n`;
  } else if (selector && selector.includes('>> nth=')) {
    // nth selector
    action += `  await page.locator('${selector}').click();\n`;
  } else if (selector) {
    // Standard selector
    action += `  await page.locator('${selector}').click();\n`;
  } else {
    // Fallback if selector is null
    console.warn('⚠️ Selector is null for click action, using generic locator');
    action += `  // WARNING: Could not determine selector, using generic button locator\n`;
    action += `  await page.locator('button').first().click();\n`;
  }

  action += `  await page.waitForTimeout(500); // Wait for UI updates\n\n`;
  return action;
}

// Generate input action code (text, select, checkbox, radio, etc.)
function generateInputAction(actionCount: number, elementInfo: any, eventData: any): string {
  const inputType = elementInfo.attributes?.type || elementInfo.tagName;
  const inputValue = eventData.text || eventData.value || '';
  const selector = elementInfo.selector;

  let action = '';

  // Helper function to escape values for safe use in comments
  const escapeForComment = (value: string, maxLength: number = 50): string => {
    const truncated = value.substring(0, maxLength);
    return truncated.replace(/\n/g, '\\n').replace(/\r/g, '\\r').replace(/\t/g, '\\t');
  };

  // Convert our selector for Playwright locator usage
  let locatorCode = '';
  if (selector && selector.startsWith('text="')) {
    const text = selector.slice(6, -1);
    locatorCode = `page.getByText('${text.replace(/'/g, "\\'")}')`;
  } else if (selector) {
    locatorCode = `page.locator('${selector}')`;
  } else {
    // Fallback if selector is null
    console.warn('⚠️ Selector is null for input action, using generic locator');
    locatorCode = `page.locator('input').first()`;
  }

  // Handle different input types
  switch (inputType?.toLowerCase()) {
    case 'select':
      action += `  // Select action ${actionCount} - changing select value to: ${escapeForComment(inputValue)}\n`;
      action += `  await ${locatorCode}.selectOption('${inputValue}');\n`;
      break;

    case 'checkbox':
      action += `  // Checkbox action ${actionCount} - ${inputValue ? 'checking' : 'unchecking'} checkbox\n`;
      if (inputValue) {
        action += `  await ${locatorCode}.check();\n`;
      } else {
        action += `  await ${locatorCode}.uncheck();\n`;
      }
      break;

    case 'radio':
      action += `  // Radio action ${actionCount} - selecting radio button with value: ${escapeForComment(inputValue)}\n`;
      action += `  await ${locatorCode}.check();\n`;
      break;

    case 'textarea':
      const escapedValue = escapeForComment(inputValue);
      action += `  // Textarea action ${actionCount} - filling textarea with: ${escapedValue}${inputValue.length > 50 ? '...' : ''}\n`;
      action += `  await ${locatorCode}.fill('${inputValue.replace(/'/g, "\\'").replace(/\n/g, '\\n')}');\n`;
      break;

    case 'text':
    case 'email':
    case 'password':
    case 'number':
    case 'tel':
    case 'url':
    case 'search':
      action += `  // Input action ${actionCount} - filling ${inputType} input with: ${escapeForComment(inputValue)}\n`;
      action += `  await ${locatorCode}.fill('${inputValue.replace(/'/g, "\\'").replace(/\n/g, '\\n')}');\n`;
      break;

    default:
      if (inputValue) {
        action += `  // Input action ${actionCount} - filling input with: ${escapeForComment(inputValue)}\n`;
        action += `  await ${locatorCode}.fill('${inputValue.replace(/'/g, "\\'").replace(/\n/g, '\\n')}');\n`;
      }
      break;
  }

  if (action) {
    action += `  await page.waitForTimeout(500); // Wait for UI updates\n\n`;
  }

  return action;
}

// Generate keyboard action code
function generateKeyboardAction(eventData: any): string {
  const key = eventData.key;
  const code = eventData.code;
  const isKeyDown = eventData.type === 0; // 0 = keydown, 1 = keyup

  // Only process keydown events to avoid duplicates
  if (!isKeyDown) return '';

  // Handle special keys
  const specialKeys: { [key: string]: string } = {
    Enter: 'Enter',
    Tab: 'Tab',
    Escape: 'Escape',
    ArrowUp: 'ArrowUp',
    ArrowDown: 'ArrowDown',
    ArrowLeft: 'ArrowLeft',
    ArrowRight: 'ArrowRight',
    Backspace: 'Backspace',
    Delete: 'Delete',
    Space: 'Space',
  };

  let action = '';

  if (specialKeys[key]) {
    action += `  // Keyboard action - pressing ${key}\n`;
    action += `  await page.keyboard.press('${specialKeys[key]}');\n`;
    action += `  await page.waitForTimeout(200); // Wait for keyboard input\n\n`;
  } else if (key && key.length === 1) {
    // Regular character key
    action += `  // Keyboard action - typing '${key}'\n`;
    action += `  await page.keyboard.type('${key}');\n`;
    action += `  await page.waitForTimeout(100); // Wait for keyboard input\n\n`;
  }

  return action;
}

// Legacy function name for backward compatibility
function extractElementInfoFromClick(clickEvent: any, allEvents: any[]): any {
  return extractElementInfoFromEvent(clickEvent, allEvents);
}

// Original extractElementInfoFromClick function (now replaced above)
function _extractElementInfoFromClick_legacy(clickEvent: any, allEvents: any[]): any {
  return extractElementInfoFromEvent(clickEvent, allEvents);
}

// Recursively search through DOM snapshot to find element by ID
function findElementInSnapshot(node: any, targetId: number, parentPath: string[] = []): any | null {
  if (node.id === targetId) {
    // Extract useful attributes
    const attributes = node.attributes || {};
    const id = findAttributeValue(attributes, 'id');
    const testId = findAttributeValue(attributes, 'data-testid');
    const className = findAttributeValue(attributes, 'class');
    const textContent = getTextContent(node);
    const ariaLabel = findAttributeValue(attributes, 'aria-label');
    const role = findAttributeValue(attributes, 'role');
    const placeholder = findAttributeValue(attributes, 'placeholder');

    // Check if this element or any parent has the fart-recorder-container ID
    const currentId = findAttributeValue(attributes, 'id');
    const isInFartContainer = currentId === 'fart-recorder-container' || parentPath.includes('fart-recorder-container');

    const elementInfo = {
      id: id,
      testId: testId,
      tagName: node.tagName?.toLowerCase(),
      attributes: attributes,
      type: findAttributeValue(attributes, 'type'),
      value: findAttributeValue(attributes, 'value'),
      textContent: textContent,
      ariaLabel: ariaLabel,
      role: role,
      placeholder: placeholder,
      className: className,
      selector: '', // Will be set below
      isInFartContainer: isInFartContainer, // Add this information
      parentPath: parentPath, // Add parent path for debugging
    };

    // Generate selector after we have all the information
    elementInfo.selector = buildSelector(elementInfo);

    return elementInfo;
  }

  // Search children, adding current element's ID to the parent path
  if (node.childNodes) {
    const currentNodeId = findAttributeValue(node.attributes, 'id');
    const newParentPath = currentNodeId ? [...parentPath, currentNodeId] : parentPath;

    for (const child of node.childNodes) {
      const found = findElementInSnapshot(child, targetId, newParentPath);
      if (found) return found;
    }
  }

  return null;
}

// Extract text content from a node
function getTextContent(node: any): string | null {
  if (node.type === 3) {
    // Text node
    return node.textContent || node.data || null;
  }

  // For element nodes, get direct text children (first level only to avoid too much text)
  if (node.childNodes) {
    const textParts: string[] = [];
    for (const child of node.childNodes) {
      if (child.type === 3 && child.textContent) {
        // Direct text children only
        textParts.push(child.textContent.trim());
      }
    }
    const text = textParts.join(' ').trim();
    return text.length > 0 && text.length < 50 ? text : null; // Avoid very long text
  }

  return null;
}

// Helper to find attribute value from rrweb attribute format
function findAttributeValue(attributes: any, attrName: string): string | null {
  if (Array.isArray(attributes)) {
    // rrweb stores attributes as [key, value, key, value, ...]
    for (let i = 0; i < attributes.length; i += 2) {
      if (attributes[i] === attrName) {
        return attributes[i + 1];
      }
    }
  } else if (typeof attributes === 'object') {
    return attributes[attrName] || null;
  }
  return null;
}

// Build a specific selector using all available element information
function buildSelector(elementInfo: any): string {
  const { tagName, id, testId, textContent, ariaLabel, role, placeholder, className, type } = elementInfo;

  // 1. Highest priority: ID selector
  if (id) {
    return `#${id}`;
  }

  // 2. Second priority: data-testid selector
  if (testId) {
    return `[data-testid="${testId}"]`;
  }

  // 3. Text-based selectors for clickable elements
  if (textContent && textContent.length > 0 && textContent.length < 30) {
    // For buttons, links, and other interactive elements, text is very specific
    if (['button', 'a', 'span', 'div'].includes(tagName)) {
      // Use getByText approach - more reliable than contains
      return `text="${textContent.replace(/"/g, '\\"')}"`;
    }
  }

  // 4. Aria-label selector (great for accessibility)
  if (ariaLabel) {
    return `[aria-label="${ariaLabel.replace(/"/g, '\\"')}"]`;
  }

  // 5. Role + text combination
  if (role && textContent) {
    return `[role="${role}"]:has-text("${textContent.replace(/"/g, '\\"')}")`;
  }

  // 6. Placeholder for input elements
  if (placeholder && ['input', 'textarea'].includes(tagName)) {
    return `${tagName}[placeholder="${placeholder.replace(/"/g, '\\"')}"]`;
  }

  // 7. Type attribute for inputs
  if (type && tagName === 'input') {
    if (['text', 'email', 'password', 'number', 'checkbox', 'radio'].includes(type)) {
      return `input[type="${type}"]`;
    }
  }

  // 8. Class-based selector
  if (className) {
    const firstClass = className.split(' ')[0];
    if (firstClass) {
      return `${tagName}.${firstClass}`;
    }
  }

  // 9. Last resort: try to use a more specific approach than bare tag name
  if (['div', 'span', 'section', 'article'].includes(tagName)) {
    // For generic elements, try to be more specific by suggesting text-based alternatives
    if (textContent) {
      return `${tagName}:has-text("${textContent.replace(/"/g, '\\"')}")`;
    }

    // If it's a very generic element, at least warn about it
    console.warn(`⚠️ Generated generic selector for ${tagName} - consider adding an ID or data-testid for better reliability`);
    return `${tagName} >> nth=0`; // Use first occurrence to avoid strict mode violations
  }

  // 10. For other elements, the tag name might be specific enough
  return tagName || 'unknown';
}

// Simulate click action for baseline screenshot
async function simulateClickAction(page: any, actionCount: number, elementInfo: any) {
  try {
    const selector = elementInfo.selector;
    let locator;

    // Handle different selector types
    if (selector && selector.startsWith('text="')) {
      const text = selector.slice(6, -1);
      locator = page.getByText(text);
      console.log(`✅ Simulated click ${actionCount} on text "${text}" for baseline screenshot`);
    } else if (selector) {
      locator = page.locator(selector);
      console.log(`✅ Simulated click ${actionCount} on ${selector} for baseline screenshot`);
    } else {
      console.warn(`⚠️ Null selector for click ${actionCount}, using fallback`);
      locator = page.locator('button').first();
    }

    await locator.click();
    await page.waitForTimeout(500);
  } catch (error) {
    console.error(`Error during click ${actionCount}:`, error);
    // Try fallback approach
    try {
      if (elementInfo.id) {
        await page.locator(`#${elementInfo.id}`).click();
        console.log(`✅ Fallback: Used ID selector for click ${actionCount}`);
      } else {
        await page
          .locator(elementInfo.tagName || 'button')
          .first()
          .click();
        console.log(`⚠️ Fallback: Used generic selector for click ${actionCount}`);
      }
    } catch (fallbackError) {
      console.error(`Failed to simulate click ${actionCount} even with fallback:`, fallbackError);
    }
  }
}

// Simulate input action for baseline screenshot
async function simulateInputAction(page: any, actionCount: number, elementInfo: any, eventData: any) {
  const inputType = elementInfo.attributes?.type || elementInfo.tagName;
  const inputValue = eventData.text || eventData.value || '';
  const selector = elementInfo.selector;

  // Create locator based on selector type
  let locator;
  if (selector && selector.startsWith('text="')) {
    const text = selector.slice(6, -1);
    locator = page.getByText(text);
  } else if (selector) {
    locator = page.locator(selector);
  } else {
    console.warn(`⚠️ Null selector for input action, using fallback`);
    locator = page.locator('input').first();
  }

  try {
    switch (inputType?.toLowerCase()) {
      case 'select':
        await locator.selectOption(inputValue);
        console.log(`✅ Simulated select ${actionCount} on ${selector} with value: ${inputValue}`);
        break;

      case 'checkbox':
        if (inputValue) {
          await locator.check();
        } else {
          await locator.uncheck();
        }
        console.log(`✅ Simulated checkbox ${actionCount} on ${selector}: ${inputValue ? 'checked' : 'unchecked'}`);
        break;

      case 'radio':
        await locator.check();
        console.log(`✅ Simulated radio ${actionCount} on ${selector}`);
        break;

      case 'textarea':
      case 'text':
      case 'email':
      case 'password':
      case 'number':
      case 'tel':
      case 'url':
      case 'search':
        await locator.fill(inputValue);
        console.log(
          `✅ Simulated input ${actionCount} on ${selector} with value: ${inputValue.substring(0, 50)}${
            inputValue.length > 50 ? '...' : ''
          }`
        );
        break;

      default:
        if (inputValue) {
          await locator.fill(inputValue);
          console.log(`✅ Simulated input ${actionCount} on ${selector} with value: ${inputValue}`);
        }
        break;
    }
    await page.waitForTimeout(500);
  } catch (error) {
    console.error(`Error during input action ${actionCount}:`, error);
    // Try fallback with ID if available
    try {
      if (elementInfo.id) {
        const fallbackLocator = page.locator(`#${elementInfo.id}`);
        switch (inputType?.toLowerCase()) {
          case 'select':
            await fallbackLocator.selectOption(inputValue);
            break;
          case 'checkbox':
          case 'radio':
            if (inputValue) await fallbackLocator.check();
            else await fallbackLocator.uncheck();
            break;
          default:
            if (inputValue) await fallbackLocator.fill(inputValue);
            break;
        }
        console.log(`✅ Fallback: Used ID selector for input ${actionCount}`);
      }
    } catch (fallbackError) {
      console.error(`Failed to simulate input ${actionCount} even with fallback:`, fallbackError);
    }
  }
}

// DEPRECATED: Keyboard simulation function (already commented out)
// Simulate keyboard action for baseline screenshot
// async function simulateKeyboardAction(page: any, eventData: any) {
//   const key = eventData.key;

//   // Handle special keys
//   const specialKeys: { [key: string]: string } = {
//     Enter: 'Enter',
//     Tab: 'Tab',
//     Escape: 'Escape',
//     ArrowUp: 'ArrowUp',
//     ArrowDown: 'ArrowDown',
//     ArrowLeft: 'ArrowLeft',
//     ArrowRight: 'ArrowRight',
//     Backspace: 'Backspace',
//     Delete: 'Delete',
//     Space: 'Space',
//   };

//   try {
//     if (specialKeys[key]) {
//       await page.keyboard.press(specialKeys[key]);
//       console.log(`✅ Simulated keyboard press: ${key}`);
//       await page.waitForTimeout(200);
//     } else if (key && key.length === 1) {
//       await page.keyboard.type(key);
//       console.log(`✅ Simulated keyboard type: ${key}`);
//       await page.waitForTimeout(100);
//     }
//   } catch (error) {
//     console.error(`Error during keyboard action:`, error);
//   }
// }
