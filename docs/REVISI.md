# Daftar Revisi

Dicatat 22 Desember 2026. **Status: selesai dikerjakan 22 Desember 2026** (lihat "Hasil" di akhir).

## 1. Satu pintu untuk input data UMKM

**Diminta:** menu "Mode survei" di sidebar dihapus. Input cukup dari halaman Data UMKM, ditambah tombol khusus mobile. Data dari HP dan komputer harus sama.

**Kondisi sekarang:** tombol "Data UMKM baru" dan menu "Mode survei" sama-sama membuka formulir `/survei/isi` dan menyimpan ke tabel yang sama. Datanya sudah satu, hanya pintunya ada dua.

**Rencana:**
- Hapus "Mode survei" dari sidebar.
- Di halaman Data UMKM, tombol "Data UMKM baru" tetap ada. Di HP muncul tombol mengambang "Survei" yang membuka daftar tugas offline.
- Pastikan data yang disimpan dari HP langsung terlihat di komputer dan sebaliknya. Satu-satunya pengecualian adalah data yang belum terkirim karena HP sedang offline.

## 2. Alur UMKM dan produk diperbaiki

**Diminta:** setiap UMKM punya produknya sendiri. Halaman publik harus menampilkan nama UMKM, kategorinya, dan daftar produknya.

**Rencana:**
- Di admin: produk dikelola dari dalam halaman detail UMKM, bukan dari daftar produk terpisah. Halaman Produk tetap ada sebagai daftar gabungan dengan nama UMKM pemiliknya.
- Tambah produk yang terlupa tanpa membuka formulir edit UMKM:
  - tombol "Tambah produk" di tiap baris Data UMKM;
  - tombol "Tambah produk" di halaman Produk, lalu pilih UMKM-nya dengan pencarian nama;
  - di HP, tombol yang sama ada di halaman survei.
  Produk baru langsung tersimpan di UMKM itu. Jika UMKM sudah tampil di web, produk baru menunggu persetujuan admin dulu, supaya tidak ada yang tayang tanpa diperiksa.
- Di publik: kartu UMKM menampilkan kategori dan beberapa produknya. Halaman detail menampilkan semua produk. Setiap kartu produk menampilkan nama UMKM dan tautan ke UMKM-nya.

## 3. Pertanyaan survei bisa diatur (CRUD)

**Diminta:** admin bisa menambah, mengubah, dan menghapus pertanyaan survei, termasuk pertanyaan berupa foto.

**Rencana:**
- Halaman baru "Pertanyaan survei" untuk menambah, mengubah, mengurutkan, menonaktifkan, dan menghapus pertanyaan.
- Jenis jawaban: teks singkat, teks panjang, angka, pilihan satu, pilihan banyak, ya/tidak, foto.
- Pertanyaan inti (nama usaha, kategori, kontak, lokasi, persetujuan) tetap tetap, karena dipakai katalog, peta, dan laporan.
- Setiap pertanyaan bisa diatur berlaku untuk semua UMKM atau hanya kategori tertentu, langsung dari tampilan admin.
- Pertanyaan yang sudah punya jawaban hanya bisa dinonaktifkan, supaya jawaban lama tidak hilang.
- Jawaban ikut tersimpan saat offline dan muncul di laporan dan ekspor.

## 4. Role dan hak akses yang mudah dipahami

**Diminta:** super admin bisa membuat role baru dan mengatur halaman apa saja yang bisa diakses tiap role, dengan tampilan yang mudah dipahami.

**Rencana:**
- Super admin membuat role sendiri dari tampilan admin, dengan nama bebas (misalnya "Pihak kelurahan" atau "Dosen pembimbing").
- Hak akses diatur per halaman dengan bahasa sehari-hari, misalnya "Data UMKM: lihat semua / tambah / ubah / hapus", "Verifikasi", "Laporan", "Pertanyaan survei".
- Sidebar hanya menampilkan halaman yang boleh dibuka. Pembatasan juga berlaku di server, jadi tidak bisa ditembus lewat alamat URL.
- Izin "Kelola pengguna" dan "Pengaturan" tetap khusus super admin.

## 5. Tanda sudah login di navbar halaman publik

**Diminta:** saat sudah login, navbar halaman publik menunjukkan status itu.

**Kondisi sekarang:** navbar selalu menampilkan "Masuk petugas".

**Rencana:** jika sudah login, ganti dengan nama pengguna dan tombol "Dashboard" serta "Keluar".

## 6. Data master sinkron antara dashboard dan halaman publik

**Diminta:** kategori, jenis UMKM, dan produk di dashboard harus sama dengan yang tampil di halaman utama.

**Rencana:**
- Kategori dan jenis UMKM (lihat "Skala usaha" di bawah) jadi data master yang dikelola di satu halaman. Formulir survei memilih dari daftar, bukan mengetik bebas.
- Halaman publik membaca kategori dan jenis dari data master yang sama.
- Angka di dashboard dipisah jelas antara "semua data" dan "tampil di web publik", supaya selisihnya bisa dimengerti.

## Keputusan (22 Desember 2026)

- Halaman publik tetap hanya menampilkan UMKM yang sudah diverifikasi dan dipublikasikan.
- Menambah produk yang terlupa harus bisa langsung, tanpa mencari lalu mengedit UMKM (lihat no. 2).
- Pertanyaan survei per kategori dan role dibuat sendiri oleh admin dari tampilan. Hak akses dipilih per fitur atau data yang boleh dipakai.
- "Jenis UMKM" berkaitan dengan skala usaha. Kriterianya masih dikonfirmasi (lihat di bawah).

## Perlu dikonfirmasi

- **Skala usaha.** Aturan resmi (PP 7/2021) membedakan mikro, kecil, dan menengah dari modal usaha atau omzet, bukan dari produknya. "Produk yang bisa dipasarkan secara digital" lebih cocok sebagai isian tersendiri, misalnya "siap dipasarkan online". Usulan: dua isian terpisah, keduanya data master yang bisa diubah admin, dan skala usaha tidak ditampilkan ke publik.

## Hasil (22 Desember 2026)

Semua poin dikerjakan dengan keputusan di atas: skala usaha dan "bisa dipasarkan online" menjadi dua isian terpisah, keduanya internal.

1. Menu Mode survei dihapus dari sidebar. Di HP, halaman Data UMKM punya tombol **Mode survei**. Datanya tetap satu.
2. Tombol **Produk** di baris Data UMKM, detail UMKM, dan daftar Sudah dikirim di mode survei. Dialog tambah produk di halaman Produk bisa mencari nama UMKM. Produk baru di UMKM yang sudah tayang menunggu **Setujui**. Kartu UMKM publik menampilkan kategori dan produknya, dan kartu produk menampilkan UMKM serta kategorinya.
3. Halaman **Pertanyaan survei**: tambah, ubah, urutkan, nonaktifkan, hapus. Jawaban dicek di server, ikut saat offline, tampil di detail, dan hanya ikut di ekspor kolom privat.
4. Role dibuat sendiri di **Pengguna > Role dan hak akses**, dengan izin per halaman. Sidebar mengikuti izin, dan server tetap menolak.
5. Navbar publik menampilkan Dashboard dan Keluar saat sudah login.
6. Halaman **Data master** (kategori dan skala usaha). Dashboard memisahkan "terdata" dan "tampil di website" dengan aturan yang sama seperti halaman publik.

Yang tidak berubah: isian inti formulir (nama, kategori, kontak, lokasi, produk, persetujuan) tidak bisa dihapus lewat Pertanyaan survei karena dipakai katalog, peta, dan laporan.

## Revisi lanjutan (22 Desember 2026)

1. Ringkasan dan Data UMKM punya dua tombol: **Input lewat HP** (`/survei`) dan **Input di komputer** (`/admin/umkm/baru`). Tombol melayang "Mode survei" di HP diganti dua tombol ini.
2. Navbar publik mendapat menu **Beranda**; footer publik disusun ulang (identitas, tautan, kontak dari Pengaturan, tautan petugas, logo mitra, baris hak cipta). Kontak hanya dari Pengaturan, tidak ada info yang dikarang.
3. Langkah formulir bisa diatur dari halaman Pertanyaan survei (model `FormStep`, menggantikan kategori pertanyaan): tambah, ganti nama, geser, hapus langkah buatan admin; langkah bawaan tidak bisa dihapus, isian bawaan Legalitas/Media sosial/Foto bisa disembunyikan; Persetujuan dan Tinjau selalu di akhir. Pertanyaan ditaruh di langkah mana saja.
4. Input di komputer membuka formulir satu halaman dengan daftar isi (`/admin/umkm/<id>/edit`), berbeda dengan wizard HP.
5. Penyimpanan: isian dikirim saat halaman ditinggal, dan browser memperingatkan hanya bila isian bisa hilang.
6. Semua isian formulir menjadi data (`SurveyQuestion.systemKey`, katalog di `src/features/survei/form-fields.ts`, seeder `seedFormulir` dipanggil `npm run db:seed` dan saat aplikasi berjalan, aman diulang). Isian sistem bisa diganti label, dipindah, diatur wajib, dan disembunyikan (datanya tetap); nama usaha, kategori, dan persetujuan terkunci. Lokasi dipecah: titik peta (GPS + peta + koordinat satu blok), alamat, RT/RW, patokan, usaha rumahan. Menu Peta publik hilang hanya bila titik peta disembunyikan dan belum ada titik; filter wilayah hanya tampil bila ada data.
7. Peta hanya menampilkan wilayah Kelurahan Medokan Semampir (batas dari OpenStreetMap, ODbL): wilayah luar ditutup, peta tidak bisa digeser keluar, pin hanya bisa ditaruh di dalam batas. Gaya peta diatur di `GAYA_PETA`, `src/features/peta/wilayah.ts`.
8. Subkategori dihapus (23 Des 2026, atas permintaan pemilik proyek): isiannya membingungkan dan teks bebas tidak bisa dipakai untuk filter atau laporan. Kolom `Umkm.subcategory` di-drop lewat migrasi; isinya hanya data uji.
9. Halaman Pertanyaan survei ditata ulang: satu langkah ditampilkan sekaligus (daftar langkah di kiri, di HP berupa deretan yang bisa digeser), penjelasan arti tombol Ubah/Sembunyikan/Hapus di atas, isian tersembunyi dikumpulkan di bagian Disembunyikan, istilah teknis diganti bahasa sehari-hari, dan tombol Kembalikan ke bawaan dipindah ke bawah daftar langkah. Urutan naik/turun hanya bertukar dengan isian yang sama-sama tampil.
10. Struktur folder diubah menjadi per fitur (`src/features/<fitur>/` berisi `*.schema.ts`, `*.service.ts`, `*.actions.ts`, `components/`), menggantikan `src/actions`, `src/services`, dan sebagian `src/lib`. Berkas aksi dan dialog yang mencampur beberapa fitur dipecah. Aturan arsitektur dijaga ESLint (`app/` tidak boleh diimpor, `lib/` dan `components/ui/` tidak boleh bergantung pada fitur, impor wajib pakai `@/`). Ditambah `npm run check` dan panduan developer di DESKRIPSI-SISTEM.md bagian 11. Perilaku aplikasi tidak berubah.
