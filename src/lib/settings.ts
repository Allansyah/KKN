import { z } from "zod"
import { prisma } from "@/lib/prisma"

const t = (max: number) => z.string().trim().max(max)
export const settingsSchema = z.object({
  heroTitle: t(120).min(5), heroText: t(400), profile: t(3000), about: t(3000),
  manager: t(200), contactAddress: t(250), contactPhone: t(40),
  contactEmail: t(120).refine((s) => s === "" || z.email().safeParse(s).success, "Email tidak valid"),
  criteria: z.array(t(200).min(3)).min(1, "Minimal satu kriteria").max(20),
})
export type Settings = z.infer<typeof settingsSchema>

/** Nilai awal netral; informasi resmi kelurahan diisi lewat halaman Pengaturan. */
export const DEFAULT_SETTINGS: Settings = {
  heroTitle: "Temukan usaha lokal di Medokan Semampir",
  heroText: "Direktori UMKM Kelurahan Medokan Semampir: lihat produk, cari lokasi di peta, dan hubungi pemilik usahanya langsung.",
  profile: "Medokan Semampir adalah kelurahan di Kecamatan Sukolilo, Kota Surabaya.",
  about: "Sistem ini mendata, memverifikasi, dan memetakan UMKM di Kelurahan Medokan Semampir. Pendataan awal dilakukan mahasiswa KKN dengan mendatangi pemilik usaha secara langsung, lalu data diperiksa sebelum ditampilkan.",
  manager: "Kelurahan Medokan Semampir",
  contactAddress: "", contactPhone: "", contactEmail: "",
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
