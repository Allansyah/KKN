import { expect, test } from "@playwright/test"
import { pantau, tanpaMelebar } from "./helpers"

const HALAMAN = ["/", "/umkm", "/produk", "/peta", "/statistik", "/tentang", "/login"]

for (const url of HALAMAN) {
  test(`halaman publik ${url} terbuka tanpa error`, async ({ page }) => {
    const p = pantau(page)
    const res = await page.goto(url)
    expect(res?.status()).toBe(200)
    await tanpaMelebar(page)
    p.cek()
  })
}

test("profil UMKM terbuka dari katalog", async ({ page }) => {
  const p = pantau(page)
  await page.goto("/umkm")
  const link = page.locator("a[href^='/umkm/']").first()
  test.skip(!(await link.count()), "Belum ada UMKM terbit")
  await link.click()
  await expect(page).toHaveURL(/\/umkm\/[^/]+$/)
  await tanpaMelebar(page)
  p.cek()
})

test("halaman yang tidak ada menampilkan 404", async ({ page }) => {
  expect((await page.goto("/halaman-tidak-ada"))?.status()).toBe(404)
})

test("robots, sitemap, dan cek kesehatan", async ({ request }) => {
  expect(await (await request.get("/robots.txt")).text()).toContain("Disallow: /admin")
  expect(await (await request.get("/sitemap.xml")).text()).toContain("<urlset")
  expect(await (await request.get("/api/sehat")).json()).toMatchObject({ status: "ok" })
})

test("foto produk membuka detail produk, Esc menutup dan fokus kembali", async ({ page }) => {
  const p = pantau(page)
  await page.goto("/produk")
  const foto = page.locator(".products-card .pv-trigger").first()
  test.skip(!(await foto.count()), "Belum ada produk terbit")
  const nama = (await foto.getAttribute("aria-label"))!.replace("Lihat detail ", "")
  await foto.click()
  const jendela = page.getByRole("dialog")
  await expect(jendela.getByRole("heading", { name: nama })).toBeVisible()
  await tanpaMelebar(page)
  await page.keyboard.press("Escape")
  await expect(jendela).toBeHidden()
  await expect(foto).toBeFocused()
  p.cek()
})
