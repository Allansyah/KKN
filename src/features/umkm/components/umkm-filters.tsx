import Link from "next/link"
import { Search } from "lucide-react"
import { FilterSelect, toOptions } from "@/components/list-tools"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { PUBLICATION_LABEL, VERIFICATION_LABEL } from "@/lib/labels"
import { can, type Actor } from "@/lib/permissions"
import { prisma } from "@/lib/prisma"
import { adminWhere, areaOptions } from "@/features/umkm/umkm.service"
import { type Filter } from "@/lib/search-params"

export async function UmkmFilters({ user, filter, path, search = false, period = false }: { user: Actor; filter: Filter; path: string; search?: boolean; period?: boolean }) {
  const semua = can(user, "umkm.viewAll") || can(user, "umkm.editAll")
  const [kategori, area, petugas] = await Promise.all([
    prisma.category.findMany({ orderBy: { name: "asc" } }),
    areaOptions(adminWhere(user, {})),
    semua ? prisma.user.findMany({ where: { umkm: { some: {} } }, orderBy: { name: "asc" }, select: { id: true, name: true } }) : [],
  ])
  const tgl = (name: string, label: string) => (
    <label className="flex min-w-0 flex-col gap-1 text-xs font-semibold text-muted-foreground">{label}<Input type="date" name={name} defaultValue={filter[name]} className="text-foreground" /></label>
  )
  return (
    <form action={path} className="mb-5 grid grid-cols-2 items-end gap-3 rounded-xl border bg-card p-4 md:grid-cols-3 xl:grid-cols-6">
      {search && <label className="col-span-full flex flex-col gap-1 text-xs font-semibold text-muted-foreground">Cari nama usaha atau pemilik<Input type="search" name="q" defaultValue={filter.q} className="text-foreground" /></label>}
      <FilterSelect name="verification" label="Verifikasi" options={toOptions(VERIFICATION_LABEL)} filter={filter} />
      <FilterSelect name="publication" label="Publikasi" options={toOptions(PUBLICATION_LABEL)} filter={filter} />
      <FilterSelect name="category" label="Kategori" options={kategori.map((k) => ({ value: k.id, label: k.name }))} filter={filter} />
      <FilterSelect name="area" label="RT/RW" options={area} filter={filter} />
      {semua && <FilterSelect name="enumerator" label="Petugas" options={petugas.map((p) => ({ value: p.id, label: p.name }))} filter={filter} />}
      {period && <>{tgl("from", "Dari tanggal")}{tgl("to", "Sampai tanggal")}</>}
      {can(user, "umkm.delete") && search && <FilterSelect name="trash" label="Data terhapus" options={[{ value: "1", label: "Tampilkan terhapus" }]} filter={filter} />}
      <div className="col-span-full flex gap-2"><Button type="submit" size="lg"><Search />Terapkan</Button><Button asChild size="lg" variant="ghost"><Link href={path}>Reset</Link></Button></div>
    </form>
  )
}
