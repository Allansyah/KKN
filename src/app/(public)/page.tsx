import Link from "next/link"
import { Search } from "lucide-react"
import { LeafletMap } from "@/features/peta/components/map"
import { ProductCard } from "@/features/publik/components/product-card"
import { FeaturedUmkm } from "@/features/publik/components/umkm-card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { getSettings } from "@/features/pengaturan/pengaturan.schema"
import { listFeatured, listPins, listPublic, listPublicProducts, publicStats } from "@/features/publik/publik.service"

function Kepala({ title, href, link }: { title: string; href: string; link: string }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-3 lg:mb-12">
      <h2 className="text-section font-extrabold text-navy">{title}</h2>
      <Link href={href} className="tautan text-biru">{link}</Link>
    </div>
  )
}

export default async function Home() {
  const [s, stats, unggulan, terbaru, produk, pins] = await Promise.all([
    getSettings(), publicStats(), listFeatured(3), listPublic({}, 1), listPublicProducts({ featured: "1" }, 1, 8), listPins(),
  ])
  const kategori = stats.categories.filter((k) => k._count.umkm > 0)
  const usaha = unggulan.length ? unggulan : terbaru.items.slice(0, 3)
  return (
    <>
      <section className="field flex flex-col lg:min-h-[calc(100svh-4.5rem)]">
        <div className="wadah grid gap-x-16 gap-y-6 pt-10 pb-10 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:items-end lg:pt-14 lg:pb-12">
          <h1 className="text-display font-extrabold">{s.heroTitle}</h1>
          <div>
            <p className="max-w-[44ch] text-lead text-di-navy">{s.heroText}</p>
            <form action="/umkm" role="search" className="mt-6 flex gap-2">
              <Input type="search" name="q" aria-label="Cari nama usaha" placeholder="Cari nama usaha" className="h-13 text-foreground md:text-base" />
              <Button type="submit" size="xl"><Search />Cari</Button>
            </form>
            <Link href="/umkm" className="tautan mt-3">Jelajahi semua usaha</Link>
          </div>
        </div>
        <div className="relative flex min-h-80 flex-1 flex-col">
          <LeafletMap pins={pins} labels className="flex-1" />
          <Button asChild size="lg" className="absolute bottom-5 left-(--gutter) z-10 bg-navy text-card hover:bg-navy-dalam active:bg-navy-dalam"><Link href="/peta">Buka peta lengkap</Link></Button>
        </div>
      </section>

      {kategori.length > 0 && (
        <section className="bagian wadah grid gap-x-16 gap-y-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
          <div>
            <h2 className="text-section font-extrabold text-navy">Cari menurut kategori</h2>
            <p className="mt-5 max-w-[34ch] text-lead text-muted-foreground"><strong className="font-semibold text-foreground">{stats.umkm} usaha</strong> dan <strong className="font-semibold text-foreground">{stats.products} produk</strong> dalam {kategori.length} kategori sudah dipublikasikan.</p>
          </div>
          <ul className="grid content-start gap-x-10 sm:grid-cols-2">
            {kategori.map((k) => (
              <li key={k.id} className="border-b">
                <Link href={`/umkm?category=${k.slug}`} className="group flex min-h-18 items-center gap-4 py-3 text-title font-semibold hover:text-biru">
                  <span className="size-4 shrink-0 rounded-full" style={{ background: k.color }} aria-hidden />
                  <span className="min-w-0 break-words underline-offset-4 group-hover:underline">{k.name}</span>
                  <span className="ml-auto text-muted-foreground tabular-nums">{k._count.umkm}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="bg-secondary">
        <div className="bagian wadah">
          <Kepala title={unggulan.length ? "UMKM unggulan" : "UMKM terbaru"} href="/umkm" link="Semua UMKM" />
          {usaha.length ? <FeaturedUmkm items={usaha} /> : <p className="max-w-[40ch] text-lead text-muted-foreground">Belum ada UMKM yang dipublikasikan. Pendataan sedang berlangsung.</p>}
        </div>
      </section>

      {produk.items.length > 0 && (
        <section className="bagian">
          <div className="wadah"><Kepala title="Produk unggulan" href="/produk" link="Semua produk" /></div>
          <ul className="rel" tabIndex={0} aria-label="Produk unggulan">{produk.items.map((p) => <li key={p.id}><ProductCard p={p} umkm={p.umkm} whatsapp={p.umkm.whatsapp} /></li>)}</ul>
        </section>
      )}

      <section className="bagian wadah grid gap-x-16 gap-y-6 border-t lg:grid-cols-2">
        <h2 className="text-section font-extrabold text-navy">Kelurahan Medokan Semampir</h2>
        <div>
          <p className="max-w-[52ch] text-lead whitespace-pre-line">{s.profile}</p>
          <Link href="/tentang" className="tautan mt-4 text-biru">Tentang sistem ini</Link>
        </div>
      </section>

      <section className="field">
        <div className="bagian wadah flex flex-wrap items-end justify-between gap-x-16 gap-y-8">
          <div className="max-w-3xl">
            <h2 className="text-display font-extrabold">Belanja di tetangga sendiri</h2>
            <p className="mt-5 max-w-[44ch] text-lead text-di-navy">Setiap pesanan membantu usaha warga Medokan Semampir terus berjalan.</p>
          </div>
          <Button asChild size="xl"><Link href="/produk">Lihat produk lokal</Link></Button>
        </div>
      </section>
    </>
  )
}
