"use server"

import bcrypt from "bcryptjs"
import { revalidatePath } from "next/cache"
import { z } from "zod"
import { run, type Result } from "@/lib/action"
import { audit } from "@/lib/audit"
import { authorize } from "@/lib/auth"
import { UserError } from "@/lib/errors"
import { slugify } from "@/lib/format"
import { ADMIN_KKN, ALL_PERMISSIONS, SUPER_ADMIN, SUPER_ONLY } from "@/lib/permissions"
import { prisma } from "@/lib/prisma"
import { settingsSchema, type Settings } from "@/lib/settings"

const segar = () => revalidatePath("/", "layout")
const sandi = z.string().min(8, "Kata sandi minimal 8 karakter").max(72, "Kata sandi maksimal 72 karakter")

const kategoriSchema = z.object({
  id: z.uuid().nullable(), name: z.string().trim().min(2, "Nama kategori minimal 2 karakter").max(60),
  description: z.string().trim().max(200), color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Warna tidak valid"), isActive: z.boolean(),
})
export async function saveCategory(input: z.infer<typeof kategoriSchema>): Promise<Result> {
  return run(async () => {
    const user = await authorize("category.manage")
    const { id, ...d } = kategoriSchema.parse(input)
    const data = { ...d, slug: slugify(d.name), description: d.description || null }
    const k = id ? await prisma.category.update({ where: { id }, data }) : await prisma.category.create({ data })
    await audit(user.id, "CATEGORY_SAVE", "Category", k.id, { name: k.name, isActive: k.isActive })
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
    await audit(user.id, "CATEGORY_DELETE", "Category", id, { name: k.name })
    segar()
  })
}

const akunSchema = z.object({
  id: z.uuid().nullable(), name: z.string().trim().min(2, "Nama minimal 2 karakter").max(80),
  email: z.string().trim().toLowerCase().pipe(z.email("Email tidak valid")), roleId: z.uuid("Pilih role"),
  isActive: z.boolean(), password: z.union([z.literal(""), sandi]),
})
export async function saveUser(input: z.infer<typeof akunSchema>): Promise<Result> {
  return run(async () => {
    const user = await authorize("user.manage")
    const { id, password, ...d } = akunSchema.parse(input)
    if (!id) {
      if (!password) throw new UserError("Isi kata sandi awal.")
      const baru = await prisma.user.create({ data: { ...d, passwordHash: await bcrypt.hash(password, 12) } })
      await audit(user.id, "USER_CREATE", "User", baru.id, { name: baru.name })
      return segar()
    }
    const passwordHash = password ? await bcrypt.hash(password, 12) : null
    await prisma.$transaction(async (tx) => {
      const lama = await tx.user.findUniqueOrThrow({ where: { id }, include: { role: true } })
      const role = await tx.role.findUniqueOrThrow({ where: { id: d.roleId } })
      if (id === user.id && (!d.isActive || role.name !== lama.role.name)) {
        throw new UserError("Anda tidak bisa menonaktifkan atau menurunkan role akun sendiri.")
      }
      await tx.user.update({
        where: { id },
        data: { ...d, ...(passwordHash ? { passwordHash } : {}), ...(passwordHash || !d.isActive ? { sessionVersion: { increment: 1 } } : {}) },
      })
      await audit(user.id, "USER_UPDATE", "User", id, {
        name: d.name, role: lama.role.name === role.name ? role.name : `${lama.role.name} → ${role.name}`,
        aktif: d.isActive, sandiDireset: !!password,
      }, tx)
    })
    segar()
  })
}

const roleSchema = z.object({
  id: z.uuid().nullable(), label: z.string().trim().min(2, "Nama role minimal 2 karakter").max(60),
  permissions: z.array(z.string()).max(50),
})
/** Buat role baru atau ubah nama dan izinnya. Izin langsung berlaku karena dibaca dari database setiap permintaan. */
export async function saveRole(input: z.infer<typeof roleSchema>): Promise<Result> {
  return run(async () => {
    const user = await authorize("user.manage")
    const { id, label, permissions } = roleSchema.parse(input)
    const izin = ALL_PERMISSIONS.filter((p) => permissions.includes(p) && !SUPER_ONLY.includes(p))
    const kembar = await prisma.role.findFirst({ where: { description: { equals: label, mode: "insensitive" }, ...(id ? { NOT: { id } } : {}) } })
    if (kembar) throw new UserError("Sudah ada role dengan nama itu.")
    if (id) {
      const role = await prisma.role.findUniqueOrThrow({ where: { id } })
      if (role.name === SUPER_ADMIN) throw new UserError("Role super admin tidak dapat diubah.")
      await prisma.role.update({ where: { id }, data: { description: label, permissions: izin } })
      await audit(user.id, "ROLE_SAVE", "Role", id, { role: label, izin })
    } else {
      const role = await prisma.role.create({ data: { name: `ROLE_${crypto.randomUUID().slice(0, 8).toUpperCase()}`, description: label, permissions: izin } })
      await audit(user.id, "ROLE_SAVE", "Role", role.id, { role: label, izin, baru: true })
    }
    segar()
  })
}
export async function deleteRole(id: string): Promise<Result> {
  return run(async () => {
    const user = await authorize("user.manage")
    const role = await prisma.role.findUniqueOrThrow({ where: { id: z.uuid().parse(id) }, include: { _count: { select: { users: true } } } })
    if (role.name === SUPER_ADMIN || role.name === ADMIN_KKN) throw new UserError("Role bawaan tidak dapat dihapus.")
    if (role._count.users) throw new UserError("Role masih dipakai akun. Pindahkan akunnya ke role lain dulu.")
    await prisma.role.delete({ where: { id } })
    await audit(user.id, "ROLE_DELETE", "Role", id, { role: role.description })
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

export async function saveSettings(input: Settings): Promise<Result> {
  return run(async () => {
    const user = await authorize("settings.manage")
    const value = settingsSchema.parse(input)
    await prisma.siteSetting.upsert({ where: { key: "site" }, update: { value }, create: { key: "site", value } })
    await audit(user.id, "SETTINGS_UPDATE", "SiteSetting", "site")
    segar()
  })
}
