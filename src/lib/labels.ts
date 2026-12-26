export const VERIFICATION_LABEL = {
  DRAFT: "Draft", PENDING: "Menunggu verifikasi", REVISION: "Perlu revisi",
  VERIFIED: "Terverifikasi", REJECTED: "Ditolak",
} as const
export const PUBLICATION_LABEL = {
  UNPUBLISHED: "Belum dipublikasikan", PUBLISHED: "Dipublikasikan", HIDDEN: "Disembunyikan",
} as const
export const BUSINESS_STATUS_LABEL = {
  ACTIVE: "Aktif", TEMPORARILY_CLOSED: "Sementara tutup", INACTIVE: "Tidak aktif",
} as const
export const LEGAL_LABEL = {
  UNKNOWN: "Belum ditanyakan", NONE: "Belum memiliki", IN_PROGRESS: "Sedang mengurus", OWNED: "Memiliki",
} as const
export const IMAGE_TYPE_LABEL = {
  MAIN: "Foto utama usaha", STOREFRONT: "Foto tempat usaha", PRODUCT: "Foto produk",
  PACKAGING: "Foto kemasan", PRODUCTION: "Foto proses produksi", OTHER: "Foto pendukung lainnya",
  BANNER: "Banner profil",
} as const
export const KIND_LABEL = { PRODUCT: "Produk", SERVICE: "Jasa" } as const
export const AVAILABILITY_LABEL = { AVAILABLE: "Tersedia", OUT_OF_STOCK: "Sedang habis" } as const
export const PLATFORM_LABEL = {
  INSTAGRAM: "Instagram", FACEBOOK: "Facebook", TIKTOK: "TikTok", WEBSITE: "Website",
  SHOPEE: "Shopee", TOKOPEDIA: "Tokopedia", TIKTOK_SHOP: "TikTok Shop", OTHER: "Marketplace lain",
} as const
export const ASSISTANCE_LABEL = {
  NIB: "Pendampingan pengurusan NIB", LEGALITY: "Pendampingan legalitas lain (halal, PIRT)",
  DIGITAL_PROMOTION: "Promosi digital", PACKAGING: "Pengembangan kemasan",
  TRAINING: "Pelatihan", ONLINE_MARKETING: "Pemasaran online",
} as const
export const ASSISTANCE_STATUS_LABEL = { OPEN: "Belum ditangani", IN_PROGRESS: "Diproses", DONE: "Selesai" } as const

export const QUESTION_TYPE_LABEL = {
  SHORT_TEXT: "Teks singkat", LONG_TEXT: "Teks panjang", NUMBER: "Angka", SINGLE_CHOICE: "Pilih satu",
  MULTI_CHOICE: "Pilih beberapa", YES_NO: "Ya atau tidak", PHOTO: "Foto",
} as const
export const ONLINE_READY_LABEL = { "": "Belum diketahui", YA: "Ya, bisa dipasarkan online", BELUM: "Belum" } as const

/** Naikkan versi ini setiap kali isi pernyataan di bawah berubah. */
export const CONSENT_VERSION = "2026-01"
export const CONSENT_TEXT = {
  PROFILE: "Pemilik menyetujui profil usaha ditampilkan di website.",
  BUSINESS_PHOTO: "Pemilik menyetujui foto usaha ditampilkan.",
  PRODUCT_PHOTO: "Pemilik menyetujui foto produk ditampilkan.",
  WHATSAPP: "Pemilik menyetujui nomor WhatsApp bisnis ditampilkan.",
  SOCIAL_LINKS: "Pemilik menyetujui tautan media sosial dan marketplace ditampilkan.",
  LOCATION: "Pemilik menyetujui alamat dan titik lokasi usaha ditampilkan di peta.",
  OWNER_NAME: "Pemilik menyetujui namanya ditampilkan.",
  ADMIN_DATA: "Pemilik memahami bahwa data tertentu digunakan untuk keperluan administrasi kelurahan.",
} as const

export const DAYS = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"]
export const PAYMENTS = ["Tunai", "QRIS", "Transfer bank", "E-wallet", "COD"]

export const AUDIT_LABEL: Record<string, string> = {
  RW_SAVE: "Ubah keterangan RW",
  LOGIN: "Login", LOGOUT: "Logout", LOGIN_FAILED: "Login gagal", LOGIN_UNLOCK: "Kunci akses petugas dibuka",
  UMKM_CREATE: "Membuat UMKM", UMKM_UPDATE: "Mengubah UMKM", UMKM_DELETE: "Menghapus UMKM",
  UMKM_RESTORE: "Memulihkan UMKM", UMKM_ASSIGN: "Mengganti petugas", UMKM_BANNER: "Memperbarui banner profil", VERIFICATION: "Status verifikasi",
  PUBLICATION: "Status publikasi", FEATURE: "Usaha unggulan", ASSISTANCE: "Status pendampingan",
  PRODUCT_SAVE: "Menyimpan produk", PRODUCT_DELETE: "Menghapus produk",
  CATEGORY_SAVE: "Menyimpan kategori", CATEGORY_DELETE: "Menghapus kategori",
  USER_CREATE: "Membuat akun", USER_UPDATE: "Mengubah akun", USER_PASSWORD: "Mengganti kata sandi",
  ROLE_PERMISSIONS: "Mengubah izin role", ROLE_SAVE: "Menyimpan role", ROLE_DELETE: "Menghapus role", SESSION_REVOKE_ALL: "Mengakhiri semua sesi",
  SCALE_SAVE: "Menyimpan skala usaha", SCALE_DELETE: "Menghapus skala usaha",
  QUESTION_SAVE: "Menyimpan pertanyaan survei", QUESTION_DELETE: "Menghapus pertanyaan survei", QUESTION_TRASH: "Memindahkan pertanyaan ke tempat sampah", QUESTION_RESTORE: "Memulihkan pertanyaan dari tempat sampah", QUESTION_PURGE: "Menghapus permanen pertanyaan dan jawabannya", STEP_SAVE: "Menyimpan langkah formulir", STEP_DELETE: "Menghapus langkah formulir", PRODUCT_APPROVE: "Menyetujui produk", SETTINGS_UPDATE: "Mengubah pengaturan", FAQ_UPDATE: "Memperbarui FAQ cara memesan", EXPORT: "Ekspor data", MAP_CACHE_REFRESH: "Memperbarui cache peta",
}

export function keys<T extends object>(o: T) {
  return Object.keys(o) as [keyof T & string, ...(keyof T & string)[]]
}
