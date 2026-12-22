import type { Metadata } from "next"
import { PageHead } from "@/components/layout/page-head"
import { MapExplorer } from "@/features/publik/components/map-explorer"
import { listPins } from "@/features/publik/publik.service"

export const metadata: Metadata = { title: "Peta UMKM" }

export default async function Page() {
  return (
    <>
      <PageHead title="Peta UMKM" text="Hanya usaha yang pemiliknya menyetujui lokasinya ditampilkan." />
      <div className="wadah py-8 lg:py-10"><MapExplorer pins={await listPins()} /></div>
    </>
  )
}
