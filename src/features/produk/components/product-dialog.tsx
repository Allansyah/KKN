"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { zodResolver } from "@hookform/resolvers/zod"
import { Loader2, Trash2 } from "lucide-react"
import { FormProvider, useForm } from "react-hook-form"
import { toast } from "sonner"
import { deleteProductAction, saveProductAction } from "@/features/produk/produk.actions"
import { ProductFields } from "@/features/produk/components/product-fields"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { NativeSelect } from "@/components/ui/native-select"
import { emptyProduct, productSchema, type ProductForm } from "@/features/umkm/umkm.schema"

type Pilihan = { id: string; name: string; review?: boolean }

export function ProductDialog({ product, umkm, review, children }: {
  product?: ProductForm; umkm: Pilihan[]
  /** Produk baru menunggu persetujuan sebelum tampil (UMKM sudah tayang). */
  review?: boolean
  children: React.ReactNode
}) {
  const [buka, setBuka] = useState(false)
  return (
    <Dialog open={buka} onOpenChange={setBuka}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl" aria-describedby={undefined} onInteractOutside={(e) => e.preventDefault()}>
        <DialogHeader><DialogTitle>{product ? `Edit ${product.name}` : "Tambah produk"}</DialogTitle></DialogHeader>
        <Isi product={product} umkm={umkm.map((u) => ({ review, ...u }))} tutup={() => setBuka(false)} />
      </DialogContent>
    </Dialog>
  )
}

function Isi({ product, umkm, tutup }: { product?: ProductForm; umkm: Pilihan[]; tutup: () => void }) {
  const router = useRouter()
  const [umkmId, setUmkmId] = useState(umkm.length === 1 ? umkm[0].id : "")
  const [cari, setCari] = useState("")
  const q = cari.trim().toLowerCase()
  const cocok = q ? umkm.filter((u) => u.name.toLowerCase().includes(q) || u.id === umkmId) : umkm
  const dipilih = umkm.find((u) => u.id === umkmId)
  const [awal] = useState(() => product ?? emptyProduct())
  const form = useForm<ProductForm>({ resolver: zodResolver(productSchema), defaultValues: awal, mode: "onTouched" })
  const [menghapus, setMenghapus] = useState(false)
  const simpan = form.handleSubmit(async (d) => {
    if (!umkmId) { toast.error("Pilih UMKM pemilik produk."); return }
    const r = await saveProductAction(umkmId, d).catch(() => ({ ok: false as const, error: "Koneksi terputus. Coba lagi." }))
    if (!r.ok) { toast.error(r.error); return }
    toast.success(!product && dipilih?.review ? "Produk tersimpan. Tampil di website setelah disetujui admin." : "Produk tersimpan.")
    tutup()
    router.refresh()
  })
  async function hapus() {
    if (!product || !confirm(`Hapus produk "${product.name}"? Produk tidak akan tampil lagi di dashboard maupun website.`)) return
    setMenghapus(true)
    const r = await deleteProductAction(product.id).catch(() => ({ ok: false as const, error: "Koneksi terputus. Coba lagi." }))
    setMenghapus(false)
    if (!r.ok) { toast.error(r.error); return }
    toast.success("Produk dihapus.")
    tutup()
    router.refresh()
  }
  return (
    <FormProvider {...form}>
      <form onSubmit={simpan} className="flex flex-col gap-4" noValidate>
        {!product && umkm.length > 1 && (
          <div className="flex flex-col gap-2">
            <label className="flex flex-col gap-1.5 text-sm font-semibold">Cari UMKM
              <Input type="search" value={cari} onChange={(e) => setCari(e.target.value)} placeholder="Ketik nama usaha" />
            </label>
            <label className="flex flex-col gap-1.5 text-sm font-semibold">UMKM pemilik produk
              <NativeSelect value={umkmId} onChange={(e) => setUmkmId(e.target.value)}>
                <option value="">{cocok.length ? `Pilih dari ${cocok.length} UMKM` : "Tidak ada yang cocok"}</option>
                {cocok.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
              </NativeSelect>
            </label>
          </div>
        )}
        {!product && umkm.length === 1 && <p className="text-sm">Untuk <strong>{umkm[0].name}</strong></p>}
        {!product && dipilih?.review && <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-950">UMKM ini sudah tampil di website. Produk baru tampil setelah disetujui admin.</p>}
        <ProductFields />
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
          {product && (
            <Button
              type="button"
              size="lg"
              variant="outline"
              disabled={menghapus || form.formState.isSubmitting}
              onClick={hapus}
              className="border-red-200 bg-red-50/60 text-destructive hover:border-red-400 hover:bg-red-100/70 hover:text-destructive"
            >
              {menghapus ? <Loader2 className="animate-spin" /> : <Trash2 />}
              Hapus produk
            </Button>
          )}
          <Button type="submit" size="lg" className="ml-auto" disabled={form.formState.isSubmitting || menghapus}>
            {form.formState.isSubmitting && <Loader2 className="animate-spin" />}
            Simpan produk
          </Button>
        </div>
      </form>
    </FormProvider>
  )
}
