import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"
import {
  LogIn,
} from "lucide-react"
import { Partners } from "@/components/layout/logos"
import { DirectoryShell, getDirectoryContext } from "@/features/publik/components/directory/directory-shell"
import { publicStats } from "@/features/publik/publik.service"
import { imageUrl } from "@/lib/storage"
import { TentangFaq } from "./tentang-faq"
import "./tentang.css"

export const dynamic = "force-dynamic"
export const metadata: Metadata = { title: "Tentang" }

const STEPS = [
  {
    num: "01",
    title: "Pendataan Lapangan",
    description:
      "Petugas survei lapangan melakukan pendataan langsung ke lokasi usaha warga di tiap RW untuk mencatat profil, jam buka, produk unggulan, foto warung, dan titik koordinat.",
    image: "/mekanisme data/Pendataan Lapangan.webp",
    alt: "Ilustrasi petugas melakukan pendataan lapangan di lokasi warung UMKM",
  },
  {
    num: "02",
    title: "Verifikasi Kelurahan",
    description:
      "Tim admin Kelurahan Medokan Semampir memeriksa kesesuaian data, kategori usaha, dan nomor kontak WhatsApp sebelum usaha disetujui untuk tayang ke publik.",
    image: "/mekanisme data/Verifikasi Kelurahan.webp",
    alt: "Ilustrasi petugas kelurahan memverifikasi profil dan data usaha UMKM",
  },
  {
    num: "03",
    title: "Publikasi & Pemetaan",
    description:
      "Profil usaha terverifikasi langsung terbit di Katalog UMKM, Katalog Produk, dan Peta Sebaran sehingga warga dapat memesan atau menavigasi rute dengan mudah.",
    image: "/mekanisme data/Publikasi & Pemetaan.webp",
    alt: "Ilustrasi publikasi profil UMKM dan peta sebaran digital di ponsel",
  },
] as const

const FAQ = [
  {
    qDesktop: "Bagaimana cara usaha warga masuk ke direktori ini?",
    qMobile: "Bagaimana cara usaha warga masuk ke direktori?",
    a: "Pendataan dilakukan oleh petugas survei lapangan atau melalui koordinasi dengan pengurus RT/RW dan pihak Kelurahan Medokan Semampir untuk verifikasi lokasi usaha.",
  },
  {
    qDesktop: "Apakah pendaftaran dan penayangan di direktori berbayar?",
    qMobile: "Apakah layanan penayangan UMKM berbayar?",
    a: "Tidak. Seluruh layanan pendataan, pemetaan, dan penayangan profil UMKM di platform ini gratis bagi pelaku usaha warga Kelurahan Medokan Semampir.",
  },
  {
    qDesktop: "Bagaimana jika ada perubahan jam buka, harga, atau nomor WhatsApp?",
    qMobile: "Bagaimana jika ada pembaruan jam buka atau harga?",
    a: "Pelaku UMKM dapat menghubungi admin Kelurahan Medokan Semampir atau petugas survei wilayah agar pembaruan data segera disesuaikan pada sistem.",
  },
]

export default async function TentangPage() {
  const [context, stats] = await Promise.all([
    getDirectoryContext(),
    publicStats(),
  ])
  const { s, signedIn } = context
  const heroPhoto = s.aboutPhotoKey
    ? imageUrl(s.aboutPhotoKey)
    : "/beranda/tentang-medokan-semampir.webp"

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
                alt="Kelurahan Medokan Semampir KKN Tematik 2026"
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
        <div className="home-wrap grid grid-cols-3 gap-2 md:gap-6">
          {[
            { value: stats.umkm, unit: "UMKM", label: "Terverifikasi kelurahan", image: "/card%20tentang/7%20UMKM.webp" },
            { value: stats.rws, unit: "RW", label: "Wilayah tercakup pemetaan", image: "/card%20tentang/6%20RW.webp" },
            { value: stats.products, unit: "Produk", label: "Terdata dan siap dipesan warga", image: "/card%20tentang/44%20Produk.webp" },
          ].map(({ value, unit, label, image }) => (
            <div key={unit} data-reveal="" className="tentang-stat-card relative overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm transition-shadow hover:shadow-md">
              <div className="tentang-stat-copy relative z-10">
                <p className="tentang-stat-val">{value.toLocaleString("id-ID")} {unit}</p>
                <p className="tentang-stat-label">{label}</p>
              </div>
              <div className="tentang-stat-figure absolute right-0 bottom-0" aria-hidden="true">
                <Image src={image} alt="" fill sizes="(min-width: 1280px) 170px, (min-width: 768px) 15vw, 30vw" className="object-contain object-bottom" />
              </div>
            </div>
          ))}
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
            {STEPS.map((step) => (
              <article
                key={step.num}
                data-reveal=""
                className="flex flex-col overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm transition-shadow hover:shadow-md"
              >
                <div className="relative flex h-48 w-full items-center justify-center overflow-hidden bg-[#f0f7ff]/70 p-4">
                  <span className="absolute top-3 right-3 z-10 rounded-full border border-slate-200/80 bg-white/90 px-2.5 py-0.5 font-mono text-xs font-semibold tracking-wide text-slate-600 shadow-2xs backdrop-blur-xs">
                    {step.num}
                  </span>
                  <div className="relative h-full w-full">
                    <Image
                      src={step.image}
                      alt={step.alt}
                      fill
                      sizes="(max-width: 900px) 100vw, 360px"
                      className="h-full w-full object-contain"
                    />
                  </div>
                </div>

                <div className="flex flex-1 flex-col p-6">
                  <h3 className="mb-2 text-lg font-bold text-slate-800">{step.title}</h3>
                  <p className="text-sm leading-relaxed text-slate-500">{step.description}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Mitra & Dukungan Program */}
      <section className="tentang-section is-tinted" aria-labelledby="judul-pengelola">
        <div data-reveal="" className="home-wrap tentang-stack tentang-partners">
          <header className="tentang-head is-centered">
            <h2 id="judul-pengelola">
              <span className="home-wide-only">Pihak pengelola dan pendukung program</span>
              <span className="home-mobile-only">Pengelola &amp; pendukung</span>
            </h2>
          </header>
          <Partners />
        </div>
      </section>

      {/* 5. Pertanyaan Umum (FAQ) */}
      <section className="tentang-section">
        <div className="home-wrap">
          <div className="tentang-faq-wrap">
            <div data-reveal="" className="tentang-head tentang-faq-heading text-center mb-10">
              <span className="tentang-eyebrow">INFORMASI WARGA</span>
              <h2 id="tentang-faq-title">Pertanyaan <em>umum</em></h2>
            </div>
            <TentangFaq items={FAQ} />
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
