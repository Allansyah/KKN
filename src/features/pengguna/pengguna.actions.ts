"use server"

/** Akun pengguna dan role beserta izinnya. */
import bcrypt from "bcryptjs"
import { revalidatePath } from "next/cache"
import { z } from "zod"
import { run, type Result } from "@/lib/action"
import { audit } from "@/lib/audit"
import { authorize } from "@/lib/auth"
import { UserError } from "@/lib/errors"
import { ADMIN_KKN, ALL_PERMISSIONS, SUPER_ADMIN, SUPER_ONLY } from "@/lib/permissions"
import { getLoginLockUntil } from "@/lib/login-lock"
import { prisma } from "@/lib/prisma"

const segar = () => revalidatePath("/", "layout")
const sandi = z.string().min(8, "Kata sandi minimal 8 karakter").max(72, "Kata sandi maksimal 72 karakter")

const akunSchema = z.object({
  id: z.uuid().nullable(), name: z.string().trim().min(2, "Nama minimal 2 karakter").max(80),
  email: z.string().trim().toLowerCase().pipe(z.email("Email tidak valid")), roleId: z.uuid("Pilih role"),
  username: z.string().trim().regex(/^(\d{6,20})?$/, "NIM/NIP harus 6–20 angka").default(""),
  isActive: z.boolean(), password: z.union([z.literal(""), sandi]),
})
export async function saveUser(input: z.infer<typeof akunSchema>): Promise<Result> {
  return run(async () => {
    const user = await authorize("user.manage")
    const { id, password, username, ...rest } = akunSchema.parse(input)
    const d = { ...rest, username: username || null }
    const kembar = await prisma.user.findFirst({
      where: { OR: [{ email: d.email }, ...(d.username ? [{ username: d.username }] : [])], ...(id ? { NOT: { id } } : {}) },
      select: { email: true },
    })
    if (kembar) throw new UserError(kembar.email === d.email ? "Email sudah dipakai akun lain." : "NIM/NIP sudah dipakai akun lain.")
    if (!id) {
      if (!password) throw new UserError("Isi kata sandi awal.")
      // Sandi dari admin selalu sementara: pemilik akun wajib menggantinya saat pertama masuk.
      const baru = await prisma.user.create({ data: { ...d, passwordHash: await bcrypt.hash(password, 12), mustChangePassword: true } })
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
        // Reset sandi oleh admin untuk akun orang lain = sandi sementara. Untuk akun sendiri tidak perlu.
        data: {
          ...d, ...(passwordHash ? { passwordHash, mustChangePassword: id !== user.id } : {}),
          ...(passwordHash || !d.isActive ? { sessionVersion: { increment: 1 } } : {}),
        },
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

export async function unlockStaff(id: string): Promise<Result> {
  return run(async () => {
    const admin = await authorize("user.manage")
    const staff = await prisma.user.findFirstOrThrow({
      where: { id: z.uuid().parse(id), isActive: true, role: { name: { not: SUPER_ADMIN } } },
      select: { email: true },
    })
    if (await getLoginLockUntil(staff.email)) await audit(admin.id, "LOGIN_UNLOCK", "User", staff.email)
    revalidatePath("/admin/dashboard")
    revalidatePath("/admin/pengguna")
  })
}
