/*
 * Service worker mode survei. Cakupannya hanya /survei (lihat pendaftaran di src/components/survei/pwa.tsx).
 * Yang disimpan: kerangka halaman, berkas statis, dan ubin peta yang pernah dilihat.
 * Respons /api dan halaman /admin tidak pernah disimpan, jadi data UMKM tidak tertinggal di cache.
 */
const CANGKANG = "survei-cangkang-v1"
const STATIS = "survei-statis-v1"
const PETA = "survei-peta-v1"
const HALAMAN = ["/survei", "/survei/isi"]
const MAKS_UBIN = 400

async function simpanStatis(url) {
  const cache = await caches.open(STATIS)
  const ada = await cache.match(url)
  if (ada) return ada
  const res = await fetch(url)
  if (res.ok) await cache.put(url, res.clone())
  return res
}

const tanpaQuery = (url) => url.split("?")[0]

/** Simpan sekumpulan berkas dan semua berkas yang disebut di dalamnya: potongan JS yang dimuat belakangan (peta) dan font. */
async function simpanBerantai(awal) {
  const sudah = new Set()
  let antre = awal
  while (antre.length) {
    const temuan = await Promise.all(antre.map(async (url) => {
      sudah.add(tanpaQuery(url))
      const res = await simpanStatis(url)
      if (!res.ok) throw new Error(url)
      if (!/\.(js|css)$/.test(tanpaQuery(url))) return []
      const isi = await res.clone().text()
      const potongan = (isi.match(/static\/chunks\/[\w.~-]+\.(?:js|css)/g) ?? []).map((p) => `/_next/${p}`)
      const font = [...isi.matchAll(/url\(["']?([^"')]+\.woff2)/g)].map((m) => new URL(m[1], new URL(url, self.location.origin)).pathname)
      return [...potongan, ...font]
    }))
    antre = [...new Set(temuan.flat())].filter((u) => !sudah.has(tanpaQuery(u)))
  }
}

/** Simpan satu halaman beserta semua berkasnya. Bila satu saja gagal, versi lama tetap dipakai. */
async function simpanHalaman(path, res) {
  if (!res.ok || res.redirected) throw new Error("halaman tidak bisa disimpan")
  const html = await res.clone().text()
  const aset = [...new Set(html.match(/\/_next\/static\/[^"'\\\s<>)]+/g) ?? [])]
  // Tanpa berkas aplikasi berarti bukan halaman kita, misalnya halaman login Wi-Fi publik.
  if (!aset.length) throw new Error("bukan halaman aplikasi")
  await simpanBerantai(aset)
  await (await caches.open(CANGKANG)).put(path, res)
}
const perbarui = () => Promise.all(HALAMAN.map(async (p) => simpanHalaman(p, await fetch(p, { cache: "no-store" }))))

self.addEventListener("install", (e) => {
  e.waitUntil(Promise.all([perbarui(), caches.open(STATIS).then((c) => c.addAll(["/ikon/192.png", "/survei.webmanifest"]))]).then(() => self.skipWaiting()))
})
self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    const pakai = [CANGKANG, STATIS, PETA]
    for (const n of await caches.keys()) if (n.startsWith("survei-") && !pakai.includes(n)) await caches.delete(n)
    await self.clients.claim()
  })())
})

/** Jaringan dulu, tetapi sinyal lemah tidak boleh membuat petugas menunggu. */
async function halaman(e, path) {
  const simpanan = await caches.match(path, { cacheName: CANGKANG })
  const jaringan = fetch(e.request)
  if (!simpanan) return jaringan
  const lambat = new Promise((ok) => setTimeout(() => ok(null), 3000))
  const res = await Promise.race([jaringan.catch(() => null), lambat])
  return res && res.ok ? res : simpanan
}

async function statis(req) {
  const ada = await caches.match(req, { cacheName: STATIS })
  if (ada) return ada
  const res = await fetch(req)
  // Hanya berkas ber-hash (immutable). Berkas mode pengembangan tidak pernah disimpan.
  if (res.ok && (res.headers.get("cache-control") ?? "").includes("immutable")) await (await caches.open(STATIS)).put(req, res.clone())
  return res
}

async function ubin(req) {
  const cache = await caches.open(PETA)
  const ada = await cache.match(req)
  if (ada) return ada
  const res = await fetch(req)
  if (res.ok) {
    await cache.put(req, res.clone())
    const semua = await cache.keys()
    await Promise.all(semua.slice(0, Math.max(0, semua.length - MAKS_UBIN)).map((k) => cache.delete(k)))
  }
  return res
}

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url)
  if (e.request.method !== "GET") return
  if (url.hostname === "tile.openstreetmap.org") return e.respondWith(ubin(e.request))
  if (url.origin !== self.location.origin) return
  if (e.request.mode === "navigate") {
    if (!HALAMAN.includes(url.pathname)) return
    e.respondWith(halaman(e, url.pathname))
    e.waitUntil(perbarui().catch(() => {}))
    return
  }
  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/ikon/") || url.pathname === "/survei.webmanifest") {
    e.respondWith(statis(e.request))
  }
})
