import { hapusBekal } from "@/features/survei/offline/bekal"
import { hapusSemuaFoto } from "@/features/survei/offline/foto"

const AWALAN_DRAF = "umkm-draft:"

/** Jumlah isian survei di perangkat ini yang belum diterima server (semua akun). */
export function jumlahDrafLokal(): number {
  try { return Object.keys(localStorage).filter((k) => k.startsWith(AWALAN_DRAF)).length } catch { return 0 }
}

/**
 * Dipanggil sebelum keluar. Bekal (identitas petugas) selalu dihapus, jadi mode survei terkunci sampai masuk lagi,
 * termasuk saat offline. Bila tidak ada isian tertunda, foto lokal ikut dibersihkan sehingga HP bersih.
 * Bila masih ada, isian disimpan (terkunci per akun) setelah petugas mengonfirmasi; false = batal keluar.
 */
export function siapKeluar(): boolean {
  if (typeof window === "undefined") return true
  const n = jumlahDrafLokal()
  if (n && !confirm(`Masih ada ${n} isian survei yang belum terkirim di HP ini.\n\nIsian itu tetap tersimpan dan terkunci sampai Anda masuk lagi dengan akun yang sama. Pilih Batal untuk mengirimnya dulu dari mode survei.\n\nKeluar sekarang?`)) return false
  hapusBekal()
  if (!n) void hapusSemuaFoto()
  return true
}
