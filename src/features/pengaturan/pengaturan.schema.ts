import { z } from "zod"
import { prisma } from "@/lib/prisma"

const t = (max: number) => z.string().trim().max(max)
const photoKey = z.string().regex(/^$|^[a-f0-9]{32}$/, "Foto tidak valid").default("")

export const settingsSchema = z.object({
  portalName: t(160).min(3, "Nama portal minimal 3 karakter"),
  adminArea: t(160).min(3, "Wilayah administrasi minimal 3 karakter"),
  activePeriod: t(80).min(3, "Periode aktif minimal 3 karakter"),
  umkmTarget: z.coerce.number().int().min(0).max(100000),
  maxLoginFailures: z.coerce.number().int().min(3).max(20),
  loginLockMinutes: z.coerce.number().int().min(1).max(180),
  autoLockSession: z.boolean(),
  disablePublicSignup: z.boolean(),
  requireVerification: z.boolean(),
  showPublicMap: z.boolean(),
  offlineDraftMode: z.boolean(),
  heroTitle: t(120).min(5, "Judul utama minimal 5 karakter"),
  heroText: t(400),
  heroCtaText: t(80).default("Jelajahi Katalog UMKM"),
  heroBadgeText: t(120).default("Program Pendataan KKN Tematik 2026"),
  heroPhotoKey: photoKey,
  heroPhotoName: t(120).default(""),
  profile: t(3000),
  about: t(3000),
  aboutPhotoKey: photoKey,
  aboutPhotoName: t(120).default(""),
  manager: t(200),
  contactAddress: t(250),
  contactPhone: t(40),
  contactEmail: t(120).refine((s) => s === "" || z.email().safeParse(s).success, "Email tidak valid"),
  criteria: z.array(t(200).min(3)).min(1, "Minimal satu kriteria").max(20),
})
export type Settings = z.infer<typeof settingsSchema>

/** Nilai awal netral; informasi resmi kelurahan diisi lewat halaman Pengaturan. */
export const DEFAULT_SETTINGS: Settings = {
  portalName: "Pendataan & Pemetaan UMKM Medokan Semampir",
  adminArea: "Kelurahan Medokan Semampir, Kec. Sukolilo",
  activePeriod: "KKN Tematik 2026",
  umkmTarget: 350,
  maxLoginFailures: 5,
  loginLockMinutes: 15,
  autoLockSession: true,
  disablePublicSignup: true,
  requireVerification: true,
  showPublicMap: true,
  offlineDraftMode: true,
  heroTitle: "Temukan usaha lokal favorit Anda di Medokan Semampir",
  heroText: "Direktori resmi UMKM dan peta usaha warga Medokan Semampir.",
  heroCtaText: "Jelajahi Katalog UMKM",
  heroBadgeText: "Program Pendataan KKN Tematik 2026",
  heroPhotoKey: "",
  heroPhotoName: "",
  profile: "Medokan Semampir adalah kelurahan di Kecamatan Sukolilo, Kota Surabaya.",
  about: "Platform direktori dan pemetaan UMKM warga Kelurahan Medokan Semampir yang dikembangkan bersama tim KKN Tematik Universitas Dr. Soetomo untuk memudahkan warga menemukan usaha, produk lokal, dan layanan terdekat.",
  aboutPhotoKey: "",
  aboutPhotoName: "",
  manager: "Kelurahan Medokan Semampir",
  contactAddress: "",
  contactPhone: "",
  contactEmail: "kel_medokansemampir@surabaya.go.id",
  criteria: [
    "Usaha berada di wilayah pendataan",
    "Usaha masih aktif",
    "Informasi usaha dapat dikonfirmasi",
    "Informasi produk atau jasa cukup jelas",
    "Foto dan informasi publik memadai",
    "Lokasi dan kontak yang ditampilkan telah mendapat persetujuan",
  ],
}

export async function getSettings(): Promise<Settings> {
  const row = await prisma.siteSetting.findUnique({ where: { key: "site" } })
  return { ...DEFAULT_SETTINGS, ...((row?.value as Partial<Settings>) ?? {}) }
}
