/** Data dasar untuk semua lingkungan: role, kategori awal, skala, isian formulir, dan super admin pertama. Aman dijalankan berulang. */
import { PrismaClient } from "@prisma/client"
import bcrypt from "bcryptjs"
import { slugify } from "../src/lib/format"
import { ADMIN_KKN, ALL_PERMISSIONS, DEFAULT_ADMIN_KKN, DEFAULT_PENGAMAT, PENGAMAT, SUPER_ADMIN } from "../src/lib/permissions"
import { seedFormulir } from "../src/features/survei/survei.service"

const prisma = new PrismaClient()
const KATEGORI: [string, string][] = [
  ["Kuliner dan makanan", "#C2541B"], ["Minuman", "#1F7A8C"], ["Fashion dan pakaian", "#8E3B7A"], ["Kerajinan", "#9A6B16"], ["Jasa", "#2F5DA8"],
  ["Perdagangan", "#176B45"], ["Kecantikan", "#B83A5B"], ["Pertanian dan olahan", "#5C7F1E"], ["Lainnya", "#5B6660"],
]
// Kriteria PP 7/2021 Pasal 35 (modal usaha tanpa tanah dan bangunan, atau hasil penjualan tahunan). Bisa diubah admin.
const SKALA: [string, string][] = [
  ["Mikro", "Modal usaha sampai Rp1 miliar, atau penjualan tahunan sampai Rp2 miliar"],
  ["Kecil", "Modal usaha lebih dari Rp1 miliar sampai Rp5 miliar, atau penjualan tahunan lebih dari Rp2 miliar sampai Rp15 miliar"],
  ["Menengah", "Modal usaha lebih dari Rp5 miliar sampai Rp10 miliar, atau penjualan tahunan lebih dari Rp15 miliar sampai Rp50 miliar"],
]

async function main() {
  const superRole = await prisma.role.upsert({
    where: { name: SUPER_ADMIN }, update: { permissions: ALL_PERMISSIONS },
    create: { name: SUPER_ADMIN, description: "Super Admin Kelurahan", permissions: ALL_PERMISSIONS },
  })
  await prisma.role.upsert({ where: { name: ADMIN_KKN }, update: {}, create: { name: ADMIN_KKN, description: "Admin KKN", permissions: DEFAULT_ADMIN_KKN } })
  await prisma.role.upsert({ where: { name: PENGAMAT }, update: {}, create: { name: PENGAMAT, description: "Pengamat (DPL)", permissions: DEFAULT_PENGAMAT } })

  if ((await prisma.category.count()) === 0) {
    await prisma.category.createMany({ data: KATEGORI.map(([name, color]) => ({ name, color, slug: slugify(name) })) })
  }

  if ((await prisma.businessScale.count()) === 0) {
    await prisma.businessScale.createMany({ data: SKALA.map(([name, description], sortOrder) => ({ name, description, sortOrder })) })
  }

  // Langkah dan isian formulir pendataan (src/lib/form-fields.ts). Hanya menambah yang belum ada.
  await seedFormulir()

  if (await prisma.user.count({ where: { roleId: superRole.id } })) return console.log("Super admin sudah ada, tidak diubah.")
  const { SUPER_ADMIN_NAME: name, SUPER_ADMIN_EMAIL: email, SUPER_ADMIN_PASSWORD: password } = process.env
  if (!name || !email || !password || password.length < 8) throw new Error("Isi SUPER_ADMIN_NAME, SUPER_ADMIN_EMAIL, dan SUPER_ADMIN_PASSWORD (minimal 8 karakter) di .env")
  await prisma.user.create({ data: { name, email: email.trim().toLowerCase(), passwordHash: await bcrypt.hash(password, 12), roleId: superRole.id } })
  console.log(`Super admin dibuat: ${email}`)
}

main().catch((e) => { console.error(e); process.exitCode = 1 }).finally(() => prisma.$disconnect())
