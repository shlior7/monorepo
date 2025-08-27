/** @type {import('fart').FartConfig} */
const config = {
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
      // When true, takes screenshots of specific elements when available
      elementSpecific: true,
    },
  },

  // Recording server settings
  server: {
    port: 3001,
    host: 'localhost',
  },
};

module.exports = config;
