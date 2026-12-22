import { z } from "zod"
import {
  AVAILABILITY_LABEL, BUSINESS_STATUS_LABEL, CONSENT_TEXT, IMAGE_TYPE_LABEL, KIND_LABEL, LEGAL_LABEL,
  ASSISTANCE_LABEL, DAYS, ONLINE_READY_LABEL, PAYMENTS, PLATFORM_LABEL, keys,
} from "@/lib/labels"
import { normalizePhone, uuid } from "@/lib/format"

/** Skema ini longgar (boleh kosong) supaya draft selalu bisa disimpan; kelengkapan dicek di `submitIssues`. */
const teks = (maks: number) => z.string().trim().max(maks, `Maksimal ${maks} karakter`)
const telepon = teks(25).refine(
  (s) => s === "" || /^62\d{8,13}$/.test(normalizePhone(s)), "Nomor tidak valid, contoh: 081234567890",
)
const wilayahNo = teks(3).refine((s) => s === "" || /^\d{1,3}$/.test(s), "Isi angka saja")
const jam = z.string().refine((s) => s === "" || /^([01]\d|2[0-3]):[0-5]\d$/.test(s), "Format jam HH:MM")

const HOST: Partial<Record<keyof typeof PLATFORM_LABEL, string[]>> = {
  INSTAGRAM: ["instagram.com"], FACEBOOK: ["facebook.com", "fb.com", "fb.me"], TIKTOK: ["tiktok.com"],
  SHOPEE: ["shopee.co.id", "shp.ee", "shope.ee"], TOKOPEDIA: ["tokopedia.com", "tokopedia.link", "tk.tokopedia.com"],
  TIKTOK_SHOP: ["tiktok.com", "tokopedia.com"],
}
export function urlValid(s: string, platform: keyof typeof PLATFORM_LABEL): boolean {
  let u: URL
  try { u = new URL(s) } catch { return false }
  if (u.protocol !== "https:" || u.username || !u.hostname.includes(".")) return false
  const host = HOST[platform]
  return !host || host.some((h) => u.hostname === h || u.hostname.endsWith("." + h))
}
const tautan = (p: keyof typeof PLATFORM_LABEL) =>
  teks(300).refine((s) => s === "" || urlValid(s, p), `Tautan ${PLATFORM_LABEL[p]} tidak valid, awali dengan https://`)

/** Kunci file acak buatan server; URL selalu dihitung server, tidak pernah dipercaya dari klien. */
export const imageKey = z.string().regex(/^[a-f0-9]{32}$/)
const gambar = z.object({ key: imageKey, url: z.string(), altText: teks(120) })
export type Gambar = z.infer<typeof gambar>

/** Jawaban pertanyaan survei tambahan: teks (juga angka dan pilihan satu), daftar pilihan, atau foto. */
export const answerValue = z.union([teks(2000), z.array(gambar).max(5, "Maksimal 5 foto"), z.array(teks(100)).max(30)])
export type AnswerValue = z.infer<typeof answerValue>

/** Pertanyaan survei tambahan seperti yang dibawa formulir (juga saat offline). */
export type SurveyQ = {
  id: string; label: string; hint: string | null; type: "SHORT_TEXT" | "LONG_TEXT" | "NUMBER" | "SINGLE_CHOICE" | "MULTI_CHOICE" | "YES_NO" | "PHOTO"
  options: string[]; required: boolean; categoryIds: string[]
  /** Langkah formulir tempat pertanyaan tampil. Kosong (atau tidak ada, pada bekal offline lama) berarti langkah Survei. */
  stepId?: string | null
}
/** Pertanyaan berlaku untuk semua kategori bila categoryIds kosong. */
export const berlaku = (q: Pick<SurveyQ, "categoryIds">, categoryId: string) => !q.categoryIds.length || q.categoryIds.includes(categoryId)
export const terjawab = (v: AnswerValue | undefined) => (Array.isArray(v) ? v.length > 0 : !!v?.trim())
export const fotoJawaban = (answers: Record<string, AnswerValue>) =>
  Object.values(answers).flatMap((v) => (Array.isArray(v) ? v.filter((x): x is Gambar => typeof x === "object") : []))

export const productSchema = z.object({
  id: z.uuid(),
  name: teks(80).min(2, "Nama produk minimal 2 karakter"),
  kind: z.enum(keys(KIND_LABEL)),
  category: teks(60),
  description: teks(500),
  price: z.number("Harga harus angka").int("Harga harus bilangan bulat").min(0).max(1_000_000_000).nullable(),
  priceUnit: teks(30),
  showPrice: z.boolean(),
  variants: teks(300), // dipisah koma
  availability: z.enum(keys(AVAILABILITY_LABEL)),
  acceptsCustomOrder: z.boolean(),
  acceptsPreorder: z.boolean(),
  isFeatured: z.boolean(),
  isPublished: z.boolean(),
  images: z.array(gambar).max(8, "Maksimal 8 foto per produk"),
})
export type ProductForm = z.infer<typeof productSchema>

const tahunIni = () => new Date().getFullYear()

export const umkmSchema = z.object({
  businessName: teks(100).min(2, "Nama usaha minimal 2 karakter"),
  ownerName: teks(80),
  privatePhone: telepon,
  categoryId: z.string().max(40),
  subcategory: teks(60),
  scaleId: z.string().max(40),
  onlineReady: z.enum(keys(ONLINE_READY_LABEL)),
  establishedYear: z.number("Tahun harus angka").int().min(1900, "Tahun tidak valid")
    .refine((t) => t <= tahunIni(), "Tahun tidak boleh di masa depan").nullable(),
  brand: teks(80),
  description: teks(1500),
  businessStatus: z.enum(keys(BUSINESS_STATUS_LABEL)),

  address: teks(250),
  rt: wilayahNo,
  rw: wilayahNo,
  kelurahan: teks(60), kecamatan: teks(60), city: teks(60),
  landmark: teks(150),
  latitude: z.number("Latitude harus angka").min(-90).max(90).nullable(),
  longitude: z.number("Longitude harus angka").min(-180).max(180).nullable(),
  isHomeBased: z.boolean(),

  nibStatus: z.enum(keys(LEGAL_LABEL)),
  nibNumber: teks(13).refine((s) => s === "" || /^\d{13}$/.test(s), "NIB terdiri dari 13 angka"),
  halalStatus: z.enum(keys(LEGAL_LABEL)),
  permitStatus: z.enum(keys(LEGAL_LABEL)),
  otherCertification: teks(200),

  products: z.array(productSchema).max(50, "Maksimal 50 produk"),

  whatsapp: telepon,
  altPhone: telepon,
  acceptsOnline: z.boolean(), acceptsWalkIn: z.boolean(), hasDelivery: z.boolean(), hasPickup: z.boolean(),
  deliveryArea: teks(150),
  openDays: z.array(z.enum(DAYS)),
  openTime: jam, closeTime: jam,
  paymentMethods: z.array(z.enum(PAYMENTS)),

  social: z.object({
    INSTAGRAM: tautan("INSTAGRAM"), FACEBOOK: tautan("FACEBOOK"), TIKTOK: tautan("TIKTOK"),
    WEBSITE: tautan("WEBSITE"), SHOPEE: tautan("SHOPEE"), TOKOPEDIA: tautan("TOKOPEDIA"),
    TIKTOK_SHOP: tautan("TIKTOK_SHOP"), OTHER: tautan("OTHER"),
  }),

  images: z.array(gambar.extend({ imageType: z.enum(keys(IMAGE_TYPE_LABEL)) })).max(30, "Maksimal 30 foto"),

  challenges: teks(1000), hopes: teks(1000), notes: teks(1000),
  assistance: z.array(z.enum(keys(ASSISTANCE_LABEL))),
  answers: z.record(z.string().max(40), answerValue),

  consents: z.object({
    PROFILE: z.boolean(), BUSINESS_PHOTO: z.boolean(), PRODUCT_PHOTO: z.boolean(), WHATSAPP: z.boolean(),
    SOCIAL_LINKS: z.boolean(), LOCATION: z.boolean(), OWNER_NAME: z.boolean(), ADMIN_DATA: z.boolean(),
  } satisfies Record<keyof typeof CONSENT_TEXT, z.ZodBoolean>),
}).refine((d) => (d.latitude === null) === (d.longitude === null), {
  path: ["longitude"], message: "Isi latitude dan longitude, atau kosongkan keduanya",
})
export type UmkmForm = z.infer<typeof umkmSchema>

export const emptyProduct = (): ProductForm => ({
  id: uuid(), name: "", kind: "PRODUCT", category: "", description: "", price: null, priceUnit: "", showPrice: false,
  variants: "", availability: "AVAILABLE", acceptsCustomOrder: false, acceptsPreorder: false,
  isFeatured: false, isPublished: true, images: [],
})

export const EMPTY_UMKM: UmkmForm = {
  businessName: "", ownerName: "", privatePhone: "", categoryId: "", subcategory: "", scaleId: "", onlineReady: "", establishedYear: null,
  brand: "", description: "", businessStatus: "ACTIVE",
  address: "", rt: "", rw: "", kelurahan: "Medokan Semampir", kecamatan: "Sukolilo", city: "Surabaya",
  landmark: "", latitude: null, longitude: null, isHomeBased: false,
  nibStatus: "UNKNOWN", nibNumber: "", halalStatus: "UNKNOWN", permitStatus: "UNKNOWN", otherCertification: "",
  products: [],
  whatsapp: "", altPhone: "", acceptsOnline: false, acceptsWalkIn: false, hasDelivery: false, hasPickup: false,
  deliveryArea: "", openDays: [], openTime: "", closeTime: "", paymentMethods: [],
  social: { INSTAGRAM: "", FACEBOOK: "", TIKTOK: "", WEBSITE: "", SHOPEE: "", TOKOPEDIA: "", TIKTOK_SHOP: "", OTHER: "" },
  images: [], challenges: "", hopes: "", notes: "", assistance: [], answers: {},
  consents: {
    PROFILE: false, BUSINESS_PHOTO: false, PRODUCT_PHOTO: false, WHATSAPP: false,
    SOCIAL_LINKS: false, LOCATION: false, OWNER_NAME: false, ADMIN_DATA: false,
  },
}

/** `step`: kunci langkah bawaan (lihat lib/form-steps), PERSETUJUAN, atau id langkah sebuah pertanyaan. */
export type Issue = { step: string; message: string }

/** Syarat minimum sebelum dikirim untuk verifikasi. NIB, foto, dan titik peta sengaja tidak diwajibkan. */
export function submitIssues(d: UmkmForm, questions: SurveyQ[] = []): Issue[] {
  const r: Issue[] = []
  const wajib = (ok: unknown, step: string, message: string) => { if (!ok) r.push({ step, message }) }
  wajib(d.businessName, "IDENTITAS", "Nama usaha belum diisi")
  wajib(d.ownerName, "IDENTITAS", "Nama pemilik belum diisi")
  wajib(d.categoryId, "IDENTITAS", "Kategori belum dipilih")
  wajib(d.description.length >= 10, "IDENTITAS", "Deskripsi usaha minimal 10 karakter")
  wajib(d.privatePhone || d.whatsapp, "IDENTITAS", "Isi nomor kontak pemilik atau WhatsApp bisnis")
  wajib(d.address, "LOKASI", "Alamat lokasi usaha belum diisi")
  wajib(d.rw, "LOKASI", "RW belum diisi")
  wajib(d.products.length, "PRODUK", "Tambahkan minimal satu produk atau jasa")
  for (const q of questions) if (q.required && berlaku(q, d.categoryId)) wajib(terjawab(d.answers[q.id]), q.stepId ?? "SURVEI", `Pertanyaan survei belum dijawab: ${q.label}`)
  wajib(d.consents.ADMIN_DATA, "PERSETUJUAN", "Pemilik harus memahami penggunaan data untuk administrasi kelurahan")
  return r
}

/** Persentase kelengkapan, termasuk isian yang tidak wajib. */
export function completeness(d: UmkmForm): number {
  const cek = [
    d.businessName, d.ownerName, d.privatePhone, d.categoryId, d.description, d.establishedYear,
    d.address, d.rt, d.rw, d.latitude !== null,
    d.nibStatus !== "UNKNOWN", d.halalStatus !== "UNKNOWN", d.permitStatus !== "UNKNOWN",
    d.products.length, d.whatsapp, d.openDays.length, d.openTime, d.paymentMethods.length,
    d.images.some((i) => i.imageType === "MAIN"), d.challenges || d.hopes || d.assistance.length, d.consents.ADMIN_DATA,
  ]
  return Math.round((cek.filter(Boolean).length / cek.length) * 100)
}

/** Kotak wilayah perkiraan, hanya untuk peringatan salah titik (bukan batas resmi kelurahan). */
export const dalamWilayah = (lat: number, lng: number) => lat >= -7.34 && lat <= -7.28 && lng >= 112.75 && lng <= 112.82
