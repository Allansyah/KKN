import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"
import {
  BadgeCheck, ChevronDown, ClipboardCheck, ClipboardList, Globe, GraduationCap, Landmark, LogIn, MapPin, Package,
} from "lucide-react"
import { DirectoryShell, getDirectoryContext } from "@/features/publik/components/directory/directory-shell"
import { listPublic, publicStats } from "@/features/publik/publik.service"
import { imageUrl } from "@/lib/storage"
import "./tentang.css"

export const dynamic = "force-dynamic"
export const metadata: Metadata = { title: "Tentang" }

const FAQ = [
  {
    qDesktop: "Bagaimana cara usaha warga masuk ke direktori ini?",
    qMobile: "Bagaimana cara usaha warga masuk ke direktori?",
    a: "Pendataan dilakukan oleh petugas survei lapangan atau melalui koordinasi dengan pengurus RT/RW dan pihak Kelurahan Medokan Semampir untuk verifikasi lokasi usaha.",
    open: true,
  },
  {
    qDesktop: "Apakah pendaftaran dan penayangan di direktori berbayar?",
    qMobile: "Apakah layanan penayangan UMKM berbayar?",
    a: "Tidak. Seluruh layanan pendataan, pemetaan, dan penayangan profil UMKM di platform ini gratis bagi pelaku usaha warga Kelurahan Medokan Semampir.",
    open: false,
  },
  {
    qDesktop: "Bagaimana jika ada perubahan jam buka, harga, atau nomor WhatsApp?",
    qMobile: "Bagaimana jika ada pembaruan jam buka atau harga?",
    a: "Pelaku UMKM dapat menghubungi admin Kelurahan Medokan Semampir atau petugas survei wilayah agar pembaruan data segera disesuaikan pada sistem.",
    open: false,
  },
]

export default async function TentangPage() {
  const [context, stats, sample] = await Promise.all([
    getDirectoryContext(),
    publicStats(),
    listPublic({}, 1, 1),
  ])
  const { s, signedIn } = context
  const heroPhoto = s.aboutPhotoKey
    ? imageUrl(s.aboutPhotoKey)
    : (sample.items[0]?.images[0]?.url ?? "/beranda/kuliner.webp")

  return (
    <DirectoryShell context={context}>
      {/* 1. Compact Civic Header */}
      <section id="tentang" className="tentang-hero">
        <div className="home-wrap tentang-hero-grid">
          <div className="tentang-hero-copy">
            <span className="tentang-eyebrow-light">KELURAHAN MEDOKAN SEMAMPIR</span>
            <h1>Mendukung UMKM lokal naik kelas melalui pendataan digital</h1>
            <p>{s.about}</p>
          </div>
          <div className="tentang-hero-media">
            <div className="tentang-hero-frame">
              <Image
                src={heroPhoto}
                alt="Suasana usaha warga Medokan Semampir"
                fill
                priority
                sizes="(max-width: 767px) 100vw, 320px"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 2. Ringkasan Cakupan Data */}
      <section className="tentang-stats" aria-label="Ringkasan cakupan data">
        <div className="home-wrap tentang-stats-grid">
          <div data-reveal="" className="tentang-stat-card is-primary">
            <div className="tentang-stat-icon" aria-hidden="true">
              <BadgeCheck size={22} />
            </div>
            <div>
              <p className="tentang-stat-val">{stats.umkm} UMKM</p>
              <p className="tentang-stat-label">Terverifikasi kelurahan</p>
            </div>
          </div>

          <div data-reveal="" className="tentang-stat-card">
            <div className="tentang-stat-icon" aria-hidden="true">
              <MapPin size={22} />
            </div>
            <div>
              <p className="tentang-stat-val">{stats.rws} RW</p>
              <p className="tentang-stat-label">
                <span className="home-wide-only">Wilayah tercakup pemetaan</span>
                <span className="home-mobile-only">Wilayah tercakup</span>
              </p>
            </div>
          </div>

          <div data-reveal="" className="tentang-stat-card">
            <div className="tentang-stat-icon" aria-hidden="true">
              <Package size={22} />
            </div>
            <div>
              <p className="tentang-stat-val">{stats.products} Produk</p>
              <p className="tentang-stat-label">
                <span className="home-wide-only">Terdata dan siap dipesan warga</span>
                <span className="home-mobile-only">Siap dipesan warga</span>
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Alur Pendataan & Verifikasi */}
      <section className="tentang-section">
        <div className="home-wrap tentang-stack">
          <div data-reveal="" className="tentang-head">
            <span className="tentang-eyebrow">MEKANISME DATA</span>
            <h2>
              <span className="home-wide-only">Bagaimana data UMKM dikumpulkan dan diverifikasi</span>
              <span className="home-mobile-only">Alur pendataan dan verifikasi</span>
            </h2>
            <p className="home-wide-only">
              Setiap usaha yang tampil di direktori melalui tiga tahap pendataan lapangan hingga verifikasi kelurahan.
            </p>
          </div>

          <div className="tentang-three-grid">
            <article data-reveal="" className="tentang-step-card">
              <div className="tentang-step-head">
                <div className="tentang-step-icon is-navy" aria-hidden="true">
                  <ClipboardList size={19} />
                </div>
                <span className="tentang-step-num">01</span>
                <h3>Pendataan Lapangan</h3>
              </div>
              <p>
                Petugas survei lapangan melakukan pendataan langsung ke lokasi usaha warga di tiap RW untuk mencatat profil, jam buka, produk unggulan, foto warung, dan titik koordinat.
              </p>
            </article>

            <article data-reveal="" className="tentang-step-card">
              <div className="tentang-step-head">
                <div className="tentang-step-icon is-blue" aria-hidden="true">
                  <ClipboardCheck size={19} />
                </div>
                <span className="tentang-step-num">02</span>
                <h3>Verifikasi Kelurahan</h3>
              </div>
              <p>
                Tim admin Kelurahan Medokan Semampir memeriksa kesesuaian data, kategori usaha, dan nomor kontak WhatsApp sebelum usaha disetujui untuk tayang ke publik.
              </p>
            </article>

            <article data-reveal="" className="tentang-step-card">
              <div className="tentang-step-head">
                <div className="tentang-step-icon is-green" aria-hidden="true">
                  <Globe size={19} />
                </div>
                <span className="tentang-step-num">03</span>
                <h3>Publikasi &amp; Pemetaan</h3>
              </div>
              <p>
                Profil usaha terverifikasi langsung terbit di Katalog UMKM, Katalog Produk, dan Peta Sebaran sehingga warga dapat memesan atau menavigasi rute dengan mudah.
              </p>
            </article>
          </div>
        </div>
      </section>

      {/* 4. Mitra & Dukungan Program */}
      <section className="tentang-section is-tinted">
        <div className="home-wrap tentang-stack">
          <div data-reveal="" className="tentang-head">
            <span className="tentang-eyebrow">KOLABORASI</span>
            <h2>
              <span className="home-wide-only">Pihak pengelola dan pendukung program</span>
              <span className="home-mobile-only">Pengelola &amp; pendukung</span>
            </h2>
          </div>

          <div className="tentang-three-grid">
            <article data-reveal="" className="tentang-partner-card">
              <div className="tentang-partner-icon is-navy home-mobile-only" aria-hidden="true">
                <Landmark size={21} />
              </div>
              <div className="tentang-partner-content">
                <div className="tentang-partner-head">
                  <span className="tentang-partner-icon is-navy home-wide-only" aria-hidden="true">
                    <Landmark size={22} />
                  </span>
                  <h3>Kota Surabaya</h3>
                </div>
                <p>
                  {s.manager} sebagai pengelola resmi data UMKM wilayah dan fasilitator verifikasi usaha warga.
                </p>
              </div>
            </article>

            <article data-reveal="" className="tentang-partner-card">
              <div className="tentang-partner-icon is-blue home-mobile-only" aria-hidden="true">
                <GraduationCap size={21} />
              </div>
              <div className="tentang-partner-content">
                <div className="tentang-partner-head">
                  <span className="tentang-partner-icon is-blue home-wide-only" aria-hidden="true">
                    <GraduationCap size={22} />
                  </span>
                  <h3>Universitas Dr. Soetomo</h3>
                </div>
                <p>
                  Tim pengembang yang merancang sistem informasi, melaksanakan survei lapangan, serta mendampingi pelaku usaha.
                </p>
              </div>
            </article>

            <article data-reveal="" className="tentang-partner-card">
              <div className="tentang-partner-icon is-amber home-mobile-only" aria-hidden="true">
                <BadgeCheck size={21} />
              </div>
              <div className="tentang-partner-content">
                <div className="tentang-partner-head">
                  <span className="tentang-partner-icon is-amber home-wide-only" aria-hidden="true">
                    <BadgeCheck size={22} />
                  </span>
                  <h3>Diktisaintek Berdampak</h3>
                </div>
                <p>
                  Dukungan program pengabdian masyarakat berbasis teknologi untuk memperkuat ekonomi lokal tingkat kelurahan.
                </p>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* 5. Pertanyaan Umum (FAQ) */}
      <section className="tentang-section">
        <div className="home-wrap">
          <div className="tentang-faq-wrap">
            <div data-reveal="" className="tentang-head is-centered">
              <span className="tentang-eyebrow">INFORMASI WARGA</span>
              <h2>
                <span className="home-wide-only">Pertanyaan yang sering diajukan</span>
                <span className="home-mobile-only">Pertanyaan umum</span>
              </h2>
            </div>

            <div className="tentang-faq-list">
              {FAQ.map((item) => (
                <details key={item.qDesktop} open={item.open} data-reveal="" className="tentang-faq-item">
                  <summary>
                    <span>
                      <span className="home-wide-only">{item.qDesktop}</span>
                      <span className="home-mobile-only">{item.qMobile}</span>
                    </span>
                    <ChevronDown size={19} className="tentang-faq-chevron" aria-hidden="true" />
                  </summary>
                  <p>{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 6. Akses Petugas & Jelajahi Direktori */}
      <section className="tentang-cta-section">
        <div className="home-wrap">
          <div data-reveal="" className="tentang-cta-card">
            <div className="tentang-cta-copy">
              <h2>
                <span className="home-wide-only">Jelajahi usaha warga atau akses portal petugas</span>
                <span className="home-mobile-only">Jelajahi usaha atau akses portal petugas</span>
              </h2>
              <p>
                Temukan UMKM terdekat melalui katalog dan peta, atau masuk sebagai petugas survei dan admin kelurahan.
              </p>
            </div>
            <div className="tentang-cta-actions">
              <Link href="/umkm" className="tentang-cta-ghost">
                Lihat Katalog UMKM
              </Link>
              <Link href={signedIn ? "/admin" : "/login"} className="tentang-cta-solid">
                <LogIn size={17} aria-hidden="true" />
                <span>{signedIn ? "Buka Dashboard" : "Masuk Petugas / Admin"}</span>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </DirectoryShell>
  )
}
