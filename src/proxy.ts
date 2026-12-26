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

export function proxy(request: NextRequest) {
  // Hanya membuka halaman. Server Action (POST) dibiarkan lewat agar `authorize()` yang menjawab dengan pesan jelas.
  if (request.method !== "GET" && request.method !== "HEAD") return NextResponse.next()
  if (request.cookies.getAll().some((c) => COOKIE_SESI.test(c.name))) return NextResponse.next()

  const login = new URL("/login", request.url)
  login.searchParams.set("ke", request.nextUrl.pathname + request.nextUrl.search)
  return NextResponse.redirect(login)
}

export const config = {
  matcher: ["/admin/:path*"],
}
