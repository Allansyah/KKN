import type { Prisma } from "@prisma/client"
import { localBusinessTime, openingStatus } from "./opening-status"
import { prisma } from "@/lib/prisma"
import { areaWhere } from "@/features/umkm/umkm.service"
import { type Filter } from "@/lib/search-params"

/**
 * Satu-satunya pintu data untuk halaman publik. Setiap bagian hanya keluar bila
 * persetujuannya diberikan; data privat tidak pernah dipilih dari database.
 */
export const PUBLIC_WHERE = {
  publicationStatus: "PUBLISHED", verificationStatus: "VERIFIED", deletedAt: null,
  consents: { some: { consentType: "PROFILE", isGranted: true } },
} satisfies Prisma.UmkmWhereInput
/** Produk tampil bila boleh ditampilkan, tidak dihapus, dan tidak sedang menunggu persetujuan. */
export const PUBLIC_PRODUCT = { isPublished: true, needsReview: false, deletedAt: null } satisfies Prisma.ProductWhereInput

const order = { orderBy: { sortOrder: "asc" } } as const
const cardSelect = {
  id: true, slug: true, businessName: true, description: true, rt: true, rw: true, isFeatured: true, businessStatus: true,
  openDays: true, openTime: true, closeTime: true, address: true, latitude: true, longitude: true, whatsapp: true,
  category: { select: { id: true, name: true, slug: true, color: true } },
  consents: { where: { isGranted: true }, select: { consentType: true } },
  images: { ...order, select: { imageUrl: true, altText: true, imageType: true } },
  products: { where: PUBLIC_PRODUCT, ...order, take: 3, select: { name: true } },
  _count: { select: { products: { where: PUBLIC_PRODUCT } } },
} satisfies Prisma.UmkmSelect
const productSelect = {
  id: true, name: true, kind: true, category: true, description: true, price: true, priceUnit: true, showPrice: true,
  variants: true, availability: true, acceptsCustomOrder: true, acceptsPreorder: true, isFeatured: true,
  images: { ...order, select: { imageUrl: true, altText: true } },
} satisfies Prisma.ProductSelect

type CardRow = Prisma.UmkmGetPayload<{ select: typeof cardSelect }>
type ProductRow = Prisma.ProductGetPayload<{ select: typeof productSelect }>

function toCard(u: CardRow) {
  const ok = new Set(u.consents.map((c) => c.consentType))
  const lokasi = ok.has("LOCATION")
  const images = u.images
    .filter((i) => ok.has(i.imageType === "PRODUCT" || i.imageType === "PACKAGING" ? "PRODUCT_PHOTO" : "BUSINESS_PHOTO"))
    .sort((a, b) => Number(b.imageType === "MAIN") - Number(a.imageType === "MAIN"))
    .map((i) => ({ url: i.imageUrl, alt: i.altText || u.businessName, type: i.imageType }))
  // Banner hanya latar halaman profil, tidak ikut galeri maupun foto kartu.
  const banner = images.find((i) => i.type === "BANNER")?.url ?? null
  return {
    id: u.id, slug: u.slug, businessName: u.businessName, description: u.description, rw: u.rw,
    openDays: u.openDays, openTime: u.openTime, closeTime: u.closeTime,
    rt: lokasi ? u.rt : null, address: lokasi ? u.address : null,
    latitude: lokasi ? u.latitude : null, longitude: lokasi ? u.longitude : null,
    isFeatured: u.isFeatured, businessStatus: u.businessStatus, category: u.category,
    images: images.filter((i) => i.type !== "BANNER").map(({ url, alt }) => ({ url, alt })), banner,
    whatsapp: ok.has("WHATSAPP") ? u.whatsapp : null,
    products: u.products.map((p) => p.name), productCount: u._count.products,
  }
}
export type PublicCard = ReturnType<typeof toCard>

function toProduct(p: ProductRow, fotoOk: boolean) {
  const { showPrice, price, priceUnit, images, ...sisa } = p
  return {
    ...sisa, price: showPrice ? price : null, priceUnit: showPrice ? priceUnit : null,
    images: fotoOk ? images.map((i) => ({ url: i.imageUrl, alt: i.altText || p.name })) : [],
  }
}

export const PER_PAGE = 12

function openNowWhere(now: Date): Prisma.UmkmWhereInput {
  const { today, yesterday, time } = localBusinessTime(now)
  const closing = prisma.umkm.fields.closeTime
  return {
    businessStatus: "ACTIVE", openTime: { not: "" }, closeTime: { not: "" },
    OR: [
      { openDays: { has: today }, openTime: { lte: time }, closeTime: { gt: time } },
      // Jadwal lintas tengah malam: malam hari ini atau kelanjutan jadwal kemarin.
      { openDays: { has: today }, openTime: { gt: closing, lte: time } },
      { openDays: { has: yesterday }, openTime: { gt: closing }, closeTime: { gt: time } },
    ],
  }
}

export async function listPublic(f: Filter, page: number, take = PER_PAGE, now = new Date()) {
  const q = f.q?.trim()
  const rw = q?.match(/^(?:rw\s*)?(\d{1,3})$/i)?.[1].padStart(2, "0")
  const where: Prisma.UmkmWhereInput = {
    AND: [
      PUBLIC_WHERE,
      q ? { OR: [
        { businessName: { contains: q, mode: "insensitive" } },
        { products: { some: { ...PUBLIC_PRODUCT, name: { contains: q, mode: "insensitive" } } } },
        ...(rw ? [{ rw }] : []),
      ] } : {},
      f.category ? { category: { slug: f.category } } : {},
      areaWhere(f.area),
      f.status === "open" ? openNowWhere(now) : {},
      // Filter RT bisa membuka lokasi rumah, jadi hanya mencakup yang menyetujui lokasinya tampil.
      f.area?.includes("-") ? { consents: { some: { consentType: "LOCATION", isGranted: true } } } : {},
      f.kind === "PRODUCT" || f.kind === "SERVICE" ? { products: { some: { ...PUBLIC_PRODUCT, kind: f.kind } } } : {},
    ],
  }
  const [total, rows] = await Promise.all([
    prisma.umkm.count({ where }),
    prisma.umkm.findMany({
      where, select: cardSelect, skip: (page - 1) * take, take,
      orderBy: f.sort === "name" ? [{ businessName: "asc" }, { id: "asc" }] : [{ publishedAt: "desc" }, { id: "asc" }],
    }),
  ])
  return { total, items: rows.map(toCard) }
}

export async function listFeatured(take: number) {
  const rows = await prisma.umkm.findMany({
    where: { ...PUBLIC_WHERE, isFeatured: true }, select: cardSelect, take, orderBy: { publishedAt: "desc" },
  })
  return rows.map(toCard)
}

/**
 * Menu Peta tampil selama titik peta masih dikumpulkan, atau masih ada UMKM yang punya titik.
 * Bila isian titik peta disembunyikan dan belum ada titik sama sekali, peta hanya akan kosong.
 */
export async function adaPeta() {
  const [isian, titik] = await Promise.all([
    prisma.surveyQuestion.findUnique({ where: { systemKey: "titikPeta" }, select: { isActive: true } }),
    prisma.umkm.count({ where: { AND: [PUBLIC_WHERE, { consents: { some: { consentType: "LOCATION", isGranted: true } } }], latitude: { not: null }, longitude: { not: null } } }),
  ])
  return (isian?.isActive ?? true) || titik > 0
}

export async function listPins() {
  const rows = await prisma.umkm.findMany({
    where: {
      AND: [PUBLIC_WHERE, { consents: { some: { consentType: "LOCATION", isGranted: true } } }],
      latitude: { not: null }, longitude: { not: null },
    },
    select: cardSelect,
  })
  const now = new Date()
  return rows.map(toCard).map((u) => ({
    slug: u.slug, name: u.businessName, status: openingStatus(u, now), rw: u.rw, image: u.images[0]?.url ?? u.banner ?? undefined, whatsapp: u.whatsapp, address: u.address, latitude: u.latitude!, longitude: u.longitude!,
    hours: u.openTime && u.closeTime ? `${u.openTime} - ${u.closeTime}` : null,
    category: u.category?.name ?? "Lainnya", color: u.category?.color ?? "#1078B0",
  }))
}

export async function getPublic(slug: string) {
  const u = await prisma.umkm.findFirst({
    where: { ...PUBLIC_WHERE, slug },
    select: {
      ...cardSelect, ownerName: true, brand: true, establishedYear: true, landmark: true,
      acceptsOnline: true, acceptsWalkIn: true, hasDelivery: true, hasPickup: true, deliveryArea: true,
      paymentMethods: true,
      socialLinks: { select: { platform: true, url: true } },
      products: { where: PUBLIC_PRODUCT, ...order, select: productSelect },
    },
  })
  if (!u) return null
  const ok = new Set(u.consents.map((c) => c.consentType))
  return {
    ...toCard(u),
    ownerName: ok.has("OWNER_NAME") ? u.ownerName : null,
    landmark: ok.has("LOCATION") ? u.landmark : null,
    socialLinks: ok.has("SOCIAL_LINKS") ? u.socialLinks : [],
    brand: u.brand, establishedYear: u.establishedYear,
    acceptsOnline: u.acceptsOnline, acceptsWalkIn: u.acceptsWalkIn, hasDelivery: u.hasDelivery, hasPickup: u.hasPickup,
    deliveryArea: u.deliveryArea,
    paymentMethods: u.paymentMethods,
    products: u.products.map((p) => toProduct(p, ok.has("PRODUCT_PHOTO"))),
  }
}

export async function listPublicProducts(f: Filter, page: number, take = PER_PAGE, now = new Date()) {
  const q = f.q?.trim()
  const rw = q?.match(/^(?:rw\s*)?(\d{1,3})$/i)?.[1].padStart(2, "0")
  const where: Prisma.ProductWhereInput = {
    AND: [
      PUBLIC_PRODUCT,
      {
        umkm: {
          AND: [
            PUBLIC_WHERE,
            f.category ? { category: { slug: f.category } } : {},
            areaWhere(f.area),
            f.area?.includes("-") ? { consents: { some: { consentType: "LOCATION", isGranted: true } } } : {},
            f.status === "open" ? openNowWhere(now) : {},
          ],
        },
      },
      f.kind === "PRODUCT" || f.kind === "SERVICE" ? { kind: f.kind } : {},
      f.featured ? { isFeatured: true } : {},
      q ? {
        OR: [
          { name: { contains: q, mode: "insensitive" } },
          { category: { contains: q, mode: "insensitive" } },
          { umkm: { businessName: { contains: q, mode: "insensitive" } } },
          { umkm: { category: { name: { contains: q, mode: "insensitive" } } } },
          ...(rw ? [{ umkm: { rw } }] : []),
        ],
      } : {},
    ],
  }
  const [total, rows] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where, skip: (page - 1) * take, take, orderBy: [{ isFeatured: "desc" }, { name: "asc" }, { id: "asc" }],
      select: {
        ...productSelect,
        umkm: {
          select: {
            ...cardSelect,
            brand: true,
            acceptsOnline: true,
            acceptsWalkIn: true,
            hasDelivery: true,
            hasPickup: true,
            deliveryArea: true,
            paymentMethods: true,
          },
        },
      },
    }),
  ])
  return {
    total,
    items: rows.map(({ umkm, ...p }) => {
      const u = toCard(umkm)
      return {
        ...toProduct(p, umkm.consents.some((c) => c.consentType === "PRODUCT_PHOTO")),
        umkm: {
          slug: u.slug, businessName: u.businessName, brand: umkm.brand, whatsapp: u.whatsapp,
          category: u.category?.name ?? null, categorySlug: u.category?.slug ?? null,
          rw: u.rw, latitude: u.latitude, longitude: u.longitude, openTime: u.openTime, closeTime: u.closeTime,
          openDays: u.openDays, businessStatus: u.businessStatus,
          acceptsOnline: umkm.acceptsOnline, acceptsWalkIn: umkm.acceptsWalkIn,
          hasDelivery: umkm.hasDelivery, hasPickup: umkm.hasPickup, deliveryArea: umkm.deliveryArea,
          paymentMethods: umkm.paymentMethods,
          image: u.images[0]?.url ?? u.banner ?? undefined,
        },
      }
    }),
  }
}
export type PublicProduct = Awaited<ReturnType<typeof listPublicProducts>>["items"][number]

/** Ambil maksimal `perCategory` foto produk publik (unik) per kategori yang menyetujui PRODUCT_PHOTO. */
export async function categoryProductPhotos(categoryIds: string[], perCategory = 10): Promise<Record<string, string[]>> {
  if (!categoryIds.length) return {}
  const rows = await prisma.product.findMany({
    where: {
      ...PUBLIC_PRODUCT,
      images: { some: {} },
      umkm: {
        AND: [
          PUBLIC_WHERE,
          { categoryId: { in: categoryIds } },
          { consents: { some: { consentType: "PRODUCT_PHOTO", isGranted: true } } },
        ],
      },
    },
    orderBy: [{ isFeatured: "desc" }, { updatedAt: "desc" }, { id: "asc" }],
    select: {
      umkm: { select: { categoryId: true } },
      images: { orderBy: { sortOrder: "asc" }, take: 1, select: { imageUrl: true } },
    },
  })
  const map: Record<string, string[]> = {}
  for (const row of rows) {
    const cid = row.umkm.categoryId
    const url = row.images[0]?.imageUrl
    if (!cid || !url) continue
    const list = (map[cid] ??= [])
    if (list.length < perCategory && !list.includes(url)) list.push(url)
  }
  return map
}

export async function publicStats() {
  const [umkm, products, rwRows, categories] = await Promise.all([
    prisma.umkm.count({ where: PUBLIC_WHERE }),
    prisma.product.count({ where: { ...PUBLIC_PRODUCT, umkm: PUBLIC_WHERE } }),
    prisma.umkm.findMany({ where: { ...PUBLIC_WHERE, rw: { not: null } }, distinct: ["rw"], select: { rw: true } }),
    prisma.category.findMany({
      where: { isActive: true }, orderBy: { name: "asc" },
      select: { id: true, name: true, slug: true, color: true, coverKey: true, _count: { select: { umkm: { where: PUBLIC_WHERE } } } },
    }),
  ])
  const rws = new Set(rwRows.map((r) => r.rw).filter(Boolean)).size
  return { umkm, products, rws, categories }
}

/**
 * Angka untuk halaman Statistik publik. Hanya menghitung UMKM yang terbit dan menyetujui profil tampil (PUBLIC_WHERE),
 * dan hanya memakai isian yang memang publik: kategori, RW, jenis penawaran, dan tanggal terbit. Tidak ada data per orang.
 */
export async function statistikPublik(now = new Date()) {
  const [umkm, perKategori, perRw, perJenis, terbit] = await Promise.all([
    prisma.umkm.count({ where: PUBLIC_WHERE }),
    prisma.category.findMany({
      where: { isActive: true },
      select: { name: true, slug: true, color: true, _count: { select: { umkm: { where: PUBLIC_WHERE } } } },
    }),
    prisma.umkm.groupBy({ by: ["rw"], where: PUBLIC_WHERE, _count: { _all: true } }),
    prisma.product.groupBy({ by: ["kind"], where: { ...PUBLIC_PRODUCT, umkm: PUBLIC_WHERE }, _count: { _all: true } }),
    prisma.umkm.findMany({ where: { ...PUBLIC_WHERE, publishedAt: { gte: new Date(now.getTime() - 370 * 86_400_000) } }, select: { publishedAt: true } }),
  ])
  // Bulan dihitung dalam WIB, bukan zona waktu server (biasanya UTC).
  const ym = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" }).slice(0, 7)
  const [th, bl] = ym(now).split("-").map(Number)
  const bulan = Array.from({ length: 12 }, (_, i) => {
    const d = new Date(Date.UTC(th, bl - 12 + i, 15))
    return { key: ym(d), label: d.toLocaleDateString("id-ID", { month: "short", year: "2-digit", timeZone: "Asia/Jakarta" }), jumlah: 0 }
  })
  for (const u of terbit) {
    const b = bulan.find((x) => x.key === ym(u.publishedAt!))
    if (b) b.jumlah++
  }
  const jenis = Object.fromEntries(perJenis.map((j) => [j.kind, j._count._all])) as Partial<Record<"PRODUCT" | "SERVICE", number>>
  return {
    umkm,
    produk: jenis.PRODUCT ?? 0,
    jasa: jenis.SERVICE ?? 0,
    kategori: perKategori.map((k) => ({ name: k.name, slug: k.slug, color: k.color, jumlah: k._count.umkm }))
      .filter((k) => k.jumlah > 0).sort((a, b) => b.jumlah - a.jumlah || a.name.localeCompare(b.name, "id")),
    rw: perRw.filter((r) => r.rw).map((r) => ({ rw: r.rw!, jumlah: r._count._all })).sort((a, b) => a.rw.localeCompare(b.rw)),
    tanpaRw: perRw.find((r) => !r.rw)?._count._all ?? 0,
    bulan: bulan.map(({ label, jumlah }) => ({ label, jumlah })),
  }
}
