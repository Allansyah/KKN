import { Download } from "lucide-react"
import { HBars, MonthBars } from "@/features/laporan/components/charts"
import { PageHeader, Panel, Stat, StatGrid } from "@/components/admin/page-header"
import { ProgressTable } from "@/features/laporan/components/progress-table"
import { UmkmFilters } from "@/features/umkm/components/umkm-filters"
import { query } from "@/components/list-tools"
import { Button } from "@/components/ui/button"
import { requireUser } from "@/lib/auth"
import { can } from "@/lib/permissions"
import { getStats } from "@/features/laporan/laporan.service"
import { adminWhere } from "@/features/umkm/umkm.service"
import { flat, type SearchParams } from "@/lib/search-params"

export default async function Page({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireUser("report.view")
  const f = { ...(await flat(searchParams)), trash: undefined }
  const s = await getStats(adminWhere(user, f))
  const unduh = (label: string, format: string, sensitive?: string) => (
    <Button asChild size="lg" variant={sensitive ? "ghost" : "outline"}><a href={`/api/admin/export${query(f, { format, sensitive })}`} download><Download />{label}</a></Button>
  )
  return (
    <>
      <PageHeader title="Laporan" text="Angka dan berkas ekspor mengikuti filter di bawah." />
      <UmkmFilters user={user} filter={f} path="/admin/laporan" period />
      <div className="flex flex-col gap-5">
        <Panel title="Ekspor">
          <div className="flex flex-wrap gap-2">{unduh("Excel", "xlsx")}{unduh("CSV", "csv")}{unduh("PDF", "pdf")}</div>
          {can(user, "report.sensitive") && (
            <div className="mt-4 border-t pt-4"><p className="text-sm text-muted-foreground">Berisi kontak, alamat, dan nomor NIB. Simpan dan bagikan hanya untuk keperluan kelurahan. Setiap unduhan dicatat di audit log.</p><div className="mt-2 flex flex-wrap gap-2">{unduh("Excel dengan kolom privat", "xlsx", "1")}{unduh("CSV dengan kolom privat", "csv", "1")}</div></div>
          )}
        </Panel>
        <StatGrid>
          <Stat label="UMKM terdata" value={s.total} /><Stat label="UMKM aktif" value={s.business.find((b) => b.key === "ACTIVE")!.total} />
          <Stat label="Dipublikasikan" value={s.publication.find((b) => b.key === "PUBLISHED")!.total} /><Stat label="Produk" value={s.products} />
        </StatGrid>
        <div className="grid gap-5 xl:grid-cols-2">
          <Panel title="Per kategori"><HBars data={s.byCategory} /></Panel><Panel title="Per RT/RW"><HBars data={s.byArea} /></Panel>
          <Panel title="Status verifikasi"><HBars data={s.verification} /></Panel><Panel title="Status publikasi"><HBars data={s.publication} /></Panel>
          <Panel title="Status NIB"><HBars data={s.nib} /></Panel><Panel title="Pendataan per bulan"><MonthBars data={s.byMonth} /></Panel>
        </div>
        <Panel title="Progres pendataan per petugas"><ProgressTable rows={s.byEnumerator} /></Panel>
      </div>
    </>
  )
}
