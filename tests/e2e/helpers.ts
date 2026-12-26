import { expect, type Page } from "@playwright/test"

export const ADMIN = { email: process.env.E2E_EMAIL ?? "", password: process.env.E2E_PASSWORD ?? "" }

export async function masuk(page: Page) {
  if (!ADMIN.email || !ADMIN.password) throw new Error("Isi E2E_EMAIL dan E2E_PASSWORD (akun admin di database uji).")
  await page.goto("/login")
  await page.fill("#email", ADMIN.email)
  await page.fill("#password", ADMIN.password)
  await page.click("button:has-text('Masuk')")
  await page.waitForURL(/\/admin\//)
}

/** Kumpulkan error JavaScript dan respons gagal selama halaman dibuka. */
export function pantau(page: Page) {
  const masalah: string[] = []
  page.on("pageerror", (e) => masalah.push(`JS: ${e.message}`))
  page.on("response", (r) => { if (r.status() >= 500) masalah.push(`HTTP ${r.status()} ${r.url()}`) })
  return { cek: () => expect(masalah, masalah.join("\n")).toEqual([]) }
}

/** Halaman tidak boleh melebar ke samping (tampilan HP rusak). */
export async function tanpaMelebar(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true)
}
