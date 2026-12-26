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

  const rw = filter.area?.match(/^0?([1-9])(?:-\d{2,3})?$/)?.[1]?.padStart(2, "0") ?? ""
  const initialCat = filter.category
    ? (stats.categories.find((c) => c.slug === filter.category || c.name === filter.category)?.name ?? "")
    : ""

  return (
    <DirectoryShell context={context}>
      <PetaExplorer
        pins={pins}
        categories={categories}
        initialQuery={filter.q ?? ""}
        initialRw={rw}
        initialCategory={initialCat}
        initialSlug={filter.umkm}
      />
    </DirectoryShell>
  )
}
