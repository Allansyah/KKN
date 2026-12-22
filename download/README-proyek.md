# Peta UMKM Medokan Semampir

Peta dan katalog UMKM Kelurahan Medokan Semampir, Kecamatan Sukolilo, Surabaya.
Hasil survei KKN Tematik 2026; antarmuka berbahasa Indonesia, mobile-first.

## Teknologi
Next.js (App Router) · TypeScript · Tailwind CSS · shadcn/ui · Lucide ·
Prisma + SQLite · Leaflet + OpenStreetMap (marker clustering) · Recharts ·
Zod · TanStack Query · NextAuth (credentials, cookie httpOnly).

## Menjalankan
1. Salin `.env.example` menjadi `.env`, isi:
   - `DATABASE_URL="file:./db/custom.db"`
   - `AUTH_SECRET` (buat dengan `openssl rand -base64 32`)
   - `ADMIN_USERNAME` / `ADMIN_PASSWORD` — akun admin pertama dibuat saat seed
   - `SURVEYOR_USERNAME` / `SURVEYOR_PASSWORD` — opsional, akun surveyor awal
2. `bun install`
3. `bunx prisma db push`
4. `bun run db:seed`
5. `bun run dev` → buka http://localhost:3000

Tidak ada registrasi publik. Kata sandi di-hash bcrypt; login dibatasi
5 percobaan gagal per 15 menit per username.

## Navigasi
Halaman tunggal dengan rute hash: `#/beranda`, `#/peta`, `#/katalog`,
`#/umkm/{id}`, `#/statistik`, `#/login`, `#/survei`, `#/admin`.
Tombol back browser dan tautan langsung berfungsi.

## Fitur utama
- **Publik**: beranda (angka + pratinjau peta + kategori + UMKM terbaru),
  peta (pin warna per kategori, clustering, pencarian, filter kategori/RW,
  legenda, sakelar batas RW bila `public/geo/batas.geojson` berisi data),
  katalog (tab Produk/UMKM, filter, urutan, pagination 12),
  detail UMKM (produk, Chat WhatsApp, mini map, salin koordinat/tautan,
  tautan toko online bila terisi), statistik (Recharts, dihitung dari DB).
- **Pemesanan WhatsApp**: keranjang per UMKM (localStorage), jumlah 1–99,
  produk habis tak bisa dipesan, konfirmasi saat pindah UMKM, harga
  dan ketersediaan dicek ulang ke server sebelum membuka WhatsApp,
  teks pesan sesuai format tetap (rupiah titik ribuan, baris Alamat/Catatan
  otomatis dihilangkan bila kosong), tombol salin teks.
- **Survei** (surveyor/admin): daftar "Data saya", form 4 langkah
  (Usaha, Lokasi, Produk, Tinjau), GPS + pin geser + klik peta, kompresi foto
  di client (sisi terpanjang 1200 px, server cek tipe, nama file diacak,
  disimpan di `uploads/` di luar `public/` dan disajikan lewat `/api/foto/`),
  draft otomatis per akun di localStorage, peringatan data mirip (bukan blokir),
  data tersimpan langsung tampil di publik.
- **Admin**: ringkasan + rekap input per pengguna (klik → daftar datanya),
  tabel UMKM dengan filter & aksi sembunyikan/hapus (soft)/pulihkan,
  kelola akun (tanpa hapus permanen; tidak bisa menonaktifkan diri sendiri
  atau admin aktif terakhir), kategori & RW (yang dipakai tak bisa dihapus),
  log aktivitas berfilter, tombol hapus data contoh, semua pengguna login
  bisa mengganti kata sandinya.
- **Keamanan**: validasi Zod di client dan server, hak akses dicek di server
  (401/403), input pengguna dirender sebagai teks, data tersembunyi/terhapus
  tidak pernah keluar lewat API publik, respons publik tanpa data akun.

## Struktur ringkas
- `prisma/schema.prisma`, `prisma/seed.ts` — skema + data awal
- `src/lib/` — prisma, auth, api-guard (hak akses), validasi (Zod),
  storage (foto), wa (teks pesan), log, format
- `src/app/api/` — `publik/`, `survei/`, `admin/`, `auth/`, `akun/`, `foto/`
- `src/components/` — navbar, peta, keranjang, survei, admin, halaman hash
- `src/app/page.tsx` + `src/components/app-shell.tsx` — router hash

## Skema
Semua nilai bertipe daftar (role, skala, satuan, aksi) disimpan sebagai String
dan divalidasi Zod agar migrasi ke PostgreSQL tinggal mengganti provider
di `prisma/schema.prisma` (bisa langsung diubah menjadi `enum`).
