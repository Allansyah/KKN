import { expect, test } from "@playwright/test"
import { pantau, tanpaMelebar } from "./helpers"

const HALAMAN = ["/", "/umkm", "/produk", "/peta", "/tentang", "/faq", "/login"]

for (const url of HALAMAN) {
  test(`halaman publik ${url} terbuka tanpa error`, async ({ page }) => {
    const p = pantau(page)
    const res = await page.goto(url)
    expect(res?.status()).toBe(200)
    await tanpaMelebar(page)
    p.cek()
  })
}

test("tautan statistik lama menuju ringkasan di beranda", async ({ page }) => {
  await page.goto("/statistik")
  await expect(page).toHaveURL(/\/#katalog$/)
  await expect(page.locator("#katalog")).toContainText("RW tercakup")
})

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

test("harga pada kartu produk membuka detail produk, Esc menutup dan fokus kembali", async ({ page }) => {
  const p = pantau(page)
  await page.goto("/produk")
  const kartu = page.locator(".products-card").first()
  const pemicu = kartu.locator(".pv-trigger")
  test.skip(!(await pemicu.count()), "Belum ada produk terbit")
  const nama = (await pemicu.getAttribute("aria-label"))!.replace("Lihat detail ", "")
  const harga = kartu.locator(".products-card-price")
  await harga.scrollIntoViewIfNeeded()
  const posisi = (await harga.boundingBox())!
  await page.mouse.click(posisi.x + posisi.width / 2, posisi.y + posisi.height / 2)
  const jendela = page.getByRole("dialog")
  await expect(jendela.getByRole("heading", { name: nama })).toBeVisible()
  await tanpaMelebar(page)
  await page.keyboard.press("Escape")
  await expect(jendela).toBeHidden()
  await expect(pemicu).toBeFocused()
  p.cek()
})
