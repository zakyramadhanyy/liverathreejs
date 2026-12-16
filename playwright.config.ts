import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests',
  workers: 1,
  timeout: 60_000,
  use: {
    baseURL: 'http://127.0.0.1:4329',
    // the installed Chrome, so no browser download is needed
    channel: 'chrome',
    viewport: { width: 1440, height: 900 },
  },
  webServer: {
    // a plain static server of the build, so the test run owns and stops it
    command: 'npm run build && node scripts/serve.mjs 4329',
    url: 'http://127.0.0.1:4329',
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
