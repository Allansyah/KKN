/** Daftar izin. Disimpan sebagai string di Role.permissions dan diatur dari halaman Pengguna. */
export const PERMISSIONS = {
  "umkm.create": "Mendata UMKM baru dan mengubah data yang ia data sendiri",
  "umkm.viewAll": "Melihat data UMKM semua petugas",
  "umkm.editAll": "Mengubah data UMKM semua petugas",
  "umkm.delete": "Menghapus dan memulihkan data UMKM",
  "umkm.verify": "Memeriksa data: menyetujui, meminta revisi, atau menolak",
  "umkm.publish": "Menampilkan atau menyembunyikan UMKM di website, menyetujui produk baru",
  "category.manage": "Mengelola kategori dan skala usaha",
  "survey.manage": "Mengelola pertanyaan survei",
  "faq.manage": "Mengelola halaman FAQ cara memesan",
  "report.view": "Melihat laporan dan mengunduh data umum (mencakup data yang boleh ia lihat)",
  "report.sensitive": "Mengunduh data pribadi (kontak, NIB, alamat)",
  "audit.view": "Melihat riwayat aktivitas",
  "user.manage": "Mengelola akun dan role",
  "settings.manage": "Mengubah isi dan pengaturan website",
} as const

/** Izin dikelompokkan per halaman supaya mudah dipahami saat mengatur role. */
export const PERMISSION_GROUPS: { page: string; items: (keyof typeof PERMISSIONS)[] }[] = [
  { page: "Data UMKM dan produk", items: ["umkm.create", "umkm.viewAll", "umkm.editAll", "umkm.delete"] },
  { page: "Verifikasi", items: ["umkm.verify", "umkm.publish"] },
  { page: "Data master", items: ["category.manage"] },
  { page: "Pertanyaan survei", items: ["survey.manage"] },
  { page: "FAQ", items: ["faq.manage"] },
  { page: "Laporan", items: ["report.view", "report.sensitive"] },
  { page: "Audit log", items: ["audit.view"] },
  { page: "Khusus super admin", items: ["user.manage", "settings.manage"] },
]

export type Permission = keyof typeof PERMISSIONS
export const ALL_PERMISSIONS = Object.keys(PERMISSIONS) as Permission[]

/** Izin yang tidak bisa dilimpahkan dari super admin (mencegah eskalasi hak akses). */
export const SUPER_ONLY: Permission[] = ["user.manage", "settings.manage"]

export const SUPER_ADMIN = "SUPER_ADMIN"
export const ADMIN_KKN = "ADMIN_KKN"
export const DEFAULT_ADMIN_KKN: Permission[] = ["umkm.create"]
/**
 * Pengamat (misalnya dosen pembimbing): melihat semua data UMKM, ringkasan, dan laporan, tetapi tidak bisa mengubah,
 * memverifikasi, menghapus, atau mengunduh kolom pribadi. Tanpa umkm.viewAll ringkasan dan laporannya kosong,
 * karena keduanya hanya menghitung data yang boleh dilihat akun itu.
 */
export const PENGAMAT = "PENGAMAT"
export const DEFAULT_PENGAMAT: Permission[] = ["umkm.viewAll", "report.view"]

export type Actor = { id: string; role: string; permissions: string[] }

export function can(user: Actor, p: Permission): boolean {
  if (user.role === SUPER_ADMIN) return true
  return !SUPER_ONLY.includes(p) && user.permissions.includes(p)
}

type Record_ = { enumeratorId: string; verificationStatus: string; deletedAt: Date | null }

export function canViewUmkm(user: Actor, u: Record_): boolean {
  if (u.deletedAt) return can(user, "umkm.delete")
  return can(user, "umkm.viewAll") || can(user, "umkm.editAll") || u.enumeratorId === user.id
}

/** Petugas hanya boleh mengubah datanya sendiri selama DRAFT atau REVISION. */
export function canEditUmkm(user: Actor, u: Record_): boolean {
  if (u.deletedAt) return false
  if (can(user, "umkm.editAll")) return true
  return (
    can(user, "umkm.create") &&
    u.enumeratorId === user.id &&
    (u.verificationStatus === "DRAFT" || u.verificationStatus === "REVISION")
  )
}

/** Mengatur banner halaman profil publik: pengedit data, verifikator, atau pengelola publikasi. */
export function canEditBanner(user: Actor, u: Record_): boolean {
  if (u.deletedAt) return false
  return canEditUmkm(user, u) || can(user, "umkm.verify") || can(user, "umkm.publish")
}

/**
 * Menambah produk yang terlupa. Petugas boleh menambah produk ke data miliknya walau sudah dikirim atau diverifikasi.
 * Produk baru di UMKM yang sudah tayang menunggu persetujuan (lihat needsProductReview).
 */
export function canAddProduct(user: Actor, u: Record_): boolean {
  if (canEditUmkm(user, u)) return true
  return !u.deletedAt && can(user, "umkm.create") && u.enumeratorId === user.id && u.verificationStatus !== "REJECTED"
}

/** Produk baru di UMKM yang sedang tayang tidak langsung tampil, kecuali ditambahkan pemegang izin publikasi. */
export const needsProductReview = (user: Actor, u: { publicationStatus: string }) =>
  u.publicationStatus === "PUBLISHED" && !can(user, "umkm.publish")

/** Pengguna yang bekerja dengan data UMKM (bukan hanya melihat laporan). */
export const seesUmkm = (user: Actor) => can(user, "umkm.create") || can(user, "umkm.viewAll") || can(user, "umkm.editAll")

/** Penghapusan (soft delete): pemegang izin hapus, atau petugas atas draft miliknya. */
export function canDeleteUmkm(user: Actor, u: Record_): boolean {
  if (u.deletedAt) return false
  return (
    can(user, "umkm.delete") ||
    (can(user, "umkm.create") && u.enumeratorId === user.id && u.verificationStatus === "DRAFT")
  )
}
