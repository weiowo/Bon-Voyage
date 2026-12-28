import { defineConfig } from '@playwright/test';

// Read-only checks against the live site. They use the Chrome already on the machine
// (GitHub's Ubuntu runners include it), so there is no browser to download.
export default defineConfig({
  testDir: '.',
  outputDir: '../node_modules/.cache/smoke-results',
  timeout: 45_000,
  expect: { timeout: 20_000 },
  // A failure emails the owner, so one network hiccup should not be enough.
  retries: 2,
  workers: 2,
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? [['list'], ['github']] : 'list',
  use: {
    baseURL: process.env.SMOKE_URL || 'https://bon-voyage-virid.vercel.app',
    channel: 'chrome',
    locale: 'zh-TW',
    contextOptions: { reducedMotion: 'reduce' },
    // Traces and screenshots could show the test account, and this repo is public.
    trace: 'off',
    screenshot: 'off',
  },
});
