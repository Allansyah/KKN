import Link from "next/link"
import { PageHeader } from "@/components/admin/page-header"
import { Empty } from "@/components/list-tools"
import { Button } from "@/components/ui/button"
import { requireUser } from "@/lib/auth"
import { tanggalJam, wilayah } from "@/lib/format"
import { can } from "@/lib/permissions"
import { prisma } from "@/lib/prisma"

export default async function Page() {
  const user = await requireUser("umkm.verify")
  const lihatSemua = can(user, "umkm.viewAll") || can(user, "umkm.editAll")
  const cakupan = { deletedAt: null, ...(lihatSemua ? {} : { enumeratorId: user.id }) }
  const include = { category: true, enumerator: { select: { name: true } }, survey: true } as const
  const [pending, siap] = await Promise.all([
    prisma.umkm.findMany({ where: { ...cakupan, verificationStatus: "PENDING" }, orderBy: { submittedAt: "asc" }, include }),
    prisma.umkm.findMany({ where: { ...cakupan, verificationStatus: "VERIFIED", publicationStatus: "UNPUBLISHED" }, orderBy: { verifiedAt: "asc" }, include }),
  ])
  const daftar = (rows: typeof pending, tombol: string) => (
    <ul className="divide-y rounded-xl border bg-card">
      {rows.map((u) => (
        <li key={u.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
          <div className="min-w-0 text-sm">
            <p className="text-base font-semibold">{u.businessName}</p>
            <p className="text-muted-foreground">{[u.category?.name, wilayah(u.rw, u.rt), `lengkap ${u.survey?.completenessPercentage ?? 0}%`].filter(Boolean).join(", ")}</p>
            <p className="text-muted-foreground">Petugas {u.enumerator.name}{u.submittedAt && `, dikirim ${tanggalJam(u.submittedAt)}`}</p>
          </div>
          <Button asChild size="lg"><Link href={`/admin/umkm/${u.id}`}>{tombol}</Link></Button>
        </li>
      ))}
    </ul>
  )
  return (
    <>
      <PageHeader title="Verifikasi dan kurasi" text="Data yang paling lama menunggu ada di atas." />
      <h2 className="mb-3 font-semibold">Menunggu verifikasi ({pending.length})</h2>
      {pending.length ? daftar(pending, "Periksa") : <Empty title="Tidak ada yang menunggu">Data baru muncul di sini setelah petugas mengirimnya.</Empty>}
      <h2 className="mt-8 mb-3 font-semibold">Terverifikasi, belum dipublikasikan ({siap.length})</h2>
      {siap.length ? daftar(siap, "Kurasi") : <p className="text-sm text-muted-foreground">Semua data terverifikasi sudah diputuskan publikasinya.</p>}
    </>
  )
}
