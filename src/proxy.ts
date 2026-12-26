import { NextResponse, type NextRequest } from "next/server"

/**
 * Pengecekan cepat (optimistic) sebelum halaman dashboard dirender: tanpa cookie sesi, langsung ke /login.
 *
 * INI BUKAN PENJAGA KEAMANAN. Proxy hanya melihat ada atau tidaknya cookie, tidak membaca database.
 * Penjagaan sebenarnya tetap di `requireUser()` (layout dan halaman) dan `authorize()` (setiap aksi),
 * lihat src/lib/auth.ts. Jangan hapus pengecekan itu karena merasa sudah dijaga di sini.
 *
 * /survei sengaja tidak disaring: saat sesi habis, mode survei menampilkan pesan sendiri
 * dan menjaga isian yang belum terkirim di HP.
 */
const COOKIE_SESI = /^(__Secure-)?authjs\.session-token(\.\d+)?$/

/**
 * Domain lama → domain baru (APP_URL). Isi DOMAIN_LAMA (dipisah koma) bila pindah domain, lalu arahkan DNS domain lama
 * ke server yang sama. QR Code dan tautan yang sudah tercetak dengan domain lama tetap membuka halaman yang sama di domain baru.
 */
const DOMAIN_LAMA = new Set((process.env.DOMAIN_LAMA ?? "").split(",").map((d) => d.trim().toLowerCase()).filter(Boolean))

export function proxy(request: NextRequest) {
  const host = (request.headers.get("host") ?? "").toLowerCase()
  if (DOMAIN_LAMA.has(host) && process.env.APP_URL) {
    const baru = new URL(request.nextUrl.pathname + request.nextUrl.search, process.env.APP_URL)
    if (baru.host !== host) return NextResponse.redirect(baru, 308)
  }
  const p = request.nextUrl.pathname
  if (!(p === "/ganti-sandi" || p === "/admin" || p.startsWith("/admin/"))) return NextResponse.next()

  // Hanya membuka halaman. Server Action (POST) dibiarkan lewat agar `authorize()` yang menjawab dengan pesan jelas.
  if (request.method !== "GET" && request.method !== "HEAD") return NextResponse.next()
  if (request.cookies.getAll().some((c) => COOKIE_SESI.test(c.name))) return NextResponse.next()

  const login = new URL("/login", request.url)
  login.searchParams.set("ke", request.nextUrl.pathname + request.nextUrl.search)
  return NextResponse.redirect(login)
}

export const config = {
  // Semua halaman (untuk pengalihan domain lama), kecuali berkas statis hasil build.
  matcher: ["/((?!_next/static|_next/image).*)"],
}
