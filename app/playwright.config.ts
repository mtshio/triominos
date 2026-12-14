import { defineConfig, devices } from '@playwright/test'

// Locally the preinstalled Chromium may not match this Playwright version:
// set PW_CHROMIUM_PATH to use it. CI leaves it unset.
const executablePath = process.env.PW_CHROMIUM_PATH
const launchOptions = executablePath ? { executablePath } : {}

export default defineConfig({
  testDir: './e2e',
  forbidOnly: !!process.env.CI,
  reporter: 'list',
  use: { baseURL: 'http://localhost:4173', reducedMotion: 'reduce' },
  webServer: {
    command: 'npm run build && npm run preview -- --port 4173 --strictPort',
    url: 'http://localhost:4173/triominos/',
    reuseExistingServer: !process.env.CI,
  },
  projects: [
    {
      name: 'ipad',
      use: {
        ...devices['iPad Pro 11'],
        browserName: 'chromium',
        launchOptions,
      },
    },
    {
      name: 'phone',
      use: {
        ...devices['iPhone 15'],
        browserName: 'chromium',
        launchOptions,
      },
    },
    {
      name: 'desktop',
      use: {
        ...devices['Desktop Chrome'],
        browserName: 'chromium',
        viewport: { width: 1280, height: 800 },
        launchOptions,
      },
    },
  ],
})
