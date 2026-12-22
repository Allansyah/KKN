"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"
import { run, type Result } from "@/lib/action"
import { audit } from "@/lib/audit"
import { authorize } from "@/lib/auth"
import { UserError } from "@/lib/errors"
import { ASSISTANCE_STATUS_LABEL, keys } from "@/lib/labels"
import { canAddProduct, canDeleteUmkm, canEditUmkm, needsProductReview } from "@/lib/permissions"
import { prisma } from "@/lib/prisma"
import { productSchema, type ProductForm } from "@/lib/validation/umkm"
import { hideUmkm, publishUmkm, reviewUmkm, type reviewSchema } from "@/services/review"
import { cleanupImages, writeProduct } from "@/services/umkm"

const uid = z.uuid("ID tidak valid")
const segar = () => revalidatePath("/", "layout")

export async function reviewAction(id: string, input: z.infer<typeof reviewSchema>): Promise<Result> {
  return run(async () => { await reviewUmkm(await authorize("umkm.verify"), uid.parse(id), input); segar() })
}
export async function publishAction(id: string, criteria: string[]): Promise<Result> {
  return run(async () => {
    await publishUmkm(await authorize("umkm.publish"), uid.parse(id), z.array(z.string()).parse(criteria)); segar()
  })
}
export async function hideAction(id: string, notes: string): Promise<Result> {
  return run(async () => { await hideUmkm(await authorize("umkm.publish"), uid.parse(id), z.string().parse(notes)); segar() })
}

export async function featureAction(id: string, isFeatured: boolean): Promise<Result> {
  return run(async () => {
    const user = await authorize("umkm.publish")
    const u = await prisma.umkm.update({ where: { id: uid.parse(id) }, data: { isFeatured: z.boolean().parse(isFeatured) } })
    await audit(user.id, "FEATURE", "Umkm", id, { name: u.businessName, isFeatured })
    segar()
  })
}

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

/**
 * Modul produk: tambah/edit satu produk. Mengubah produk mengikuti hak edit UMKM induknya.
 * Menambah produk yang terlupa boleh juga untuk data milik sendiri yang sudah dikirim (lihat canAddProduct).
 */
export async function saveProductAction(umkmId: string, input: ProductForm): Promise<Result> {
  return run(async () => {
    const user = await authorize()
    const p = productSchema.parse(input)
    const u = await prisma.umkm.findUnique({ where: { id: uid.parse(umkmId) } })
    const ada = await prisma.product.findUnique({ where: { id: p.id }, select: { id: true } })
    if (!u || !(ada ? canEditUmkm(user, u) : canAddProduct(user, u))) throw new UserError("Produk UMKM ini tidak dapat Anda ubah.")
    const lama = await prisma.productImage.findMany({ where: { productId: p.id, product: { umkmId } } })
    await prisma.$transaction(async (tx) => {
      await writeProduct(tx, umkmId, p)
      if (!ada && needsProductReview(user, u)) await tx.product.update({ where: { id: p.id }, data: { needsReview: true } })
      await tx.umkm.update({ where: { id: umkmId }, data: { revision: { increment: 1 }, lastClientKey: null, updatedById: user.id } })
      await audit(user.id, "PRODUCT_SAVE", "Product", p.id, { name: p.name, umkm: u.businessName }, tx)
    })
    await cleanupImages(lama.map((i) => i.storageKey))
    segar()
  })
}

/** Setujui produk baru agar tampil di website (bila produknya memang boleh ditampilkan). */
export async function approveProductAction(id: string): Promise<Result> {
  return run(async () => {
    const user = await authorize("umkm.publish")
    const p = await prisma.product.update({ where: { id: uid.parse(id), deletedAt: null }, data: { needsReview: false }, include: { umkm: true } })
    await audit(user.id, "PRODUCT_APPROVE", "Product", id, { name: p.name, umkm: p.umkm.businessName })
    segar()
  })
}

export async function deleteProductAction(id: string): Promise<Result> {
  return run(async () => {
    const user = await authorize()
    const p = await prisma.product.findFirst({ where: { id: uid.parse(id), deletedAt: null }, include: { umkm: true } })
    if (!p || !canEditUmkm(user, p.umkm)) throw new UserError("Produk ini tidak dapat Anda hapus.")
    await prisma.$transaction([
      prisma.product.update({ where: { id }, data: { deletedAt: new Date() } }),
      prisma.umkm.update({ where: { id: p.umkmId }, data: { revision: { increment: 1 }, lastClientKey: null } }),
    ])
    await audit(user.id, "PRODUCT_DELETE", "Product", id, { name: p.name, umkm: p.umkm.businessName })
    segar()
  })
}
