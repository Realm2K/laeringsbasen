import { defineConfig, devices } from '@playwright/test'

// Lokalt i en sandkasse uden browser-download: PW_CHROME=/usr/bin/google-chrome
const executablePath = process.env.PW_CHROME || undefined
const launchOptions = executablePath ? { executablePath } : {}
const PORT = 4318

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 60_000,
  expect: { timeout: 8_000 },
  fullyParallel: true,
  workers: process.env.CI ? 2 : 4,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list']],
  use: {
    baseURL: `http://localhost:${PORT}/`,
    locale: 'da-DK',
    timezoneId: 'Europe/Copenhagen',
    trace: 'retain-on-failure',
    // stabile klik (ingen hoppende animationer) – tester samtidig reduceret bevægelse
    reducedMotion: 'reduce',
    launchOptions,
  },
  webServer: {
    command: `npx vite preview --port ${PORT} --strictPort`,
    port: PORT,
    reuseExistingServer: !process.env.CI,
  },
  projects: [
    {
      name: 'ipad-liggende',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1024, height: 768 }, hasTouch: true, isMobile: false, deviceScaleFactor: 1 },
    },
    {
      name: 'ipad-staaende',
      use: { ...devices['Desktop Chrome'], viewport: { width: 768, height: 1024 }, hasTouch: true, deviceScaleFactor: 1 },
    },
    { name: 'laptop', use: { ...devices['Desktop Chrome'], viewport: { width: 1366, height: 768 }, deviceScaleFactor: 1 } },
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 }, testMatch: /screens\.spec\.ts/ },
  ],
})
