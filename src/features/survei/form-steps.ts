import { lengkapi } from "@/features/survei/form-fields"
import { berlaku, type SurveyQ } from "@/features/umkm/umkm.schema"

/** Langkah bawaan formulir, urutan awalnya. Isiannya dipakai katalog, peta, laporan, dan ekspor. */
export const LANGKAH_BAWAAN = {
  IDENTITAS: "Identitas", LOKASI: "Lokasi", LEGALITAS: "Legalitas", PRODUK: "Produk",
  PEMESANAN: "Pemesanan", MEDSOS: "Media sosial", FOTO: "Foto", SURVEI: "Survei",
} as const
export type KunciBawaan = keyof typeof LANGKAH_BAWAAN
export const KUNCI_BAWAAN = Object.keys(LANGKAH_BAWAAN) as KunciBawaan[]
/** Baris FormStep seperti dikirim ke formulir (juga disimpan di bekal offline). */
export type FormStepDef = { id: string; key: string | null; name: string }

/** Satu langkah yang tampil di formulir. */
export type Langkah = {
  /** Penanda navigasi: id FormStep, atau PERSETUJUAN / TINJAU. */
  id: string
  name: string
  /** Kunci langkah bawaan; null untuk langkah buatan admin dan dua langkah akhir. */
  bawaan: KunciBawaan | null
  /** Isian sistem dan pertanyaan buatan admin yang aktif dan berlaku, berurutan. */
  questions: SurveyQ[]
  akhir?: "PERSETUJUAN" | "TINJAU"
}

const awal = (): FormStepDef[] => KUNCI_BAWAAN.map((k) => ({ id: k, key: k, name: LANGKAH_BAWAAN[k] }))

/**
 * Susunan langkah untuk satu UMKM. Langkah tanpa isian aktif yang berlaku untuk kategori usahanya
 * dilewati. `steps` kosong (bekal offline versi lama) memakai urutan bawaan.
 */
export function susunLangkah(steps: FormStepDef[] | undefined, questions: SurveyQ[], categoryId: string): Langkah[] {
  const daftar = steps?.length ? steps : awal()
  const survei = daftar.find((s) => s.key === "SURVEI")?.id ?? daftar.at(-1)!.id
  const dikenal = new Map(daftar.flatMap((s) => (s.key ? [[s.id, s.id], [s.key, s.id]] : [[s.id, s.id]])))
  // stepId bisa id langkah atau kunci bawaan (isian sistem bawaan). Yang tidak dikenal masuk Survei.
  const milik = (q: SurveyQ) => (q.stepId && dikenal.get(q.stepId)) || survei
  const urut = lengkapi(questions)
    .map((q, i) => ({ q, i }))
    .filter(({ q }) => q.isActive !== false && (q.systemKey || berlaku(q, categoryId)))
    .sort((a, b) => (a.q.sortOrder ?? 0) - (b.q.sortOrder ?? 0) || a.i - b.i)
    .map(({ q }) => q)
  const hasil: Langkah[] = []
  for (const s of daftar) {
    const qs = urut.filter((q) => milik(q) === s.id)
    if (qs.length) hasil.push({ id: s.id, name: s.name, bawaan: s.key && s.key in LANGKAH_BAWAAN ? (s.key as KunciBawaan) : null, questions: qs })
  }
  hasil.push({ id: "PERSETUJUAN", name: "Persetujuan", bawaan: null, questions: [], akhir: "PERSETUJUAN" })
  hasil.push({ id: "TINJAU", name: "Tinjau", bawaan: null, questions: [], akhir: "TINJAU" })
  return hasil
}

/** Langkah yang memuat isian kurang. `step` di Issue adalah id langkah, kunci bawaan, atau PERSETUJUAN. */
export function langkahUntuk(langkah: Langkah[], step: string): number {
  const i = langkah.findIndex((l) => l.id === step || l.bawaan === step)
  return i >= 0 ? i : Math.max(0, langkah.findIndex((l) => l.bawaan === "SURVEI"))
}
