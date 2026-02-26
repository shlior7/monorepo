# 🎯 FART - Frontend Action Recording Testkit

**FART** _(Frontend UI Recording Testkit)_ is a powerful tool that records user interactions on your web application and automatically generates Playwright visual tests.

## 🚀 Features

- **🎬 Record user interactions** - Click, type, select, and more
- **📸 Automatic screenshot baselines** - Generate pixel-perfect visual tests
- **🧪 Smart test generation** - Creates clean, maintainable Playwright tests
- **⚙️ Configurable** - Customize paths, browsers, and test settings
- **🔥 Hot Module Reload** - Development server with live reloading
- **📦 NPM Package** - Use in any project

## 📦 Installation

```bash
npm install fart
# or
yarn add fart
```

## ⚙️ Configuration

Create a `fart.config.ts` file in your project root:

```typescript
import { FartConfig } from 'fart';

const config: FartConfig = {
  // Directory where test files will be generated (relative to this config file)
  testDir: './tests',

  // Base URL of your application for recording
  baseUrl: 'http://localhost:3000',

  // Playwright settings
  playwright: {
    browser: 'chromium', // 'chromium' | 'firefox' | 'webkit'
    platform: 'darwin', // or 'linux', 'win32'
    screenshot: {
      fullPage: true,
      maxDiffPixels: 100,
      threshold: 0.2,
    },
  },

  // Recording server settings
  server: {
    port: 3001,
    host: 'localhost',
  },

  // Timing configuration for test execution (NEW!)
  timing: {
    minTimeout: 100, // Minimum timeout between actions (prevents too-fast replays)
    minScreenshotDelay: 200, // Minimum delay before screenshots
    timingMultiplier: 1.0, // Multiplier for recorded timing (1.0 = exact, >1.0 = slower)
    maxTimeout: 10000, // Maximum timeout cap (prevents excessive waits)
  },
};

export default config;
```

### ⏱️ Dynamic Timing

FART now records the actual time between your actions and uses those timings when generating tests! This means:

- **Realistic tests**: Tests wait the same amount of time you waited during recording
- **No flaky timeouts**: No more guessing hardcoded values like `waitForTimeout(500)`
- **Configurable**: Set minimum/maximum bounds and timing multipliers to adjust speed
- **Automatic**: Works out-of-the-box, no special configuration needed

Example: If you wait 2 seconds for an animation to complete during recording, the generated test will automatically include `await page.waitForTimeout(2000)` at that point.

````

## 🎬 Usage

### Quick Start

1. **Add FART to your development setup:**

```javascript
// In your app's development entry point (e.g., Next.js layout, Vite main, etc.)
if (process.env.RECORD_VISUAL === 'true') {
  require('fart/dist/inject.js');
}
```

2. **Start development with recording enabled:**

```bash
# This automatically starts both FART server AND your dev server with recording enabled
fart dev

# Or add to package.json:
# "scripts": {
#   "dev:record": "fart dev"
# }
```

The `fart dev` command automatically:
- ✅ Starts the FART recording server on port 3001
- ✅ Detects your package manager (yarn/npm/pnpm)
- ✅ Runs your `dev` script with `RECORD_VISUAL=true`
- ✅ Handles cleanup when you stop the server

3. **Record your interactions:**
   - Open your app in the browser
   - Click the red recording button (bottom right)
   - Interact with your UI
   - Click stop when done
   - Enter a test name

4. **Run your tests:**

```bash
npx playwright test
```

### Advanced Usage

If your dev command is not called `dev` or you need a custom command:

```bash
fart dev --dev-command "npm run start:dev"
```

## 📁 Generated Test Structure

FART creates organized test files:

```
tests/
├── my-test-1/
│   ├── my-test-1.spec.ts                 # Playwright test
│   └── my-test-1.spec.ts-snapshots/
│       └── my-test-1-chromium-darwin.png # Baseline screenshot
└── my-test-2/
    ├── my-test-2.spec.ts
    └── my-test-2.spec.ts-snapshots/
        └── my-test-2-chromium-darwin.png
```

## 🎯 Generated Test Example

```typescript
import { test, expect } from '@playwright/test';

test.describe('user-signup-flow', () => {
  test('visual test', async ({ page }) => {
    // Navigate to the page
    await page.goto('http://localhost:3000');

    // Wait for page to load and be stable
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1000);

    // Fill email input
    await page.locator('#email-input').fill('user@example.com');
    await page.waitForTimeout(500);

    // Select country dropdown
    await page.locator('#country-select').selectOption('US');
    await page.waitForTimeout(500);

    // Check terms checkbox
    await page.locator('#terms-checkbox').check();
    await page.waitForTimeout(500);

    // Click submit button
    await page.locator('#submit-button').click();
    await page.waitForTimeout(500);

    // Take screenshot and compare with baseline
    await expect(page).toHaveScreenshot('user-signup-flow.png', {
      fullPage: true,
      maxDiffPixels: 100,
      threshold: 0.2,
    });
  });
});
```

## 🔧 Configuration Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `testDir` | `string` | `'./tests'` | Directory for generated tests |
| `baseUrl` | `string` | `'http://localhost:3000'` | Application URL |
| `playwright.browser` | `'chromium' \| 'firefox' \| 'webkit'` | `'chromium'` | Browser engine |
| `playwright.platform` | `string` | `process.platform` | Platform for snapshots |
| `playwright.screenshot.fullPage` | `boolean` | `true` | Capture full page |
| `playwright.screenshot.maxDiffPixels` | `number` | `100` | Max pixel differences |
| `playwright.screenshot.threshold` | `number` | `0.2` | Comparison threshold |
| `server.port` | `number` | `3001` | Recording server port |
| `server.host` | `string` | `'localhost'` | Recording server host |

## 📝 Scripts

Add these scripts to your `package.json`:

```json
{
  "scripts": {
    "test:record": "fart dev",
    "test:visual": "playwright test",
    "test:visual:ui": "playwright test --ui"
  }
}
```

## 🎭 Supported Interactions

- ✅ **Clicks** - Buttons, links, any clickable elements
- ✅ **Text Input** - Input fields, textareas
- ✅ **Form Controls** - Select dropdowns, checkboxes, radio buttons
- ✅ **Keyboard Events** - Special keys, text typing
- ✅ **Smart Element Detection** - Uses IDs and test-ids for reliable selectors

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📄 License

MIT
````
