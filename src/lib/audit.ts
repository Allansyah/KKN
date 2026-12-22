import type { Prisma } from "@prisma/client"
import { prisma } from "@/lib/prisma"

type Db = Prisma.TransactionClient

export function audit(
  userId: string | null, action: string, entityType: string, entityId: string | null,
  metadata?: Prisma.InputJsonObject, db: Db = prisma,
) {
  return db.auditLog.create({ data: { userId, action, entityType, entityId, metadata } })
}
