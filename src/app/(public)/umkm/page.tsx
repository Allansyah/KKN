import type { Metadata } from "next"
import Link from "next/link"
import { Search } from "lucide-react"
import { Empty, FilterSelect, Pagination, toOptions } from "@/components/list-tools"
import { PageHead } from "@/components/layout/page-head"
import { CardGrid } from "@/features/publik/components/umkm-card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { KIND_LABEL } from "@/lib/labels"
import { listPublic, PER_PAGE, PUBLIC_WHERE, publicStats } from "@/features/publik/publik.service"
import { areaOptions } from "@/features/umkm/umkm.service"
import { flat, pageNo, type SearchParams } from "@/lib/search-params"

export const metadata: Metadata = { title: "Katalog UMKM" }

export default async function Page({ searchParams }: { searchParams: SearchParams }) {
  const f = await flat(searchParams)
  const page = pageNo(f)
  const [{ total, items }, stats, rw, rt] = await Promise.all([
    listPublic(f, page), publicStats(), areaOptions(PUBLIC_WHERE, false),
    areaOptions({ AND: [PUBLIC_WHERE, { consents: { some: { consentType: "LOCATION", isGranted: true } } }] }),
  ])
  const area = rw.flatMap((r) => [r, ...rt.filter((x) => x.value.startsWith(`${r.value}-`))])
  return (
    <>
      <PageHead title="Katalog UMKM" text={`${total} usaha ditemukan`}>
      <form className="mt-8 grid grid-cols-2 items-end gap-3 lg:mt-10 lg:grid-cols-[2fr_1fr_1fr_1fr_1fr_auto]">
        <label className="col-span-full flex flex-col gap-1 text-xs font-semibold text-muted-foreground lg:col-span-1">Nama usaha<Input type="search" name="q" defaultValue={f.q} className="text-foreground" /></label>
        <FilterSelect name="category" label="Kategori" options={stats.categories.map((k) => ({ value: k.slug, label: k.name }))} filter={f} />
        {/* Hanya bila ada data wilayah, misalnya isian RT/RW tidak disembunyikan. */}
        {area.length > 0 && <FilterSelect name="area" label="Wilayah" options={area} filter={f} />}
        <FilterSelect name="kind" label="Jenis" options={toOptions(KIND_LABEL)} filter={f} />
        <label className="flex min-w-0 flex-col gap-1 text-xs font-semibold text-muted-foreground">Urutkan
          <select name="sort" defaultValue={f.sort ?? ""} className="h-11 w-full rounded-md border border-input bg-card px-3 text-base text-foreground md:text-sm"><option value="">Terbaru</option><option value="name">Nama A-Z</option></select>
        </label>
        <Button type="submit" size="lg" className="max-lg:col-span-full"><Search />Terapkan</Button>
      </form>
      </PageHead>
      <div className="wadah py-12 lg:py-16">
      {items.length ? <CardGrid items={items} /> : <Empty title="Tidak ada usaha yang cocok">Coba kata kunci lain atau <Link href="/umkm" className="font-semibold text-biru underline">hapus semua filter</Link>.</Empty>}
      <Pagination path="/umkm" filter={f} page={page} total={total} perPage={PER_PAGE} />
      </div>
    </>
  )
}
