import { z } from "zod"
import { SUPER_ADMIN } from "@/lib/permissions"
import { prisma } from "@/lib/prisma"

export const loginEmailSchema = z.string().trim().toLowerCase().max(200)

/** Email atau nomor induk (NIM/NIP). Tanpa "@" dianggap nomor induk. */
export const findLoginUser = (id: string) =>
  prisma.user.findUnique({ where: id.includes("@") ? { email: id } : { username: id } })

/**
 * Kunci login selalu dihitung per akun (email), apa pun yang diketik: email maupun NIM.
 * Tanpa ini, berganti-ganti email dan NIM melipatgandakan jatah tebakan.
 */
export async function loginKey(id: string): Promise<string> {
  if (id.includes("@")) return id
  return (await prisma.user.findUnique({ where: { username: id }, select: { email: true } }))?.email ?? id
}
export const MAX_LOGIN_FAILURES = 5
export const LOGIN_LOCK_MINUTES = 15

export async function getLoginLockConfig() {
  const row = await prisma.siteSetting.findUnique({ where: { key: "site" }, select: { value: true } })
  const val = (row?.value ?? {}) as {
    autoLockSession?: boolean
    maxLoginFailures?: number
    loginLockMinutes?: number
  }
  const maxFailures =
    typeof val.maxLoginFailures === "number" && val.maxLoginFailures >= 3 ? val.maxLoginFailures : MAX_LOGIN_FAILURES
  const lockMinutes =
    typeof val.loginLockMinutes === "number" && val.loginLockMinutes >= 1 ? val.loginLockMinutes : LOGIN_LOCK_MINUTES
  return {
    enabled: val.autoLockSession ?? true,
    maxFailures,
    lockMinutes,
  }
}

export async function getLoginLockUntil(email: string, now = Date.now()): Promise<number | null> {
  const cfg = await getLoginLockConfig()
  if (!cfg.enabled) return null
  const windowMs = cfg.lockMinutes * 60_000
  const events = await prisma.auditLog.findMany({
    where: { action: { in: ["LOGIN_FAILED", "LOGIN_UNLOCK"] }, entityId: email, createdAt: { gt: new Date(now - windowMs) } },
    orderBy: { createdAt: "desc" },
    take: cfg.maxFailures,
    select: { createdAt: true, action: true },
  })
  if (events.some(event => event.action === "LOGIN_UNLOCK")) return null
  const threshold = events[cfg.maxFailures - 1]
  return threshold ? threshold.createdAt.getTime() + windowMs : null
}

/** Hanya akun aktif petugas yang benar-benar sedang terkunci. */
export async function getLockedStaff(now = Date.now()) {
  const cfg = await getLoginLockConfig()
  if (!cfg.enabled) return []
  const windowMs = cfg.lockMinutes * 60_000
  const groups = await prisma.auditLog.groupBy({
    by: ["entityId"], where: { action: "LOGIN_FAILED", createdAt: { gt: new Date(now - windowMs) } },
    having: { entityId: { _count: { gte: cfg.maxFailures } } },
  })
  const emails = groups.flatMap(g => g.entityId ? [g.entityId] : [])
  if (!emails.length) return []
  const candidates = await prisma.user.findMany({
    where: { isActive: true, email: { in: emails }, role: { name: { not: SUPER_ADMIN } } },
    select: { id: true, name: true, email: true }, orderBy: { name: "asc" },
  })
  const locks = await Promise.all(candidates.map(u => getLoginLockUntil(u.email, now)))
  return candidates.filter((_, index) => locks[index] !== null)
}
