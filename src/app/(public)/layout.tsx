import Link from "next/link"
import { Brand, Partners } from "@/components/layout/logos"
import { MENU } from "@/components/layout/menu"
import { PublicNav } from "@/components/layout/public-nav"
import { getCurrentUser } from "@/lib/auth"
import { getSettings } from "@/features/pengaturan/pengaturan.schema"
import { adaPeta } from "@/features/publik/publik.service"

// Data berubah kapan saja (publikasi, pencabutan persetujuan), jadi selalu dibaca langsung.
export const dynamic = "force-dynamic"

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const [s, user, peta] = await Promise.all([getSettings(), getCurrentUser(), adaPeta()])
  const menu = MENU.filter(([href]) => peta || href !== "/peta")
  const kontak = s.contactAddress || s.contactPhone || s.contactEmail
  return (
    <>
      <a href="#isi" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground">Langsung ke isi</a>
      <header className="sticky top-0 z-30 bg-card">
        <div className="wadah flex h-18 items-center justify-between gap-4">
          <Link href="/" aria-label="Halaman utama"><Brand className="h-11" /></Link>
          <PublicNav name={user?.name ?? null} menu={menu} />
        </div>
      </header>
      <main id="isi" className="flex-1">{children}</main>
      <footer className="bg-secondary">
        <div className="wadah py-14 lg:py-16">
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,1.2fr)_minmax(0,1fr)]">
            <div className="min-w-0">
              <Brand className="h-11" />
              <p className="mt-4 max-w-[38ch] text-navy">Sistem Informasi Pendataan dan Pemetaan UMKM Kelurahan Medokan Semampir.</p>
              <p className="mt-2 text-sm text-muted-foreground">Dikelola oleh {s.manager}</p>
            </div>
            <nav aria-label="Tautan footer" className="min-w-0">
              <h2 className="text-sm font-bold text-navy">Jelajahi</h2>
              <ul className="mt-2 flex flex-col lg:mt-3 lg:gap-1">
                {menu.map(([href, label]) => <li key={href}><Link href={href} className="tautan inline-flex min-h-11 items-center lg:min-h-0">{label}</Link></li>)}
              </ul>
            </nav>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-navy">Kontak</h2>
              {kontak ? (
                <address className="mt-3 flex flex-col items-start gap-2 not-italic">
                  {s.contactAddress && <span className="whitespace-pre-line">{s.contactAddress}</span>}
                  {s.contactPhone && <a className="tautan inline-flex min-h-11 items-center lg:min-h-0" href={`tel:${s.contactPhone.replace(/[^\d+]/g, "")}`}>{s.contactPhone}</a>}
                  {s.contactEmail && <a className="tautan inline-flex min-h-11 items-center break-all lg:min-h-0" href={`mailto:${s.contactEmail}`}>{s.contactEmail}</a>}
                </address>
              ) : <p className="mt-3 text-sm text-muted-foreground">Informasi kontak belum diisi pengelola.</p>}
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-navy">Petugas</h2>
              <p className="mt-3 text-sm text-muted-foreground">Data usaha tampil setelah diverifikasi dan disetujui pemiliknya.</p>
              {user
                ? <Link href="/admin" className="tautan mt-1 inline-flex min-h-11 items-center text-biru">Buka dashboard</Link>
                : <Link href="/login" className="tautan mt-1 inline-flex min-h-11 items-center text-biru">Masuk petugas</Link>}
            </div>
          </div>
          <div className="mt-12 border-t pt-8">
            <p className="mb-4 text-sm text-muted-foreground">Didukung oleh</p>
            <Partners />
          </div>
          <div className="mt-8 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t pt-6 text-sm text-muted-foreground">
            <p>© 2026 KKN Tematik Universitas Dr. Soetomo, Kelurahan Medokan Semampir, Surabaya</p>
            <Link href="/tentang" className="tautan inline-flex min-h-11 items-center">Tentang website ini</Link>
          </div>
        </div>
      </footer>
    </>
  )
}
