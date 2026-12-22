import type { Metadata } from "next"
import { PageHead } from "@/components/layout/page-head"
import { MapExplorer } from "@/components/public/map-explorer"
import { listPins } from "@/services/public"

export const metadata: Metadata = { title: "Peta UMKM" }

export default async function Page() {
  return (
    <>
      <PageHead title="Peta UMKM" text="Hanya usaha yang pemiliknya menyetujui lokasinya ditampilkan." />
      <div className="wadah py-8 lg:py-10"><MapExplorer pins={await listPins()} /></div>
    </>
  )
}
