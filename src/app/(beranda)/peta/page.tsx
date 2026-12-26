import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { DirectoryShell, getDirectoryContext } from "@/features/publik/components/directory/directory-shell"
import { listPins, publicStats } from "@/features/publik/publik.service"
import { flat, type SearchParams } from "@/lib/search-params"
import { PetaExplorer } from "./peta-explorer"
import "./peta.css"

export const dynamic = "force-dynamic"
export const metadata: Metadata = { title: "Peta Sebaran UMKM" }

export default async function PetaPage({ searchParams }: { searchParams: SearchParams }) {
  const filter = await flat(searchParams)
  const [context, pins, stats] = await Promise.all([
    getDirectoryContext(),
    listPins(),
    publicStats(),
  ])
  if (!context.s.showPublicMap) redirect("/umkm")

  const pinCategories = new Set(pins.map((p) => p.category))
  const categories = [
    ...new Set([
      ...stats.categories.map((k) => k.name).filter((name) => pinCategories.has(name)),
      ...pinCategories,
    ]),
  ]

  const countByCategory = new Map<string, number>()
  let openCount = 0
  for (const pin of pins) {
    countByCategory.set(pin.category, (countByCategory.get(pin.category) ?? 0) + 1)
    if (pin.status === "Buka") openCount += 1
  }
  const categoryStats = categories.map((name) => ({
    name,
    count: countByCategory.get(name) ?? 0,
  }))

  filter.area = filter.area?.match(/^0?([1-9])(?:-\d{2,3})?$/)?.[1]?.padStart(2, "0")
  const category = stats.categories.find(c => c.slug === filter.category || c.name === filter.category)?.name ?? filter.category
  filter.category = categories.includes(category ?? "") ? category : undefined
  const keyword = filter.q?.trim().toLowerCase()
  const filtered = pins.filter(pin => {
    const rw = pin.rw?.padStart(2, "0")
    if (filter.area && rw !== filter.area) return false
    if (filter.category && pin.category !== filter.category) return false
    if (filter.status === "open" && pin.status !== "Buka") return false
    return !keyword || [pin.name, pin.address, pin.category, rw && `RW ${rw}`, rw && `RW ${Number(rw)}`]
      .filter(Boolean).join(" ").toLowerCase().includes(keyword)
  })
  const isFiltered = Boolean(keyword || filter.area || filter.category || filter.status === "open")

  return (
    <DirectoryShell context={context}>
      <h1 className="sr-only">Peta Sebaran UMKM</h1>
      <PetaExplorer
        pins={filtered}
        totalPins={pins.length}
        openCount={openCount}
        categoryStats={categoryStats}
        filter={filter}
        isFiltered={isFiltered}
        initialSlug={filter.umkm}
      />
    </DirectoryShell>
  )
}
