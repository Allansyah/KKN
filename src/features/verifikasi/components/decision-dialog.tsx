"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { Ban, RotateCcw } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { NativeSelect } from "@/components/ui/native-select"
import { Textarea } from "@/components/ui/textarea"
import { reviewAction } from "@/features/verifikasi/verifikasi.actions"

const bagian = ["Identitas usaha", "Lokasi & peta", "Foto dokumentasi", "Produk & harga"]
const alasan = ["Data duplikat dengan UMKM terdaftar", "Lokasi usaha di luar wilayah Medokan Semampir", "Usaha sudah tidak aktif beroperasi", "Data tidak valid / tidak dapat diverifikasi"]

export function DecisionDialog({ id, revision, decision, published, children }: {
  id: string; revision: number; decision: "REVISION" | "REJECTED"; published: boolean; children: React.ReactNode
}) {
  const [open, setOpen] = useState(false)
  const [busy, start] = useTransition()
  const router = useRouter()
  const revise = decision === "REVISION"
  const Icon = revise ? RotateCcw : Ban
  function submit(data: FormData) {
    const note = String(data.get("note") ?? "").trim()
    if (note.length < 5) { toast.error("Tuliskan catatan minimal 5 karakter."); return }
    const notes = [data.getAll("topic").join(", "), note].filter(Boolean).join("\n")
    if (notes.length > 1000) { toast.error("Ringkas alasan dan catatan hingga maksimal 1000 karakter."); return }
    start(async () => {
      const result = await reviewAction(id, { decision, notes, revision }).catch(() => ({ ok: false as const, error: "Koneksi terputus. Coba lagi." }))
      if (!result.ok) { toast.error(result.error); return }
      toast.success(revise ? "Permintaan revisi dikirim." : "Pengajuan ditolak.")
      setOpen(false)
      router.refresh()
    })
  }
  return <Dialog open={open} onOpenChange={(value) => { if (!busy) setOpen(value) }}>
    <DialogTrigger asChild><Button variant="outline" className={revise ? "" : "border-red-200 bg-red-50 text-red-800"}><Icon />{children}</Button></DialogTrigger>
    <DialogContent className="max-h-[90dvh] overflow-auto bg-card">
      <DialogHeader><DialogTitle>{revise ? "Minta revisi data UMKM" : "Tolak pengajuan UMKM"}</DialogTitle>
        <DialogDescription>{revise ? published ? "Data akan disembunyikan sampai diverifikasi ulang." : "Petugas akan melihat catatan perbaikan ini." : "Data yang ditolak tetap tersimpan internal bersama alasannya."}</DialogDescription>
      </DialogHeader>
      <form className="grid gap-5 text-sm" onSubmit={e => { e.preventDefault(); submit(new FormData(e.currentTarget)) }}>
        {revise ? <fieldset><legend className="mb-2 font-semibold">Bagian yang perlu diperbaiki</legend>
          <div className="grid gap-2 sm:grid-cols-2">{bagian.map(item => <label key={item} className="flex items-center gap-2 rounded-lg border p-3 has-checked:border-primary has-checked:bg-accent"><input name="topic" type="checkbox" value={item} />{item}</label>)}</div>
        </fieldset> : <label className="grid gap-2 font-semibold">Alasan penolakan<NativeSelect name="topic">{alasan.map(item => <option key={item}>{item}</option>)}</NativeSelect></label>}
        <label className="grid gap-2 font-semibold">{revise ? "Catatan untuk petugas" : "Keterangan tambahan"}<Textarea name="note" required minLength={5} maxLength={1000} rows={4} /></label>
        <DialogFooter><Button type="button" variant="outline" disabled={busy} onClick={() => setOpen(false)}>Batal</Button><Button disabled={busy} variant={revise ? "default" : "destructive"}>{revise ? "Kirim permintaan revisi" : "Konfirmasi tolak"}</Button></DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
}
