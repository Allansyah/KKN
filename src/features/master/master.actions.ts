"use server"

/** Data master: kategori usaha dan skala usaha. */
import { revalidatePath } from "next/cache"
import { z } from "zod"
import { run, type Result } from "@/lib/action"
import { audit } from "@/lib/audit"
import { authorize } from "@/lib/auth"
import { UserError } from "@/lib/errors"
import { rwOptions } from "./wilayah"
import { slugify } from "@/lib/format"
import { prisma } from "@/lib/prisma"
import { cleanupImages } from "@/features/umkm/umkm.service"

const segar = () => revalidatePath("/", "layout")

const kategoriSchema = z.object({
  id: z.uuid().nullable(), name: z.string().trim().min(2, "Nama kategori minimal 2 karakter").max(60),
  description: z.string().trim().max(200), color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Warna tidak valid"), isActive: z.boolean(),
  coverKey: z.string().regex(/^$|^[a-f0-9]{32}$/, "Foto tidak valid").default(""),
})
export async function saveCategory(input: z.infer<typeof kategoriSchema>): Promise<Result> {
  return run(async () => {
    const user = await authorize("category.manage")
    const { id, ...d } = kategoriSchema.parse(input)
    const data = { ...d, slug: slugify(d.name), description: d.description || null, coverKey: d.coverKey || null }
    const lama = id ? await prisma.category.findUniqueOrThrow({ where: { id }, select: { coverKey: true } }) : null
    const k = id ? await prisma.category.update({ where: { id }, data }) : await prisma.category.create({ data })
    if (lama?.coverKey && lama.coverKey !== k.coverKey) await cleanupImages([lama.coverKey])
    await audit(user.id, "CATEGORY_SAVE", "Category", k.id, { name: k.name, isActive: k.isActive, sampul: !!k.coverKey })
    segar()
  })
}
export async function deleteCategory(id: string): Promise<Result> {
  return run(async () => {
    const user = await authorize("category.manage")
    if (await prisma.umkm.count({ where: { categoryId: z.uuid().parse(id) } })) {
      throw new UserError("Kategori masih dipakai UMKM. Nonaktifkan saja.")
    }
    const k = await prisma.category.delete({ where: { id } })
    if (k.coverKey) await cleanupImages([k.coverKey])
    await audit(user.id, "CATEGORY_DELETE", "Category", id, { name: k.name })
    segar()
  })
}

const skalaSchema = z.object({
  id: z.uuid().nullable(), name: z.string().trim().min(2, "Nama minimal 2 karakter").max(40),
  description: z.string().trim().max(300), isActive: z.boolean(),
})
export async function saveScale(input: z.infer<typeof skalaSchema>): Promise<Result> {
  return run(async () => {
    const user = await authorize("category.manage")
    const { id, ...d } = skalaSchema.parse(input)
    const data = { ...d, description: d.description || null }
    const k = id ? await prisma.businessScale.update({ where: { id }, data })
      : await prisma.businessScale.create({ data: { ...data, sortOrder: await prisma.businessScale.count() } })
    await audit(user.id, "SCALE_SAVE", "BusinessScale", k.id, { name: k.name, isActive: k.isActive })
    segar()
  })
}
export async function deleteScale(id: string): Promise<Result> {
  return run(async () => {
    const user = await authorize("category.manage")
    if (await prisma.umkm.count({ where: { scaleId: z.uuid().parse(id) } })) throw new UserError("Skala ini masih dipakai UMKM. Nonaktifkan saja.")
    const k = await prisma.businessScale.delete({ where: { id } })
    await audit(user.id, "SCALE_DELETE", "BusinessScale", id, { name: k.name })
    segar()
  })
}

export async function saveRwDescription(rw: string, description: string): Promise<Result> {
  return run(async () => {
    const user = await authorize("category.manage")
    if (!rwOptions.some(option => option.value === rw)) throw new UserError("RW tidak terdaftar.")
    const value = z.string().trim().max(200).parse(description)
    const key = `wilayah.rw.${rw}`
    await prisma.$transaction(async tx => {
      await tx.siteSetting.upsert({ where: { key }, create: { key, value }, update: { value } })
      await audit(user.id, "RW_SAVE", "SiteSetting", key, { rw }, tx)
    })
    revalidatePath("/admin/kategori")
  })
}
