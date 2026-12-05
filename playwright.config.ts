import { defineConfig, devices } from '@playwright/test'

const port = Number(process.env.TRAIN_MAP_TEST_PORT ?? 4173)
const base = process.env.TRAIN_MAP_TEST_PATH ?? '/'
const liveUrl = process.env.TRAIN_MAP_TEST_URL
const url = `http://127.0.0.1:${port}${base}`

export default defineConfig({
  testDir: './tests',
  use: {
    ...devices['Desktop Chrome'],
    channel: process.env.TRAIN_MAP_BROWSER || undefined,
    baseURL: liveUrl ?? url,
  },
  webServer: liveUrl ? undefined : {
    command: `npm run preview -- --port ${port} --strictPort --base ${base}`,
    url,
    reuseExistingServer: false,
  },
})
