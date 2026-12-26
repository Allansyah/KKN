import type { SurveiBekal } from "@/features/survei/survei.service"

/** Bekal kerja offline: identitas petugas, kategori, dan daftar tugas terakhir. Tanpa kontak atau alamat pemilik. */
const KUNCI = "survei-bekal"
export type Bekal = SurveiBekal & { at: number }

export function readBekal(): Bekal | null {
  try { return JSON.parse(localStorage.getItem(KUNCI) ?? "null") } catch { return null }
}
/** Mengunci mode survei di perangkat ini: tanpa bekal, isian tersimpan tidak bisa dibuka sampai petugas masuk lagi. */
export function hapusBekal() {
  try { localStorage.removeItem(KUNCI) } catch { /* penyimpanan diblokir */ }
}
export function writeBekal(b: SurveiBekal): Bekal {
  const isi = { ...b, at: Date.now() }
  try { localStorage.setItem(KUNCI, JSON.stringify(isi)) } catch { /* penyimpanan diblokir: hanya bisa dipakai online */ }
  return isi
}

/** Jawaban server, atau alasan tidak bisa diambil. */
export async function ambil<T>(url: string): Promise<{ data: T } | { gagal: "offline" | "login" | "ditolak" }> {
  try {
    const res = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(8_000) })
    if (res.ok) return { data: await res.json() }
    return { gagal: res.status === 401 ? "login" : res.status === 403 || res.status === 404 ? "ditolak" : "offline" }
  } catch { return { gagal: "offline" } }
}
