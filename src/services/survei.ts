import { KUNCI_BAWAAN, LANGKAH_BAWAAN } from "@/lib/form-steps"
import { can, canEditUmkm, type Actor } from "@/lib/permissions"
import { prisma } from "@/lib/prisma"
import { EMPTY_UMKM } from "@/lib/validation/umkm"
import { toForm, umkmInclude } from "@/services/umkm"

type Petugas = Actor & { name: string }

const kategoriAktif = (tambahan = "") => prisma.category.findMany({
  where: { OR: [{ isActive: true }, { id: tambahan }] }, orderBy: { name: "asc" }, select: { id: true, name: true },
})
const skalaAktif = (tambahan = "") => prisma.businessScale.findMany({
  where: { OR: [{ isActive: true }, { id: tambahan }] }, orderBy: { sortOrder: "asc" }, select: { id: true, name: true, description: true },
})
/** Pertanyaan survei tambahan yang aktif, dalam urutan tampil. */
export const pertanyaanAktif = () => prisma.surveyQuestion.findMany({
  where: { isActive: true }, orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  select: { id: true, label: true, hint: true, type: true, options: true, required: true, categoryIds: true, stepId: true },
})

/** Langkah formulir berurutan. Langkah bawaan yang belum ada dibuat dulu, jadi aman di database baru. */
export async function langkahForm() {
  const ada = await prisma.formStep.findMany({ where: { key: { not: null } }, select: { key: true, name: true } })
  const kurang = KUNCI_BAWAAN.filter((k) => !ada.some((s) => s.key === k))
  if (kurang.length) {
    const nama = new Set(ada.map((s) => s.name))
    await prisma.formStep.createMany({
      // Nama bawaan bisa sudah dipakai langkah buatan admin; beri tanda supaya tetap unik.
      data: kurang.map((k) => ({ key: k, name: nama.has(LANGKAH_BAWAAN[k]) ? `${LANGKAH_BAWAAN[k]} (bawaan)` : LANGKAH_BAWAAN[k], sortOrder: KUNCI_BAWAAN.indexOf(k) })),
      skipDuplicates: true,
    })
  }
  return prisma.formStep.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }], select: { id: true, key: true, name: true, hidden: true } })
}

/** Isi awal formulir pendataan. `null` bila pengguna tidak boleh mengubah data ini. */
export async function loadSurvey(user: Petugas, id: string) {
  const u = await prisma.umkm.findUnique({
    where: { id }, include: { ...umkmInclude, enumerator: { select: { name: true } }, verificationLogs: { orderBy: { createdAt: "desc" }, take: 1 } },
  })
  if (u ? !canEditUmkm(user, u) : !can(user, "umkm.create")) return null
  return {
    ada: !!u, initial: u ? toForm(u) : EMPTY_UMKM, revision: u?.revision ?? 0, lastClientKey: u?.lastClientKey ?? null,
    petugas: u?.enumerator.name ?? user.name, bisaKirim: !u || u.verificationStatus === "DRAFT" || u.verificationStatus === "REVISION",
    revisionNote: u?.verificationStatus === "REVISION" ? u.verificationLogs[0]?.notes ?? null : null,
    categories: await kategoriAktif(u?.categoryId ?? ""),
    scales: await skalaAktif(u?.scaleId ?? ""),
    questions: await pertanyaanAktif(),
    steps: await langkahForm(),
  }
}
export type Survei = NonNullable<Awaited<ReturnType<typeof loadSurvey>>> & { user: { id: string; name: string } }

/** Daftar tugas petugas beserta data master untuk formulir. Dipakai offline di perangkat, jadi sengaja tanpa kontak, alamat, atau nama pemilik. */
export async function loadBekal(user: Petugas) {
  const [categories, scales, questions, steps, rows] = await Promise.all([
    kategoriAktif(), skalaAktif(), pertanyaanAktif(), langkahForm(),
    prisma.umkm.findMany({
      where: { enumeratorId: user.id, deletedAt: null }, orderBy: { updatedAt: "desc" }, take: 200,
      select: { id: true, businessName: true, rw: true, rt: true, verificationStatus: true, publicationStatus: true, survey: { select: { completenessPercentage: true } } },
    }),
  ])
  return {
    user: { id: user.id, name: user.name }, categories, scales, questions, steps,
    tugas: rows.map((r) => ({ id: r.id, name: r.businessName, rw: r.rw, rt: r.rt, status: r.verificationStatus, tayang: r.publicationStatus === "PUBLISHED", lengkap: r.survey?.completenessPercentage ?? 0 })),
  }
}
export type SurveiBekal = Awaited<ReturnType<typeof loadBekal>>
