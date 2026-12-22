# Sistem desain UMKM Medokan Semampir

Sumber nilai: `src/app/globals.css`. Semua warna dan ukuran memakai token di sana, jangan menulis kode warna langsung di komponen.

## Warna (dibaca dari logo)
| Token | Pakai untuk |
|---|---|
| `navy` | bidang pembuka dan penutup halaman, judul di latar terang, menu admin aktif |
| `biru` (`primary`) | tombol utama, tautan, grafik |
| `langit` | tombol dan cincin fokus di atas navy |
| `cyan` | ikon kecil |
| `background`, `secondary`, `card` | latar halaman, latar selang-seling, kartu |

Kuning, hijau, dan merah hanya untuk lencana status verifikasi. Warna kategori hanya untuk pin dan legenda peta.

## Huruf
Plus Jakarta Sans, tebal 400, 600, 800. Ukuran: `text-display` (judul halaman), `text-section` (judul bagian), `text-title` (judul kartu), `text-lead` (kalimat pembuka), 16px isi, 14px keterangan.

## Susunan
- `.wadah` membatasi lebar 1440px, `.bagian` memberi jarak atas-bawah.
- `.field` adalah bidang navy. Tombol dan fokus di dalamnya otomatis berganti ke warna terang.
- Halaman publik dibuka dengan `PageHead`. Beranda dan login dibuka dengan peta kelurahan bernuansa biru: itu ciri khas situs ini.
- Dashboard dibuka dengan alur data (Draft sampai Dipublikasikan), lalu pekerjaan yang belum selesai, lalu grafik.

## Mode survei (`/survei`)
Dipakai satu tangan di lapangan. Tombol utama selalu di bawah layar, tinggi isian 48px, tombol 52px, huruf isian 16px supaya iPhone tidak memperbesar layar. Status penyimpanan selalu terlihat di atas.

## Jangan
Label kecil di atas judul, huruf kapital berjarak, gradasi, kartu di dalam kartu, panah di ujung tautan, angka atau testimoni karangan.
