// Uji TAHAP 4: teks pesan WhatsApp (2x15.000 + 1x4.000 = Rp 34.000; & dan # utuh).
import { buatTeksPesan, tautanWa } from "../src/lib/wa"

const { teks, total } = buatTeksPesan({
  namaPemilik: "Bu Sari & Co",
  namaUsaha: "Warung #1 Medokan",
  items: [
    { nama: "Nasi Rames", jumlah: 2, harga: 15000 },
    { nama: "Es Teh", jumlah: 1, harga: 4000 },
  ],
  nama: "Klien &# Tes",
  caraTerima: "Diantar",
  alamat: "Jl. Mawar & Melati No. #7",
  catatan: "Pedas & tanpa bawang #extra",
})

console.log("--- Teks pesan ---")
console.log(teks)
console.log("--- Total:", total, "(harus 34000)")
console.log("--- URL ---")
console.log(tautanWa("6280000000001", teks))

const url = tautanWa("6280000000001", teks)
const kembali = decodeURIComponent(url.split("text=")[1])
if (total !== 34000) throw new Error("TOTAL SALAH")
if (!kembali.includes("Catatan: Pedas & tanpa bawang #extra")) throw new Error("&/# TERPOTONG")
if (!kembali.includes("2 x Rp 15.000 = Rp 30.000") || !kembali.includes("1 x Rp 4.000 = Rp 4.000")) throw new Error("ITEM SALAH")
if (!kembali.includes("Alamat: Jl. Mawar & Melati No. #7")) throw new Error("ALAMAT SALAH")
console.log("OK: total benar, karakter & dan # utuh, format sesuai spesifikasi")
