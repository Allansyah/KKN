"use client"

import { useState } from "react"
import { saveFormStep, saveQuestion, type FormStepInput, type QuestionInput } from "@/actions/survey"
import { Modal, Simpan, useSave } from "@/components/admin/manage-forms"
import { CheckRow, FieldShell } from "@/components/forms/fields"
import { Input } from "@/components/ui/input"
import { NativeSelect } from "@/components/ui/native-select"
import { Textarea } from "@/components/ui/textarea"
import { QUESTION_TYPE_LABEL, keys } from "@/lib/labels"

const PILIHAN = ["SINGLE_CHOICE", "MULTI_CHOICE"]
type Kategori = { id: string; name: string }
type Langkah = Kategori & { key: string | null }

export function QuestionDialog({ value, categories, steps, terkunci, children }: {
  value?: QuestionInput; categories: Kategori[]
  /** Langkah formulir tempat pertanyaan bisa ditaruh. */
  steps: Langkah[]
  /** Sudah ada jawaban: jenis jawaban tidak bisa diganti. */
  terkunci?: boolean
  children: React.ReactNode
}) {
  return <Modal title={value ? "Edit pertanyaan" : "Tambah pertanyaan"} trigger={children}>{(t) => <Isi awal={value} categories={categories} steps={steps} terkunci={terkunci} tutup={t} />}</Modal>
}

function Isi({ awal, categories, steps, terkunci, tutup }: { awal?: QuestionInput; categories: Kategori[]; steps: Langkah[]; terkunci?: boolean; tutup: () => void }) {
  const [d, setD] = useState<QuestionInput>(awal ?? { id: null, label: "", hint: "", type: "SHORT_TEXT", options: [], required: false, categoryIds: [], isActive: true, stepId: steps.find((l) => l.key === "SURVEI")?.id ?? null })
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

export function FormStepDialog({ value, bisaSembunyi, children }: { value?: FormStepInput; bisaSembunyi?: boolean; children: React.ReactNode }) {
  return <Modal title={value ? "Ubah langkah" : "Tambah langkah"} trigger={children}>{(t) => <IsiLangkah awal={value} bisaSembunyi={bisaSembunyi} tutup={t} />}</Modal>
}

function IsiLangkah({ awal, bisaSembunyi, tutup }: { awal?: FormStepInput; bisaSembunyi?: boolean; tutup: () => void }) {
  const [name, setName] = useState(awal?.name ?? "")
  const [hidden, setHidden] = useState(awal?.hidden ?? false)
  const { sibuk, jalan } = useSave(tutup)
  return (
    <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); jalan(() => saveFormStep({ id: awal?.id ?? null, name, hidden })) }}>
      <FieldShell id="l-nama" label="Nama langkah" hint="Contoh: Keuangan, Pemasaran, Produksi">
        <Input id="l-nama" required minLength={2} maxLength={40} value={name} onChange={(e) => setName(e.target.value)} />
      </FieldShell>
      {bisaSembunyi && <CheckRow label="Sembunyikan isian bawaan langkah ini" hint="Pertanyaan buatan admin di langkah ini tetap tampil" checked={hidden} onChange={setHidden} />}
      {!awal && <p className="text-sm text-muted-foreground">Langkah baru tampil di formulir setelah diisi minimal satu pertanyaan aktif.</p>}
      <Simpan sibuk={sibuk}>Simpan langkah</Simpan>
    </form>
  )
}
