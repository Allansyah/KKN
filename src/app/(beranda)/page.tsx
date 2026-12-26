import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"
import { ArrowRight, BadgeCheck, Expand, LogIn, MapPin, Package, Search } from "lucide-react"
import { LeafletMap } from "@/features/peta/components/map"
import { listFeatured, listPins, listPublic, listPublicProducts, publicStats } from "@/features/publik/publik.service"
import { BusinessCard, LocalProduct } from "@/features/publik/components/directory/cards"
import { DirectoryShell, getDirectoryContext } from "@/features/publik/components/directory/directory-shell"
import { imageUrl } from "@/lib/storage"

export const dynamic = "force-dynamic"
export const metadata: Metadata = { title: { absolute: "UMKM Medokan Semampir | Direktori & Pemetaan Usaha Lokal" } }

const covers = [
  { slug: "kuliner-dan-makanan", name: "Kuliner & Makanan", image: "kuliner" },
  { slug: "minuman", name: "Minuman Segar", image: "minuman" },
  { slug: "jasa", name: "Jasa & Layanan", image: "jasa" },
]

function AllLink({ href, children }: { href: string; children: React.ReactNode }) {
  return <Link className="home-pill" href={href}>{children}<ArrowRight size={16} /></Link>
}

export default async function Home() {
  const [context, stats, featured, recent, products, pins] = await Promise.all([
    getDirectoryContext(), publicStats(), listFeatured(4), listPublic({}, 1), listPublicProducts({}, 1, 4),
    listPins(),
  ])
  const shops = [...new Map([...featured, ...recent.items].map(shop => [shop.id, shop])).values()].slice(0, 4)
  const categories = covers.flatMap(cover => {
    const category = stats.categories.find(k => k.slug === cover.slug)
    return category ? [{ ...category, label: cover.name, image: cover.image }] : []
  })
  const remaining = stats.categories.filter(k => k._count.umkm > 0 && k.slug !== "perdagangan" && !categories.some(c => c.id === k.id))
  const tiles = [...categories, ...remaining.map(k => ({ ...k, label: k.name, image: null }))].slice(0, covers.length)
  const { s, mapEnabled, signedIn } = context
  const now = new Date()
  const heading = s.heroTitle.split(/(favorit Anda)/i)

  return <DirectoryShell context={context}>
      <section id="beranda" className={`home-hero${s.heroPhotoKey ? " has-cover" : ""}`}>
        {s.heroPhotoKey && <Image fill priority src={imageUrl(s.heroPhotoKey)} alt="" sizes="100vw" className="home-hero-cover" />}
        <h1>{heading.map((part, i) => i % 2 ? <em key={i}>{part}</em> : part)}</h1>
        <p>{s.heroText}</p>
        <form role="search" action="/umkm"><Search size={20} /><input type="search" name="q" aria-label="Cari UMKM, produk, atau wilayah RW" placeholder="Cari warung, produk, atau RW..." /><button>Cari</button></form>
      </section>

      {tiles.length > 0 && <section id="kategori" className="home-section home-categories"><div className="home-wrap">
        <div data-reveal="" className="home-centered"><h2>Jelajahi berdasarkan kategori</h2><p>Pilih bidang usaha warga untuk menemukan layanan dan produk terdekat.</p></div>
        <div className="home-grid three">{tiles.map(k => <Link data-reveal="" className="home-tile" key={k.id} href={`/umkm?category=${k.slug}`} style={{ backgroundColor: k.color }}>
          {k.image && <Image fill src={`/beranda/${k.image}.webp`} alt="" sizes="(min-width: 900px) 350px, 46vw" />}
          <span><strong>{k.label}</strong><small>{k._count.umkm} usaha<span className="home-wide-only"> terdaftar</span></small></span>
        </Link>)}</div>
      </div></section>}

      <section id="katalog" className="home-section"><div className="home-wrap">
        <div data-reveal="" className="home-heading"><h2>Jelajahi UMKM sekitar Medokan Semampir</h2><AllLink href="/umkm">Lihat semua UMKM</AllLink></div>
        {shops.length ? <div className="home-grid three">{shops.map(shop => <BusinessCard key={shop.id} shop={shop} now={now} />)}</div> : <p>Belum ada UMKM yang dipublikasikan.</p>}
      </div></section>

      <section id="produk" className="home-section home-products"><div className="home-wrap">
        <div data-reveal="" className="home-heading"><div><h2>Produk Lokal</h2><p>Produk unggulan langsung dari pelaku UMKM Medokan Semampir.</p></div><AllLink href="/produk">Lihat semua produk</AllLink></div>
        {products.items.length ? <div className="home-grid four">{products.items.map(p => <LocalProduct key={p.id} product={p} now={now} />)}</div> : <p>Belum ada produk yang dipublikasikan.</p>}
      </div></section>

      {mapEnabled && <section id="peta" className="home-section"><div className="home-wrap">
        <div data-reveal="" className="home-heading"><div><h2>Peta Sebaran UMKM</h2><p>Pantau persebaran usaha terverifikasi di seluruh RW Kelurahan Medokan Semampir.</p></div></div>
        <div data-reveal="" className="home-map-frame"><div className="home-map">
          <LeafletMap pins={pins} labels mobilePreview className="h-full" />
          <Link href="/peta" className="home-pill"><Expand size={15} />Buka peta lengkap</Link>
          {!pins.length && <p className="home-map-empty">Belum ada titik usaha yang dipublikasikan.</p>}
        </div>
        <dl className="home-stats">
          <div><BadgeCheck /><dt>{stats.umkm} UMKM</dt><dd>Terverifikasi kelurahan</dd></div>
          <div><MapPin /><dt>{new Set(pins.map(p => p.rw).filter(Boolean)).size} RW</dt><dd>Wilayah tercakup peta</dd></div>
          <div><Package /><dt>{stats.products} Produk</dt><dd>Tampil di katalog</dd></div>
        </dl></div>
      </div></section>}

      <section id="tentang" className="home-section home-program"><div className="home-wrap"><div data-reveal="" className="home-banner">
        <div><small>{s.heroBadgeText ? `${s.heroBadgeText.toUpperCase()} · KELURAHAN MEDOKAN SEMAMPIR` : "KKN TEMATIK 2026 · KELURAHAN MEDOKAN SEMAMPIR"}</small><h2>Mendukung UMKM lokal naik kelas melalui pendataan digital</h2><p>Seluruh data usaha diverifikasi oleh tim Kelurahan Medokan Semampir bersama mahasiswa KKN Tematik 2026 untuk memudahkan warga menemukan usaha terdekat.</p></div>
        <Link className="home-pill" href={signedIn ? "/admin" : "/login"}><LogIn size={18} />{signedIn ? "Buka Dashboard" : "Masuk Petugas / Admin"}</Link>
      </div></div></section>
  </DirectoryShell>
}
