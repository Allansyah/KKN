import type { KunciBawaan } from "@/lib/form-steps"
import { CONSENT_TEXT, IMAGE_TYPE_LABEL, PLATFORM_LABEL } from "@/lib/labels"

/**
 * Daftar isian bawaan formulir pendataan, hanya untuk ditampilkan di halaman Pertanyaan survei.
 * Isian ini tetap (dipakai katalog, peta, laporan, dan ekspor), jadi bila formulir di
 * components/forms berubah, daftar ini ikut disesuaikan.
 */
export const ISIAN_BAWAAN: Record<KunciBawaan | "PERSETUJUAN", string[]> = {
  IDENTITAS: ["Nama usaha", "Merek atau brand", "Nama pemilik", "Nomor kontak pemilik (internal)", "Kategori usaha", "Subkategori", "Skala usaha (internal)", "Produk bisa dipasarkan secara online (internal)", "Tahun mulai usaha", "Status usaha", "Deskripsi usaha", IMAGE_TYPE_LABEL.MAIN],
  LOKASI: ["Alamat lokasi berjualan", "RT dan RW", "Patokan lokasi", "Usaha rumahan", "Titik peta (latitude dan longitude)", "Kelurahan, kecamatan, dan kota"],
  LEGALITAS: ["Status NIB", "Nomor NIB (internal, tidak wajib)", "Sertifikat halal", "PIRT atau izin lain", "Sertifikasi lain (internal)"],
  PRODUK: ["Nama produk atau jasa", "Jenis dan kategori produk", "Ketersediaan", "Harga dan satuan harga", "Deskripsi dan variasi", "Izin tampil produk dan harga", "Pesanan khusus, pre-order, produk unggulan", "Foto produk"],
  PEMESANAN: ["Nomor WhatsApp bisnis", "Nomor telepon alternatif (internal)", "Cara pemesanan (online, langsung, antar, ambil)", "Area pengiriman", "Jam buka dan tutup", "Hari operasional", "Metode pembayaran"],
  MEDSOS: Object.values(PLATFORM_LABEL),
  FOTO: [IMAGE_TYPE_LABEL.STOREFRONT, IMAGE_TYPE_LABEL.PACKAGING, IMAGE_TYPE_LABEL.PRODUCTION, IMAGE_TYPE_LABEL.OTHER],
  SURVEI: ["Kendala utama usaha", "Kebutuhan pendampingan", "Harapan pemilik", "Catatan petugas survei"],
  PERSETUJUAN: Object.values(CONSENT_TEXT),
}
