import { defineConfig, devices } from "@playwright/test"

/**
 * Uji browser (end-to-end). Jalankan terhadap server yang sudah hidup, JANGAN terhadap database sungguhan,
 * karena uji ini membuat data baru. Cara pakai ada di tests/e2e/README.md.
 */
export default defineConfig({
  testDir: "tests/e2e",
  timeout: 60_000,
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [["list"]],
  use: {
    baseURL: process.env.E2E_URL ?? "http://localhost:3100",
    locale: "id-ID",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], channel: process.env.E2E_CHANNEL ?? "chrome", viewport: { width: 1440, height: 900 } } },
    { name: "hp", use: { ...devices["Pixel 7"], channel: process.env.E2E_CHANNEL ?? "chrome" } },
  ],
})
