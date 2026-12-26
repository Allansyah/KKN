# Deskripsi Lengkap Sistem

**Sistem Informasi Pendataan dan Pemetaan UMKM Kelurahan Medokan Semampir** (Kecamatan Sukolilo, Surabaya). Dibuat untuk KKN Tematik 2026.

Dokumen ini menjelaskan seluruh sistem dalam satu tempat: tujuan, pengguna, fitur, alur bisnis langkah demi langkah, data, hak akses, aturan privasi, route, teknologi, serta arsitektur folder dan cara mengembangkannya (bagian 11, untuk developer baru). Bisa dipakai sebagai konteks untuk diskusi pengembangan berikutnya. Kondisi per 23 Desember 2026.

> Jangan menempelkan isi `.env` (kata sandi database, AUTH_SECRET, kunci Cloudinary) ke layanan mana pun. Dokumen ini tidak memuatnya.

---

## 1. Ringkasan

**Masalah:** kelurahan belum punya data UMKM yang rapi. Data tersebar, tidak terverifikasi, dan usaha warga sulit ditemukan pembeli.

**Solusi:** satu sistem yang menangani seluruh perjalanan data UMKM:

```
Petugas KKN mendata di lapangan (HP, bisa offline)
  → data dikirim untuk diverifikasi
  → super admin memeriksa (setuju / minta revisi / tolak)
  → data terverifikasi dikurasi lalu dipublikasikan
  → tampil di website publik (katalog, produk, peta)
  → kelurahan memakai laporan dan ekspor untuk program pendampingan
```

**Bukan:** marketplace. Tidak ada keranjang, pembayaran, atau akun untuk pemilik usaha. Pembeli menghubungi pemilik langsung lewat WhatsApp (bila pemilik mengizinkan).

---

## 2. Pengguna dan peran

| Peran | Siapa | Yang dilakukan |
|---|---|---|
| **Pengunjung publik** | Warga, pembeli | Melihat katalog UMKM, katalog produk, peta, profil usaha, menghubungi lewat WhatsApp. Tanpa login. |
| **Petugas (ADMIN_KKN)** | Mahasiswa KKN | Mendata UMKM, mengirim untuk verifikasi, memperbaiki data yang diminta revisi, menambah produk yang terlupa. Hanya melihat data miliknya sendiri. |
| **Pengamat (PENGAMAT)** | Dosen pembimbing lapangan (DPL) | Melihat ringkasan, semua data UMKM, produk, dan laporan. Tidak bisa mengubah, memverifikasi, menghapus, atau mengunduh kolom pribadi. |
| **Super Admin** | Petugas kelurahan / koordinator | Semua izin: verifikasi, publikasi, kelola pengguna dan role, pertanyaan survei, data master, pengaturan, laporan, audit log. |
| **Role kustom** | Misalnya "Pihak kelurahan" | Dibuat super admin dengan centang izin satu per satu (lihat bagian 8). |

Pemilik UMKM tidak punya akun. Mereka diwawancarai petugas dan memberi persetujuan secara langsung di lapangan.

---

## 3. Daftar route (setara `php artisan route:list` di Laravel)

Di Next.js App Router, **folder adalah route**. Tidak ada file `routes/web.php`. Contohnya `src/app/admin/umkm/[id]/page.tsx` menjadi URL `/admin/umkm/:id`. Daftar lengkap tercetak setiap kali menjalankan `npm run build` (bagian "Route (app)").

Padanan konsep Laravel:

| Laravel | Next.js di proyek ini |
|---|---|
| `routes/web.php` + Controller + Blade | `src/app/**/page.tsx` (halaman, Server Component) |
| `routes/api.php` | `src/app/api/**/route.ts` (Route Handler: `GET`, `POST`, `PUT`) |
| Controller method untuk form POST | Server Action di `src/features/<fitur>/<fitur>.actions.ts` (fungsi `"use server"` yang dipanggil langsung dari tombol/form) |
| Service class | `src/features/<fitur>/<fitur>.service.ts` |
| Model Eloquent + migration | `prisma/schema.prisma` + `prisma/migrations/` |
| Seeder | `prisma/seed.ts`, `prisma/seed-demo.ts` |
| Middleware auth / Gate / Policy | `requireUser()` dan `authorize()` di tiap halaman/aksi, aturan di `src/lib/permissions.ts`. `src/proxy.ts` hanya mengalihkan cepat ke /login |
| FormRequest validation | Skema Zod di `src/features/<fitur>/<fitur>.schema.ts` (dipakai browser dan server) |
| Layout Blade (`@extends`) | `layout.tsx` di folder |
| Folder `(beranda)` | Route group: mengelompokkan tanpa menambah segmen URL |

### Halaman publik (tanpa login)

| URL | Isi |
|---|---|
| `/` | Beranda: judul dan teks dari Pengaturan, statistik ringkas, peta UMKM, UMKM unggulan dan terbaru, produk unggulan, cari menurut kategori |
| `/umkm` | Katalog UMKM: cari nama, filter kategori, wilayah (RW), jenis (produk/jasa), urutan (terbaru / nama A-Z), halaman |
| `/umkm/[slug]` | Profil UMKM: deskripsi, produk, foto, jam buka, cara pesan, tombol WhatsApp, media sosial, peta lokasi, QR Code, tombol bagikan. Semua bagian mengikuti persetujuan pemilik |
| `/produk` | Katalog semua produk dan jasa dari UMKM yang tayang: cari, filter kategori usaha dan jenis |
| `/peta` | Peta UMKM berpin warna per kategori, filter kategori, daftar di samping. Hanya UMKM dengan persetujuan lokasi |
| `/statistik` | Statistik publik: jumlah UMKM terverifikasi, produk, jasa, RW tercakup; grafik per kategori, per RW, dan UMKM terbit per bulan (12 bulan, zona WIB). Hanya menghitung UMKM yang lolos penyaringan publik (bagian 5.4) |
| `/tentang` | Profil kelurahan, tentang sistem, kontak (dari Pengaturan) |
| `/sitemap.xml`, `/robots.txt` | Peta situs untuk mesin pencari (halaman publik dan profil UMKM yang tayang). `/admin`, `/survei`, `/login`, `/api/` tidak diindeks |
| `/login` | Masuk untuk petugas dan admin, memakai email atau NIM/NIP |
| `/ganti-sandi` | Wajib untuk akun yang sandinya masih sementara (dibuat atau di-reset admin). Selama belum diganti, semua halaman, API, dan aksi lain tertutup |

### Mode survei (PWA, untuk HP petugas)

| URL | Isi |
|---|---|
| `/survei` | Beranda survei: tombol Data UMKM baru, daftar Draft, Perlu revisi, Sudah dikirim, Belum terkirim dari HP ini, status sinkronisasi |
| `/survei/isi?id=...` | Formulir wizard per langkah, autosave, bisa offline |

### Dashboard admin (`/admin`, wajib login)

| URL | Isi | Izin |
|---|---|---|
| `/admin` | Mengalihkan ke dashboard | login |
| `/admin/dashboard` | Ringkasan: angka, data belum selesai, grafik per kategori, RT/RW, bulan, NIB, skala, status, progres petugas, dua tombol input (HP/komputer) | login |
| `/admin/umkm` | Daftar UMKM: cari, filter verifikasi, publikasi, kategori, RT/RW, petugas, data terhapus | data UMKM |
| `/admin/umkm/baru` | Membuat ID baru lalu membuka formulir komputer | `umkm.create` |
| `/admin/umkm/[id]` | Detail lengkap (termasuk data internal), keputusan verifikasi/publikasi, persetujuan, riwayat, peringatan data ganda | lihat UMKM |
| `/admin/umkm/[id]/edit` | Formulir komputer satu halaman dengan daftar isi | ubah UMKM |
| `/admin/produk` | Semua produk lintas UMKM: cari, filter, antrean "Menunggu persetujuan", tambah/ubah/hapus | data UMKM |
| `/admin/verifikasi` | Antrean: Menunggu verifikasi (terlama di atas) dan Terverifikasi belum dipublikasikan | `umkm.verify` / `umkm.publish` |
| `/admin/kategori` | Data master: kategori usaha (nama, warna pin, aktif) dan skala usaha (kriteria) | `category.manage` |
| `/admin/pertanyaan` | Pengaturan formulir: langkah, isian bawaan, pertanyaan tambahan, tempat sampah (`?langkah=sampah`) | `survey.manage` |
| `/admin/laporan` | Grafik sesuai filter dan ekspor Excel/CSV/PDF | `report.view` |
| `/admin/pengguna` | Akun pengguna dan role dengan izin | `user.manage` |
| `/admin/audit` | Riwayat aktivitas | `audit.view` |
| `/admin/pengaturan` | Teks website, kontak, kriteria kurasi | `settings.manage` |
| `/admin/akun` | Ganti kata sandi sendiri | login |

### API (Route Handler)

| Method dan URL | Fungsi |
|---|---|
| `GET /api/survei` | Bekal offline petugas: daftar data miliknya, kategori, skala, langkah, pertanyaan aktif |
| `GET /api/survei/[id]` | Mengambil satu data untuk dibuka di formulir |
| `PUT /api/admin/umkm/[id]` | Simpan formulir (autosave). Idempoten: ID dibuat di perangkat, kiriman ulang tidak menggandakan data. Ada pemeriksaan revisi untuk mencegah saling menimpa |
| `POST /api/admin/umkm/[id]/kirim` | Kirim untuk verifikasi. Kiriman ulang setelah respons hilang dianggap berhasil |
| `POST /api/admin/foto` | Unggah foto (maks 8 MB, dikodekan ulang di server, EXIF/GPS dibuang) |
| `GET /api/foto/[key]` | Menyajikan foto dari penyimpanan lokal (nama file acak 128 bit) |
| `GET /api/admin/export` | Ekspor Excel/CSV/PDF sesuai filter. Kolom privat hanya untuk izin `report.sensitive`. Teks yang diawali `=`/`+`/`-`/`@` diamankan agar tidak dijalankan sebagai rumus |
| `/api/auth/[...nextauth]` | Login/logout (Auth.js) |
| `GET /api/sehat` | Cek kesehatan untuk pemantau uptime: `200 {status:"ok"}` bila database tersambung, `503` bila tidak. Tanpa data apa pun |

### Server Action (aksi tombol dan form)

| File | Aksi |
|---|---|
| `features/umkm/umkm.actions.ts` | `deleteUmkmAction` (soft delete), `restoreUmkmAction`, `assignAction` (alihkan petugas), `assistanceAction` (status pendampingan) |
| `features/verifikasi/verifikasi.actions.ts` | `reviewAction` (setuju/revisi/tolak), `publishAction`, `hideAction`, `featureAction` (unggulan) |
| `features/produk/produk.actions.ts` | `saveProductAction`, `approveProductAction`, `deleteProductAction` |
| `features/survei/pertanyaan.actions.ts` | `saveQuestion`, `saveSystemField`, `setQuestionActive` (sembunyikan/pulihkan), `resetFormulir`, `deleteQuestion` (hapus, atau ke tempat sampah bila sudah dijawab), `restoreQuestion`, `purgeQuestion` (hapus permanen, khusus super admin), `moveQuestion`, `saveFormStep`, `deleteFormStep`, `moveFormStep` |
| `features/master/master.actions.ts` | `saveCategory`, `deleteCategory`, `saveScale`, `deleteScale` |
| `features/pengguna/pengguna.actions.ts` | `saveUser`, `saveRole`, `deleteRole` |
| `features/pengaturan/pengaturan.actions.ts` | `saveSettings` |
| `features/auth/auth.actions.ts` | `login`, `logout`, `changePassword` |

---

## 4. Fitur lengkap

### 4.1 Pendataan (formulir survei)

- **Dua cara input, data sama:**
  - **HP:** wizard per langkah di `/survei`, bisa dipasang sebagai aplikasi (PWA), jalan tanpa sinyal.
  - **Komputer:** satu halaman dengan daftar isi di samping yang menandai isian wajib yang belum diisi.
- **Langkah bawaan:** Identitas, Lokasi, Legalitas, Produk, Pemesanan, Media sosial, Foto, Survei. Lalu Persetujuan dan Tinjau, yang selalu di akhir.
- **Isian per langkah:**
  - **Identitas:** nama usaha, merek, nama pemilik, kontak pemilik, kategori, skala, siap online, tahun mulai, status usaha, deskripsi, foto utama.
  - **Lokasi:**
    - Titik peta: tombol GPS "Ambil lokasi saya", ketuk peta, geser pin.
    - Alamat, RT/RW, patokan, dan centang usaha rumahan.
  - **Legalitas:** status dan nomor NIB, sertifikat halal, PIRT/izin, sertifikasi lain.
  - **Produk:** banyak produk/jasa per UMKM. Tiap produk punya nama, jenis, kategori, deskripsi, harga dan satuan, izin tampil harga, varian, ketersediaan, terima pesanan khusus/pre-order, unggulan, dan foto.
  - **Pemesanan:** WhatsApp bisnis, telepon alternatif, cara pesan (online, langsung, antar, ambil), area pengiriman, jam buka/tutup, hari operasional, metode pembayaran.
  - **Media sosial:** Instagram, Facebook, TikTok, website, Shopee, Tokopedia, TikTok Shop, dan lainnya.
  - **Foto:** tempat usaha, produk, kemasan, proses produksi, lainnya.
  - **Survei:** kendala utama, kebutuhan pendampingan (NIB, legalitas, promosi digital, kemasan, pelatihan, pemasaran online), harapan, catatan petugas.
  - **Pertanyaan tambahan buatan admin:** ditaruh di langkah mana saja, bisa dibatasi per kategori usaha.
- **Persetujuan pemilik (8 jenis):**
  - Profil tampil.
  - Foto usaha.
  - Foto produk.
  - Nomor WhatsApp.
  - Media sosial.
  - Lokasi.
  - Nama pemilik.
  - Data dipakai untuk administrasi kelurahan (wajib).
- **Tinjau:** ringkasan isian dan daftar yang belum lengkap, dengan tombol menuju langkahnya.
- **Autosave:**
  - Tersimpan ke perangkat setiap ketik, lalu ke server sekitar 1,5 detik kemudian.
  - Dikirim juga saat halaman ditinggal.
  - Browser memperingatkan hanya bila isian bisa hilang.
- **Peringatan:**
  - Titik di luar batas kelurahan.
  - Kemungkinan data ganda: nama usaha sama atau nomor telepon sama.
- **Persentase kelengkapan** dihitung otomatis (bagian 5.6).

### 4.2 Offline (PWA)

- Service worker hanya mencakup `/survei`. Yang disimpan: kerangka halaman, berkas statis, ubin peta yang pernah dilihat.
- Isian di localStorage, foto di IndexedDB, sampai diterima server.
- Antrean kirim: data yang sudah ditekan "Kirim verifikasi" saat offline dikirim otomatis saat aplikasi dibuka dan ada internet.
- Status jelas: "Tersimpan di server", atau "Offline, BELUM terkirim".

### 4.3 Verifikasi dan kurasi

- Antrean verifikasi, yang paling lama menunggu di atas.
- Keputusan: **Setujui**, **Minta revisi** (wajib alasan), atau **Tolak** (wajib alasan).
- **Kurasi sebelum publikasi:** semua kriteria di Pengaturan harus dicentang. Kriteria awal:
  - Usaha berada di wilayah pendataan.
  - Usaha masih aktif.
  - Informasi usaha dapat dikonfirmasi.
  - Informasi produk atau jasa cukup jelas.
  - Foto dan informasi publik memadai.
  - Lokasi dan kontak yang ditampilkan sudah disetujui.
- Lainnya: publikasikan, sembunyikan dari publik, tandai unggulan, buka kembali untuk revisi.
- Produk baru di UMKM yang sudah tayang masuk antrean persetujuan produk.
- Riwayat keputusan per UMKM: siapa, kapan, dari status apa ke status apa, dan catatannya.

### 4.4 Website publik

- Katalog UMKM, katalog produk, peta, profil usaha, halaman tentang.
- **Peta hanya wilayah Medokan Semampir:**
  - Batas dari OpenStreetMap.
  - Wilayah luar ditutup.
  - Peta tidak bisa digeser keluar.
  - Gaya peta diatur di `GAYA_PETA` (`src/features/peta/wilayah.ts`).
- **Pin peta:** dikelompokkan bila berdekatan (cluster), warna per kategori.
- **Detail produk:** klik foto produk (beranda, katalog produk, profil UMKM) membuka jendela berisi semua foto, deskripsi lengkap, pilihan/varian, ketersediaan, pre-order, pesanan khusus, dan tombol WhatsApp. Datanya sama dengan kartu (sudah disaring persetujuan pemilik).
- **Kartu kategori di beranda:** tiga kategori yang punya UMKM tayang; yang bersampul didahulukan, lalu yang usahanya terbanyak. Sampul diunggah di Data master, kategori tanpa sampul memakai gambar bawaan di `public/beranda/` atau warna kategori.
- **QR Code:** dibuat saat halaman dibuka dari `APP_URL` + slug, jadi selalu mengikuti domain yang sedang dipakai. Slug dikunci setelah pernah terbit. QR yang sudah tercetak berisi domain lama: bila pindah domain, isi `DOMAIN_LAMA` dan arahkan DNS domain lama ke server yang sama, maka `src/proxy.ts` mengalihkan (308) ke alamat yang sama di domain baru.
- **Di profil UMKM:**
  - QR Code untuk ditempel di lapak.
  - Tombol bagikan.
  - Tombol WhatsApp dengan pesan pembuka.
- Menu Peta otomatis hilang bila fitur peta tidak dipakai. Filter wilayah hanya tampil bila ada data.

### 4.5 Pengelolaan

- **Data master:** kategori (dengan warna pin dan foto sampul beranda) dan skala usaha. Kriteria skala awal mengikuti PP 7/2021; perlu dikonfirmasi ke kelurahan.
- **Pertanyaan survei:**
  - Langkah: tambah, ganti nama, geser, hapus (khusus buatan admin).
  - Isian bawaan: ubah label/petunjuk/wajib/langkah/urutan, sembunyikan atau pulihkan. Nama usaha dan kategori terkunci.
  - Pertanyaan tambahan: 7 jenis jawaban (teks singkat, teks panjang, angka, pilih satu, pilih beberapa, ya/tidak, foto). Yang belum dijawab langsung terhapus. Yang sudah dijawab masuk **tempat sampah**: tidak tampil di formulir, jawabannya tetap tersimpan dan ikut di detail UMKM. Dari tempat sampah bisa dipulihkan (kembali dalam keadaan tersembunyi) atau dihapus permanen beserta jawabannya oleh super admin.
  - Kembalikan ke bawaan.
- **Pengguna dan role:** akun per orang (email, NIM/NIP opsional), aktif/nonaktif, role dengan centang izin per halaman. Sandi yang dibuat atau di-reset admin selalu sementara dan wajib diganti pemiliknya. Status "Belum ganti sandi" tampil di daftar.
- **Impor akun tim:** `npm run akun:impor -- data-akun/tim.csv` (kolom `nomor_induk,nama,program_studi,peran[,email]`, peran `mahasiswa` atau `dpl`). Semua baris diperiksa dulu; satu salah, tidak ada yang dibuat. Sandi sementara acak ditulis ke `data-akun/sandi-awal-*.csv`. Folder `data-akun/` tidak ikut git karena berisi data pribadi. Akun yang sudah ada dilewati; `--reset-sandi` memberi sandi sementara baru.
- **Pengaturan:** judul dan teks beranda, profil kelurahan, tentang, pengelola, kontak, kriteria kurasi.
- **Laporan:**
  - Grafik per kategori, per RT/RW, status verifikasi, status publikasi, status NIB, per bulan, dan progres per petugas.
  - Ekspor Excel/CSV/PDF sesuai filter.
- **Audit log:** semua aksi penting dicatat (nama kolom yang berubah, bukan isinya).
- **Data terhapus:** soft delete, bisa dipulihkan.
- **Notifikasi di dashboard:** ikon lonceng berisi UMKM menunggu verifikasi, produk menunggu persetujuan, dan data milik petugas yang diminta revisi. Menu Data UMKM memberi angka penanda bila ada data Anda yang perlu direvisi.
- **Menu samping:** dikelompokkan Pendataan, Pengelolaan, Sistem; bisa diringkas jadi ikon (diingat di browser); bagian bawah berisi tombol Mode Survei dan akun (nama, role, keluar).
- **Backup:** `npm run backup`, yaitu pg_dump plus foto lokal. Berkas lebih dari 30 hari dihapus.

---

## 5. Alur bisnis (algoritma)

### 5.1 Status data UMKM

Ada dua status terpisah.

**Status verifikasi:**

```
DRAFT ──kirim──▶ PENDING ──setuju──▶ VERIFIED
REVISION ──kirim ulang──▶ PENDING
PENDING ──minta revisi (wajib alasan)──▶ REVISION
PENDING ──tolak (wajib alasan)──▶ REJECTED
VERIFIED / REJECTED ──buka kembali──▶ REVISION
```

**Status publikasi:** `UNPUBLISHED`, `PUBLISHED`, atau `HIDDEN`.

**Aturan:**

1. Petugas hanya bisa mengubah datanya sendiri selama **DRAFT** atau **REVISION**. Setelah dikirim, data terkunci untuknya.
2. Data hanya bisa **PUBLISHED** bila ketiganya terpenuhi:
   - status **VERIFIED**,
   - persetujuan **PROFILE** diberikan,
   - **semua kriteria kurasi** dicentang.
3. Data yang sedang tayang lalu dibuka untuk revisi otomatis menjadi **HIDDEN**. Data yang kehilangan status terverifikasi tidak boleh tetap tayang.
4. Setiap perpindahan status:
   - dilakukan **atomik**: hanya berhasil bila status asal masih sama, sehingga dua admin tidak bisa memutus data yang sama bersamaan;
   - dicatat di **VerificationLog** dan **AuditLog**.

### 5.2 Algoritma menyimpan formulir (autosave dan sinkronisasi)

1. Saat petugas menekan "Data UMKM baru", **ID (UUID) dibuat di perangkat**. Karena ID sudah ada sebelum menyentuh server, kiriman ulang tidak membuat data ganda.
2. Setiap perubahan:
   - langsung disimpan ke localStorage;
   - setelah jeda sekitar 1,5 detik dikirim ke `PUT /api/admin/umkm/[id]` bersama nomor **revision** terakhir yang diketahui.
3. Di server:
   - Bila `revision` di server lebih baru dari yang dikirim (orang lain sudah mengubah), simpan ditolak sebagai **konflik**, supaya tidak saling menimpa tanpa sadar.
   - Bila diterima, `revision + 1` dan `lastClientKey` dicatat.
4. **Slug** (alamat publik) dibuat dari nama usaha ditambah 6 karakter ID. Slug **dibekukan** setelah pernah terbit supaya QR Code yang sudah dicetak tetap berlaku.
5. Bila offline:
   - data tetap di perangkat;
   - foto disimpan di IndexedDB;
   - saat internet kembali dan aplikasi dibuka, antrean dikirim berurutan: foto, lalu data, lalu "kirim" bila sudah ditekan.

### 5.3 Algoritma kirim untuk verifikasi

1. Periksa hak: petugas pemilik data, status DRAFT atau REVISION.
2. Hitung **daftar kekurangan** (`submitIssues`) dari pertanyaan aktif:
   - setiap isian bawaan yang aktif dan wajib dicek dengan `cekSistem`;
   - setiap pertanyaan tambahan wajib yang berlaku untuk kategori usaha itu harus terjawab;
   - persetujuan **ADMIN_DATA** selalu wajib.
3. Bila ada kekurangan, tolak dengan pesan "Belum lengkap: …".
4. Bila lengkap, status berpindah ke PENDING dan `submittedAt` dicatat.

### 5.4 Algoritma penyaringan data publik

Satu-satunya pintu data publik adalah `src/features/publik/publik.service.ts`.

1. **UMKM tampil** bila `publicationStatus = PUBLISHED`, `verificationStatus = VERIFIED`, tidak dihapus, dan ada persetujuan `PROFILE`.
2. **Produk tampil** bila `isPublished`, tidak menunggu persetujuan (`needsReview = false`), dan tidak dihapus.
3. **Per bagian**, sesuai persetujuan:

| Data | Tampil bila |
|---|---|
| Nama pemilik | Persetujuan `OWNER_NAME` |
| WhatsApp | Persetujuan `WHATSAPP` |
| Media sosial | Persetujuan `SOCIAL_LINKS` |
| Foto usaha | Persetujuan `BUSINESS_PHOTO` |
| Foto produk | Persetujuan `PRODUCT_PHOTO` |
| Titik peta, alamat, patokan | Persetujuan `LOCATION`. Tanpa itu, publik hanya melihat nomor RW |
| Harga produk | `showPrice` per produk |

4. **Tidak pernah tampil ke publik:** kontak pribadi, nomor NIB, sertifikasi lain, telepon alternatif, skala usaha, catatan survei, kendala, harapan, kebutuhan pendampingan, jawaban pertanyaan tambahan.
5. Halaman selalu membaca database (cache dimatikan), jadi pencabutan persetujuan langsung berlaku.

### 5.5 Algoritma produk susulan

1. Petugas boleh menambah produk ke UMKM miliknya walau data sudah dikirim atau diverifikasi, kecuali yang ditolak.
2. Bila UMKM itu sedang **PUBLISHED** dan penambahnya tidak punya izin publikasi, produk ditandai `needsReview` dan tidak tampil sampai admin menekan **Setujui**.
3. Produk yang ditambahkan pemegang izin publikasi langsung tampil.

### 5.6 Algoritma persentase kelengkapan

Ada 21 butir yang dicek. Persentase = butir terisi ÷ 21 × 100, dibulatkan. Butirnya:

- Nama usaha, nama pemilik, kontak pemilik, kategori, deskripsi, tahun mulai.
- Alamat, RT, RW, titik peta.
- Status NIB, halal, dan PIRT diketahui.
- Minimal satu produk.
- WhatsApp, hari buka, jam buka, metode pembayaran.
- Foto utama.
- Kendala, harapan, atau kebutuhan pendampingan terisi.
- Persetujuan ADMIN_DATA.

Hasilnya dipakai di progres petugas dan statistik dashboard.

### 5.7 Algoritma deteksi data ganda

Sebuah data dianggap kemungkinan ganda bila ada data lain (tidak terhapus) dengan:
- **nama usaha sama** (tanpa membedakan huruf besar/kecil), **atau**
- **nomor telepon sama**: kontak pemilik atau WhatsApp, dicocokkan silang.

Paling banyak 5 kandidat ditampilkan sebagai peringatan di detail. Data tidak digabung otomatis; admin yang memutuskan.

### 5.8 Algoritma titik di dalam wilayah

- Batas kelurahan disimpan sebagai poligon 105 titik dari OpenStreetMap (relation 8225263, lisensi ODbL).
- `dalamBatas(lat, lng)` memakai **ray casting**: tarik garis dari titik ke satu arah, hitung berapa kali memotong sisi poligon. Ganjil berarti di dalam.
- Dipakai untuk:
  - menolak ketukan peta di luar batas;
  - memberi peringatan bila GPS di luar batas.

### 5.9 Algoritma formulir dinamis (seeder isian)

1. Semua isian formulir adalah baris di tabel `SurveyQuestion`:
   - **Isian bawaan** punya `systemKey`. Datanya disimpan di kolom tabel `Umkm`.
   - **Pertanyaan tambahan** tidak punya `systemKey`. Jawabannya disimpan di `SurveyAnswer`.
2. Katalog isian bawaan ada di `src/features/survei/form-fields.ts` (`ISIAN_SISTEM`).
3. `seedFormulir()` aman diulang (idempoten). Ia memakai advisory lock PostgreSQL supaya tidak dobel saat dua permintaan datang bersamaan. Ia dipanggil `npm run db:seed` dan juga saat aplikasi berjalan, dan menambahkan isian bawaan yang belum ada tanpa menimpa ubahan admin.
4. `susunLangkah()` menyusun formulir:
   - urutkan langkah;
   - masukkan isian aktif ke langkahnya;
   - lewati langkah kosong;
   - tambahkan Persetujuan dan Tinjau di akhir.
5. Isian bawaan **tidak bisa dihapus**, hanya disembunyikan (`isActive = false`), karena dipakai katalog, peta, filter, laporan, dan ekspor. Data lama tetap tersimpan.
6. Pertanyaan tambahan yang **sudah punya jawaban** tidak bisa dihapus, hanya dinonaktifkan, supaya jawaban tidak hilang.

### 5.10 Algoritma hak akses

Detail di bagian 7.

1. Setiap halaman dan aksi memanggil `requireUser()` atau `authorize(izin)`. Role, izin, dan status akun **dibaca ulang dari database di setiap permintaan**, jadi akun yang dinonaktifkan langsung keluar.
2. `SUPER_ADMIN` selalu punya semua izin.
3. Izin `user.manage` dan `settings.manage` **tidak bisa dilimpahkan** ke role lain, untuk mencegah eskalasi hak akses.
4. **Cakupan data:**
   - Tanpa `umkm.viewAll`, pengguna hanya melihat data yang ia data sendiri.
   - Laporan juga mengikuti cakupan ini.

### 5.11 Login dan sesi

1. Kata sandi disimpan sebagai hash bcrypt. Masuk dengan email atau NIM/NIP (`User.username`).
2. Setelah 5 kali gagal untuk satu akun, login dikunci 15 menit. Percobaan gagal dihitung dari audit log, selalu atas email akunnya walau yang diketik NIM, jadi berganti email/NIM tidak menambah jatah tebakan.
3. Per alamat IP: 30 kali gagal dalam 15 menit membuat IP itu ditolak sementara (mencegah menebak banyak email). Login yang berhasil tidak dihitung. IP diambil dari `x-real-ip` atau entri terakhir `x-forwarded-for` yang dipasang proxy.
4. Sesi JWT berlaku 12 jam.
5. Akun dengan `mustChangePassword` dianggap belum masuk oleh `getCurrentUser()`; hanya `/ganti-sandi`, `changePassword`, dan `logout` yang terbuka.
6. `sessionVersion` naik saat kata sandi berubah atau akun dinonaktifkan, sehingga semua sesi lama tidak berlaku.

---

## 6. Data (tabel utama)

| Tabel | Isi |
|---|---|
| `Umkm` | Data usaha: identitas, lokasi, legalitas, pemesanan, status verifikasi/publikasi, unggulan, petugas, penanda waktu, soft delete (`deletedAt`), `revision` untuk penguncian optimistik |
| `Product`, `ProductImage` | Produk/jasa dan fotonya |
| `BusinessImage` | Foto usaha per jenis (utama, tempat, produk, kemasan, produksi, lainnya) |
| `BusinessSocialLink` | Tautan media sosial |
| `BusinessConsent` | Persetujuan per jenis, beserta versi teks persetujuan dan siapa yang mencatat |
| `BusinessSurvey` | Kendala, harapan, catatan, persentase kelengkapan (internal) |
| `AssistanceRequest` | Kebutuhan pendampingan per jenis dengan status Terbuka, Proses, atau Selesai |
| `SurveyQuestion` | Semua isian formulir (bawaan dengan `systemKey`, tambahan tanpa) |
| `FormStep` | Langkah formulir (bawaan dengan `key`, buatan admin tanpa) |
| `SurveyAnswer` | Jawaban pertanyaan tambahan (JSON) |
| `Category`, `BusinessScale` | Data master |
| `User`, `Role` | Akun dan role dengan daftar izin |
| `VerificationLog` | Riwayat keputusan verifikasi/publikasi |
| `AuditLog` | Riwayat semua aktivitas penting |
| `SiteSetting` | Pengaturan website (JSON) |

**Relasi pokok:**
- Satu UMKM punya banyak produk, foto, tautan, persetujuan, kebutuhan pendampingan, dan jawaban, serta satu catatan survei.
- Satu UMKM dimiliki satu petugas (`enumerator`).
- Satu pertanyaan berada di satu langkah.

---

## 7. Hak akses (izin)

| Izin | Arti |
|---|---|
| `umkm.create` | Mendata UMKM baru dan mengubah data sendiri (selama Draft/Revisi) |
| `umkm.viewAll` | Melihat data UMKM semua petugas |
| `umkm.editAll` | Mengubah data UMKM semua petugas |
| `umkm.delete` | Menghapus (soft delete) dan memulihkan |
| `umkm.verify` | Menyetujui, meminta revisi, menolak |
| `umkm.publish` | Menampilkan/menyembunyikan di website, menyetujui produk baru |
| `category.manage` | Kategori dan skala usaha |
| `survey.manage` | Pertanyaan survei |
| `report.view` | Laporan dan ekspor data umum |
| `report.sensitive` | Ekspor data pribadi (kontak, NIB, alamat) |
| `audit.view` | Riwayat aktivitas |
| `user.manage` | Akun dan role (khusus super admin) |
| `settings.manage` | Pengaturan website (khusus super admin) |

Role awal ADMIN_KKN hanya punya `umkm.create`.

---

## 8. Keamanan dan privasi

- Data privat tidak pernah tampil ke publik (bagian 5.4).
- Ekspor kolom privat hanya untuk izin `report.sensitive`.
- **Foto:**
  - dikodekan ulang di server, sehingga metadata EXIF dan lokasi GPS di foto terbuang;
  - nama file acak 128 bit;
  - maksimal 8 MB.
- **Penghapusan:** soft delete untuk UMKM dan produk; data penting tidak dihapus permanen.
- **Audit log:** mencatat nama kolom yang berubah, bukan isinya.
- **Secret:** semua kunci di environment variable, tidak ada kunci di frontend.
- **Content-Security-Policy:** browser hanya memuat skrip, gaya, dan koneksi dari situs sendiri; gambar juga dari ubin OpenStreetMap dan Cloudinary; situs tidak bisa dibingkai situs lain. Diatur di `next.config.ts`. Bila menambah layanan luar (misalnya font atau analitik), tambahkan domainnya di sana.
- **HTTPS wajib saat produksi.** GPS dan PWA tidak jalan tanpa HTTPS.
- **Draft di perangkat:** draft yang belum terkirim ada di browser petugas. Jangan mendata dari perangkat umum.
- **Pembatas laju:** kunci login dihitung dari audit log (database). Pembatas unggah dan ekspor disimpan di memori proses, jadi longgar bila aplikasi berjalan di banyak server.

---

## 9. Teknologi

| Bagian | Teknologi |
|---|---|
| Framework | Next.js 16.5 (App Router, Server Component, Server Action), React 19, TypeScript |
| Tampilan | Tailwind CSS 4, komponen Radix UI (gaya shadcn), ikon Lucide, palet biru dari logo |
| Database | PostgreSQL 17 + Prisma 6 (ORM dan migrasi) |
| Login | Auth.js (next-auth 5), bcrypt |
| Formulir | React Hook Form + Zod 4 |
| Peta | Leaflet + leaflet.markercluster, ubin OpenStreetMap |
| Grafik | Recharts |
| Ekspor | write-excel-file (Excel), CSV, jsPDF + autotable (PDF) |
| Foto | sharp (kodekan ulang), Cloudinary atau folder `uploads/` |
| QR Code | qrcode |
| Offline | Service worker sendiri (`public/sw.js`), localStorage, IndexedDB |
| Uji | Node test runner + database `_test`; uji browser Playwright di `tests/e2e` (`npm run test:e2e`) |
| CI | GitHub Actions (`.github/workflows/check.yml`): setiap push ke `main` dan pull request menjalankan migrasi, `npm run check`, dan build pada Postgres sementara |

Struktur folder dijelaskan lengkap di bagian 11.

---

## 10. Batasan saat ini dan ide pengembangan

**Belum ada:**
- Lupa kata sandi lewat email.
- Batas RW di peta (menunggu data resmi kelurahan).
- Versi formulir: jawaban tidak mencatat versi pertanyaan saat diisi.
- Kategori produk masih teks bebas, belum daftar pilihan.
- Pemilik UMKM tidak bisa memperbarui datanya sendiri.
- Notifikasi lewat WhatsApp atau email. Sekarang notifikasi revisi hanya tampil di dashboard.

**Perlu disiapkan sebelum dipakai resmi:**
- Hosting dengan HTTPS.
- Cloudinary untuk foto bila memakai hosting serverless.
- Hapus data demo (`npm run db:demo:hapus`).
- Konfirmasi kriteria skala usaha dan isi kontak resmi ke kelurahan.
- Ganti kata sandi super admin awal.

**Ide yang bisa dibahas:**
- Akun pemilik UMKM untuk memperbarui produk dan jam buka sendiri, dengan persetujuan admin.
- Halaman per produk.
- Statistik kunjungan profil dan klik WhatsApp.
- Program pendampingan: jadwal pelatihan, peserta, tindak lanjut kebutuhan per UMKM.
- Impor data dari Excel lama.
- Peta batas RT/RW dan peta sebaran per kategori.
- Pencarian dengan toleransi salah ketik.
- Bahasa Inggris untuk wisatawan.
- Sertifikat/lencana UMKM terverifikasi yang bisa dicetak.

---

## 11. Arsitektur folder dan panduan developer baru

### 11.1 Prinsip

Kode disusun **per fitur** (*feature-based* / *vertical slice*), bukan per jenis file. Semua kode untuk satu fitur bisnis ada dalam satu folder di `src/features/`. Contohnya verifikasi: logika status, aksi tombol, dan panel keputusan semuanya ada di `src/features/verifikasi/`.

Tiga aturan pokok:

1. **`src/app/` hanya untuk routing.** Setiap `page.tsx` tipis: periksa login, ambil data dari service fitur, lalu tampilkan komponen. Logika bisnis tidak ditulis di sini.
2. **Arah ketergantungan satu arah:**

   ```
   app/  →  features/  →  components/  →  lib/
                      ↘________________↗
   ```

   `lib/` dan `components/ui/` adalah lapisan dasar. Keduanya tidak boleh mengimpor dari `features/` atau `app/`.
3. **Impor selalu memakai alias `@/`**, bukan `../`.

Aturan 1 sampai 3 **dijaga otomatis oleh ESLint** (`eslint.config.mjs`). Melanggar berarti `npm run lint` gagal.

### 11.2 Struktur

```
.
├── prisma/
│   ├── schema.prisma          model database (sumber kebenaran struktur data)
│   ├── migrations/            riwayat perubahan database, jangan diedit setelah diterapkan
│   ├── seed.ts                role, kategori awal, super admin, isian formulir bawaan
│   └── seed-demo.ts           data contoh [DEMO]
├── public/                    berkas statis: logo, ikon PWA, sw.js (service worker), manifest
├── scripts/backup.sh          backup database dan foto
├── tests/                     uji otomatis (Node test runner, database _test)
├── docs/                      dokumentasi
├── design.md                  sistem desain: warna, huruf, aturan tampilan
└── src/
    ├── app/                   ROUTING: folder = URL
    │   ├── (beranda)/          halaman publik: /, /umkm, /produk, /peta, /tentang
    │   ├── admin/             dashboard: /admin/...
    │   ├── survei/            mode survei PWA: /survei
    │   ├── login/
    │   ├── api/               Route Handler (REST): /api/...
    │   ├── layout.tsx         kerangka HTML seluruh situs
    │   └── globals.css        token warna dan ukuran (Tailwind 4)
    │
    ├── features/              LOGIKA BISNIS, satu folder per fitur
    │   ├── umkm/              data inti UMKM: skema formulir, simpan, filter admin, data ganda
    │   ├── survei/            formulir pendataan (HP dan komputer), offline, pengaturan pertanyaan
    │   ├── verifikasi/        alur status: kirim, setujui, revisi, tolak, publikasi
    │   ├── produk/            produk dan jasa, persetujuan produk susulan
    │   ├── publik/            data untuk website publik dan penyaringan persetujuan
    │   ├── peta/              peta Leaflet dan batas wilayah kelurahan
    │   ├── laporan/           statistik dashboard dan laporan
    │   ├── master/            kategori dan skala usaha
    │   ├── pengguna/          akun dan role
    │   ├── pengaturan/        teks website, kontak, kriteria kurasi
    │   └── auth/              login, logout, ganti kata sandi
    │
    ├── components/            KOMPONEN BERSAMA lintas fitur
    │   ├── ui/                komponen dasar shadcn (tombol, dialog, input). Jangan diisi logika
    │   ├── form/fields.tsx    isian formulir generik (teks, pilihan, centang)
    │   ├── admin/             kerangka dashboard: judul halaman, tombol aksi, modal
    │   ├── layout/            navbar publik, sidebar admin, logo, menu
    │   └── list-tools.tsx     filter, paginasi, keadaan kosong
    │
    ├── proxy.ts               pengalihan cepat /admin/* ke /login bila tidak ada cookie sesi (bukan penjaga keamanan)
    └── lib/                   INFRASTRUKTUR, tanpa logika bisnis
        ├── prisma.ts          koneksi database
        ├── auth.ts            login, sesi, requireUser(), authorize()
        ├── permissions.ts     daftar izin dan aturan hak akses (satu-satunya tempat)
        ├── action.ts          pembungkus Server Action → { ok } atau { ok: false, error }
        ├── audit.ts           pencatat audit log
        ├── errors.ts          UserError: kesalahan yang aman ditampilkan ke pengguna
        ├── storage.ts         simpan foto (Cloudinary atau folder uploads/)
        ├── rate-limit.ts      pembatas laju
        ├── search-params.ts   membaca ?q=&page= dari URL
        ├── format.ts          format rupiah, tanggal, nomor telepon, slug, tautan WhatsApp
        └── labels.ts          semua teks label enum (status, jenis, persetujuan)
```

### 11.3 Isi satu folder fitur

Setiap fitur memakai pola nama yang sama. Nama berkas diawali nama fitur, supaya tab editor dan hasil pencarian langsung jelas.

| Berkas | Isi | Jalan di |
|---|---|---|
| `<fitur>.schema.ts` | Skema Zod, tipe data, fungsi murni (tanpa database), misalnya validasi dan hitung kelengkapan | Browser dan server |
| `<fitur>.service.ts` | Query dan logika bisnis yang menyentuh database | Server saja |
| `<fitur>.actions.ts` | Server Action (`"use server"`): pintu masuk dari tombol/form. Urutannya selalu: `authorize` → validasi Zod → panggil service/Prisma → `audit` → `revalidatePath` | Server |
| `components/` | Komponen tampilan khusus fitur ini | Server atau browser |

Fitur boleh memakai fitur lain bila memang terkait. Misalnya `survei` memakai skema `umkm`, karena formulir survei adalah cara mengisi data UMKM.

**Tidak ada berkas `index.ts` (barrel).** Impor langsung ke berkasnya. Barrel di Next.js mudah mencampur kode server ke browser dan memicu impor melingkar.

### 11.4 Peta menu → URL → folder

| Menu | URL | Halaman | Fitur |
|---|---|---|---|
| Ringkasan | `/admin/dashboard` | `app/admin/dashboard/page.tsx` | `laporan`, `umkm` |
| Data UMKM | `/admin/umkm` | `app/admin/umkm/` | `umkm`, `survei` (formulir), `verifikasi` (panel keputusan) |
| Produk | `/admin/produk` | `app/admin/produk/page.tsx` | `produk` |
| Verifikasi | `/admin/verifikasi` | `app/admin/verifikasi/page.tsx` | `verifikasi` |
| Data master | `/admin/kategori` | `app/admin/kategori/page.tsx` | `master` |
| Pertanyaan survei | `/admin/pertanyaan` | `app/admin/pertanyaan/page.tsx` | `survei` (`pertanyaan.actions.ts`) |
| Laporan | `/admin/laporan` + `/api/admin/export` | `app/admin/laporan/`, `app/api/admin/export/route.ts` | `laporan` |
| Pengguna | `/admin/pengguna` | `app/admin/pengguna/page.tsx` | `pengguna` |
| Pengaturan | `/admin/pengaturan` | `app/admin/pengaturan/page.tsx` | `pengaturan` |
| Mode survei | `/survei` | `app/survei/` | `survei` |
| Website publik | `/`, `/umkm`, `/produk`, `/peta` | `app/(beranda)/` | `publik`, `peta` |

### 11.5 Contoh alur satu klik: admin menekan "Setujui verifikasi"

```
app/admin/umkm/[id]/page.tsx                  (Server Component: ambil data, render)
  └─ features/verifikasi/components/review-panel.tsx   ("use client": tombol)
       └─ reviewAction()                       features/verifikasi/verifikasi.actions.ts
            ├─ authorize("umkm.verify")        lib/auth.ts + lib/permissions.ts
            ├─ reviewUmkm()                    features/verifikasi/verifikasi.service.ts
            │    └─ prisma.$transaction: ubah status bila status asal masih sama,
            │       tulis VerificationLog + AuditLog
            └─ revalidatePath()                halaman dirender ulang dengan data baru
```

Hampir semua fitur mengikuti pola ini.

### 11.6 Konsep Next.js yang perlu dipahami (untuk yang baru)

> Proyek ini memakai **Next.js 16**, yang punya beberapa perubahan dari versi lama. Bila ragu, baca dokumentasi yang terpasang di `node_modules/next/dist/docs/` (lihat `AGENTS.md`).

| Konsep | Di proyek ini |
|---|---|
| **Server Component** (bawaan) | Semua `page.tsx` dan `layout.tsx`. Jalan di server, boleh memanggil Prisma langsung, tidak dikirim ke browser |
| **Client Component** (`"use client"` di baris pertama) | Komponen yang butuh klik, state, atau API browser: formulir, dialog, peta, tombol aksi. Tidak boleh mengimpor `*.service.ts` |
| **Server Action** (`"use server"`) | Fungsi server yang dipanggil langsung dari tombol di browser. Pengganti controller POST. Selalu cek izin di dalamnya, karena bisa dipanggil siapa saja |
| **Route Handler** (`route.ts`) | API REST biasa. Dipakai bila perlu dipanggil di luar React: autosave dan antrean offline, unggah foto, ekspor berkas |
| **`searchParams` dan `params`** | Berupa **Promise** di Next 16. Ditunggu dengan `await`, lalu dibaca dengan `flat()` dari `lib/search-params.ts` |
| **`layout.tsx` / `loading.tsx` / `error.tsx`** | Kerangka bersama / tampilan saat memuat / tampilan saat galat untuk satu folder route |
| **Route group `(beranda)`** | Folder dalam kurung tidak menjadi bagian URL. Dipakai untuk memberi layout publik |
| **Proxy** (dulu Middleware) | `src/proxy.ts` berjalan sebelum halaman `/admin/*` dirender. Tanpa cookie sesi, pengguna langsung diarahkan ke `/login?ke=<halaman>` dan kembali ke halaman itu setelah masuk. Proxy hanya melihat cookie, tidak membaca database, jadi **bukan** penjaga keamanan: penjagaan sebenarnya tetap `requireUser()` di halaman dan `authorize()` di setiap aksi. `/survei` sengaja tidak disaring agar isian offline tetap aman saat sesi habis |
| **Peta Leaflet** | Hanya jalan di browser, jadi dimuat dengan `dynamic(..., { ssr: false })` di `features/peta/components/map.tsx` |
| **Cache** | Dimatikan. Halaman selalu membaca database, supaya pencabutan persetujuan langsung berlaku |

### 11.7 Menjalankan di komputer

Perlu Node.js 20.9 ke atas dan PostgreSQL yang menyala.

```bash
cp .env.example .env    # isi DATABASE_URL, AUTH_SECRET, SUPER_ADMIN_*
npm install
npm run db:deploy       # buat tabel dari prisma/migrations
npm run db:seed         # role, kategori, super admin, isian formulir bawaan
npm run db:demo         # (opsional) data contoh
npm run dev             # http://localhost:3000
```

Setelah mengubah `prisma/schema.prisma` atau menarik perubahan database dari git, **hentikan lalu jalankan ulang `npm run dev`**. Kalau tidak, server masih memakai Prisma Client lama dan halaman bisa galat.

| Perintah | Kapan |
|---|---|
| `npm run check` | **Wajib sebelum commit**: cek tipe, lint (termasuk aturan arsitektur), dan semua tes |
| `npm run db:migrate -- --name <nama>` | Setelah mengubah `schema.prisma`, untuk membuat migrasi baru |
| `npm test` | Tes saja. Memakai database terpisah berakhiran `_test` |
| `npm run build && npm start` | Mencoba versi produksi. Mode offline PWA hanya aktif di sini |

### 11.8 Resep pengembangan

**Menambah fitur baru** (contoh: program pelatihan UMKM):

1. Tambah model di `prisma/schema.prisma`, lalu `npm run db:migrate -- --name pelatihan`.
2. Buat folder `src/features/pelatihan/`:
   - `pelatihan.schema.ts`: skema Zod input.
   - `pelatihan.service.ts`: query.
   - `pelatihan.actions.ts`: `authorize` → validasi → simpan → `audit` → `revalidatePath`.
   - `components/`: tampilan.
3. Bila perlu izin baru, tambahkan di `PERMISSIONS` dan `PERMISSION_GROUPS` (`src/lib/permissions.ts`). Izin otomatis muncul di halaman Pengguna.
4. Buat halaman `src/app/admin/pelatihan/page.tsx` yang memanggil `requireUser("izin")`, lalu tambahkan menunya di daftar menu `src/app/admin/layout.tsx` (beserta syarat izinnya) dan ikonnya di `src/components/layout/admin-nav.tsx`.
5. Teks label enum taruh di `src/lib/labels.ts`. Nama aksi audit taruh di sana juga.
6. Tulis tes di `tests/`, jalankan `npm run check`, lalu perbarui dokumen ini.

**Menambah isian bawaan formulir** (yang datanya masuk kolom UMKM):

1. Tambah kolom di model `Umkm`, lalu buat migrasi.
2. Tambah field di `umkmSchema` dan `EMPTY_UMKM` (`features/umkm/umkm.schema.ts`).
3. Petakan ke database di `toForm` dan `saveUmkm` (`features/umkm/umkm.service.ts`).
4. Daftarkan di katalog `ISIAN_SISTEM` (`features/survei/form-fields.ts`), termasuk aturan wajibnya di `cekSistem`.
5. Gambar isiannya di `features/survei/components/system-field.tsx`.
6. Bila tampil ke publik, tambahkan di `features/publik/publik.service.ts`, dengan syarat persetujuan bila datanya pribadi.

Seeder menambahkan isian baru ke database secara otomatis, tanpa menimpa ubahan admin.

**Menambah pertanyaan biasa** tidak perlu kode: cukup lewat halaman Pertanyaan survei.

### 11.9 Aturan yang tidak boleh dilanggar

- **Data publik hanya lewat `features/publik/publik.service.ts`.** Di sanalah penyaringan persetujuan dilakukan.
- **Setiap Server Action dan Route Handler memeriksa izin di awal** (`authorize` / `requireUser`), karena bisa dipanggil langsung tanpa lewat tombol.
- **Validasi input dengan Zod di server**, walaupun browser sudah memvalidasi.
- **Tidak menghapus permanen** data UMKM dan produk. Pakai `deletedAt` (soft delete).
- **Rahasia hanya di `.env`.** Jangan commit `.env`. Variabel tanpa awalan `NEXT_PUBLIC_` tidak pernah sampai ke browser.
- **Warna dan ukuran memakai token** di `globals.css` (lihat `design.md`), bukan kode warna langsung.
- **Mengubah kalimat persetujuan** (`CONSENT_TEXT`) wajib menaikkan `CONSENT_VERSION`.
- **Migrasi yang sudah diterapkan jangan diedit.** Buat migrasi baru.

### 11.10 Di mana mengubah …?

| Ingin mengubah | Berkas |
|---|---|
| Warna, huruf, ukuran | `src/app/globals.css`, panduannya di `design.md` |
| Gaya peta dan batas wilayah | `src/features/peta/wilayah.ts` (`GAYA_PETA`, `BATAS_WILAYAH`) |
| Data apa yang tampil ke publik | `src/features/publik/publik.service.ts` |
| Hak akses | `src/lib/permissions.ts` |
| Alur status verifikasi/publikasi | `src/features/verifikasi/verifikasi.service.ts` |
| Isian formulir bawaan dan aturan wajibnya | `src/features/survei/form-fields.ts` |
| Tampilan formulir | `src/features/survei/components/umkm-form.tsx` |
| Autosave dan konflik | `src/features/survei/use-draft-sync.ts`, `src/app/api/admin/umkm/[id]/route.ts` |
| Offline | `src/features/survei/offline/`, `public/sw.js` |
| Kolom ekspor | `src/app/api/admin/export/route.ts` |
| Grafik dashboard dan laporan | `src/features/laporan/laporan.service.ts` |
| Teks label dan kalimat persetujuan | `src/lib/labels.ts` |
| Menu dashboard / menu publik | `src/app/admin/layout.tsx` (daftar dan izin) + `src/components/layout/admin-nav.tsx` (ikon) / `src/components/layout/menu.ts` |
| Teks beranda, kontak, kriteria kurasi | Tanpa kode, lewat halaman Pengaturan |

### 11.11 Berkas di root proyek

| Berkas | Fungsi |
|---|---|
| `AGENTS.md` | Catatan otomatis dari `next dev` untuk asisten AI. Jangan dihapus |
| `design.md` | Sistem desain (warna dari logo, huruf, aturan komponen) |
| `components.json` | Konfigurasi shadcn untuk menambah komponen `ui/` |
| `eslint.config.mjs` | Aturan lint, termasuk aturan arsitektur |
| `.env.example` | Daftar variabel lingkungan yang harus diisi |
| `download/` | Sisa paket awal dari z.ai (berkas zip dan skrip uji lama). Tidak dipakai aplikasi |
