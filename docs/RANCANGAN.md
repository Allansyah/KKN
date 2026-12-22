# Rancangan Sistem

Dokumen untuk developer yang melanjutkan proyek ini.

## Ruang lingkup

Fungsi utama adalah pendataan UMKM dari lapangan sampai terbit di website publik. Website ini bukan marketplace dan tidak memproses pembayaran.

Sudah tersedia: formulir survei 9 langkah + tinjauan, draft dan autosave, verifikasi, kurasi dan publikasi, produk, kategori, pengguna dan izin, laporan dan ekspor, audit log, pengaturan konten, katalog, peta, dan profil publik dengan QR Code.

Pengembangan lanjutan yang belum dibuat: lupa kata sandi lewat email, batas wilayah RW di peta (menunggu data resmi kelurahan).

## Sitemap

| Publik | Dashboard (`/admin`) |
|---|---|
| `/` halaman utama | `dashboard` ringkasan |
| `/umkm`, `/umkm/[slug]` katalog dan profil | `umkm`, `umkm/[id]`, `umkm/[id]/edit` |
| `/produk` katalog produk | `produk`, `verifikasi`, `kategori` |
| `/peta` peta | `laporan`, `pengguna`, `audit` |
| `/tentang`, `/login` | `pengaturan`, `akun` |

## Alur status

```mermaid
stateDiagram-v2
  [*] --> DRAFT
  DRAFT --> PENDING: petugas mengirim
  REVISION --> PENDING: petugas mengirim ulang
  PENDING --> VERIFIED: disetujui
  PENDING --> REVISION: minta revisi (wajib alasan)
  PENDING --> REJECTED: ditolak (wajib alasan)
  VERIFIED --> REVISION: dibuka kembali
  REJECTED --> REVISION: dibuka kembali
```

Status publikasi terpisah: `UNPUBLISHED`, `PUBLISHED`, `HIDDEN`. Data hanya bisa terbit bila `VERIFIED`, persetujuan profil ada, dan semua kriteria kurasi dicentang. Data terbit yang dibuka untuk revisi otomatis menjadi `HIDDEN`.

## Arsitektur

Kode disusun per fitur di `src/features/`. Struktur lengkap, aturan, dan resep pengembangan ada di [DESKRIPSI-SISTEM.md bagian 11](DESKRIPSI-SISTEM.md#11-arsitektur-folder-dan-panduan-developer-baru).

```
Browser ── halaman (src/app, Server Component) ─────────────┐
        ── Server Action (src/features/*/*.actions.ts) ─────┼── src/features/*/*.service.ts ── Prisma ── PostgreSQL
        ── Route Handler (src/app/api) ─────────────────────┘                 └── src/lib/storage ── Cloudinary / uploads
```

- `src/lib/permissions.ts`: satu-satunya tempat aturan hak akses.
- `src/features/umkm/umkm.schema.ts`: skema Zod yang sama untuk browser dan server.
- `src/features/publik/publik.service.ts`: satu-satunya pintu data publik. Jangan mengambil data UMKM untuk halaman publik di luar berkas ini, karena penyaringan persetujuan ada di sini.
- `src/features/verifikasi/verifikasi.service.ts`: perpindahan status.
- `src/features/survei/use-draft-sync.ts`: autosave, draft lokal, dan konflik.

Cache Components Next.js dimatikan. Pencabutan persetujuan harus langsung berlaku, jadi halaman selalu membaca database.

## ERD

```mermaid
erDiagram
  Role ||--o{ User : ""
  User ||--o{ Umkm : "petugas"
  Category ||--o{ Umkm : ""
  Umkm ||--o{ Product : ""
  Product ||--o{ ProductImage : ""
  Umkm ||--o{ BusinessImage : ""
  Umkm ||--o{ BusinessSocialLink : ""
  Umkm ||--o{ BusinessConsent : ""
  Umkm ||--o| BusinessSurvey : ""
  Umkm ||--o{ AssistanceRequest : ""
  Umkm ||--o{ VerificationLog : ""
  User ||--o{ VerificationLog : "pemeriksa"
  User ||--o{ AuditLog : ""
```

Perbedaan dari spesifikasi awal:

| Perubahan | Alasan |
|---|---|
| `hasNIB` menjadi `nibStatus` | Dashboard perlu membedakan belum punya, sedang mengurus, dan belum ditanyakan |
| `BusinessSocialLink.isPublic` dihapus | Sudah diwakili persetujuan `SOCIAL_LINKS`; dua sumber bisa bertentangan |
| Persetujuan `OWNER_NAME` ditambah, harga punya `showPrice` per produk | Spesifikasi meminta keduanya tampil hanya bila disetujui |
| `Product.slug` tidak dibuat | Produk tidak punya halaman sendiri |
| `revision` dan `lastClientKey` ditambah | Mencegah data saling menimpa dan ganda saat sinkronisasi |

## Persetujuan

Setiap bagian memerlukan persetujuan sendiri. Isi pernyataan ada di `CONSENT_TEXT` (`src/lib/labels.ts`). Bila kalimatnya diubah, naikkan `CONSENT_VERSION`. Tanpa persetujuan lokasi, publik hanya melihat nomor RW.

## Keamanan

- Kata sandi bcrypt, login dikunci 15 menit setelah 5 kali gagal per email.
- Role, izin, dan status akun dibaca dari database di setiap permintaan. Akun nonaktif langsung keluar.
- Foto dikodekan ulang di server, sehingga EXIF dan GPS terbuang.
- Audit log mencatat nama kolom yang berubah, bukan isinya.
- Penghapusan UMKM dan produk bersifat soft delete.
- Draft yang belum terkirim tersimpan di browser petugas dan terhapus setelah diterima server. Jangan mendata dari perangkat umum.
- Pembatas unggah dan ekspor disimpan di memori proses, jadi longgar bila aplikasi berjalan di banyak server.
