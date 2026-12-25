import Link from "next/link"
import { HBars, MonthBars } from "@/features/laporan/components/charts"
import { InputButtons } from "@/features/umkm/components/input-buttons"
import { LocalDrafts } from "@/features/survei/components/local-drafts"
import { PageHeader, Panel } from "@/components/admin/page-header"
import { ProgressTable } from "@/features/laporan/components/progress-table"
import { requireUser } from "@/lib/auth"
import { can } from "@/lib/permissions"
import { prisma } from "@/lib/prisma"
import { getStats } from "@/features/laporan/laporan.service"
import { adminWhere } from "@/features/umkm/umkm.service"

export async function DetailedDashboard() {
  const user = await requireUser()
  const where = adminWhere(user, {})
  const semua = can(user, "umkm.viewAll") || can(user, "umkm.editAll")
  const [s, belum] = await Promise.all([
    getStats(where),
    prisma.umkm.findMany({
      where: { ...where, enumeratorId: user.id, verificationStatus: { in: ["REVISION", "DRAFT"] } }, orderBy: [{ verificationStatus: "desc" }, { updatedAt: "desc" }], take: 6,
      select: { id: true, businessName: true, verificationStatus: true, survey: { select: { completenessPercentage: true } } },
    }),
  ])
  const n = (d: { key: string; total: number }[], k: string) => d.find((x) => x.key === k)!.total
  // Tahap kerja satu data, dari pengisian sampai tampil di publik. Tiap angka membuka daftarnya.
  const alur = [
    ["Draft", n(s.verification, "DRAFT"), "verification=DRAFT"],
    ["Menunggu verifikasi", n(s.verification, "PENDING"), "verification=PENDING"],
    ["Perlu revisi", n(s.verification, "REVISION"), "verification=REVISION"],
    ["Terverifikasi", n(s.verification, "VERIFIED"), "verification=VERIFIED"],
    ["Dipublikasikan", n(s.publication, "PUBLISHED"), "publication=PUBLISHED"],
  ] as const
  return (
    <>
      <PageHeader title={`Halo, ${user.name}`} text={semua ? "Ringkasan seluruh pendataan UMKM" : "Ringkasan data yang menjadi tanggung jawab Anda"}>
        {can(user, "umkm.create") && <InputButtons />}
      </PageHeader>
      <div className="flex flex-col gap-6">
        <LocalDrafts userId={user.id} />
        <nav aria-label="Alur data" className="field overflow-hidden rounded-xl">
          <ol className="grid grid-cols-2 gap-px bg-biru sm:grid-cols-3 xl:grid-cols-5">
            {alur.map(([label, total, filter]) => (
              <li key={label} className="bg-navy last:max-sm:col-span-2 sm:max-xl:last:col-span-2">
                <Link href={`/admin/umkm?${filter}`} className="flex h-full flex-col justify-between gap-5 p-5 outline-none hover:bg-navy-dalam focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-inset">
                  <span className="text-sm text-di-navy">{label}</span>
                  <span className={total ? "text-4xl font-extrabold tabular-nums" : "text-4xl font-extrabold text-di-navy tabular-nums"}>{total}</span>
                </Link>
              </li>
            ))}
          </ol>
        </nav>
        <dl className="flex flex-wrap gap-x-10 gap-y-3">
          {([
            ["UMKM terdata", s.total], ["UMKM tampil di website", s.publicTotal],
            ["Produk terdata", s.products], ["Produk tampil di website", s.publicProducts], ["Kategori aktif", s.categories],
          ] as const).map(([label, total]) => (
            <div key={label} className="flex items-baseline gap-2"><dd className="order-first text-xl font-extrabold text-navy tabular-nums">{total}</dd><dt className="text-muted-foreground">{label}</dt></div>
          ))}
        </dl>
        {belum.length > 0 && (
          <Panel title="Data Anda yang belum selesai">
            <ul className="divide-y">
              {belum.map((u) => (
                <li key={u.id}>
                  <Link href={`/survei/isi?id=${u.id}`} className="flex min-h-12 items-center justify-between gap-3 text-sm hover:underline">
                    <span className="truncate font-semibold">{u.businessName}</span>
                    <span className="shrink-0 text-muted-foreground">{u.verificationStatus === "REVISION" ? "Perlu revisi" : `Lengkap ${u.survey?.completenessPercentage ?? 0}%`}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </Panel>
        )}
        <div className="grid gap-5 xl:grid-cols-2">
          <Panel title="UMKM per kategori"><HBars data={s.byCategory} /></Panel>
          <Panel title="UMKM per RT/RW"><HBars data={s.byArea} /></Panel>
          <Panel title="Pendataan per bulan"><MonthBars data={s.byMonth} /></Panel>
          <Panel title="Status NIB"><HBars data={s.nib} /></Panel>
          <Panel title="Skala usaha"><HBars data={s.byScale} /></Panel>
          <Panel title="Status verifikasi"><HBars data={s.verification} /></Panel>
          <Panel title="Status publikasi"><HBars data={s.publication} /></Panel>
        </div>
        {semua && <Panel title="Progres petugas"><ProgressTable rows={s.byEnumerator} /></Panel>}
      </div>
    </>
  )
}
