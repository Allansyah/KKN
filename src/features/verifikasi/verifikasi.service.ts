import type { PublicationStatus, VerificationStatus } from "@prisma/client"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { audit } from "@/lib/audit"
import { UserError } from "@/lib/errors"
import { can, canEditUmkm, type Actor } from "@/lib/permissions"
import { getSettings } from "@/features/pengaturan/pengaturan.schema"
import { submitIssues } from "@/features/umkm/umkm.schema"
import { pertanyaanAktif } from "@/features/survei/survei.service"
import { toForm, umkmInclude } from "@/features/umkm/umkm.service"

const BERUBAH = "Status data sudah berubah. Muat ulang halaman."

/** Ubah status secara atomik (hanya bila status asal masih sama) dan catat riwayatnya. */
async function transition(
  user: Actor, id: string,
  dari: { verificationStatus: VerificationStatus; publicationStatus: PublicationStatus; revision?: number },
  ke: { verificationStatus?: VerificationStatus; publicationStatus?: PublicationStatus },
  notes: string | null,
  data: { submittedAt?: Date; verifiedAt?: Date; verifiedById?: string; publishedAt?: Date; publishedById?: string } = {},
) {
  await prisma.$transaction(async (tx) => {
    const r = await tx.umkm.updateMany({ where: { id, deletedAt: null, ...dari }, data: { ...ke, ...data } })
    if (!r.count) throw new UserError(BERUBAH)
    const baru = { ...dari, ...ke }
    await tx.verificationLog.create({
      data: {
        umkmId: id, reviewerId: user.id, notes,
        previousStatus: dari.verificationStatus, newStatus: baru.verificationStatus,
        previousPublication: dari.publicationStatus, newPublication: baru.publicationStatus,
      },
    })
    const status = dari.verificationStatus !== baru.verificationStatus
    await audit(user.id, status ? "VERIFICATION" : "PUBLICATION", "Umkm", id, {
      dari: status ? dari.verificationStatus : dari.publicationStatus, ke: status ? baru.verificationStatus : baru.publicationStatus,
    }, tx)
  })
}

const ambil = async (id: string) => {
  const u = await prisma.umkm.findFirst({ where: { id, deletedAt: null } })
  if (!u) throw new UserError("Data UMKM tidak ditemukan.")
  return u
}
const status = (u: { verificationStatus: VerificationStatus; publicationStatus: PublicationStatus }) => ({
  verificationStatus: u.verificationStatus, publicationStatus: u.publicationStatus,
})

export async function submitUmkm(user: Actor, id: string) {
  const u = await prisma.umkm.findFirst({ where: { id, deletedAt: null }, include: umkmInclude })
  if (!u || !canEditUmkm(user, u)) throw new UserError("Data ini tidak dapat Anda kirim.")
  if (u.verificationStatus !== "DRAFT" && u.verificationStatus !== "REVISION") throw new UserError(BERUBAH)
  const questions = await pertanyaanAktif()
  const kurang = submitIssues(toForm(u), questions)
  if (kurang.length) throw new UserError(`Belum lengkap: ${kurang.map((k) => k.message).join("; ")}.`)
  const submittedAt = new Date()
  await transition(user, id, { ...status(u), revision: u.revision }, { verificationStatus: "PENDING" }, null, { submittedAt })
  return { submittedAt }
}

export const reviewSchema = z.object({
  decision: z.enum(["VERIFIED", "REVISION", "REJECTED"]), notes: z.string().trim().max(1000),
  /** Revisi data yang dilihat pemeriksa, supaya yang disetujui persis yang diperiksa. */
  revision: z.number().int(),
})

export async function reviewUmkm(user: Actor, id: string, input: z.infer<typeof reviewSchema>) {
  if (!can(user, "umkm.verify")) throw new UserError("Anda tidak punya hak verifikasi.")
  const { decision, notes, revision } = reviewSchema.parse(input)
  if (decision !== "VERIFIED" && notes.length < 5) throw new UserError("Tuliskan alasan agar petugas tahu apa yang harus diperbaiki.")
  const u = await ambil(id)
  const boleh = u.verificationStatus === "PENDING" ||
    (decision === "REVISION" && (u.verificationStatus === "VERIFIED" || u.verificationStatus === "REJECTED"))
  if (!boleh || u.revision !== revision) throw new UserError(BERUBAH)
  await transition(user, id, { ...status(u), revision }, {
    verificationStatus: decision,
    // Data yang kehilangan status terverifikasi tidak boleh tetap tayang.
    ...(decision !== "VERIFIED" && u.publicationStatus === "PUBLISHED" ? { publicationStatus: "HIDDEN" as const } : {}),
  }, notes || null, decision === "VERIFIED" ? { verifiedAt: new Date(), verifiedById: user.id } : {})
}

export async function publishUmkm(user: Actor, id: string, criteria: string[]) {
  if (!can(user, "umkm.publish")) throw new UserError("Anda tidak punya hak publikasi.")
  const u = await ambil(id)
  if (u.verificationStatus !== "VERIFIED") throw new UserError("Hanya data terverifikasi yang bisa dipublikasikan.")
  if (u.publicationStatus === "PUBLISHED") throw new UserError(BERUBAH)
  const setuju = await prisma.businessConsent.findFirst({ where: { umkmId: id, consentType: "PROFILE", isGranted: true } })
  if (!setuju) throw new UserError("Pemilik belum menyetujui profil usahanya ditampilkan.")
  const wajib = (await getSettings()).criteria
  if (!wajib.every((k) => criteria.includes(k))) throw new UserError("Semua kriteria kurasi harus dicentang.")
  await transition(user, id, status(u), { publicationStatus: "PUBLISHED" }, `Kriteria terpenuhi: ${wajib.join("; ")}`,
    { publishedAt: u.publishedAt ?? new Date(), publishedById: user.id })
}

export async function hideUmkm(user: Actor, id: string, notes: string) {
  if (!can(user, "umkm.publish")) throw new UserError("Anda tidak punya hak publikasi.")
  if (notes.trim().length < 5) throw new UserError("Tuliskan alasan menyembunyikan.")
  const u = await ambil(id)
  if (u.publicationStatus !== "PUBLISHED") throw new UserError(BERUBAH)
  await transition(user, id, status(u), { publicationStatus: "HIDDEN" }, notes.trim().slice(0, 1000))
}
