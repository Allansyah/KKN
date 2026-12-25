import type { Prisma } from "@prisma/client"
import { prisma } from "@/lib/prisma"
import { PUBLIC_PRODUCT, PUBLIC_WHERE } from "@/features/publik/publik.service"
import { BUSINESS_STATUS_LABEL, LEGAL_LABEL, PUBLICATION_LABEL, VERIFICATION_LABEL, keys } from "@/lib/labels"

export type PeriodOption = { key: string; label: string }

const monthKeyFmt = new Intl.DateTimeFormat("sv-SE", { month: "2-digit", year: "numeric", timeZone: "Asia/Jakarta" })
const monthLabelFmt = new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric", timeZone: "UTC" })

export function reportPeriods(now = new Date()): { options: PeriodOption[]; currentYear: string } {
  const current = monthKeyFmt.format(now)
  const [year, month] = current.split("-").map(Number)
  const previous = new Date(Date.UTC(year, month - 2, 1)).toISOString().slice(0, 7)
  const currentYear = String(year)
  const options: PeriodOption[] = [
    { key: "all", label: `Semua Periode (${currentYear})` },
    ...[current, previous].map((key) => ({
      key,
      label: monthLabelFmt.format(new Date(`${key}-01T00:00:00Z`)),
    })),
    { key: currentYear, label: `Sepanjang ${currentYear}` },
  ]
  return { options, currentYear }
}

export type Datum = { name: string; total: number; color?: string }
export type RwRecap = {
  rw: string
  label: string
  coordinator: string
  extraCoordinators: number
  total: number
  verified: number
  published: number
  pending: number
  rate: number
  achieved: boolean
}

export async function getStats(where: Prisma.UmkmWhereInput) {
  // "Tampil di website" memakai aturan yang sama persis dengan halaman publik, jadi angkanya selalu cocok.
  const tayang = { AND: [where, PUBLIC_WHERE] }
  const [rows, products, categories, publicTotal, publicProducts] = await Promise.all([
    prisma.umkm.findMany({
      where,
      select: {
        rw: true, rt: true, createdAt: true, verificationStatus: true, publicationStatus: true, businessStatus: true,
        nibStatus: true, halalStatus: true, permitStatus: true,
        category: { select: { name: true, color: true } }, scale: { select: { name: true, sortOrder: true } }, enumerator: { select: { id: true, name: true } },
        survey: { select: { completenessPercentage: true } },
      },
    }),
    prisma.product.count({ where: { deletedAt: null, umkm: where } }),
    prisma.category.count({ where: { isActive: true } }),
    prisma.umkm.count({ where: tayang }),
    prisma.product.count({ where: { ...PUBLIC_PRODUCT, umkm: tayang } }),
  ])
  type Row = (typeof rows)[number]
  const hitung = (nama: (r: Row) => string): Datum[] => {
    const m = new Map<string, number>()
    for (const r of rows) m.set(nama(r), (m.get(nama(r)) ?? 0) + 1)
    return [...m].map(([name, total]) => ({ name, total }))
  }
  const enumStat = <T extends Record<string, string>>(label: T, ambil: (r: Row) => keyof T) =>
    keys(label).map((k) => ({ key: k, name: label[k], total: rows.filter((r) => ambil(r) === k).length }))

  const warna = new Map(rows.map((r) => [r.category?.name, r.category?.color]))
  const bulan = new Intl.DateTimeFormat("sv-SE", { year: "numeric", month: "2-digit", timeZone: "Asia/Jakarta" })
  const petugas = new Map<string, { name: string; total: number; draft: number; pending: number; revision: number; verified: number; rejected: number; lengkap: number }>()
  const rwMap = new Map<string, { total: number; verified: number; published: number; pending: number; coordinators: Map<string, number> }>()
  let nibOwned = 0
  let halalOwned = 0
  let permitOwned = 0
  let noneOwned = 0

  for (const r of rows) {
    const p = petugas.get(r.enumerator.id) ?? { name: r.enumerator.name, total: 0, draft: 0, pending: 0, revision: 0, verified: 0, rejected: 0, lengkap: 0 }
    p.total++
    p[r.verificationStatus.toLowerCase() as "draft"]++
    p.lengkap += r.survey?.completenessPercentage ?? 0
    petugas.set(r.enumerator.id, p)

    const hasNib = r.nibStatus === "OWNED"
    const hasHalal = r.halalStatus === "OWNED"
    const hasPermit = r.permitStatus === "OWNED"
    if (hasNib) nibOwned++
    if (hasHalal) halalOwned++
    if (hasPermit) permitOwned++
    if (!hasNib && !hasHalal && !hasPermit) noneOwned++

    const rwKey = r.rw?.trim() || ""
    const bucket = rwMap.get(rwKey) ?? { total: 0, verified: 0, published: 0, pending: 0, coordinators: new Map<string, number>() }
    bucket.total++
    if (r.verificationStatus === "VERIFIED") bucket.verified++
    if (r.verificationStatus === "PENDING") bucket.pending++
    if (r.publicationStatus === "PUBLISHED") bucket.published++
    const coordName = r.enumerator.name.trim()
    if (coordName) bucket.coordinators.set(coordName, (bucket.coordinators.get(coordName) ?? 0) + 1)
    rwMap.set(rwKey, bucket)
  }

  const byRw: RwRecap[] = [...rwMap.entries()]
    .map(([rwKey, b]) => {
      const sortedCoords = [...b.coordinators.entries()].sort((a, c) => c[1] - a[1] || a[0].localeCompare(c[0]))
      const coordinator = sortedCoords[0]?.[0] ?? "-"
      const extraCoordinators = Math.max(0, sortedCoords.length - 1)
      const rate = b.total > 0 ? Math.round((b.verified / b.total) * 100) : 0
      const achieved = b.verified > 0 && rate >= 80
      return {
        rw: rwKey,
        label: rwKey ? `RW ${rwKey}` : "Belum diisi",
        coordinator,
        extraCoordinators,
        total: b.total,
        verified: b.verified,
        published: b.published,
        pending: b.pending,
        rate,
        achieved,
      }
    })
    .sort((a, b) => b.total - a.total || a.label.localeCompare(b.label))

  return {
    total: rows.length, products, categories, publicTotal, publicProducts,
    byScale: hitung((r) => r.scale?.name ?? "Belum diketahui").sort((a, b) =>
      (rows.find((x) => x.scale?.name === a.name)?.scale?.sortOrder ?? 99) - (rows.find((x) => x.scale?.name === b.name)?.scale?.sortOrder ?? 99)),
    verification: enumStat(VERIFICATION_LABEL, (r) => r.verificationStatus),
    publication: enumStat(PUBLICATION_LABEL, (r) => r.publicationStatus),
    business: enumStat(BUSINESS_STATUS_LABEL, (r) => r.businessStatus),
    nib: enumStat(LEGAL_LABEL, (r) => r.nibStatus),
    legality: { nibOwned, halalOwned, permitOwned, noneOwned },
    byCategory: hitung((r) => r.category?.name ?? "Belum dipilih")
      .map((d) => ({ ...d, color: warna.get(d.name) })).sort((a, b) => b.total - a.total),
    byArea: hitung((r) => (r.rw ? `RW ${r.rw}${r.rt ? ` / RT ${r.rt}` : ""}` : "Belum diisi")).sort((a, b) => a.name.localeCompare(b.name)),
    byRw,
    byMonth: hitung((r) => bulan.format(r.createdAt).slice(0, 7)).sort((a, b) => a.name.localeCompare(b.name)),
    byEnumerator: [...petugas.values()].map((p) => ({ ...p, lengkap: Math.round(p.lengkap / p.total) })).sort((a, b) => b.total - a.total),
  }
}
export type Stats = Awaited<ReturnType<typeof getStats>>
