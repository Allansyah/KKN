import { ISIAN_SISTEM } from "@/features/survei/form-fields"
import { KUNCI_BAWAAN, LANGKAH_BAWAAN } from "@/features/survei/form-steps"
import { ADMIN_KKN, SUPER_ADMIN, can, canEditUmkm, type Actor } from "@/lib/permissions"
import { prisma } from "@/lib/prisma"
import { EMPTY_UMKM } from "@/features/umkm/umkm.schema"
import { toForm, umkmInclude } from "@/features/umkm/umkm.service"

type Petugas = Actor & { name: string }

export function surveyIdentity({ id, name, role }: Petugas) {
  return { id, name, roleLabel: role === SUPER_ADMIN ? "Super Admin" : role === ADMIN_KKN ? "Petugas KKN" : "Petugas survei" }
}

const kategoriAktif = (tambahan = "") => prisma.category.findMany({
  where: { OR: [{ isActive: true }, { id: tambahan }] }, orderBy: { name: "asc" }, select: { id: true, name: true },
})
const skalaAktif = (tambahan = "") => prisma.businessScale.findMany({
  where: { OR: [{ isActive: true }, { id: tambahan }] }, orderBy: { sortOrder: "asc" }, select: { id: true, name: true, description: true },
})
export const PILIH_Q = { id: true, label: true, hint: true, type: true, options: true, required: true, categoryIds: true, stepId: true, systemKey: true, isActive: true, sortOrder: true } as const

/**
 * Isi formulir: semua isian sistem (termasuk yang disembunyikan, supaya tidak dianggap belum ada)
 * dan pertanyaan buatan admin yang aktif, dalam urutan tampil.
 */
export async function pertanyaanAktif() {
  await seedFormulir()
  return prisma.surveyQuestion.findMany({
    where: { deletedAt: null, OR: [{ isActive: true }, { systemKey: { not: null } }] }, orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }], select: PILIH_Q,
  })
}

/** Langkah formulir berurutan. */
export async function langkahForm() {
  await seedLangkah()
  return prisma.formStep.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }], select: { id: true, key: true, name: true } })
}

/** Seeder langkah bawaan: hanya membuat yang belum ada, tidak pernah menimpa perubahan admin. */
async function seedLangkah() {
  const ada = await prisma.formStep.findMany({ select: { key: true, name: true } })
  const kurang = KUNCI_BAWAAN.filter((k) => !ada.some((s) => s.key === k))
  if (!kurang.length) return
  const nama = new Set(ada.map((s) => s.name.toLowerCase()))
  await prisma.formStep.createMany({
    // Nama bawaan bisa sudah dipakai langkah buatan admin; beri tanda supaya tetap unik.
    data: kurang.map((k) => ({ key: k, name: nama.has(LANGKAH_BAWAAN[k].toLowerCase()) ? `${LANGKAH_BAWAAN[k]} (bawaan)` : LANGKAH_BAWAAN[k], sortOrder: KUNCI_BAWAAN.indexOf(k) })),
    skipDuplicates: true,
  })
}

/**
 * Seeder isian formulir (lib/form-fields). Aman dijalankan berkali-kali: hanya membuat isian sistem
 * yang belum ada, tidak menimpa label, urutan, atau status yang sudah diubah admin, dan tidak menyentuh data UMKM.
 */
export async function seedFormulir() {
  await seedLangkah()
  const ada = new Set((await prisma.surveyQuestion.findMany({ where: { systemKey: { not: null } }, select: { systemKey: true } })).map((q) => q.systemKey))
  const kurang = ISIAN_SISTEM.filter((f) => !ada.has(f.key))
  if (!kurang.length) return
  const langkah = new Map((await prisma.formStep.findMany({ where: { key: { not: null } }, select: { id: true, key: true } })).map((s) => [s.key, s.id]))
  await prisma.$transaction(async (tx) => {
    // Dua permintaan pertama bisa datang bersamaan; kunci ini membuat seeder berjalan satu per satu.
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(720261222)`
    if (await tx.surveyQuestion.count({ where: { systemKey: { in: kurang.map((f) => f.key) } } })) return
    if (!ada.size) {
      // Pertama kali: pertanyaan buatan admin yang sudah ada tetap di bawah isian bawaan, dan yang tanpa langkah masuk Survei.
      await tx.surveyQuestion.updateMany({ where: { systemKey: null }, data: { sortOrder: { increment: 1000 } } })
      await tx.surveyQuestion.updateMany({ where: { systemKey: null, stepId: null }, data: { stepId: langkah.get("SURVEI") } })
    }
    await tx.surveyQuestion.createMany({
      data: kurang.map((f) => ({
        systemKey: f.key, label: f.label, hint: f.hint ?? null, type: "SHORT_TEXT" as const, options: [], categoryIds: [],
        required: !!f.wajib, stepId: langkah.get(f.step)!, sortOrder: ISIAN_SISTEM.indexOf(f),
      })),
      skipDuplicates: true,
    })
  })
}

/** Isi awal formulir pendataan. `null` bila pengguna tidak boleh mengubah data ini. */
export async function loadSurvey(user: Petugas, id: string) {
  const u = await prisma.umkm.findUnique({
    where: { id }, include: { ...umkmInclude, enumerator: { select: { name: true } }, verificationLogs: { orderBy: { createdAt: "desc" }, take: 1 } },
  })
  if (u ? !canEditUmkm(user, u) : !can(user, "umkm.create")) return null
  return {
    ada: !!u, initial: u ? toForm(u) : EMPTY_UMKM, revision: u?.revision ?? 0, lastClientKey: u?.lastClientKey ?? null,
    verificationStatus: u?.verificationStatus ?? "DRAFT",
    petugas: u?.enumerator.name ?? user.name, bisaKirim: !u || u.verificationStatus === "DRAFT" || u.verificationStatus === "REVISION",
    revisionNote: u?.verificationStatus === "REVISION" ? u.verificationLogs[0]?.notes ?? null : null,
    categories: await kategoriAktif(u?.categoryId ?? ""),
    scales: await skalaAktif(u?.scaleId ?? ""),
    questions: await pertanyaanAktif(),
    steps: await langkahForm(),
  }
}
export type Survei = NonNullable<Awaited<ReturnType<typeof loadSurvey>>> & { user: ReturnType<typeof surveyIdentity> }

/** Bekal offline tanpa kontak, alamat, atau nama pemilik. Catatan bebas dikirim terpisah untuk tampilan online. */
export async function loadBekal(user: Petugas) {
  const [categories, scales, questions, steps, rows] = await Promise.all([
    kategoriAktif(), skalaAktif(), pertanyaanAktif(), langkahForm(),
    prisma.umkm.findMany({
      where: { enumeratorId: user.id, deletedAt: null }, orderBy: { updatedAt: "desc" }, take: 200,
      select: {
        id: true, businessName: true, rw: true, rt: true, verificationStatus: true, publicationStatus: true,
        survey: { select: { completenessPercentage: true } },
        verificationLogs: { where: { newStatus: "REVISION" }, orderBy: { createdAt: "desc" }, take: 1, select: { notes: true } },
      },
    }),
  ])
  return {
    user: surveyIdentity(user), categories, scales, questions, steps,
    tugas: rows.map((r) => ({ id: r.id, name: r.businessName, rw: r.rw, rt: r.rt, status: r.verificationStatus, tayang: r.publicationStatus === "PUBLISHED", lengkap: r.survey?.completenessPercentage ?? 0 })),
    revisionNotes: Object.fromEntries(rows.flatMap((r) => {
      const notes = r.verificationLogs[0]?.notes
      return r.verificationStatus === "REVISION" && notes ? [[r.id, notes] as const] : []
    })),
  }
}
export type SurveiHomeData = Awaited<ReturnType<typeof loadBekal>>
export type SurveiBekal = Omit<SurveiHomeData, "revisionNotes">
