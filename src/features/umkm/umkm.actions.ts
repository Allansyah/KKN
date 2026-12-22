"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"
import { run, type Result } from "@/lib/action"
import { audit } from "@/lib/audit"
import { authorize } from "@/lib/auth"
import { UserError } from "@/lib/errors"
import { ASSISTANCE_STATUS_LABEL, keys } from "@/lib/labels"
import { canDeleteUmkm } from "@/lib/permissions"
import { prisma } from "@/lib/prisma"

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
