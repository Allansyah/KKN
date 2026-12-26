"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"
import { run, type Result } from "@/lib/action"
import { audit } from "@/lib/audit"
import { authorize } from "@/lib/auth"
import { UserError } from "@/lib/errors"
import { canAddProduct, canEditUmkm, needsProductReview } from "@/lib/permissions"
import { prisma } from "@/lib/prisma"
import { productSchema, type ProductForm } from "@/features/umkm/umkm.schema"
import { cleanupImages, writeProduct } from "@/features/umkm/umkm.service"

const uid = z.uuid("ID tidak valid")
const segar = () => revalidatePath("/", "layout")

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

export async function toggleProductAvailabilityAction(id: string): Promise<Result> {
  return run(async () => {
    const user = await authorize()
    const p = await prisma.product.findFirst({ where: { id: uid.parse(id), deletedAt: null }, include: { umkm: true } })
    if (!p || !canEditUmkm(user, p.umkm)) throw new UserError("Stok produk ini tidak dapat Anda ubah.")
    const next = p.availability === "AVAILABLE" ? "OUT_OF_STOCK" : "AVAILABLE"
    await prisma.$transaction([
      prisma.product.update({ where: { id }, data: { availability: next } }),
      prisma.umkm.update({ where: { id: p.umkmId }, data: { revision: { increment: 1 }, lastClientKey: null, updatedById: user.id } }),
    ])
    await audit(user.id, "PRODUCT_SAVE", "Product", id, { name: p.name, umkm: p.umkm.businessName, stok: next })
    segar()
  })
}
