# Panduan Pengelola

Untuk petugas KKN dan Super Admin Kelurahan.

## Petugas: mendata UMKM

Di halaman **Ringkasan** dan **Data UMKM** ada dua tombol: **Input lewat HP** (mode survei, tampilan khusus HP yang tetap jalan saat sinyal hilang, alamatnya `alamat-website/survei`) dan **Input di komputer** (semua bagian formulir dalam satu halaman, dengan daftar isi di samping yang menandai isian wajib yang belum diisi). Pilih sesuai perangkat. Datanya tersimpan di tempat yang sama. Isian tersimpan otomatis di perangkat setiap kali diketik, dan ke server sekitar 1,5 detik kemudian, jadi bila halaman tertutup tidak sengaja, buka lagi datanya dan isian akan dipulihkan.

### Sekali saja, sebelum turun ke lapangan

Lakukan saat masih ada internet.

1. Buka `/survei`, lalu masuk dengan akun petugas.
2. Pasang di HP:
   - Android (Chrome): tekan **Pasang aplikasi**.
   - iPhone (Safari): tekan tombol Bagikan, lalu **Tambah ke Layar Utama**. Buka dari ikonnya dan masuk sekali lagi.
3. Buka **Data UMKM baru** sekali untuk memastikan formulirnya tampil, lalu kembali.

Mulai setiap hari dengan membuka aplikasi dan masuk. Sesi berlaku 12 jam.

### Mendata

1. Tekan **Data UMKM baru** dan isi **nama usaha** lebih dulu.
2. Untuk foto, tekan **Kamera** atau **Galeri**. Di langkah Lokasi, tekan **Ambil lokasi saya** saat berada di tempat usaha.
3. Tombol angka di kanan atas, misalnya **4/10**, membuka daftar langkah beserta bagian yang masih wajib diisi.
4. Di langkah **Survei**, isi juga pertanyaan tambahan bila ada. Pertanyaan bertanda (wajib) harus dijawab sebelum data dikirim.
5. Di langkah **Persetujuan**, bacakan setiap pernyataan. Centang hanya yang disetujui pemilik.
6. Di langkah **Tinjau**, periksa isinya, lalu tekan **Kirim verifikasi**.

### Saat tidak ada sinyal

Pendataan tetap bisa dilakukan sampai selesai, termasuk foto dan **Kirim verifikasi**. Semuanya disimpan di HP.

- **Tersimpan di server**: aman.
- **Offline, BELUM terkirim**: data hanya ada di HP itu.

Setelah ada internet, **buka aplikasinya**. Isian di daftar **Belum terkirim dari HP ini** dikirim otomatis. Data tidak terkirim selama aplikasinya tertutup. Sebelum pulang, pastikan tertulis **Semua isian sudah di server**.

Selama masih ada yang belum terkirim, jangan menghapus data browser, mencopot aplikasi, atau berganti HP. Gambar peta hanya muncul di area yang pernah dibuka, tetapi GPS tetap berfungsi.

Yang tetap memerlukan internet: masuk, dan membuka draft lama atau data revisi yang tersimpan di server.

Setelah dikirim, data terkunci. Bila diminta revisi, data muncul di daftar **Perlu revisi** beserta catatannya di dalam formulir.

### Ada produk yang terlupa

Tidak perlu meminta revisi. Tekan **Produk** di baris UMKM-nya (halaman Data UMKM, atau daftar **Sudah dikirim** di mode survei), atau **Tambah produk** di halaman Produk lalu cari nama UMKM-nya. Bila UMKM itu sudah tampil di website, produk baru menunggu persetujuan admin dulu.

## Super Admin: memeriksa dan menerbitkan

1. Buka **Verifikasi**, lalu **Periksa**.
2. Pilih **Setujui verifikasi**, **Minta revisi**, atau **Tolak**. Dua yang terakhir wajib disertai alasan.
3. Data terverifikasi belum tampil ke publik. Centang semua kriteria kurasi, lalu tekan **Publikasikan**.
4. Untuk menarik data, tekan **Sembunyikan dari publik**.
5. Produk baru dari petugas untuk UMKM yang sudah tayang muncul di **Produk** dengan angka di menu. Pilih status **Menunggu persetujuan**, lalu tekan **Setujui**.

Bila pemilik menarik persetujuannya, buka **Edit**, hapus centang di langkah Persetujuan, lalu **Simpan**. Website publik langsung menyesuaikan.

## Super Admin: tugas lain

- **Pengguna**: buat satu akun per orang. Nonaktifkan akun yang sudah tidak bertugas; datanya tetap ada.
- **Pengguna > Role dan hak akses**: buat role baru (misalnya Pihak kelurahan) dan centang apa saja yang boleh dilakukannya, dikelompokkan per halaman. Menu yang tidak diizinkan tidak muncul. Laporan hanya mencakup data yang boleh dilihat role itu, jadi centang juga **Melihat data UMKM semua petugas** untuk laporan lengkap.
- **Data master**: kategori usaha (tampil di website) dan skala usaha (internal). Kriteria skala awal mengikuti PP 7/2021; ubah bila kelurahan memakai acuan lain.
- **Pertanyaan survei**: semua isian formulir, dikelompokkan per langkah. Pilih langkah di daftar kiri (di HP: deretan langkah di atas, geser ke samping) untuk melihat isinya; isian yang disembunyikan dikumpulkan di bagian **Disembunyikan** di bawah langkahnya. Tombol di tiap isian: **Ubah**, **Sembunyikan** atau **Pulihkan**, panah naik/turun untuk urutan, dan **Hapus** khusus pertanyaan tambahan yang belum dijawab. Isian bawaan (isian sistem) dibuat oleh seeder dan datanya tersimpan di data UMKM yang dipakai katalog, peta, laporan, dan ekspor. Setiap isian bisa diganti label dan petunjuknya, dipindah ke langkah dan urutan lain, diatur wajib atau tidak, dan **disembunyikan**. Menyembunyikan tidak menghapus data yang sudah terkumpul dan bisa dibatalkan dengan **Pulihkan**; sebelum menyembunyikan muncul penjelasan dampaknya. Nama usaha dan kategori terkunci (tidak bisa disembunyikan), dan Persetujuan serta Tinjau selalu di akhir. **Tambah pertanyaan** membuat pertanyaan buatan admin (teks, angka, pilihan, ya atau tidak, foto) di langkah mana saja; yang belum pernah dijawab bisa dihapus permanen. **Tambah langkah** membuat langkah baru; langkah yang kosong otomatis tidak tampil. **Kembalikan ke bawaan** mengembalikan semua isian sistem seperti awal tanpa menghapus pertanyaan buatan admin.
- **Laporan**: ekspor Excel, CSV, atau PDF sesuai filter. Berkas berisi kolom privat jangan dibagikan ke grup.
- **Pengaturan**: ubah teks website, kontak kelurahan, dan kriteria kurasi.
- **Data UMKM > Data terhapus**: memulihkan data yang terhapus.

## Serah terima dari KKN

- [ ] Buat akun super admin atas nama petugas kelurahan, lalu pastikan ia bisa masuk.
- [ ] Isi kontak resmi di Pengaturan.
- [ ] Selesaikan atau alihkan data yang masih Draft dan Revisi.
- [ ] Nonaktifkan seluruh akun KKN dan ganti kata sandi super admin awal.
- [ ] Serahkan akses hosting, domain, database, dan Cloudinary atas nama kelurahan.
- [ ] Pastikan backup berjalan dan pernah dicoba dipulihkan.
