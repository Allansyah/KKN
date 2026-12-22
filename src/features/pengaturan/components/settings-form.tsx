"use client"

import { useState } from "react"
import { Simpan, useSave } from "@/components/admin/modal"
import { FieldShell } from "@/components/form/fields"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { saveSettings } from "@/features/pengaturan/pengaturan.actions"
import type { Settings } from "@/features/pengaturan/pengaturan.schema"

export function SettingsForm({ value }: { value: Settings }) {
  const [d, setD] = useState({ ...value, criteria: value.criteria.join("\n") })
  const { sibuk, jalan } = useSave()
  const isi = (k: Exclude<keyof Settings, "criteria"> | "criteria", label: string, rows = 0, hint?: string) => {
    const p = { id: `s-${k}`, value: d[k], onChange: (e: { target: { value: string } }) => setD({ ...d, [k]: e.target.value }) }
    return <FieldShell id={p.id} label={label} hint={hint}>{rows ? <Textarea rows={rows} {...p} /> : <Input {...p} />}</FieldShell>
  }
  return (
    <form className="flex max-w-2xl flex-col gap-5" onSubmit={(e) => { e.preventDefault(); jalan(() => saveSettings({ ...d, criteria: d.criteria.split("\n").map((s) => s.trim()).filter(Boolean) })) }}>
      {isi("heroTitle", "Judul halaman utama")}
      {isi("heroText", "Penjelasan halaman utama", 3)}
      {isi("profile", "Profil singkat kelurahan", 5, "Isi hanya informasi yang sudah dikonfirmasi pihak kelurahan.")}
      {isi("about", "Tentang sistem", 6)}
      {isi("manager", "Nama pengelola")}
      {isi("contactAddress", "Alamat kantor kelurahan", 2, "Kontak yang kosong tidak ditampilkan.")}
      {isi("contactPhone", "Telepon")}
      {isi("contactEmail", "Email")}
      {isi("criteria", "Kriteria kurasi sebelum publikasi", 7, "Satu kriteria per baris. Semuanya harus dicentang pemeriksa saat mempublikasikan.")}
      <Simpan sibuk={sibuk}>Simpan pengaturan</Simpan>
    </form>
  )
}
