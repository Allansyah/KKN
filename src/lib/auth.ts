import NextAuth from "next-auth"
import Credentials from "next-auth/providers/credentials"
import bcrypt from "bcryptjs"
import { cache } from "react"
import { redirect } from "next/navigation"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { allow, blocked } from "@/lib/rate-limit"
import { audit } from "@/lib/audit"
import { UserError } from "@/lib/errors"
import { can, type Actor, type Permission } from "@/lib/permissions"
import { findLoginUser, getLoginLockUntil, loginEmailSchema } from "@/lib/login-lock"

const loginSchema = z.object({ email: loginEmailSchema, password: z.string().min(1).max(200) })
// Hash pembanding agar waktu respons sama walau email tidak terdaftar.
const DUMMY_HASH = bcrypt.hashSync("tidak-dipakai", 12)

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  session: { strategy: "jwt", maxAge: 12 * 60 * 60 },
  pages: { signIn: "/login" },
  providers: [
    Credentials({
      credentials: { email: {}, password: {} },
      async authorize(raw, request) {
        const p = loginSchema.safeParse(raw)
        if (!p.success) return null
        const { email, password } = p.data
        // Batas 30 percobaan GAGAL per IP per 15 menit, melengkapi kunci per akun: mencegah satu perangkat mencoba banyak email.
        // Login yang berhasil tidak dihitung, jadi petugas yang masuk bersamaan dari jaringan kantor tidak ikut terblokir.
        // IP dari proxy server (nginx): x-real-ip, atau entri terakhir x-forwarded-for. Entri pertama bisa dipalsukan klien.
        const ip = request?.headers.get("x-real-ip")?.trim() || request?.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() || "lokal"
        if (blocked(`login-ip:${ip}`, 30)) return null
        // `email` di sini bisa email atau nomor induk. Kunci dan catatan gagal memakai email akunnya bila ditemukan.
        const user = await findLoginUser(email)
        const key = user?.email ?? email
        if (await getLoginLockUntil(key)) return null
        const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH)
        if (!user || !ok || !user.isActive) {
          allow(`login-ip:${ip}`, 30, 15 * 60_000)
          await audit(null, "LOGIN_FAILED", "User", key)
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
const loadUser = cache(async () => {
  const s = await auth()
  if (!s?.user?.id) return null
  const u = await prisma.user.findUnique({ where: { id: s.user.id }, include: { role: true } })
  if (!u || !u.isActive || u.sessionVersion !== (s.user as { v?: number }).v) return null
  const user: CurrentUser = { id: u.id, name: u.name, email: u.email, role: u.role.name, permissions: u.role.permissions }
  return { user, sementara: u.mustChangePassword }
})

/**
 * Pengguna yang sudah masuk penuh. Akun dengan sandi sementara (dibuat atau di-reset admin) dianggap BELUM masuk:
 * semua halaman, API, dan aksi otomatis tertutup sampai sandinya diganti di /ganti-sandi.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const r = await loadUser()
  return r && !r.sementara ? r.user : null
})

/** Pengguna yang sudah masuk tetapi wajib mengganti sandi sementara. Hanya untuk /ganti-sandi dan aksinya. */
export async function getPendingUser(): Promise<CurrentUser | null> {
  const r = await loadUser()
  return r?.sementara ? r.user : null
}

/** Untuk halaman: alihkan bila belum masuk, wajib ganti sandi, atau tidak berhak. */
export async function requireUser(permission?: Permission): Promise<CurrentUser> {
  const u = await getCurrentUser()
  if (!u) redirect((await getPendingUser()) ? "/ganti-sandi" : "/login")
  if (permission && !can(u, permission)) redirect("/admin/dashboard")
  return u
}

/** Untuk server action dan route handler: lempar UserError bila tidak berhak. */
export async function authorize(permission?: Permission): Promise<CurrentUser> {
  const u = await getCurrentUser()
  if (!u) throw new UserError((await getPendingUser()) ? "Ganti dulu kata sandi sementara Anda." : "Sesi berakhir. Silakan masuk kembali.")
  if (permission && !can(u, permission)) throw new UserError("Anda tidak punya hak akses untuk tindakan ini.")
  return u
}
