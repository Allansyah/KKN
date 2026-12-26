import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"
import { redirect } from "next/navigation"
import { ChevronLeft, ChevronRight, Navigation, Package, SearchX, Store } from "lucide-react"
import { query } from "@/components/list-tools"
import { DirectoryShell, getDirectoryContext } from "@/features/publik/components/directory/directory-shell"
import { openingStatus } from "@/features/publik/opening-status"
import { listPublicProducts, publicStats, type PublicProduct } from "@/features/publik/publik.service"
import { rupiah, waLink } from "@/lib/format"
import { KIND_LABEL } from "@/lib/labels"
import { flat, pageNo, type Filter, type SearchParams } from "@/lib/search-params"
import { CatalogFilters } from "@/features/publik/components/directory/catalog-filters"
import { ProductPreview } from "@/features/publik/components/product-preview"
import "./products.css"

export const dynamic = "force-dynamic"
export const metadata: Metadata = { title: "Katalog Produk Lokal" }

const PAGE_SIZE = 8
const WA_PATH = "M12.04 2a9.9 9.9 0 0 0-8.44 15.1L2 22l5.05-1.56A9.92 9.92 0 1 0 12.04 2zm0 18.14a8.22 8.22 0 0 1-4.19-1.15l-.3-.18-3 .93.96-2.92-.2-.31a8.23 8.23 0 1 1 6.73 3.63zm4.52-6.16c-.25-.12-1.46-.72-1.69-.8-.22-.08-.39-.12-.55.13-.17.25-.64.8-.78.97-.14.17-.29.19-.54.06a6.75 6.75 0 0 1-1.99-1.23 7.47 7.47 0 0 1-1.38-1.71c-.14-.25-.02-.38.11-.5.11-.11.25-.29.37-.44.12-.14.16-.25.25-.41.08-.17.04-.31-.02-.44-.06-.12-.55-1.33-.76-1.82-.2-.48-.4-.41-.55-.42h-.47c-.16 0-.43.06-.65.31-.23.25-.86.84-.86 2.04 0 1.21.88 2.38 1 2.54.12.17 1.73 2.65 4.2 3.71.59.25 1.05.41 1.4.52.59.19 1.13.16 1.55.1.47-.07 1.46-.6 1.67-1.17.2-.58.2-1.07.14-1.17-.06-.1-.23-.16-.48-.29z"

function WaSvg() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d={WA_PATH} />
    </svg>
  )
}

function ProductPages({ filter, page, last }: { filter: Filter; page: number; last: number }) {
  const href = (n: number) => "/produk" + query(filter, { page: n === 1 ? undefined : String(n) })
  const numbers = [...new Set([1, 2, page - 1, page, page + 1, last])]
    .filter((n) => n > 0 && n <= last)
    .sort((a, b) => a - b)

  return (
    <nav className="products-pages" aria-label="Halaman Katalog Produk">
      <p>
        <span className="home-wide-only">Halaman </span>
        <span className="home-mobile-only">Hal. </span>
        {page} dari {last}
      </p>
      <div className="products-pages-list">
        {page > 1
          ? <Link aria-label="Halaman sebelumnya" href={href(page - 1)}><ChevronLeft /></Link>
          : <span aria-disabled="true"><ChevronLeft /></span>}

        {numbers.map((n, i) => (
          <span className="products-page-group" key={n}>
            {i > 0 && numbers[i - 1] < n - 1 && <span aria-hidden="true">…</span>}
            <Link href={href(n)} aria-current={page === n ? "page" : undefined} aria-label={`Halaman ${n}`}>{n}</Link>
          </span>
        ))}

        {page < last
          ? <Link aria-label="Halaman berikutnya" href={href(page + 1)}><ChevronRight /></Link>
          : <span aria-disabled="true"><ChevronRight /></span>}
      </div>
    </nav>
  )
}

function CatalogProductCard({ product: p, now }: { product: PublicProduct; now: Date }) {
  const shop = p.umkm
  const status = openingStatus(shop, now)
  const isOpen = status === "Buka"
  const catLabel = p.category || shop.category || KIND_LABEL[p.kind]
  const hasRoute = shop.latitude !== null && shop.longitude !== null

  return (
    <article data-reveal="" className="products-card">
      <ProductPreview product={p} shop={shop}>
        <button type="button" className="products-card-trigger pv-trigger" aria-label={`Lihat detail ${p.name}`} />
      </ProductPreview>
      <div className="products-card-main">
        <div className="products-card-photo">
          {p.images[0]
            ? <Image src={p.images[0].url} alt={p.images[0].alt} fill sizes="(min-width: 980px) 240px, 45vw" />
            : <Package size={34} aria-hidden="true" />}
        </div>

        <div className="products-card-tags">
          <span className="products-card-cat">{catLabel}</span>
          {shop.rw && <span className="products-card-rw">RW {shop.rw}</span>}
        </div>

        <h2>{p.name}</h2>

        {p.price !== null ? (
          <p className="products-card-price">
            {rupiah(p.price)} {p.priceUnit && <span>/{p.priceUnit}</span>}
          </p>
        ) : (
          <p className="products-card-price is-muted">Tanya harga</p>
        )}

        <Link href={`/umkm/${shop.slug}`} className="products-card-store">
          <span className="products-card-avatar" aria-hidden="true">
            {shop.image ? <Image src={shop.image} alt="" fill sizes="20px" /> : <Store size={11} />}
          </span>
          <span className="products-card-store-name">{shop.businessName}</span>
        </Link>

        <div className="products-card-hours">
          <span className="products-card-time">
            {shop.openTime && shop.closeTime ? `${shop.openTime} - ${shop.closeTime}` : "Jam belum diisi"}
          </span>
          <span className={`products-card-status ${isOpen ? "is-open" : ""}`}>{status}</span>
        </div>
      </div>

      <div className="products-card-actions">
        {shop.whatsapp ? (
          <a
            href={waLink(shop.whatsapp, p.name)}
            target="_blank"
            rel="noopener noreferrer"
            className="products-btn-order"
          >
            <WaSvg />
            <span>{p.availability === "OUT_OF_STOCK" ? "Tanya Stok" : "Pesan Sekarang"}</span>
          </a>
        ) : (
          <Link href={`/umkm/${shop.slug}`} className="products-btn-order">
            <span>Lihat Usaha</span>
          </Link>
        )}

        {hasRoute && (
          <a
            href={`https://www.google.com/maps/dir/?api=1&destination=${shop.latitude},${shop.longitude}`}
            target="_blank"
            rel="noopener noreferrer"
            className="products-btn-route"
          >
            <Navigation size={14} aria-hidden="true" />
            <span>Rute</span>
          </a>
        )}
      </div>
    </article>
  )
}

export default async function ProductsCatalog({ searchParams }: { searchParams: SearchParams }) {
  const filter = await flat(searchParams)
  if (filter.featured) filter.featured = "1"
  const rw = filter.area?.match(/^0?([1-9])(?:-\d{2,3})?$/)?.[1]
  filter.area = rw?.padStart(2, "0")

  const page = pageNo(filter)
  const now = new Date()

  const [context, results, stats] = await Promise.all([
    getDirectoryContext(),
    listPublicProducts(filter, page, PAGE_SIZE, now),
    publicStats(),
  ])

  const last = Math.max(1, Math.ceil(results.total / PAGE_SIZE))
  if (page > last) redirect("/produk" + query(filter, { page: last > 1 ? String(last) : undefined }))

  const categories = stats.categories
    .filter((k) => k._count.umkm || k.slug === filter.category)
    .map((k) => ({ value: k.slug, label: k.name }))

  return (
    <DirectoryShell context={context}>
      <CatalogFilters path="/produk" filter={filter} categories={categories} total={results.total} />

      <section id="produk" className="home-wrap products-results" aria-label="Daftar Produk Lokal">
        {results.items.length > 0 ? (
          <>
            <div className="products-grid">
              {results.items.map((item) => <CatalogProductCard key={item.id} product={item} now={now} />)}
            </div>
            <ProductPages filter={filter} page={page} last={last} />
          </>
        ) : (
          <div className="products-empty">
            <SearchX size={34} aria-hidden="true" />
            <h2>Tidak ada produk yang cocok</h2>
            <p>Coba ubah kata kunci pencarian atau atur ulang filter kategori dan RW.</p>
            <Link href="/produk" className="products-empty-reset">Reset Semua Filter</Link>
          </div>
        )}
      </section>
    </DirectoryShell>
  )
}
