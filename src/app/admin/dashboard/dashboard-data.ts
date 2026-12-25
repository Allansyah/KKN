import type { Prisma } from "@prisma/client"
import { prisma } from "@/lib/prisma"
import type { Actor } from "@/lib/permissions"
import { adminWhere } from "@/features/umkm/umkm.service"
import { PUBLIC_PRODUCT, PUBLIC_WHERE } from "@/features/publik/publik.service"
import { dashboardMonth, dashboardPeriod } from "./period"

export async function dashboardData(user: Actor, period: ReturnType<typeof dashboardPeriod>) {
  const scope = adminWhere(user, {})
  const createdAt = { gte: period.start, lt: period.end }
  const cohort = { ...scope, createdAt }
  const trendRange = { gte: new Date(period.months[0].key + "-01T00:00:00+07:00"), lt: period.end }
  const cardFields = {
    id: true, businessName: true, rw: true, ownerName: true, verificationStatus: true,
    category: { select: { name: true } },
    images: { where: { imageType: { not: "BANNER" } }, orderBy: [{ imageType: "asc" }, { sortOrder: "asc" }], take: 1, select: { imageUrl: true } },
  } satisfies Prisma.UmkmSelect
  const [rows, products, publicProducts, events, waiting, others, unfinished, queueTotal] = await Promise.all([
    prisma.umkm.findMany({ where: cohort, select: { createdAt: true, rw: true, verificationStatus: true } }),
    prisma.product.findMany({ where: { deletedAt: null, umkm: scope, createdAt }, select: { createdAt: true } }),
    prisma.product.count({ where: { ...PUBLIC_PRODUCT, createdAt, umkm: { AND: [scope, PUBLIC_WHERE] } } }),
    prisma.umkm.findMany({ where: { ...scope, OR: [{ submittedAt: trendRange }, { verifiedAt: trendRange }] }, select: { submittedAt: true, verifiedAt: true } }),
    prisma.umkm.findMany({ where: { ...cohort, verificationStatus: "PENDING" }, orderBy: [{ submittedAt: "asc" }, { id: "asc" }], take: 3, select: cardFields }),
    prisma.umkm.findMany({ where: { ...cohort, verificationStatus: { not: "PENDING" } }, orderBy: [{ updatedAt: "desc" }, { id: "asc" }], take: 3, select: cardFields }),
    prisma.umkm.findMany({ where: { ...scope, enumeratorId: user.id, verificationStatus: { in: ["DRAFT", "REVISION"] } }, orderBy: { updatedAt: "desc" }, take: 6, select: { id: true, businessName: true, verificationStatus: true } }),
    prisma.umkm.count({ where: { ...scope, verificationStatus: "PENDING" } }),
  ])
  const verified = rows.filter(r => r.verificationStatus === "VERIFIED")
  const pending = rows.filter(r => r.verificationStatus === "PENDING")
  const areas = new Map<string, { rw: string; total: number; pending: number }>()
  for (const r of rows) {
    if (!r.rw) continue
    const rw = r.rw.padStart(2, "0")
    const area = areas.get(rw) ?? { rw, total: 0, pending: 0 }
    area.total++
    if (r.verificationStatus === "PENDING") area.pending++
    areas.set(rw, area)
  }
  const trend = period.months.map(month => ({ ...month, verified: 0, submitted: 0 }))
  const byMonth = new Map(trend.map(month => [month.key, month]))
  for (const event of events) {
    const v = event.verifiedAt && byMonth.get(dashboardMonth(event.verifiedAt))
    const s = event.submittedAt && byMonth.get(dashboardMonth(event.submittedAt))
    if (v) v.verified++
    if (s) s.submitted++
  }
  function buckets(entries: { createdAt: Date }[]) {
    const totals: number[] = Array(8).fill(0)
    const duration = period.end.getTime() - period.start.getTime()
    for (const entry of entries) totals[Math.floor(8 * (entry.createdAt.getTime() - period.start.getTime()) / duration)]++
    return totals
  }
  return {
    total: rows.length, verified: verified.length, products: products.length, publicProducts, pending: pending.length,
    queueTotal, bars: [buckets(verified), buckets(products), buckets(pending)], trend, unfinished,
    areas: [...areas.values()].sort((a, b) => b.total - a.total || a.rw.localeCompare(b.rw)).slice(0, 2),
    recent: [...waiting, ...others].slice(0, 3),
  }
}
