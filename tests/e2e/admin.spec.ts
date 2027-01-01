import { expect, test } from "@playwright/test"
import { masuk, pantau, tanpaMelebar } from "./helpers"

const HALAMAN = ["/admin/dashboard", "/admin/umkm", "/admin/verifikasi", "/admin/produk", "/admin/kategori",
  "/admin/pertanyaan", "/admin/laporan", "/admin/pengguna", "/admin/audit", "/admin/pengaturan", "/admin/akun", "/survei"]

test("semua halaman dashboard terbuka tanpa error", async ({ page }) => {
  await masuk(page)
  for (const url of HALAMAN) {
    const p = pantau(page)
    const res = await page.goto(url)
    expect(res?.status(), url).toBe(200)
    await tanpaMelebar(page)
    p.cek()
  }
})

test("tombol keluar berfungsi di desktop dan di menu HP", async ({ page }, info) => {
  await masuk(page)
  if (info.project.name === "hp") {
    await page.getByRole("button", { name: "Buka menu" }).click()
    await page.getByRole("dialog").getByRole("button", { name: "Keluar" }).click()
  } else {
    await page.locator(".adm-side").getByRole("button", { name: "Keluar" }).click()
  }
  await expect(page).toHaveURL(/\/login/)
})

test("ekspor CSV, Excel, dan PDF", async ({ page }) => {
  await masuk(page)
  for (const f of ["csv", "xlsx", "pdf"]) expect((await page.request.get(`/api/admin/export?format=${f}`)).status(), f).toBe(200)
})

test("isi data uji, simpan, lalu kirim verifikasi dari komputer", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "Alur komputer")
  await masuk(page)
  await page.goto("/admin/umkm/baru")
  await page.waitForSelector("#f-businessName")
  const tombol = page.locator("button:has-text('Isi data uji')").first()
  test.skip(!(await tombol.count()), "Tombol uji hanya ada di npm run dev atau build dengan NEXT_PUBLIC_ISI_UJI=1")
  const id = page.url().split("/").at(-2)!
  await tombol.click()
  await expect(page.getByText("Terisi data uji")).toBeVisible()
  await page.locator("button:visible", { hasText: /^Simpan$/ }).first().click()
  await expect(page.getByText(/Tersimpan di server/).first()).toBeVisible({ timeout: 60_000 })
  await page.locator("button:visible", { hasText: /Kirim verifikasi/i }).first().click()
  await page.waitForURL(`**/admin/umkm/${id}`, { timeout: 60_000 })
})
