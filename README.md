# Sistem Informasi Pendataan dan Pemetaan UMKM Medokan Semampir

Next.js 16 (App Router), TypeScript, Tailwind CSS, Prisma, PostgreSQL, Auth.js, Leaflet.

- [Deskripsi lengkap sistem](docs/DESKRIPSI-SISTEM.md): fitur, alur bisnis, route, data, hak akses (untuk diskusi pengembangan)
- [Rancangan sistem](docs/RANCANGAN.md): alur, ERD, arsitektur, keamanan
- [Panduan pengelola](docs/PANDUAN-ADMIN.md): cara mendata, verifikasi, serah terima

## Menjalankan di komputer

Perlu Node.js 20.9 ke atas dan PostgreSQL yang sedang berjalan.

```bash
cp .env.example .env      # lalu isi nilainya
npm install
npm run db:deploy         # membuat tabel
npm run db:seed           # role, kategori awal, dan super admin dari .env
npm run dev               # http://localhost:3000
```

| Perintah | Kegunaan |
|---|---|
| `npm run db:demo` / `npm run db:demo:hapus` | Membuat / menghapus data contoh berawalan `[DEMO]` |
| `npm test` | Uji otomatis memakai database terpisah berakhiran `_test` |
| `npm run check` | Wajib sebelum commit: cek tipe, lint (termasuk aturan arsitektur), dan semua tes |
| `npm run test:e2e` | Uji browser Playwright terhadap server yang sedang jalan. Langkah persiapan di `tests/e2e/README.md` |
| `npm run typecheck`, `npm run lint` | Pemeriksaan kode |
| `npm run db:migrate` | Membuat migrasi setelah mengubah `prisma/schema.prisma` |
| `npm run akun:impor -- data-akun/tim.csv` | Membuat akun tim dari CSV (login NIM, sandi sementara wajib diganti). Lihat `prisma/impor-akun.ts` |
| `npm run backup` | Backup database dan foto ke `backups/` |

## Deployment

1. Siapkan PostgreSQL dan isi semua variabel di `.env.example` pada server. `APP_URL` harus alamat publiknya karena dipakai QR Code.
2. Isi `CLOUDINARY_*` bila memakai Vercel atau hosting serverless. Di sana folder `uploads/` tidak permanen dan foto akan hilang.
3. `npm ci && npm run db:deploy && npm run db:seed && npm run build && npm start`
4. Wajib HTTPS. GPS di ponsel tidak berfungsi tanpa HTTPS.

Bila pindah domain, isi `DOMAIN_LAMA` dengan domain lama dan arahkan DNS-nya ke server yang sama, supaya QR Code yang sudah tercetak tetap terbuka.

Setiap push ke `main` dan pull request diuji otomatis oleh GitHub Actions (`.github/workflows/check.yml`). Untuk pemantau uptime (misalnya UptimeRobot) pakai `GET /api/sehat`.

Jangan mengganti penyedia foto setelah ada data tanpa memindahkan berkasnya, karena URL foto tersimpan di database.

## Backup

`npm run backup` memerlukan `pg_dump` dengan versi sama atau lebih baru dari server. Bila tidak ada di PATH, isi variabel `PG_DUMP` dengan lokasinya. Berkas lebih lama dari 30 hari dihapus otomatis. Jadwalkan harian, misalnya lewat cron:

```
0 2 * * * cd /lokasi/proyek && npm run backup
```

Foto di Cloudinary tidak ikut ter-backup oleh skrip ini. Memulihkan database ke database kosong:

```bash
pg_restore --no-owner --dbname="postgresql://..." backups/umkm-TANGGAL.dump
```

## Mode survei (PWA)

Petugas mendata lewat `/survei`, yang bisa dipasang di HP dan dipakai tanpa internet.

- **Wajib HTTPS.** Tanpa HTTPS, pemasangan, mode offline, dan GPS tidak aktif (kecuali di `localhost`).
- Mode offline hanya aktif di hasil build: `npm run build`, lalu `npm run start`. Di `npm run dev` service worker sengaja dimatikan.
- `public/sw.js` hanya mencakup `/survei`. Yang disimpan: kerangka halaman, berkas statis, dan ubin peta yang pernah dilihat. Respons `/api` dan halaman `/admin` tidak disimpan.
- Isian tersimpan di localStorage dan foto di IndexedDB sampai diterima server (`src/features/survei/offline/`).
- Ikon ada di `public/ikon/`, pengaturan aplikasi di `public/survei.webmanifest`.
