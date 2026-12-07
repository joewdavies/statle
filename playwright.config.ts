import { defineConfig, devices } from '@playwright/test';

const port = Number(process.env.E2E_PORT ?? 4321);
// Set PW_CHANNEL=msedge to use an installed browser instead of Playwright's.
const channel = process.env.PW_CHANNEL;

const device = (name: string) => ({
  ...devices[name]!,
  defaultBrowserType: 'chromium' as const,
  channel,
});

export default defineConfig({
  testDir: 'tests/visual',
  fullyParallel: true,
  retries: 1,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  snapshotPathTemplate:
    '{testDir}/__screenshots__/{platform}/{projectName}/{arg}{ext}',
  expect: {
    // Pixel for pixel: this proves a refactor changed nothing.
    toHaveScreenshot: { animations: 'disabled', maxDiffPixels: 0 },
  },
  use: {
    baseURL: `http://localhost:${port}/statle/`,
    timezoneId: 'Europe/Madrid',
    locale: 'en-GB',
    contextOptions: { reducedMotion: 'reduce' },
  },
  projects: [
    { name: 'iphone', use: device('iPhone 13') },
    { name: 'pixel', use: device('Pixel 7') },
    { name: 'desktop', use: device('Desktop Chrome') },
  ],
  webServer: {
    command: `npm run preview -- --port ${port} --strictPort`,
    url: `http://localhost:${port}/statle/`,
    reuseExistingServer: !process.env.CI,
  },
});
