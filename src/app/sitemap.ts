import type { MetadataRoute } from "next"
import { PUBLIC_WHERE } from "@/features/publik/publik.service"
import { prisma } from "@/lib/prisma"

/** Daftar halaman untuk mesin pencari: halaman publik dan profil UMKM yang sudah terbit. */
export const dynamic = "force-dynamic"

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = (process.env.APP_URL || "http://localhost:3000").replace(/\/$/, "")
  const umkm = await prisma.umkm.findMany({ where: PUBLIC_WHERE, select: { slug: true, updatedAt: true }, orderBy: { updatedAt: "desc" } })
  const tetap = ["", "/umkm", "/produk", "/peta", "/statistik", "/tentang"].map((p) => ({
    url: base + p, changeFrequency: "weekly" as const, priority: p === "" ? 1 : 0.8,
  }))
  return [...tetap, ...umkm.map((u) => ({ url: `${base}/umkm/${u.slug}`, lastModified: u.updatedAt, changeFrequency: "monthly" as const, priority: 0.6 }))]
}
