import { expect, test } from "@playwright/test"

test("pengunjung tanpa login diarahkan ke halaman masuk", async ({ page }) => {
  await page.goto("/admin/umkm?q=kue")
  await expect(page).toHaveURL(/\/login\?ke=%2Fadmin%2Fumkm%3Fq%3Dkue/)
})

test("cookie sesi palsu tetap ditolak", async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: "authjs.session-token", value: "palsu", url: baseURL! }])
  await page.goto("/admin/dashboard")
  await expect(page).toHaveURL(/\/login/)
})

test("API dashboard menolak tanpa login", async ({ request }) => {
  expect((await request.get("/api/admin/export?format=csv")).status()).toBe(401)
  expect((await request.get("/api/survei")).status()).toBe(401)
  expect((await request.post("/api/admin/foto")).status()).toBe(401)
})

test("halaman ganti sandi tanpa login diarahkan ke halaman masuk", async ({ page }) => {
  await page.goto("/ganti-sandi")
  await expect(page).toHaveURL(/\/login/)
})
