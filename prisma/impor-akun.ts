/**
 * Membuat akun tim dari CSV: npm run akun:impor -- data-akun/tim.csv [--reset-sandi]
 *
 * Kolom CSV: nomor_induk,nama,program_studi,peran[,email]
 * - peran: "mahasiswa" → Admin KKN (petugas survei), "dpl" → Pengamat (lihat ringkasan dan laporan saja).
 * - Masuk memakai nomor induk (atau email bila diisi). program_studi tidak disimpan (tidak diperlukan sistem).
 * - Setiap akun mendapat sandi sementara acak dan WAJIB menggantinya saat pertama masuk.
 * - Akun yang nomor induknya sudah ada dilewati. Dengan --reset-sandi, sandinya diganti sandi sementara baru.
 *
 * Daftar sandi ditulis ke data-akun/sandi-awal-*.csv (folder ini tidak ikut git). Bagikan per orang lalu hapus berkasnya.
 */
import { PrismaClient } from "@prisma/client"
import bcrypt from "bcryptjs"
import { randomInt } from "node:crypto"
import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import path from "node:path"
import { ADMIN_KKN, DEFAULT_ADMIN_KKN, DEFAULT_PENGAMAT, PENGAMAT } from "../src/lib/permissions"

const prisma = new PrismaClient()
const PERAN: Record<string, { name: string; description: string; permissions: string[] }> = {
  mahasiswa: { name: ADMIN_KKN, description: "Admin KKN", permissions: DEFAULT_ADMIN_KKN },
  dpl: { name: PENGAMAT, description: "Pengamat (DPL)", permissions: DEFAULT_PENGAMAT },
}
const EMAIL_LOKAL = "akun.medokansemampir.local"

/** CSV sederhana sesuai RFC 4180: tanda kutip, koma di dalam kutip, "" sebagai kutip, CRLF, dan BOM. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = [], cell = "", quoted = false
  const src = text.replace(/^\uFEFF/, "")
  for (let i = 0; i < src.length; i++) {
    const ch = src[i]
    if (quoted) {
      if (ch === '"' && src[i + 1] === '"') { cell += '"'; i++ }
      else if (ch === '"') quoted = false
      else cell += ch
    } else if (ch === '"') quoted = true
    else if (ch === ",") { row.push(cell); cell = "" }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && src[i + 1] === "\n") i++
      row.push(cell); cell = ""
      if (row.some((c) => c.trim())) rows.push(row)
      row = []
    } else cell += ch
  }
  row.push(cell)
  if (row.some((c) => c.trim())) rows.push(row)
  return rows
}

/** Sandi sementara 12 karakter tanpa huruf yang mudah tertukar (0/O, 1/l/I). */
const HURUF = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789"
const sandiAcak = () => Array.from({ length: 12 }, () => HURUF[randomInt(HURUF.length)]).join("")

async function main() {
  const file = process.argv.slice(2).find((a) => !a.startsWith("--"))
  const reset = process.argv.includes("--reset-sandi")
  if (!file) throw new Error("Pakai: npm run akun:impor -- data-akun/tim.csv [--reset-sandi]")

  const [kepala, ...baris] = parseCsv(readFileSync(file, "utf8"))
  const kolom = (nama: string) => kepala.findIndex((k) => k.trim().toLowerCase() === nama)
  const iNim = kolom("nomor_induk"), iNama = kolom("nama"), iPeran = kolom("peran"), iEmail = kolom("email")
  if (iNim < 0 || iNama < 0 || iPeran < 0) throw new Error("Kolom wajib: nomor_induk, nama, peran")

  // Periksa semua baris dulu. Bila ada yang salah, tidak ada akun yang dibuat.
  const salah: string[] = []
  const data = baris.map((r, n) => {
    const nim = (r[iNim] ?? "").trim()
    const nama = (r[iNama] ?? "").trim().replace(/\s+/g, " ")
    const peran = (r[iPeran] ?? "").trim().toLowerCase()
    const email = (iEmail >= 0 ? r[iEmail] ?? "" : "").trim().toLowerCase()
    const no = `baris ${n + 2}`
    if (!/^\d{6,20}$/.test(nim)) salah.push(`${no}: nomor_induk harus 6–20 angka (${nim || "kosong"})`)
    if (nama.length < 2 || nama.length > 80) salah.push(`${no}: nama 2–80 karakter`)
    if (!PERAN[peran]) salah.push(`${no}: peran harus mahasiswa atau dpl (${peran || "kosong"})`)
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) salah.push(`${no}: email tidak valid`)
    return { nim, nama, peran, email: email || `${nim}@${EMAIL_LOKAL}` }
  })
  for (const key of ["nim", "email"] as const) {
    const lihat = new Set<string>()
    for (const d of data) { if (lihat.has(d[key])) salah.push(`${key} ganda: ${d[key]}`); lihat.add(d[key]) }
  }
  if (salah.length) throw new Error(`CSV belum benar, tidak ada akun yang dibuat:\n- ${salah.join("\n- ")}`)

  const roles = new Map<string, string>()
  for (const [key, r] of Object.entries(PERAN)) {
    const role = await prisma.role.upsert({ where: { name: r.name }, update: {}, create: r })
    roles.set(key, role.id)
  }

  const hasil: string[][] = [["nomor_induk", "nama", "peran", "masuk_dengan", "sandi_sementara"]]
  let dibuat = 0, direset = 0, dilewati = 0
  for (const d of data) {
    const ada = await prisma.user.findUnique({ where: { username: d.nim } })
    if (ada && !reset) { dilewati++; continue }
    const emailMilikLain = await prisma.user.findUnique({ where: { email: d.email } })
    if (emailMilikLain && emailMilikLain.id !== ada?.id) { console.warn(`Lewati ${d.nim}: email ${d.email} sudah dipakai akun lain`); dilewati++; continue }
    const sandi = sandiAcak()
    const passwordHash = await bcrypt.hash(sandi, 12)
    if (ada) {
      await prisma.user.update({ where: { id: ada.id }, data: { passwordHash, mustChangePassword: true, sessionVersion: { increment: 1 } } })
      await prisma.auditLog.create({ data: { action: "USER_UPDATE", entityType: "User", entityId: ada.id, metadata: { sumber: "impor CSV", sandiDireset: true } } })
      direset++
    } else {
      const u = await prisma.user.create({
        data: { name: d.nama, username: d.nim, email: d.email, passwordHash, mustChangePassword: true, roleId: roles.get(d.peran)! },
      })
      await prisma.auditLog.create({ data: { action: "USER_CREATE", entityType: "User", entityId: u.id, metadata: { name: d.nama, sumber: "impor CSV" } } })
      dibuat++
    }
    hasil.push([d.nim, d.nama, PERAN[d.peran].description, d.nim, sandi])
  }

  console.log(`Selesai: ${dibuat} dibuat, ${direset} sandinya direset, ${dilewati} dilewati (sudah ada).`)
  if (hasil.length > 1) {
    const dir = path.resolve("data-akun")
    mkdirSync(dir, { recursive: true })
    const stempel = new Date().toISOString().slice(0, 16).replace(/[-:T]/g, "")
    const out = path.join(dir, `sandi-awal-${stempel}.csv`)
    const sel = (c: string) => (/[",\n]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c)
    writeFileSync(out, hasil.map((r) => r.map(sel).join(",")).join("\n") + "\n", { mode: 0o600 })
    console.log(`Daftar sandi sementara: ${out}\nBagikan ke masing-masing orang secara pribadi, lalu hapus berkas ini.`)
  }
}

if (process.argv[1]?.endsWith("impor-akun.ts")) {
  main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exitCode = 1 }).finally(() => prisma.$disconnect())
}
