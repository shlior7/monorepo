import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    testTimeout: 60000,
    hookTimeout: 60000,
    teardownTimeout: 10000,
    // Exclude Playwright tests from vitest - they should run with Playwright
    exclude: [
      '**/node_modules/**',
      '**/dist/**',
      '**/tests/**', // Exclude the tests directory where Playwright tests are stored
      '**/.{idea,git,cache,output,temp}/**',
      '**/{karma,rollup,webpack,vite,vitest,jest,ava,babel,nyc,cypress,tsup,build}.config.*',
    ],
    // Include only vitest test files (you can add more patterns if needed)
    include: ['**/*.{test,spec}.{js,mjs,cjs,ts,mts,cts,jsx,tsx}'],
  },
});
