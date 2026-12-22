"use client"

import { useState } from "react"
import { saveQuestion, saveQuestionGroup, type QuestionGroupInput, type QuestionInput } from "@/actions/survey"
import { Modal, Simpan, useSave } from "@/components/admin/manage-forms"
import { CheckRow, FieldShell } from "@/components/forms/fields"
import { Input } from "@/components/ui/input"
import { NativeSelect } from "@/components/ui/native-select"
import { Textarea } from "@/components/ui/textarea"
import { QUESTION_TYPE_LABEL, keys } from "@/lib/labels"

const PILIHAN = ["SINGLE_CHOICE", "MULTI_CHOICE"]
type Kategori = { id: string; name: string }

export function QuestionDialog({ value, categories, groups, terkunci, children }: {
  value?: QuestionInput; categories: Kategori[]
  /** Kategori pertanyaan (pengelompokan di langkah Survei). */
  groups: Kategori[]
  /** Sudah ada jawaban: jenis jawaban tidak bisa diganti. */
  terkunci?: boolean
  children: React.ReactNode
}) {
  return <Modal title={value ? "Edit pertanyaan" : "Tambah pertanyaan"} trigger={children}>{(t) => <Isi awal={value} categories={categories} groups={groups} terkunci={terkunci} tutup={t} />}</Modal>
}

function Isi({ awal, categories, groups, terkunci, tutup }: { awal?: QuestionInput; categories: Kategori[]; groups: Kategori[]; terkunci?: boolean; tutup: () => void }) {
  const [d, setD] = useState<QuestionInput>(awal ?? { id: null, label: "", hint: "", type: "SHORT_TEXT", options: [], required: false, categoryIds: [], isActive: true, groupId: null })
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
      <FieldShell id="q-grup" label="Kategori pertanyaan" hint="Menjadi judul bagian di langkah Survei">
        <NativeSelect id="q-grup" value={d.groupId ?? ""} onChange={(e) => setD({ ...d, groupId: e.target.value || null })}>
          <option value="">Pertanyaan lainnya</option>
          {groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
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

export function QuestionGroupDialog({ value, children }: { value?: QuestionGroupInput; children: React.ReactNode }) {
  return <Modal title={value ? "Ubah kategori pertanyaan" : "Tambah kategori pertanyaan"} trigger={children}>{(t) => <IsiGrup awal={value} tutup={t} />}</Modal>
}

function IsiGrup({ awal, tutup }: { awal?: QuestionGroupInput; tutup: () => void }) {
  const [name, setName] = useState(awal?.name ?? "")
  const { sibuk, jalan } = useSave(tutup)
  return (
    <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); jalan(() => saveQuestionGroup({ id: awal?.id ?? null, name })) }}>
      <FieldShell id="g-nama" label="Nama kategori" hint="Contoh: Pemasaran, Produksi, Keuangan">
        <Input id="g-nama" required minLength={2} maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />
      </FieldShell>
      <Simpan sibuk={sibuk}>Simpan kategori</Simpan>
    </form>
  )
}
