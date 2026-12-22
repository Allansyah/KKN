"use server"

import { AuthError } from "next-auth"
import bcrypt from "bcryptjs"
import { z } from "zod"
import { run, type Result } from "@/lib/action"
import { audit } from "@/lib/audit"
import { authorize, getCurrentUser, signIn, signOut } from "@/lib/auth"
import { UserError } from "@/lib/errors"
import { prisma } from "@/lib/prisma"
import { allow } from "@/lib/rate-limit"
import { tujuanMasuk } from "@/lib/format"

export async function login(_: string | null, form: FormData): Promise<string | null> {
  try {
    await signIn("credentials", {
      email: String(form.get("email") ?? ""), password: String(form.get("password") ?? ""), redirectTo: tujuanMasuk(form.get("ke")),
    })
    return null
  } catch (e) {
    if (e instanceof AuthError) {
      return "Email atau kata sandi salah. Setelah 5 kali gagal, login dikunci selama 15 menit."
    }
    throw e // NEXT_REDIRECT
  }
}

export async function logout() {
  const u = await getCurrentUser()
  if (u) await audit(u.id, "LOGOUT", "User", u.id)
  await signOut({ redirectTo: "/login" })
}

const sandiSchema = z.object({
  lama: z.string().min(1, "Isi kata sandi lama"),
  baru: z.string().min(8, "Kata sandi baru minimal 8 karakter").max(72, "Kata sandi maksimal 72 karakter"),
})

export async function changePassword(input: z.infer<typeof sandiSchema>): Promise<Result> {
  return run(async () => {
    const u = await authorize()
    if (!allow(`sandi:${u.id}`, 5, 15 * 60_000)) throw new UserError("Terlalu banyak percobaan. Coba lagi nanti.")
    const { lama, baru } = sandiSchema.parse(input)
    const row = await prisma.user.findUniqueOrThrow({ where: { id: u.id } })
    if (!(await bcrypt.compare(lama, row.passwordHash))) throw new UserError("Kata sandi lama salah.")
    await prisma.user.update({
      where: { id: u.id }, data: { passwordHash: await bcrypt.hash(baru, 12), sessionVersion: { increment: 1 } },
    })
    await audit(u.id, "USER_PASSWORD", "User", u.id)
  })
}
