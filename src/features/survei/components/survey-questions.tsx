"use client"

import { useFormContext, useWatch } from "react-hook-form"
import { AreaField, MultiCheck, SelectField, TextField } from "@/components/form/fields"
import { ImageUpload, type Uploaded } from "@/features/survei/components/image-upload"
import type { SurveyQ } from "@/features/umkm/umkm.schema"

/**
 * Pertanyaan buatan admin di satu langkah. Daftar yang diterima sudah disaring per langkah dan per kategori
 * usaha (lib/form-steps). `judul` dipakai bila pertanyaan tampil setelah isian bawaan.
 */
export function SurveyQuestions({ questions, judul }: { questions: SurveyQ[]; judul?: string }) {
  if (!questions.length) return null
  return (
    <section className={judul ? "flex flex-col gap-6 border-t pt-6" : "flex flex-col gap-6"}>
      {judul && <h3 className="text-title font-extrabold text-navy">{judul}</h3>}
      {questions.map((q) => <PertanyaanAdmin key={q.id} q={q} />)}
    </section>
  )
}

/** Satu pertanyaan buatan admin. */
export function PertanyaanAdmin({ q }: { q: SurveyQ }) {
  const name = `answers.${q.id}`
  const label = q.required ? `${q.label} (wajib)` : q.label
  const hint = q.hint ?? undefined
  const opsi = (o: string[]) => o.map((x) => ({ value: x, label: x }))
  switch (q.type) {
    case "SHORT_TEXT": return <TextField name={name} label={label} hint={hint} />
    case "LONG_TEXT": return <AreaField name={name} label={label} hint={hint} />
    case "NUMBER": return <TextField name={name} label={label} hint={hint} inputMode="decimal" />
    case "SINGLE_CHOICE": return <SelectField name={name} label={label} hint={hint} placeholder="Pilih jawaban" options={opsi(q.options)} />
    case "YES_NO": return <SelectField name={name} label={label} hint={hint} placeholder="Pilih jawaban" options={opsi(["Ya", "Tidak"])} />
    case "MULTI_CHOICE": return <MultiCheck name={name} label={label} options={opsi(q.options)} />
    case "PHOTO": return <FotoJawaban name={name} label={label} hint={hint} />
  }
}

function FotoJawaban({ name, label, hint }: { name: string; label: string; hint?: string }) {
  const { getValues, setValue } = useFormContext()
  const nilai = useWatch({ name })
  const foto: Uploaded[] = Array.isArray(nilai) ? nilai : []
  return (
    <ImageUpload
      label={label} hint={hint} max={5} value={foto}
      onChange={(ubah) => {
        const lama = getValues(name)
        setValue(name, ubah(Array.isArray(lama) ? lama : []), { shouldDirty: true })
      }}
    />
  )
}
