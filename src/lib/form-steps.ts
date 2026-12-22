import { berlaku, type SurveyQ } from "@/lib/validation/umkm"

/** Langkah bawaan formulir, urutan awalnya. Isiannya dipakai katalog, peta, laporan, dan ekspor. */
export const LANGKAH_BAWAAN = {
  IDENTITAS: "Identitas", LOKASI: "Lokasi", LEGALITAS: "Legalitas", PRODUK: "Produk",
  PEMESANAN: "Pemesanan", MEDSOS: "Media sosial", FOTO: "Foto", SURVEI: "Survei",
} as const
export type KunciBawaan = keyof typeof LANGKAH_BAWAAN
export const KUNCI_BAWAAN = Object.keys(LANGKAH_BAWAAN) as KunciBawaan[]
/** Langkah yang isian bawaannya tidak wajib, jadi boleh disembunyikan. */
export const BISA_DISEMBUNYIKAN: readonly string[] = ["LEGALITAS", "MEDSOS", "FOTO"]

/** Baris FormStep seperti dikirim ke formulir (juga disimpan di bekal offline). */
export type FormStepDef = { id: string; key: string | null; name: string; hidden: boolean }

/** Satu langkah yang tampil di formulir. */
export type Langkah = {
  /** Penanda navigasi: id FormStep, atau PERSETUJUAN / TINJAU. */
  id: string
  name: string
  /** Kunci langkah bawaan; null untuk langkah buatan admin dan dua langkah akhir. */
  bawaan: KunciBawaan | null
  /** Isian bawaan langkah ini ditampilkan. */
  isianBawaan: boolean
  questions: SurveyQ[]
  akhir?: "PERSETUJUAN" | "TINJAU"
}

const awal = (): FormStepDef[] => KUNCI_BAWAAN.map((k) => ({ id: k, key: k, name: LANGKAH_BAWAAN[k], hidden: false }))

/**
 * Susunan langkah untuk satu UMKM. Langkah buatan admin dan langkah bawaan yang disembunyikan
 * hanya muncul bila punya pertanyaan yang berlaku untuk kategori usahanya.
 * `steps` kosong (bekal offline versi lama) memakai urutan bawaan.
 */
export function susunLangkah(steps: FormStepDef[] | undefined, questions: SurveyQ[], categoryId: string): Langkah[] {
  const daftar = steps?.length ? steps : awal()
  const survei = daftar.find((s) => s.key === "SURVEI")?.id ?? "SURVEI"
  const dikenal = new Set(daftar.map((s) => s.id))
  // Pertanyaan tanpa langkah, atau yang langkahnya sudah dihapus, tampil di langkah Survei.
  const milik = (q: SurveyQ) => (q.stepId && dikenal.has(q.stepId) ? q.stepId : survei)
  const hasil: Langkah[] = []
  for (const s of daftar) {
    const bawaan = s.key && s.key in LANGKAH_BAWAAN ? (s.key as KunciBawaan) : null
    const qs = questions.filter((q) => milik(q) === s.id && berlaku(q, categoryId))
    const isianBawaan = !!bawaan && !(s.hidden && BISA_DISEMBUNYIKAN.includes(bawaan))
    if (isianBawaan || qs.length) hasil.push({ id: s.id, name: s.name, bawaan, isianBawaan, questions: qs })
  }
  hasil.push({ id: "PERSETUJUAN", name: "Persetujuan", bawaan: null, isianBawaan: true, questions: [], akhir: "PERSETUJUAN" })
  hasil.push({ id: "TINJAU", name: "Tinjau", bawaan: null, isianBawaan: true, questions: [], akhir: "TINJAU" })
  return hasil
}

/** Langkah yang memuat isian kurang. `step` di Issue adalah kunci bawaan, PERSETUJUAN, atau id langkah pertanyaan. */
export function langkahUntuk(langkah: Langkah[], step: string): number {
  const i = langkah.findIndex((l) => l.id === step || l.bawaan === step)
  return i >= 0 ? i : Math.max(0, langkah.findIndex((l) => l.bawaan === "SURVEI"))
}
