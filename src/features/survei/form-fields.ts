import type { KunciBawaan } from "@/features/survei/form-steps"
import { IMAGE_TYPE_LABEL, PLATFORM_LABEL, keys } from "@/lib/labels"
import type { SurveyQ, UmkmForm } from "@/features/umkm/umkm.schema"

/**
 * Isian sistem: isian formulir yang datanya disimpan di kolom UMKM sendiri (dipakai katalog,
 * peta, filter, laporan, dan aturan privasi). Daftar ini adalah isi seeder tabel SurveyQuestion
 * (kolom systemKey). Admin bisa mengubah label, petunjuk, langkah, urutan, wajib, dan
 * menyembunyikannya; datanya tidak pernah dihapus.
 */
export type IsianSistem = {
  key: string
  step: KunciBawaan
  label: string
  hint?: string
  /** Jenis untuk ditampilkan di halaman admin. */
  jenis: string
  /** Wajib sebelum dikirim, sebagai pengaturan awal. */
  wajib?: boolean
  /** Status wajib bisa diubah admin. Tidak untuk centang atau pilihan yang selalu punya nilai. */
  bisaWajib?: boolean
  /** Tidak bisa disembunyikan: tanpa isian ini data tidak punya identitas atau tidak bisa dipilah. */
  kunci?: boolean
  /** Akibat bila disembunyikan, ditampilkan sebagai peringatan. */
  dampak?: string
  /** Isian mengambil satu baris penuh di formulir. */
  penuh?: boolean
}

const foto = (t: "STOREFRONT" | "PRODUCT" | "PACKAGING" | "PRODUCTION" | "OTHER", hint?: string): IsianSistem =>
  ({ key: `foto.${t}`, step: "FOTO", label: IMAGE_TYPE_LABEL[t], hint, jenis: "Foto", bisaWajib: true, penuh: true })

export const ISIAN_SISTEM: IsianSistem[] = [
  { key: "businessName", step: "IDENTITAS", label: "Nama usaha", hint: "Isi ini dulu agar draft bisa disimpan ke server", jenis: "Teks singkat", wajib: true, kunci: true },
  { key: "brand", step: "IDENTITAS", label: "Merek atau brand", jenis: "Teks singkat", bisaWajib: true },
  { key: "ownerName", step: "IDENTITAS", label: "Nama pemilik", jenis: "Teks singkat", wajib: true, bisaWajib: true, dampak: "Daftar UMKM dan ekspor tidak menampilkan nama pemilik untuk data baru." },
  { key: "privatePhone", step: "IDENTITAS", label: "Nomor kontak pemilik", jenis: "Nomor telepon", wajib: true, bisaWajib: true, dampak: "Admin tidak punya nomor untuk menghubungi pemilik usaha baru." },
  { key: "categoryId", step: "IDENTITAS", label: "Kategori usaha", jenis: "Pilih dari daftar", wajib: true, kunci: true },
  { key: "scaleId", step: "IDENTITAS", label: "Skala usaha", jenis: "Pilih dari daftar", bisaWajib: true, dampak: "Grafik skala usaha di Ringkasan tidak terisi untuk data baru." },
  { key: "onlineReady", step: "IDENTITAS", label: "Produk bisa dipasarkan secara online", jenis: "Pilih satu", bisaWajib: true },
  { key: "establishedYear", step: "IDENTITAS", label: "Tahun mulai usaha", jenis: "Angka", bisaWajib: true },
  { key: "businessStatus", step: "IDENTITAS", label: "Status usaha", jenis: "Pilih satu" },
  { key: "description", step: "IDENTITAS", label: "Deskripsi usaha", hint: "Apa yang dijual, keunikan, dan siapa pelanggannya", jenis: "Teks panjang", wajib: true, bisaWajib: true, penuh: true, dampak: "Kartu UMKM di katalog tampil tanpa deskripsi." },
  { key: "fotoUtama", step: "IDENTITAS", label: IMAGE_TYPE_LABEL.MAIN, jenis: "Foto", bisaWajib: true, penuh: true, dampak: "Kartu UMKM di katalog tampil tanpa foto." },

  { key: "titikPeta", step: "LOKASI", label: "Titik lokasi di peta", hint: "Ketuk peta untuk menaruh pin, lalu geser bila perlu.", jenis: "Titik di peta", bisaWajib: true, penuh: true, dampak: "UMKM baru tidak punya titik, jadi tidak muncul di halaman Peta." },
  { key: "address", step: "LOKASI", label: "Alamat lokasi berjualan atau melayani pelanggan", hint: "Bukan otomatis alamat rumah pemilik", jenis: "Teks singkat", wajib: true, bisaWajib: true, penuh: true, dampak: "Halaman UMKM baru tampil tanpa alamat." },
  { key: "rtRw", step: "LOKASI", label: "RT dan RW", jenis: "RT dan RW", wajib: true, bisaWajib: true, penuh: true, dampak: "Filter wilayah, progres per RW, dan grafik wilayah tidak terisi untuk data baru." },
  { key: "landmark", step: "LOKASI", label: "Patokan lokasi", jenis: "Teks singkat", bisaWajib: true, penuh: true },
  { key: "isHomeBased", step: "LOKASI", label: "Usaha rumahan (lokasi usaha sama dengan rumah pemilik)", jenis: "Centang", penuh: true },

  { key: "nib", step: "LEGALITAS", label: "NIB", hint: "NIB tidak wajib. Website ini hanya mencatat statusnya dan tidak menerbitkan NIB.", jenis: "Status dan nomor NIB", penuh: true },
  { key: "halalStatus", step: "LEGALITAS", label: "Sertifikat halal", jenis: "Pilih satu" },
  { key: "permitStatus", step: "LEGALITAS", label: "PIRT atau izin lain yang relevan", jenis: "Pilih satu" },
  { key: "otherCertification", step: "LEGALITAS", label: "Sertifikasi lain", jenis: "Teks singkat", bisaWajib: true, penuh: true },

  { key: "produk", step: "PRODUK", label: "Produk atau jasa", hint: "Satu UMKM boleh punya banyak produk atau jasa.", jenis: "Daftar produk", wajib: true, bisaWajib: true, penuh: true, dampak: "UMKM baru tidak punya produk di katalog produk." },

  { key: "whatsapp", step: "PEMESANAN", label: "Nomor WhatsApp bisnis", hint: "Tampil ke publik hanya bila disetujui di langkah Persetujuan", jenis: "Nomor telepon", bisaWajib: true, dampak: "Tombol pesan lewat WhatsApp tidak muncul untuk UMKM baru." },
  { key: "altPhone", step: "PEMESANAN", label: "Nomor telepon alternatif", jenis: "Nomor telepon", bisaWajib: true },
  { key: "caraPesan", step: "PEMESANAN", label: "Cara pemesanan", jenis: "Centang beberapa", penuh: true },
  { key: "deliveryArea", step: "PEMESANAN", label: "Area pengiriman", jenis: "Teks singkat", bisaWajib: true, penuh: true },
  { key: "jamBuka", step: "PEMESANAN", label: "Jam buka dan tutup", jenis: "Jam buka dan tutup", bisaWajib: true, penuh: true },
  { key: "openDays", step: "PEMESANAN", label: "Hari operasional", jenis: "Pilih beberapa", bisaWajib: true, penuh: true },
  { key: "paymentMethods", step: "PEMESANAN", label: "Metode pembayaran yang diterima", jenis: "Pilih beberapa", bisaWajib: true, penuh: true },

  ...keys(PLATFORM_LABEL).map((p): IsianSistem => ({ key: `social.${p}`, step: "MEDSOS", label: PLATFORM_LABEL[p], hint: p === "INSTAGRAM" ? "Isi yang ada saja. Salin tautannya dari tombol Bagikan di aplikasi pemilik." : undefined, jenis: "Tautan", bisaWajib: true })),

  { key: "foto.BANNER", step: "FOTO", label: "Banner halaman profil", hint: "Foto lanskap lebar (misalnya 1600 × 600 px) untuk latar atas halaman profil & sampul kartu UMKM. Opsional dan bisa diganti kapan saja.", jenis: "Foto", bisaWajib: true, penuh: true },
  foto("STOREFRONT"), foto("PRODUCT", "Foto per produk diisi di langkah Produk."), foto("PACKAGING"), foto("PRODUCTION", "Hanya bila pemilik bersedia."), foto("OTHER"),

  { key: "challenges", step: "SURVEI", label: "Kendala utama usaha", jenis: "Teks panjang", bisaWajib: true, penuh: true },
  { key: "assistance", step: "SURVEI", label: "Kebutuhan pendampingan", jenis: "Pilih beberapa", bisaWajib: true, penuh: true },
  { key: "hopes", step: "SURVEI", label: "Harapan pemilik terhadap pengembangan UMKM", jenis: "Teks panjang", bisaWajib: true, penuh: true },
  { key: "notes", step: "SURVEI", label: "Catatan petugas survei", jenis: "Teks panjang", bisaWajib: true, penuh: true },
]
export const SISTEM = new Map(ISIAN_SISTEM.map((f) => [f.key, f]))

/**
 * Pertanyaan lengkap untuk formulir: baris dari database, ditambah isian sistem bawaan yang
 * belum ada (bekal offline lama atau database yang belum di-seed). Isian sistem yang ada tapi
 * nonaktif tetap dibawa supaya tidak dianggap belum ada.
 */
export function lengkapi(questions: SurveyQ[]): SurveyQ[] {
  const ada = new Set(questions.map((q) => q.systemKey).filter(Boolean))
  const tambahan = ISIAN_SISTEM.filter((f) => !ada.has(f.key)).map((f, i): SurveyQ => ({
    // Diletakkan sebelum pertanyaan buatan admin, seperti urutan formulir lama.
    id: `sistem:${f.key}`, systemKey: f.key, label: f.label, hint: f.hint ?? null, type: "SHORT_TEXT",
    options: [], required: !!f.wajib, categoryIds: [], stepId: f.step, sortOrder: i - 10_000, isActive: true,
  }))
  return [...tambahan, ...questions]
}

const teks = (s: string | null | undefined) => !!s?.trim()

/** Isian sistem sudah terisi. Bila belum, pesan untuk petugas. */
export function cekSistem(key: string, d: UmkmForm, label: string): string | null {
  const kosong = (ok: unknown, pesan = `${label} belum diisi`) => (ok ? null : pesan)
  switch (key) {
    case "businessName": return kosong(teks(d.businessName), "Nama usaha belum diisi")
    case "ownerName": return kosong(teks(d.ownerName), "Nama pemilik belum diisi")
    case "privatePhone": return kosong(teks(d.privatePhone) || teks(d.whatsapp), "Isi nomor kontak pemilik atau WhatsApp bisnis")
    case "categoryId": return kosong(d.categoryId, "Kategori belum dipilih")
    case "description": return kosong(d.description.trim().length >= 10, "Deskripsi usaha minimal 10 karakter")
    case "address": return kosong(teks(d.address), "Alamat lokasi usaha belum diisi")
    case "rtRw": return kosong(teks(d.rw), "RW belum diisi")
    case "produk": return kosong(d.products.length, "Tambahkan minimal satu produk atau jasa")
    case "titikPeta": return kosong(d.latitude !== null && d.longitude !== null)
    case "establishedYear": return kosong(d.establishedYear !== null)
    case "jamBuka": return kosong(d.openTime && d.closeTime)
    case "fotoUtama": return kosong(d.images.some((i) => i.imageType === "MAIN"))
    case "openDays": case "paymentMethods": case "assistance": return kosong(d[key].length)
    case "brand": case "scaleId": case "onlineReady": case "landmark": case "otherCertification":
    case "whatsapp": case "altPhone": case "deliveryArea": case "challenges": case "hopes": case "notes":
      return kosong(teks(d[key]))
  }
  if (key.startsWith("social.")) return kosong(teks(d.social[key.slice(7) as keyof UmkmForm["social"]]))
  if (key.startsWith("foto.")) return kosong(d.images.some((i) => i.imageType === key.slice(5)))
  return null
}
