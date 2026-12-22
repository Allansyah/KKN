import NextAuth from "next-auth"
import Credentials from "next-auth/providers/credentials"
import bcrypt from "bcryptjs"
import { cache } from "react"
import { redirect } from "next/navigation"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { audit } from "@/lib/audit"
import { UserError } from "@/lib/errors"
import { can, type Actor, type Permission } from "@/lib/permissions"

const loginSchema = z.object({ email: z.string().trim().toLowerCase().max(200), password: z.string().min(1).max(200) })
const MAX_FAILED = 5
const WINDOW_MS = 15 * 60_000
// Hash pembanding agar waktu respons sama walau email tidak terdaftar.
const DUMMY_HASH = bcrypt.hashSync("tidak-dipakai", 12)

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  session: { strategy: "jwt", maxAge: 12 * 60 * 60 },
  pages: { signIn: "/login" },
  providers: [
    Credentials({
      credentials: { email: {}, password: {} },
      async authorize(raw) {
        const p = loginSchema.safeParse(raw)
        if (!p.success) return null
        const { email, password } = p.data
        const failed = await prisma.auditLog.count({
          where: { action: "LOGIN_FAILED", entityId: email, createdAt: { gt: new Date(Date.now() - WINDOW_MS) } },
        })
        if (failed >= MAX_FAILED) return null
        const user = await prisma.user.findUnique({ where: { email } })
        const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH)
        if (!user || !ok || !user.isActive) {
          await audit(null, "LOGIN_FAILED", "User", email)
          return null
        }
        await audit(user.id, "LOGIN", "User", user.id)
        return { id: user.id, v: user.sessionVersion }
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.sub = user.id
        token.v = (user as { v?: number }).v
      }
      return token
    },
    session({ session, token }) {
      session.user.id = token.sub!
      ;(session.user as { v?: unknown }).v = token.v
      return session
    },
  },
})

export type CurrentUser = Actor & { name: string; email: string }

/** Role, izin, dan status akun selalu dibaca dari database, bukan dari token. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const s = await auth()
  if (!s?.user?.id) return null
  const u = await prisma.user.findUnique({ where: { id: s.user.id }, include: { role: true } })
  if (!u || !u.isActive || u.sessionVersion !== (s.user as { v?: number }).v) return null
  return { id: u.id, name: u.name, email: u.email, role: u.role.name, permissions: u.role.permissions }
})

/** Untuk halaman: alihkan bila belum masuk atau tidak berhak. */
export async function requireUser(permission?: Permission): Promise<CurrentUser> {
  const u = await getCurrentUser()
  if (!u) redirect("/login")
  if (permission && !can(u, permission)) redirect("/admin/dashboard")
  return u
}

/** Untuk server action dan route handler: lempar UserError bila tidak berhak. */
export async function authorize(permission?: Permission): Promise<CurrentUser> {
  const u = await getCurrentUser()
  if (!u) throw new UserError("Sesi berakhir. Silakan masuk kembali.")
  if (permission && !can(u, permission)) throw new UserError("Anda tidak punya hak akses untuk tindakan ini.")
  return u
}
// pet ILUSTRASI MEDOKAN SEMMAPIR