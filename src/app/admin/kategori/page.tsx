import { Pencil, Plus, Trash2 } from "lucide-react"
import { deleteCategory, deleteScale } from "@/features/master/master.actions"
import { ActionButton } from "@/components/admin/action-button"
import { CategoryDialog, ScaleDialog } from "@/features/master/components/master-dialogs"
import { PageHeader, Panel } from "@/components/admin/page-header"
import { Button } from "@/components/ui/button"
import { requireUser } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

/** Satu sumber untuk pilihan di formulir survei, filter dashboard, dan halaman publik. */
export default async function Page() {
  await requireUser("category.manage")
  const umkm = { where: { deletedAt: null } }
  const [rows, scales] = await Promise.all([
    prisma.category.findMany({ orderBy: { name: "asc" }, include: { _count: { select: { umkm } } } }),
    prisma.businessScale.findMany({ orderBy: { sortOrder: "asc" }, include: { _count: { select: { umkm } } } }),
  ])
  return (
    <>
      <PageHeader title="Data master" text="Pilihan yang dipakai formulir survei, dashboard, dan website. Data nonaktif tidak bisa dipilih lagi, tetapi data lama tetap memakainya." />
      <div className="flex flex-col gap-6">
        <Panel title="Kategori usaha">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">Tampil di katalog, filter, dan warna pin peta.</p>
            <CategoryDialog><Button size="lg"><Plus />Tambah kategori</Button></CategoryDialog>
          </div>
          <ul className="divide-y">
            {rows.map((k) => (
              <li key={k.id} className="flex flex-wrap items-center gap-3 py-4 text-sm">
                <span className="size-4 shrink-0 rounded-full" style={{ background: k.color }} aria-hidden />
                <div className="min-w-0 flex-1 basis-44"><p className="font-semibold">{k.name}{!k.isActive && <span className="ml-2 font-normal text-muted-foreground">(nonaktif)</span>}</p><p className="text-muted-foreground">{k.description ?? ""} {k._count.umkm} UMKM</p></div>
                <div className="flex gap-1">
                  <CategoryDialog value={{ id: k.id, name: k.name, description: k.description ?? "", color: k.color, isActive: k.isActive }}><Button variant="outline" aria-label={`Edit ${k.name}`}><Pencil />Edit</Button></CategoryDialog>
                  {k._count.umkm === 0 && <ActionButton variant="ghost" className="text-destructive" aria-label={`Hapus ${k.name}`} action={deleteCategory.bind(null, k.id)} success="Kategori dihapus." confirm={{ title: "Hapus kategori", text: `Kategori ${k.name} belum dipakai dan akan dihapus permanen.` }}><Trash2 />Hapus</ActionButton>}
                </div>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="Skala usaha">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <p className="max-w-[60ch] text-sm text-muted-foreground">Internal, tidak tampil di website. Kriteria awal mengikuti PP 7/2021; sesuaikan bila kelurahan memakai acuan lain.</p>
            <ScaleDialog><Button size="lg"><Plus />Tambah skala</Button></ScaleDialog>
          </div>
          <ul className="divide-y">
            {scales.map((k) => (
              <li key={k.id} className="flex flex-wrap items-center gap-3 py-4 text-sm">
                <div className="min-w-0 flex-1 basis-60"><p className="font-semibold">{k.name}{!k.isActive && <span className="ml-2 font-normal text-muted-foreground">(nonaktif)</span>}</p><p className="text-muted-foreground">{k.description ?? ""} {k._count.umkm} UMKM</p></div>
                <div className="flex gap-1">
                  <ScaleDialog value={{ id: k.id, name: k.name, description: k.description ?? "", isActive: k.isActive }}><Button variant="outline" aria-label={`Edit ${k.name}`}><Pencil />Edit</Button></ScaleDialog>
                  {k._count.umkm === 0 && <ActionButton variant="ghost" className="text-destructive" aria-label={`Hapus ${k.name}`} action={deleteScale.bind(null, k.id)} success="Skala dihapus." confirm={{ title: "Hapus skala usaha", text: `Skala ${k.name} belum dipakai dan akan dihapus permanen.` }}><Trash2 />Hapus</ActionButton>}
                </div>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </>
  )
}
