import type { ReactNode } from "react"
import Link from "next/link"
import Image from "next/image"
import surabaya from "../../../../../public/asset/City_of_Surabaya_Logo.svg.webp"
import { Instrument_Sans, Red_Hat_Display } from "next/font/google"
import { Mail, MapPin, Phone } from "lucide-react"
import { Brand, Partners } from "@/components/layout/logos"
import { MENU } from "@/components/layout/menu"
import { PublicNav } from "@/components/layout/public-nav"
import { getSettings } from "@/features/pengaturan/pengaturan.schema"
import { adaPeta } from "@/features/publik/publik.service"
import { getCurrentUser } from "@/lib/auth"
import { MobileNav } from "./mobile-nav"
import { ScrollReveal } from "./scroll-reveal"
import "./beranda.css"

const body = Instrument_Sans({ subsets: ["latin"], variable: "--home-body" })
const display = Red_Hat_Display({ subsets: ["latin"], variable: "--home-display" })

function HomeBrand({ withCity = false }: { withCity?: boolean }) {
  return <Link href="/" className="home-brand items-center gap-3">
    {withCity && <Image src={surabaya} alt="Pemerintah Kota Surabaya" className="h-9 w-auto shrink-0 md:h-11" sizes="40px" priority />}
    <Brand className="h-9 md:h-11" />
  </Link>
}

export async function getDirectoryContext() {
  const [s, user, hasMapPins] = await Promise.all([getSettings(), getCurrentUser(), adaPeta()])
  return { s, name: user?.name ?? null, mapEnabled: s.showPublicMap && hasMapPins, signedIn: !!user }
}

export function DirectoryShell({ context, children }: {
  context: Awaited<ReturnType<typeof getDirectoryContext>>
  children: ReactNode
}) {
  const { s, name, mapEnabled } = context
  const menu = MENU.filter(([href]) => mapEnabled || href !== "/peta")
  return <ScrollReveal className={`home-page ${body.variable} ${display.variable}`}>
    <a className="home-skip" href="#isi">Langsung ke isi</a>
    <header className="home-header"><div className="home-wrap"><HomeBrand withCity />
      <div className="home-wide-nav"><PublicNav menu={menu} name={name} /></div>
      <MobileNav menu={menu} name={name} /></div></header>
    <main id="isi">
      {children}
    </main>
    <footer className="home-footer"><div className="home-wrap">
      <div data-reveal="" className="home-footer-grid"><div><HomeBrand /><p className="home-wide-only">Sistem Informasi Pendataan dan Pemetaan UMKM Kelurahan Medokan Semampir.</p><p className="home-wide-only">Dikelola oleh {s.manager}</p>
        <p className="home-mobile-only">Platform direktori dan pemetaan UMKM warga Kelurahan Medokan Semampir untuk mendukung kemudahan pencarian usaha, produk lokal, dan akses layanan sekitar.</p></div>
        <nav aria-label="Tautan footer"><h2>Jelajahi</h2>{menu.map(([href, label]) => <Link key={href} href={href}>{label}</Link>)}</nav>
        <div><h2>Kontak</h2>{s.contactAddress && <p className="home-contact-item"><MapPin size={15} aria-hidden="true" /><span>{s.contactAddress}</span></p>}
          {s.contactPhone && <a className="home-contact-item" href={`tel:${s.contactPhone.replace(/[^\d+]/g, "")}`}><Phone size={15} aria-hidden="true" /><span>{s.contactPhone}</span></a>}
          {s.contactEmail && <a className="home-contact-item" href={`mailto:${s.contactEmail}`}><Mail size={15} aria-hidden="true" /><span>{s.contactEmail}</span></a>}
          {!s.contactAddress && !s.contactEmail && !s.contactPhone && <p>Informasi kontak belum diisi pengelola.</p>}
        </div>
      </div>
      <div data-reveal="" className="home-support"><p>Didukung oleh</p><Partners /></div>
      <p className="home-copyright">© 2026 KKN Tematik Universitas Dr. Soetomo, Kelurahan Medokan Semampir, Surabaya</p>
    </div></footer>
  </ScrollReveal>
}
