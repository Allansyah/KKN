import { CONSENT_TEXT, IMAGE_TYPE_LABEL, PLATFORM_LABEL } from "@/lib/labels"

/**
 * Daftar isian bawaan formulir pendataan, hanya untuk ditampilkan di halaman Pertanyaan survei.
 * Isian ini tetap (dipakai katalog, peta, laporan, dan ekspor), jadi bila formulir di
 * components/forms berubah, daftar ini ikut disesuaikan.
 */
export const ISIAN_BAWAAN: { langkah: string; isian: string[] }[] = [
  {
    langkah: "Identitas",
    isian: ["Nama usaha", "Merek atau brand", "Nama pemilik", "Nomor kontak pemilik (internal)", "Kategori usaha", "Subkategori", "Skala usaha (internal)", "Produk bisa dipasarkan secara online (internal)", "Tahun mulai usaha", "Status usaha", "Deskripsi usaha", IMAGE_TYPE_LABEL.MAIN],
  },
  {
    langkah: "Lokasi",
    isian: ["Alamat lokasi berjualan", "RT dan RW", "Patokan lokasi", "Usaha rumahan", "Titik peta (latitude dan longitude)", "Kelurahan, kecamatan, dan kota"],
  },
  {
    langkah: "Legalitas",
    isian: ["Status NIB", "Nomor NIB (internal, tidak wajib)", "Sertifikat halal", "PIRT atau izin lain", "Sertifikasi lain (internal)"],
  },
  {
    langkah: "Produk",
    isian: ["Nama produk atau jasa", "Jenis dan kategori produk", "Ketersediaan", "Harga dan satuan harga", "Deskripsi dan variasi", "Izin tampil produk dan harga", "Pesanan khusus, pre-order, produk unggulan", "Foto produk"],
  },
  {
    langkah: "Pemesanan",
    isian: ["Nomor WhatsApp bisnis", "Nomor telepon alternatif (internal)", "Cara pemesanan (online, langsung, antar, ambil)", "Area pengiriman", "Jam buka dan tutup", "Hari operasional", "Metode pembayaran"],
  },
  { langkah: "Media sosial", isian: Object.values(PLATFORM_LABEL) },
  { langkah: "Foto", isian: [IMAGE_TYPE_LABEL.STOREFRONT, IMAGE_TYPE_LABEL.PACKAGING, IMAGE_TYPE_LABEL.PRODUCTION, IMAGE_TYPE_LABEL.OTHER] },
  { langkah: "Survei", isian: ["Kendala utama usaha", "Kebutuhan pendampingan", "Harapan pemilik", "Catatan petugas survei"] },
  { langkah: "Persetujuan", isian: Object.values(CONSENT_TEXT) },
]
