import type { Metadata } from "next"
import Link from "next/link"
import { redirect } from "next/navigation"
import { ChevronLeft, ChevronRight, SearchX } from "lucide-react"
import { query } from "@/components/list-tools"
import { listPublic, publicStats } from "@/features/publik/publik.service"
import { flat, pageNo, type Filter, type SearchParams } from "@/lib/search-params"
import { BusinessCard } from "@/features/publik/components/directory/cards"
import { DirectoryShell, getDirectoryContext } from "@/features/publik/components/directory/directory-shell"
import { CatalogFilters } from "@/features/publik/components/directory/catalog-filters"

export const dynamic = "force-dynamic"
export const metadata: Metadata = { title: "Katalog UMKM" }
const PAGE_SIZE = 6

function CatalogPages({ filter, page, last }: { filter: Filter; page: number; last: number }) {
  const href = (n: number) => "/umkm" + query(filter, { page: n === 1 ? undefined : String(n) })
  const numbers = [...new Set([1, 2, page - 1, page, page + 1, last])].filter(n => n > 0 && n <= last).sort((a, b) => a - b)
  return <nav className="catalog-pages" aria-label="Halaman katalog">
    <p>Halaman {page} dari {last}</p>
    <div>
      {page > 1 ? <Link aria-label="Halaman sebelumnya" href={href(page - 1)}><ChevronLeft /></Link> : <span aria-disabled="true"><ChevronLeft /></span>}
      {numbers.map((n, i) => <span className="catalog-page-group" key={n}>
        {i > 0 && numbers[i - 1] < n - 1 && <span aria-hidden="true">…</span>}
        <Link href={href(n)} aria-current={page === n ? "page" : undefined} aria-label={`Halaman ${n}`}>{n}</Link>
      </span>)}
      {page < last ? <Link aria-label="Halaman berikutnya" href={href(page + 1)}><ChevronRight /></Link> : <span aria-disabled="true"><ChevronRight /></span>}
    </div>
  </nav>
}

export default async function Catalog({ searchParams }: { searchParams: SearchParams }) {
  const filter = await flat(searchParams)
  // Tautan lama dengan format RW-RT kini membuka semua usaha dalam RW tersebut.
  const rw = filter.area?.match(/^0?([1-9])(?:-\d{2,3})?$/)?.[1]
  filter.area = rw?.padStart(2, "0")
  delete filter.sort
  const page = pageNo(filter)
  const now = new Date()
  const [context, results, stats] = await Promise.all([
    getDirectoryContext(), listPublic(filter, page, PAGE_SIZE, now), publicStats(),
  ])
  const last = Math.max(1, Math.ceil(results.total / PAGE_SIZE))
  if (page > last) redirect("/umkm" + query(filter, { page: last > 1 ? String(last) : undefined }))
  const categories = stats.categories.filter(k => k._count.umkm || k.slug === filter.category).map(k => ({ value: k.slug, label: k.name }))

  return <DirectoryShell context={context}>
    <CatalogFilters path="/umkm" filter={filter} categories={categories} total={results.total} mapEnabled={context.mapEnabled} />
    <section className="home-wrap catalog-results" aria-label="Daftar UMKM">
      {results.items.length ? <>
        <div className="catalog-grid">{results.items.map(shop => <BusinessCard key={shop.id} shop={shop} now={now} />)}</div>
        <CatalogPages filter={filter} page={page} last={last} />
      </> : <div className="catalog-empty">
        <SearchX size={32} /><h2>Tidak ada UMKM yang cocok</h2>
        <p>Coba kata kunci lain atau atur ulang filter pencarian.</p><Link href="/umkm" className="home-pill">Reset semua filter</Link>
      </div>}
    </section>
  </DirectoryShell>
}
