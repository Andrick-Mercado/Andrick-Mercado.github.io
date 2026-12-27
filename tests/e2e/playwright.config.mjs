import { defineConfig } from '@playwright/test';
import { PORT } from './env.mjs';

const baseURL = `http://127.0.0.1:${PORT}`;
// Set only when the browser that Playwright expects is not installed.
const executablePath = process.env.E2E_CHROMIUM || undefined;

export default defineConfig({
  testDir: './specs',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: Number(process.env.E2E_WORKERS || 4),
  timeout: 45_000,
  expect: { timeout: 10_000 },
  reporter: process.env.CI ? [['list'], ['github']] : 'list',
  use: {
    baseURL,
    actionTimeout: 10_000,
    launchOptions: { executablePath },
    screenshot: 'only-on-failure',
    serviceWorkers: 'block',
    // Keeps fades and transitions from changing what is measured.
    contextOptions: { reducedMotion: 'reduce' },
  },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1440, height: 900 } } },
    {
      name: 'mobile',
      // These specs do not depend on the viewport.
      testIgnore: /static\.spec/,
      use: { viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
    },
  ],
  webServer: { command: 'node server.mjs', url: baseURL, reuseExistingServer: false },
});
