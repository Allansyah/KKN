"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"
import { run, type Result } from "@/lib/action"
import { audit } from "@/lib/audit"
import { authorize } from "@/lib/auth"
import { UserError } from "@/lib/errors"
import { ASSISTANCE_STATUS_LABEL, keys } from "@/lib/labels"
import { canDeleteUmkm, canEditBanner } from "@/lib/permissions"
import { prisma } from "@/lib/prisma"
import { imageUrl } from "@/lib/storage"
import { cleanupImages } from "@/features/umkm/umkm.service"

const uid = z.uuid("ID tidak valid")
const segar = () => revalidatePath("/", "layout")

export async function deleteUmkmAction(id: string): Promise<Result> {
  return run(async () => {
    const user = await authorize()
    const u = await prisma.umkm.findUnique({ where: { id: uid.parse(id) } })
    if (!u || !canDeleteUmkm(user, u)) throw new UserError("Data ini tidak dapat Anda hapus.")
    await prisma.umkm.update({
      where: { id },
      data: { deletedAt: new Date(), ...(u.publicationStatus === "PUBLISHED" ? { publicationStatus: "HIDDEN" as const } : {}) },
    })
    await audit(user.id, "UMKM_DELETE", "Umkm", id, { name: u.businessName })
    segar()
  })
}

const kunciFoto = z.string().regex(/^[a-f0-9]{32}$/, "Foto tidak valid. Unggah ulang.")

/**
 * Pasang, ganti, atau hapus banner profil (null). Revisi dinaikkan supaya formulir edit yang
 * masih terbuka di tempat lain tidak diam-diam mengembalikan banner lama.
 */
export async function setBannerAction(id: string, key: string | null): Promise<Result> {
  return run(async () => {
    const user = await authorize()
    const u = await prisma.umkm.findUnique({
      where: { id: uid.parse(id) }, include: { images: { where: { imageType: "BANNER" }, select: { storageKey: true } } },
    })
    if (!u || !canEditBanner(user, u)) throw new UserError("Banner usaha ini tidak dapat Anda ubah.")
    const baru = key === null ? null : kunciFoto.parse(key)
    await prisma.$transaction([
      prisma.businessImage.deleteMany({ where: { umkmId: id, imageType: "BANNER" } }),
      ...(baru ? [prisma.businessImage.create({
        data: { umkmId: id, storageKey: baru, imageUrl: imageUrl(baru), imageType: "BANNER", altText: `Banner ${u.businessName}`, sortOrder: 999 },
      })] : []),
      // lastClientKey dikosongkan: tanpa ini, formulir yang terakhir menyimpan dianggap "kiriman ulang" dan lolos cek bentrok.
      prisma.umkm.update({ where: { id }, data: { revision: { increment: 1 }, lastClientKey: null, updatedById: user.id } }),
    ])
    await cleanupImages(u.images.map((i) => i.storageKey).filter((k) => k !== baru))
    await audit(user.id, "UMKM_BANNER", "Umkm", id, { name: u.businessName, banner: baru ? "dipasang" : "dihapus" })
    segar()
  })
}

export async function restoreUmkmAction(id: string): Promise<Result> {
  return run(async () => {
    const user = await authorize("umkm.delete")
    const u = await prisma.umkm.update({ where: { id: uid.parse(id) }, data: { deletedAt: null } })
    await audit(user.id, "UMKM_RESTORE", "Umkm", id, { name: u.businessName })
    segar()
  })
}

export async function assignAction(id: string, enumeratorId: string): Promise<Result> {
  return run(async () => {
    const user = await authorize("umkm.editAll")
    const target = await prisma.user.findFirst({ where: { id: uid.parse(enumeratorId), isActive: true } })
    if (!target) throw new UserError("Petugas tidak ditemukan atau nonaktif.")
    await prisma.umkm.update({ where: { id: uid.parse(id) }, data: { enumeratorId } })
    await audit(user.id, "UMKM_ASSIGN", "Umkm", id, { petugas: target.name })
    segar()
  })
}

export async function assistanceAction(id: string, status: string): Promise<Result> {
  return run(async () => {
    const user = await authorize("umkm.editAll")
    const a = await prisma.assistanceRequest.update({
      where: { id: uid.parse(id) }, data: { status: z.enum(keys(ASSISTANCE_STATUS_LABEL)).parse(status) },
    })
    await audit(user.id, "ASSISTANCE", "Umkm", a.umkmId, { jenis: a.assistanceType, status })
    segar()
  })
}
