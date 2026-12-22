import type { Metadata } from "next"
import Link from "next/link"
import { Search } from "lucide-react"
import { Empty, FilterSelect, Pagination, toOptions } from "@/components/list-tools"
import { PageHead } from "@/components/layout/page-head"
import { ProductCard } from "@/features/publik/components/product-card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { KIND_LABEL } from "@/lib/labels"
import { listPublicProducts, PER_PAGE, publicStats } from "@/features/publik/publik.service"
import { flat, pageNo, type SearchParams } from "@/lib/search-params"

export const metadata: Metadata = { title: "Katalog produk" }

export default async function Page({ searchParams }: { searchParams: SearchParams }) {
  const f = await flat(searchParams)
  const page = pageNo(f)
  const [{ total, items }, stats] = await Promise.all([listPublicProducts(f, page), publicStats()])
  return (
    <>
      <PageHead title="Katalog produk" text={`${total} produk dan jasa. Pemesanan dilakukan langsung dengan penjual.`}>
      <form className="mt-8 grid grid-cols-2 items-end gap-3 lg:mt-10 lg:grid-cols-[2fr_1fr_1fr_auto]">
        <label className="col-span-full flex flex-col gap-1 text-xs font-semibold text-muted-foreground lg:col-span-1">Nama produk<Input type="search" name="q" defaultValue={f.q} className="text-foreground" /></label>
        <FilterSelect name="category" label="Kategori usaha" options={stats.categories.map((k) => ({ value: k.slug, label: k.name }))} filter={f} />
        <FilterSelect name="kind" label="Jenis" options={toOptions(KIND_LABEL)} filter={f} />
        <Button type="submit" size="lg" className="max-lg:col-span-full"><Search />Terapkan</Button>
      </form>
      </PageHead>
      <div className="wadah py-12 lg:py-16">
      {items.length ? <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">{items.map((p) => <li key={p.id}><ProductCard p={p} umkm={p.umkm} whatsapp={p.umkm.whatsapp} /></li>)}</ul>
        : <Empty title="Tidak ada produk yang cocok">Coba kata kunci lain atau <Link href="/produk" className="font-semibold text-biru underline">hapus semua filter</Link>.</Empty>}
      <Pagination path="/produk" filter={f} page={page} total={total} perPage={PER_PAGE} />
      </div>
    </>
  )
}
