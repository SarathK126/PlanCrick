import { defineConfig, devices } from '@playwright/test'

// Needs the backend running with an empty database, on the address that the site was built for.
export default defineConfig({
  testDir: 'e2e',
  workers: 1,
  retries: 0,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:5173',
    screenshot: 'only-on-failure',
    launchOptions: { executablePath: process.env.CHROME_PATH || undefined },
  },
  webServer: { command: 'npm run preview -- --port 5173 --strictPort', url: 'http://localhost:5173' },
  projects: [
    { name: 'web', use: { viewport: { width: 1280, height: 800 } } },
    { name: 'phone', use: { ...devices['Pixel 7'] } },
  ],
})
