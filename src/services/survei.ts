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
/** Urut per kategori pertanyaan, lalu urutan di dalamnya. Pertanyaan tanpa kategori di akhir. */
export async function pertanyaanAktif() {
  const rows = await prisma.surveyQuestion.findMany({
    where: { isActive: true }, orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    select: { id: true, label: true, hint: true, type: true, options: true, required: true, categoryIds: true, group: { select: { name: true, sortOrder: true } } },
  })
  const urut = (g: { sortOrder: number } | null) => g?.sortOrder ?? Number.MAX_SAFE_INTEGER
  return rows
    .map((q, i) => ({ q, i }))
    .sort((a, b) => urut(a.q.group) - urut(b.q.group) || a.i - b.i)
    .map(({ q: { group, ...q } }) => ({ ...q, group: group?.name ?? null }))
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
  }
}
export type Survei = NonNullable<Awaited<ReturnType<typeof loadSurvey>>> & { user: { id: string; name: string } }

/** Daftar tugas petugas beserta data master untuk formulir. Dipakai offline di perangkat, jadi sengaja tanpa kontak, alamat, atau nama pemilik. */
export async function loadBekal(user: Petugas) {
  const [categories, scales, questions, rows] = await Promise.all([
    kategoriAktif(), skalaAktif(), pertanyaanAktif(),
    prisma.umkm.findMany({
      where: { enumeratorId: user.id, deletedAt: null }, orderBy: { updatedAt: "desc" }, take: 200,
      select: { id: true, businessName: true, rw: true, rt: true, verificationStatus: true, publicationStatus: true, survey: { select: { completenessPercentage: true } } },
    }),
  ])
  return {
    user: { id: user.id, name: user.name }, categories, scales, questions,
    tugas: rows.map((r) => ({ id: r.id, name: r.businessName, rw: r.rw, rt: r.rt, status: r.verificationStatus, tayang: r.publicationStatus === "PUBLISHED", lengkap: r.survey?.completenessPercentage ?? 0 })),
  }
}
export type SurveiBekal = Awaited<ReturnType<typeof loadBekal>>
