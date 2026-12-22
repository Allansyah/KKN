"use client"

import { useFormContext, useWatch } from "react-hook-form"
import { AreaField, MultiCheck, SelectField, TextField } from "@/components/forms/fields"
import { ImageUpload, type Uploaded } from "@/components/forms/image-upload"
import { berlaku, type SurveyQ, type UmkmForm } from "@/lib/validation/umkm"

/** Pertanyaan survei tambahan yang diatur admin. Hanya yang berlaku untuk kategori terpilih yang tampil. */
export function SurveyQuestions({ questions }: { questions: SurveyQ[] }) {
  const categoryId = useWatch<UmkmForm, "categoryId">({ name: "categoryId" })
  const tampil = questions.filter((q) => berlaku(q, categoryId))
  if (!tampil.length) return null
  // Urutan dari server sudah per kategori pertanyaan; di sini cukup dipotong per judul.
  const bagian: { judul: string | null; isi: SurveyQ[] }[] = []
  for (const q of tampil) {
    const judul = q.group ?? null
    const akhir = bagian.at(-1)
    if (akhir && akhir.judul === judul) akhir.isi.push(q)
    else bagian.push({ judul, isi: [q] })
  }
  const adaKategori = bagian.some((b) => b.judul)
  return (
    <>
      {bagian.map((b) => (
        <section key={b.judul ?? ""} className="flex flex-col gap-6 border-t pt-6">
          <h3 className="text-title font-extrabold text-navy">{b.judul ?? (adaKategori ? "Pertanyaan lainnya" : "Pertanyaan tambahan")}</h3>
          {b.isi.map((q) => <Pertanyaan key={q.id} q={q} />)}
        </section>
      ))}
    </>
  )
}

function Pertanyaan({ q }: { q: SurveyQ }) {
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
