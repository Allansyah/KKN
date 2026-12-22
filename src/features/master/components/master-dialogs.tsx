"use client"

import { useState } from "react"
import { Modal, Simpan, useSave } from "@/components/admin/modal"
import { CheckRow, FieldShell } from "@/components/form/fields"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { saveCategory, saveScale } from "@/features/master/master.actions"

type Kategori = Parameters<typeof saveCategory>[0]
export function CategoryDialog({ value, children }: { value?: Kategori; children: React.ReactNode }) {
  return <Modal title={value ? "Edit kategori" : "Tambah kategori"} trigger={children}>{(t) => <CategoryForm awal={value} tutup={t} />}</Modal>
}
function CategoryForm({ awal, tutup }: { awal?: Kategori; tutup: () => void }) {
  const [d, setD] = useState<Kategori>(awal ?? { id: null, name: "", description: "", color: "#1078B0", isActive: true })
  const { sibuk, jalan } = useSave(tutup)
  return (
    <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); jalan(() => saveCategory(d)) }}>
      <FieldShell id="k-nama" label="Nama"><Input id="k-nama" required maxLength={60} value={d.name} onChange={(e) => setD({ ...d, name: e.target.value })} /></FieldShell>
      <FieldShell id="k-desk" label="Deskripsi"><Textarea id="k-desk" maxLength={200} value={d.description} onChange={(e) => setD({ ...d, description: e.target.value })} /></FieldShell>
      <FieldShell id="k-warna" label="Warna pin di peta"><Input id="k-warna" type="color" className="w-24 p-1" value={d.color} onChange={(e) => setD({ ...d, color: e.target.value })} /></FieldShell>
      <CheckRow label="Aktif (bisa dipilih di formulir)" checked={d.isActive} onChange={(isActive) => setD({ ...d, isActive })} />
      <Simpan sibuk={sibuk} />
    </form>
  )
}

type Skala = Parameters<typeof saveScale>[0]
export function ScaleDialog({ value, children }: { value?: Skala; children: React.ReactNode }) {
  return <Modal title={value ? "Edit skala usaha" : "Tambah skala usaha"} trigger={children}>{(t) => <ScaleForm awal={value} tutup={t} />}</Modal>
}
function ScaleForm({ awal, tutup }: { awal?: Skala; tutup: () => void }) {
  const [d, setD] = useState<Skala>(awal ?? { id: null, name: "", description: "", isActive: true })
  const { sibuk, jalan } = useSave(tutup)
  return (
    <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); jalan(() => saveScale(d)) }}>
      <FieldShell id="s-nama" label="Nama"><Input id="s-nama" required maxLength={40} value={d.name} onChange={(e) => setD({ ...d, name: e.target.value })} /></FieldShell>
      <FieldShell id="s-desk" label="Kriteria" hint="Tampil sebagai petunjuk untuk petugas saat memilih skala."><Textarea id="s-desk" maxLength={300} value={d.description} onChange={(e) => setD({ ...d, description: e.target.value })} /></FieldShell>
      <CheckRow label="Aktif (bisa dipilih di formulir)" checked={d.isActive} onChange={(isActive) => setD({ ...d, isActive })} />
      <Simpan sibuk={sibuk} />
    </form>
  )
}
