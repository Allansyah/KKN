"use server"

import { AuthError } from "next-auth"
import bcrypt from "bcryptjs"
import { z } from "zod"
import { run, type Result } from "@/lib/action"
import { audit } from "@/lib/audit"
import { getCurrentUser, getPendingUser, signIn, signOut } from "@/lib/auth"
import { UserError } from "@/lib/errors"
import { getLoginLockConfig, getLoginLockUntil, loginEmailSchema, loginKey } from "@/lib/login-lock"
import { prisma } from "@/lib/prisma"
import { allow } from "@/lib/rate-limit"
import { tujuanMasuk } from "@/lib/format"

export type LoginState =
  | { status: "error"; message: string }
  | { status: "locked"; email: string; checkedAt: number; remainingMs: number; maxFailures: number }
  | null

async function loginLockState(email: string): Promise<Extract<LoginState, { status: "locked" }> | null> {
  const checkedAt = Date.now()
  const [until, cfg] = await Promise.all([getLoginLockUntil(await loginKey(email), checkedAt), getLoginLockConfig()])
  if (until === null) return null
  return { status: "locked", email, checkedAt, remainingMs: until - checkedAt, maxFailures: cfg.maxFailures }
}

export async function login(_: LoginState, form: FormData): Promise<LoginState> {
  const email = loginEmailSchema.safeParse(form.get("email"))
  if (!email.success) return { status: "error", message: "Email/NIM atau kata sandi salah." }
  if (form.get("intent") === "check-lock") {
    return loginLockState(email.data)
  }

  try {
    await signIn("credentials", {
      // Lewat /login lagi: halaman itu yang memutuskan ke tujuan atau ke /ganti-sandi bila sandinya masih sementara.
      email: email.data, password: String(form.get("password") ?? ""), redirectTo: `/login?ke=${encodeURIComponent(tujuanMasuk(form.get("ke")))}`,
    })
    return null
  } catch (e) {
    if (e instanceof AuthError && e.type === "CredentialsSignin") {
      return (await loginLockState(email.data)) ?? { status: "error", message: "Email/NIM atau kata sandi salah." }
    }
    if (e instanceof AuthError) {
      return { status: "error", message: "Login sedang bermasalah. Coba lagi nanti." }
    }
    throw e // NEXT_REDIRECT
  }
}

export async function logout() {
  const u = (await getCurrentUser()) ?? (await getPendingUser())
  if (u) await audit(u.id, "LOGOUT", "User", u.id)
  await signOut({ redirectTo: "/login" })
}

const sandiSchema = z.object({
  lama: z.string().min(1, "Isi kata sandi lama"),
  baru: z.string().min(8, "Kata sandi baru minimal 8 karakter").max(72, "Kata sandi maksimal 72 karakter"),
}).refine((d) => d.lama !== d.baru, { message: "Kata sandi baru harus berbeda dari yang lama", path: ["baru"] })

/** Juga dipakai akun dengan sandi sementara (dari /ganti-sandi), satu-satunya aksi yang terbuka untuk mereka. */
export async function changePassword(input: z.infer<typeof sandiSchema>): Promise<Result> {
  return run(async () => {
    const u = (await getCurrentUser()) ?? (await getPendingUser())
    if (!u) throw new UserError("Sesi berakhir. Silakan masuk kembali.")
    if (!allow(`sandi:${u.id}`, 5, 15 * 60_000)) throw new UserError("Terlalu banyak percobaan. Coba lagi nanti.")
    const { lama, baru } = sandiSchema.parse(input)
    const row = await prisma.user.findUniqueOrThrow({ where: { id: u.id } })
    if (!(await bcrypt.compare(lama, row.passwordHash))) throw new UserError("Kata sandi lama salah.")
    await prisma.user.update({
      where: { id: u.id },
      data: { passwordHash: await bcrypt.hash(baru, 12), mustChangePassword: false, sessionVersion: { increment: 1 } },
    })
    await audit(u.id, "USER_PASSWORD", "User", u.id)
  })
}
