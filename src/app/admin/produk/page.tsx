import Image from "next/image"
import Link from "next/link"
import { Check, Package, Pencil, Plus, Search, Star, Trash2 } from "lucide-react"
import type { Prisma } from "@prisma/client"
import { approveProductAction, deleteProductAction } from "@/features/produk/produk.actions"
import { ActionButton } from "@/components/admin/action-button"
import { PageHeader } from "@/components/admin/page-header"
import { ProductDialog } from "@/features/produk/components/product-dialog"
import { Empty, FilterSelect, Pagination, toOptions } from "@/components/list-tools"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { requireUser } from "@/lib/auth"
import { rupiah } from "@/lib/format"
import { AVAILABILITY_LABEL, KIND_LABEL } from "@/lib/labels"
import { can, canAddProduct, canEditUmkm, needsProductReview } from "@/lib/permissions"
import { prisma } from "@/lib/prisma"
import { adminWhere, toProductForm } from "@/features/umkm/umkm.service"
import { flat, pageNo, type SearchParams } from "@/lib/search-params"

const PER = 20
export default async function Page({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireUser()
  const f = await flat(searchParams)
  const page = pageNo(f)
  const cakupan = adminWhere(user, {})
  const q = f.q?.trim()
  const where: Prisma.ProductWhereInput = {
    deletedAt: null, umkm: cakupan,
    ...(q ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { umkm: { businessName: { contains: q, mode: "insensitive" } } }] } : {}),
    ...(f.kind === "PRODUCT" || f.kind === "SERVICE" ? { kind: f.kind } : {}),
    ...(f.availability === "AVAILABLE" || f.availability === "OUT_OF_STOCK" ? { availability: f.availability } : {}),
    ...(f.status === "review" ? { needsReview: true } : {}),
  }
  const [total, rows, umkm] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({ where, skip: (page - 1) * PER, take: PER, orderBy: [{ updatedAt: "desc" }, { id: "asc" }], include: { umkm: true, images: { orderBy: { sortOrder: "asc" } } } }),
    prisma.umkm.findMany({
      where: { AND: [cakupan, can(user, "umkm.editAll") ? {} : { enumeratorId: user.id, verificationStatus: { not: "REJECTED" } }] },
      select: { id: true, businessName: true, enumeratorId: true, verificationStatus: true, publicationStatus: true, deletedAt: true }, orderBy: { businessName: "asc" },
    }),
  ])
  const pilihan = umkm.filter((u) => canAddProduct(user, u)).map((u) => ({ id: u.id, name: u.businessName, review: needsProductReview(user, u) }))
  const setuju = can(user, "umkm.publish")
  return (
    <>
      <PageHeader title="Produk" text={`${total} produk dan jasa`}>
        {pilihan.length > 0 && <ProductDialog umkm={pilihan}><Button size="lg"><Plus />Tambah produk</Button></ProductDialog>}
      </PageHeader>
      <form className="mb-5 grid grid-cols-2 items-end gap-3 rounded-xl border bg-card p-4 md:grid-cols-[2fr_1fr_1fr_1fr_auto]">
        <label className="col-span-full flex flex-col gap-1 text-xs font-semibold text-muted-foreground md:col-span-1">Cari produk atau UMKM<Input type="search" name="q" defaultValue={f.q} className="text-foreground" /></label>
        <FilterSelect name="kind" label="Jenis" options={toOptions(KIND_LABEL)} filter={f} />
        <FilterSelect name="availability" label="Ketersediaan" options={toOptions(AVAILABILITY_LABEL)} filter={f} />
        <FilterSelect name="status" label="Status" options={[{ value: "review", label: "Menunggu persetujuan" }]} filter={f} />
        <Button type="submit" size="lg" className="max-md:col-span-full"><Search />Terapkan</Button>
      </form>
      {!rows.length ? <Empty title="Tidak ada produk">Tambahkan produk di sini atau lewat formulir UMKM.</Empty> : (
        <ul className="divide-y rounded-xl border bg-card">
          {rows.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center gap-4 p-4 text-sm">
              {p.images[0] ? <Image src={p.images[0].imageUrl} alt={p.name} width={56} height={56} className="size-14 rounded-lg object-cover" /> : <span className="flex size-14 items-center justify-center rounded-lg bg-muted"><Package className="size-5 text-muted-foreground" /></span>}
              <div className="min-w-0 flex-1 basis-52">
                <p className="text-base font-semibold">{p.name}{p.isFeatured && <Star className="ml-1 inline size-4 fill-cyan text-cyan" aria-label="Unggulan" />}</p>
                <Link href={`/admin/umkm/${p.umkmId}`} className="text-biru hover:underline">{p.umkm.businessName}</Link>
                <p className="text-muted-foreground">{[p.price !== null && rupiah(p.price), AVAILABILITY_LABEL[p.availability], !p.isPublished && "tidak ditampilkan"].filter(Boolean).join(", ")}</p>
                {p.needsReview && <p className="font-semibold text-amber-900">Menunggu persetujuan sebelum tampil di website</p>}
              </div>
              {setuju && p.needsReview && <ActionButton variant="outline" aria-label={`Setujui ${p.name}`} action={approveProductAction.bind(null, p.id)} success="Produk disetujui."><Check />Setujui</ActionButton>}
              {canEditUmkm(user, p.umkm) && (
                <div className="flex gap-1">
                  <ProductDialog product={toProductForm(p)} umkm={[{ id: p.umkmId, name: p.umkm.businessName }]}><Button variant="outline" aria-label={`Edit ${p.name}`}><Pencil />Edit</Button></ProductDialog>
                  <ActionButton variant="ghost" className="text-destructive" aria-label={`Hapus ${p.name}`} action={deleteProductAction.bind(null, p.id)} success="Produk dihapus." confirm={{ title: "Hapus produk", text: `${p.name} tidak akan tampil lagi di dashboard maupun website.` }}><Trash2 />Hapus</ActionButton>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      <Pagination path="/admin/produk" filter={f} page={page} total={total} perPage={PER} />
    </>
  )
}
