import type { Prisma } from "@prisma/client"
import { prisma } from "@/lib/prisma"
import { PUBLIC_PRODUCT, PUBLIC_WHERE } from "@/features/publik/publik.service"
import { BUSINESS_STATUS_LABEL, LEGAL_LABEL, PUBLICATION_LABEL, VERIFICATION_LABEL, keys } from "@/lib/labels"

export type Datum = { name: string; total: number; color?: string }

export async function getStats(where: Prisma.UmkmWhereInput) {
  // "Tampil di website" memakai aturan yang sama persis dengan halaman publik, jadi angkanya selalu cocok.
  const tayang = { AND: [where, PUBLIC_WHERE] }
  const [rows, products, categories, publicTotal, publicProducts] = await Promise.all([
    prisma.umkm.findMany({
      where,
      select: {
        rw: true, rt: true, createdAt: true, verificationStatus: true, publicationStatus: true, businessStatus: true, nibStatus: true,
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
  for (const r of rows) {
    const p = petugas.get(r.enumerator.id) ?? { name: r.enumerator.name, total: 0, draft: 0, pending: 0, revision: 0, verified: 0, rejected: 0, lengkap: 0 }
    p.total++
    p[r.verificationStatus.toLowerCase() as "draft"]++
    p.lengkap += r.survey?.completenessPercentage ?? 0
    petugas.set(r.enumerator.id, p)
  }
  return {
    total: rows.length, products, categories, publicTotal, publicProducts,
    byScale: hitung((r) => r.scale?.name ?? "Belum diketahui").sort((a, b) =>
      (rows.find((x) => x.scale?.name === a.name)?.scale?.sortOrder ?? 99) - (rows.find((x) => x.scale?.name === b.name)?.scale?.sortOrder ?? 99)),
    verification: enumStat(VERIFICATION_LABEL, (r) => r.verificationStatus),
    publication: enumStat(PUBLICATION_LABEL, (r) => r.publicationStatus),
    business: enumStat(BUSINESS_STATUS_LABEL, (r) => r.businessStatus),
    nib: enumStat(LEGAL_LABEL, (r) => r.nibStatus),
    byCategory: hitung((r) => r.category?.name ?? "Belum dipilih")
      .map((d) => ({ ...d, color: warna.get(d.name) })).sort((a, b) => b.total - a.total),
    byArea: hitung((r) => (r.rw ? `RW ${r.rw}${r.rt ? ` / RT ${r.rt}` : ""}` : "Belum diisi")).sort((a, b) => a.name.localeCompare(b.name)),
    byMonth: hitung((r) => bulan.format(r.createdAt).slice(0, 7)).sort((a, b) => a.name.localeCompare(b.name)),
    byEnumerator: [...petugas.values()].map((p) => ({ ...p, lengkap: Math.round(p.lengkap / p.total) })).sort((a, b) => b.total - a.total),
  }
}
export type Stats = Awaited<ReturnType<typeof getStats>>
