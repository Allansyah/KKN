/**
 * Menghapus SEMUA data UMKM hasil uji coba, sebelum pendataan sungguhan dimulai.
 *
 * Yang dihapus: semua UMKM (termasuk yang ada di tempat sampah) beserta produk, foto, jawaban survei,
 * persetujuan, riwayat verifikasi, dan permintaan pendampingan. Foto ikut dihapus dari penyimpanan
 * (Cloudinary atau folder uploads/), kecuali foto beranda, foto tentang, dan sampul kategori.
 * Yang TIDAK disentuh: akun dan peran, pengaturan, kategori, skala usaha, pertanyaan survei, FAQ, dan audit log.
 *
 * Pemakaian:
 *   npm run data:reset-uji                 hanya menampilkan apa yang akan dihapus
 *   npm run data:reset-uji -- --hapus      menghapus setelah Anda mengetik ulang nama host database
 * Database produksi: jalankan di dalam subshell yang memuat .env.produksi (sama seperti saat mengisi database).
 */
import { createInterface } from "node:readline/promises"
import { prisma } from "../src/lib/prisma"
import { cleanupImages } from "../src/features/umkm/umkm.service"

async function main() {
  const hapus = process.argv.includes("--hapus")
  const host = new URL(process.env.DATABASE_URL ?? "postgresql://kosong").hostname
  const lokal = host === "localhost" || host === "127.0.0.1"
  const cloud = Boolean(process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET)
  // Database online tanpa Cloudinary berarti foto-fotonya tidak ikut terhapus dan tertinggal di akun Cloudinary.
  if (!lokal && !cloud) throw new Error("Database online tetapi CLOUDINARY_* belum lengkap: foto tidak akan ikut terhapus. Lengkapi dulu env-nya.")

  const [umkm, sampah, produk, fotoUsaha, fotoProduk, jawabanFoto] = await Promise.all([
    prisma.umkm.count(),
    prisma.umkm.count({ where: { deletedAt: { not: null } } }),
    prisma.product.count(),
    prisma.businessImage.findMany({ select: { storageKey: true } }),
    prisma.productImage.findMany({ select: { storageKey: true } }),
    prisma.surveyAnswer.findMany({ where: { imageKeys: { isEmpty: false } }, select: { imageKeys: true } }),
  ])
  const kunci = [...fotoUsaha.map((f) => f.storageKey), ...fotoProduk.map((f) => f.storageKey), ...jawabanFoto.flatMap((j) => j.imageKeys)]

  console.log(`Database : ${host}${lokal ? " (lokal)" : " (ONLINE)"}`)
  console.log(`Foto di  : ${cloud ? `Cloudinary (${process.env.CLOUDINARY_CLOUD_NAME})` : "folder uploads/"}`)
  console.log(`Akan dihapus: ${umkm} UMKM (${sampah} di tempat sampah), ${produk} produk, ${new Set(kunci).size} foto.`)
  console.log("Tetap aman : akun, peran, pengaturan, kategori, skala usaha, pertanyaan survei, FAQ, audit log.")
  if (!hapus) return console.log("\nBelum ada yang dihapus. Tambahkan --hapus untuk menjalankan.")
  if (!umkm) return console.log("Tidak ada data UMKM. Selesai.")

  const rl = createInterface({ input: process.stdin, output: process.stdout })
  const jawab = (await rl.question(`\nKetik nama host database (${host}) untuk menghapus permanen: `)).trim()
  rl.close()
  if (jawab !== host) return console.log("Tidak cocok. Dibatalkan, tidak ada yang dihapus.")

  // Semua anak UMKM terhapus berantai (onDelete: Cascade di skema).
  const { count } = await prisma.umkm.deleteMany({})
  await prisma.auditLog.create({
    data: { action: "RESET_DATA_UJI", entityType: "Umkm", metadata: { umkm: count, produk, foto: new Set(kunci).size } },
  })
  console.log(`${count} UMKM dihapus. Menghapus foto...`)
  await cleanupImages(kunci)
  console.log("Selesai.")
}

main()
  .catch((e) => { console.error(e instanceof Error ? e.message : e); process.exitCode = 1 })
  .finally(() => prisma.$disconnect())
