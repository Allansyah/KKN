import Link from "next/link"
import { PackagePlus } from "lucide-react"
import { InputButtons } from "@/features/umkm/components/input-buttons"
import { LocalDrafts } from "@/features/survei/components/local-drafts"
import { ProductDialog } from "@/features/produk/components/product-dialog"
import { PageHeader } from "@/components/admin/page-header"
import { UmkmFilters } from "@/features/umkm/components/umkm-filters"
import { Empty, Pagination } from "@/components/list-tools"
import { PublicationBadge, VerificationBadge } from "@/features/umkm/components/status-badge"
import { Button } from "@/components/ui/button"
import { requireUser } from "@/lib/auth"
import { tanggal, wilayah } from "@/lib/format"
import { can, canAddProduct, canEditUmkm, needsProductReview } from "@/lib/permissions"
import { prisma } from "@/lib/prisma"
import { adminWhere } from "@/features/umkm/umkm.service"
import { flat, pageNo, type SearchParams } from "@/lib/search-params"

const PER = 20
export default async function Page({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireUser()
  const f = await flat(searchParams)
  const page = pageNo(f)
  const where = adminWhere(user, f)
  const [total, rows] = await Promise.all([
    prisma.umkm.count({ where }),
    prisma.umkm.findMany({ where, skip: (page - 1) * PER, take: PER, orderBy: [{ createdAt: "desc" }, { id: "asc" }], include: { category: true, enumerator: { select: { name: true } } } }),
  ])
  const aksi = (u: (typeof rows)[number]) => (
    <div className="flex flex-wrap gap-1 xl:flex-col xl:items-stretch">
      <Button asChild variant="outline"><Link href={`/admin/umkm/${u.id}`} aria-label={`Detail ${u.businessName}`}>Detail</Link></Button>
      {canEditUmkm(user, u) && <Button asChild variant="ghost"><Link href={`/admin/umkm/${u.id}/edit`} aria-label={`Edit ${u.businessName}`}>Edit</Link></Button>}
      {canAddProduct(user, u) && (
        <ProductDialog umkm={[{ id: u.id, name: u.businessName }]} review={needsProductReview(user, u)}>
          <Button variant="ghost" aria-label={`Tambah produk ${u.businessName}`}><PackagePlus />Produk</Button>
        </ProductDialog>
      )}
    </div>
  )
  return (
    <>
      <PageHeader title="Data UMKM" text={`${total} data sesuai filter`}>
        {can(user, "report.view") && <Button asChild size="lg" variant="outline"><Link href="/admin/laporan">Ekspor data</Link></Button>}
        {can(user, "umkm.create") && <InputButtons />}
      </PageHeader>
      <div className="mb-5 empty:hidden"><LocalDrafts userId={user.id} /></div>
      <UmkmFilters user={user} filter={f} path="/admin/umkm" search />
      {!rows.length ? <Empty title="Tidak ada data UMKM">Ubah filter, atau mulai mendata UMKM baru.</Empty> : (
        <>
          <ul className="flex flex-col gap-3 xl:hidden">
            {rows.map((u) => (
              <li key={u.id} className="rounded-xl border bg-card p-4">
                <p className="font-semibold">{u.businessName}</p>
                <p className="mt-0.5 text-sm text-muted-foreground">{[u.ownerName, u.category?.name, wilayah(u.rw, u.rt)].filter(Boolean).join(", ") || "Belum lengkap"}</p>
                <p className="text-sm text-muted-foreground">{u.enumerator.name}, {tanggal(u.createdAt)}</p>
                <div className="my-3 flex flex-wrap gap-2"><VerificationBadge status={u.verificationStatus} /><PublicationBadge status={u.publicationStatus} /></div>
                {aksi(u)}
              </li>
            ))}
          </ul>
          <div className="hidden overflow-x-auto rounded-xl border bg-card xl:block">
            <table className="w-full text-sm">
              <thead><tr className="border-b bg-muted text-left">{["Nama UMKM", "Pemilik", "Kategori", "RT/RW", "Pendataan", "Petugas", "Verifikasi", "Publikasi", "Aksi"].map((h) => <th key={h} className="px-3 py-3 font-semibold">{h}</th>)}</tr></thead>
              <tbody className="divide-y">
                {rows.map((u) => (
                  <tr key={u.id}>
                    <td className="px-3 py-2 font-semibold"><Link href={`/admin/umkm/${u.id}`} className="hover:underline">{u.businessName}</Link></td><td className="px-3 py-2">{u.ownerName ?? "-"}</td>
                    <td className="px-3 py-2">{u.category?.name ?? "-"}</td><td className="px-3 py-2 whitespace-nowrap">{wilayah(u.rw, u.rt) || "-"}</td>
                    <td className="px-3 py-2 whitespace-nowrap">{tanggal(u.createdAt)}</td><td className="px-3 py-2">{u.enumerator.name}</td>
                    <td className="px-3 py-2"><VerificationBadge status={u.verificationStatus} /></td><td className="px-3 py-2"><PublicationBadge status={u.publicationStatus} /></td>
                    <td className="px-3 py-2">{aksi(u)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
      <Pagination path="/admin/umkm" filter={f} page={page} total={total} perPage={PER} />
    </>
  )
}
