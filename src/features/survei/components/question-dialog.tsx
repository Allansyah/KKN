"use client"

import { useState } from "react"
import { saveFormStep, saveQuestion, saveSystemField, type FormStepInput, type QuestionInput, type SystemFieldInput } from "@/features/survei/pertanyaan.actions"
import { Modal, Simpan, useSave } from "@/components/admin/modal"
import { CheckRow, FieldShell } from "@/components/form/fields"
import { Input } from "@/components/ui/input"
import { NativeSelect } from "@/components/ui/native-select"
import { Textarea } from "@/components/ui/textarea"
import { QUESTION_TYPE_LABEL, keys } from "@/lib/labels"

const PILIHAN = ["SINGLE_CHOICE", "MULTI_CHOICE"]
type Kategori = { id: string; name: string }
type Langkah = Kategori & { key: string | null }

export function QuestionDialog({ value, categories, steps, terkunci, stepId, children }: {
  value?: QuestionInput; categories: Kategori[]
  /** Langkah awal untuk pertanyaan baru. Bawaan: Survei. */
  stepId?: string
  /** Langkah formulir tempat pertanyaan bisa ditaruh. */
  steps: Langkah[]
  /** Sudah ada jawaban: jenis jawaban tidak bisa diganti. */
  terkunci?: boolean
  children: React.ReactNode
}) {
  return <Modal title={value ? "Ubah pertanyaan" : "Tambah pertanyaan"} trigger={children}>{(t) => <Isi awal={value} categories={categories} steps={steps} terkunci={terkunci} stepId={stepId} tutup={t} />}</Modal>
}

function Isi({ awal, categories, steps, terkunci, stepId, tutup }: { awal?: QuestionInput; categories: Kategori[]; steps: Langkah[]; terkunci?: boolean; stepId?: string; tutup: () => void }) {
  const [d, setD] = useState<QuestionInput>(awal ?? { id: null, label: "", hint: "", type: "SHORT_TEXT", options: [], required: false, categoryIds: [], isActive: true, stepId: stepId ?? steps.find((l) => l.key === "SURVEI")?.id ?? null })
  const [opsi, setOpsi] = useState((awal?.options ?? []).join("\n"))
  const { sibuk, jalan } = useSave(tutup)
  const semua = d.categoryIds.length === 0
  return (
    <form className="flex flex-col gap-4" onSubmit={(e) => {
      e.preventDefault()
      jalan(() => saveQuestion({ ...d, options: opsi.split("\n").map((s) => s.trim()).filter(Boolean) }))
    }}>
      <FieldShell id="q-label" label="Pertanyaan"><Input id="q-label" required maxLength={200} value={d.label} onChange={(e) => setD({ ...d, label: e.target.value })} /></FieldShell>
      <FieldShell id="q-hint" label="Petunjuk untuk petugas" hint="Boleh dikosongkan"><Input id="q-hint" maxLength={300} value={d.hint} onChange={(e) => setD({ ...d, hint: e.target.value })} /></FieldShell>
      <FieldShell id="q-langkah" label="Tampil di langkah" hint="Di langkah bawaan, pertanyaan tampil setelah isian bawaannya">
        <NativeSelect id="q-langkah" value={d.stepId ?? ""} onChange={(e) => setD({ ...d, stepId: e.target.value || null })}>
          {!d.stepId && <option value="">Survei</option>}
          {steps.map((g, i) => <option key={g.id} value={g.id}>{i + 1}. {g.name}</option>)}
        </NativeSelect>
      </FieldShell>
      <FieldShell id="q-jenis" label="Jenis jawaban" hint={terkunci ? "Tidak bisa diganti karena sudah ada jawaban." : undefined}>
        <NativeSelect id="q-jenis" disabled={terkunci} value={d.type} onChange={(e) => setD({ ...d, type: e.target.value as QuestionInput["type"] })}>
          {keys(QUESTION_TYPE_LABEL).map((k) => <option key={k} value={k}>{QUESTION_TYPE_LABEL[k]}</option>)}
        </NativeSelect>
      </FieldShell>
      {PILIHAN.includes(d.type) && (
        <FieldShell id="q-opsi" label="Pilihan jawaban" hint="Satu pilihan per baris, minimal dua.">
          <Textarea id="q-opsi" rows={5} value={opsi} onChange={(e) => setOpsi(e.target.value)} />
        </FieldShell>
      )}
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-semibold">Berlaku untuk kategori usaha</legend>
        <CheckRow label="Semua kategori" checked={semua} onChange={(v) => setD({ ...d, categoryIds: v ? [] : categories.slice(0, 1).map((k) => k.id) })} />
        {!semua && (
          <div className="grid gap-2 sm:grid-cols-2">
            {categories.map((k) => (
              <CheckRow key={k.id} label={k.name} checked={d.categoryIds.includes(k.id)}
                onChange={(v) => setD({ ...d, categoryIds: v ? [...d.categoryIds, k.id] : d.categoryIds.filter((x) => x !== k.id) })} />
            ))}
          </div>
        )}
      </fieldset>
      <CheckRow label="Wajib dijawab sebelum data dikirim" checked={d.required} onChange={(required) => setD({ ...d, required })} />
      <CheckRow label="Aktif (tampil di formulir survei)" hint="Pertanyaan nonaktif disembunyikan, jawaban lamanya tetap tersimpan" checked={d.isActive} onChange={(isActive) => setD({ ...d, isActive })} />
      <Simpan sibuk={sibuk}>Simpan pertanyaan</Simpan>
    </form>
  )
}

export function FormStepDialog({ value, children }: { value?: FormStepInput; children: React.ReactNode }) {
  return <Modal title={value ? "Ubah langkah" : "Tambah langkah"} trigger={children}>{(t) => <IsiLangkah awal={value} tutup={t} />}</Modal>
}

function IsiLangkah({ awal, tutup }: { awal?: FormStepInput; tutup: () => void }) {
  const [name, setName] = useState(awal?.name ?? "")
  const { sibuk, jalan } = useSave(tutup)
  return (
    <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); jalan(() => saveFormStep({ id: awal?.id ?? null, name })) }}>
      <FieldShell id="l-nama" label="Nama langkah" hint="Contoh: Keuangan, Pemasaran, Produksi">
        <Input id="l-nama" required minLength={2} maxLength={40} value={name} onChange={(e) => setName(e.target.value)} />
      </FieldShell>
      {!awal && <p className="text-sm text-muted-foreground">Langkah baru tampil di formulir setelah diisi minimal satu isian aktif. Isian bisa dipindah ke sini lewat tombol Ubah.</p>}
      <Simpan sibuk={sibuk}>Simpan langkah</Simpan>
    </form>
  )
}

/** Isian sistem: kolom datanya tetap, jadi yang diubah hanya tampilan, langkah, dan wajib. */
export function SystemFieldDialog({ value, steps, bisaWajib, bisaSembunyi = true, dampak, children }: {
  value: SystemFieldInput; steps: Langkah[]; bisaWajib: boolean; bisaSembunyi?: boolean; dampak?: string; children: React.ReactNode
}) {
  return (
    <Modal title="Ubah isian" trigger={children}>
      {(t) => <IsiSistem awal={value} steps={steps} bisaWajib={bisaWajib} bisaSembunyi={bisaSembunyi} dampak={dampak} tutup={t} />}
    </Modal>
  )
}

function IsiSistem({ awal, steps, bisaWajib, bisaSembunyi, dampak, tutup }: {
  awal: SystemFieldInput; steps: Langkah[]; bisaWajib: boolean; bisaSembunyi: boolean; dampak?: string; tutup: () => void
}) {
  const [d, setD] = useState({ ...awal, isActive: awal.isActive ?? true })
  const { sibuk, jalan } = useSave(tutup)
  return (
    <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); jalan(() => saveSystemField(d)) }}>
      <FieldShell id="s-label" label="Label"><Input id="s-label" required minLength={2} maxLength={200} value={d.label} onChange={(e) => setD({ ...d, label: e.target.value })} /></FieldShell>
      <FieldShell id="s-hint" label="Petunjuk untuk petugas" hint="Boleh dikosongkan"><Input id="s-hint" maxLength={300} value={d.hint} onChange={(e) => setD({ ...d, hint: e.target.value })} /></FieldShell>
      <FieldShell id="s-langkah" label="Tampil di langkah" hint="Pindah langkah: isian ditaruh di akhir langkah barunya">
        <NativeSelect id="s-langkah" value={d.stepId} onChange={(e) => setD({ ...d, stepId: e.target.value })}>
          {steps.map((g, i) => <option key={g.id} value={g.id}>{i + 1}. {g.name}</option>)}
        </NativeSelect>
      </FieldShell>
      {bisaWajib
        ? <CheckRow label="Wajib diisi sebelum data dikirim" checked={d.required} onChange={(required) => setD({ ...d, required })} />
        : <p className="text-sm text-muted-foreground">{d.required ? "Isian ini selalu wajib." : "Isian ini selalu punya nilai, jadi tidak perlu diatur wajib."}</p>}
      {bisaSembunyi
        ? <CheckRow label="Aktif (tampil di formulir survei)" hint={dampak ?? "Bila dinonaktifkan, data lama tetap tersimpan dan bisa dipulihkan kapan saja."} checked={d.isActive} onChange={(isActive) => setD({ ...d, isActive })} />
        : <p className="text-sm text-muted-foreground">Isian inti ini selalu tampil di formulir survei.</p>}
      <p className="text-sm text-muted-foreground">Jenis jawaban dan tempat datanya tetap, karena dipakai katalog, peta, laporan, dan ekspor.</p>
      <Simpan sibuk={sibuk}>Simpan isian</Simpan>
    </form>
  )
}
