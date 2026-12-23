import { z } from "zod"
import { prisma } from "@/lib/prisma"

export const loginEmailSchema = z.string().trim().toLowerCase().max(200)
export const MAX_LOGIN_FAILURES = 5
export const LOGIN_LOCK_MINUTES = 15
const windowMs = LOGIN_LOCK_MINUTES * 60_000

export async function getLoginLockUntil(email: string, now = Date.now()): Promise<number | null> {
  const failures = await prisma.auditLog.findMany({
    where: { action: "LOGIN_FAILED", entityId: email, createdAt: { gt: new Date(now - windowMs) } },
    orderBy: { createdAt: "desc" },
    take: MAX_LOGIN_FAILURES,
    select: { createdAt: true },
  })
  const threshold = failures[MAX_LOGIN_FAILURES - 1]
  return threshold ? threshold.createdAt.getTime() + windowMs : null
}
