import type { Prisma } from "@prisma/client"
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
  address: true, latitude: true, longitude: true, whatsapp: true,
  category: { select: { id: true, name: true, color: true } },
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
    .map((i) => ({ url: i.imageUrl, alt: i.altText || u.businessName }))
  return {
    id: u.id, slug: u.slug, businessName: u.businessName, description: u.description, rw: u.rw,
    rt: lokasi ? u.rt : null, address: lokasi ? u.address : null,
    latitude: lokasi ? u.latitude : null, longitude: lokasi ? u.longitude : null,
    isFeatured: u.isFeatured, businessStatus: u.businessStatus, category: u.category, images,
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

export async function listPublic(f: Filter, page: number) {
  const q = f.q?.trim()
  const where: Prisma.UmkmWhereInput = {
    AND: [
      PUBLIC_WHERE,
      q ? { businessName: { contains: q, mode: "insensitive" } } : {},
      f.category ? { category: { slug: f.category } } : {},
      areaWhere(f.area),
      // Filter RT bisa membuka lokasi rumah, jadi hanya mencakup yang menyetujui lokasinya tampil.
      f.area?.includes("-") ? { consents: { some: { consentType: "LOCATION", isGranted: true } } } : {},
      f.kind === "PRODUCT" || f.kind === "SERVICE" ? { products: { some: { ...PUBLIC_PRODUCT, kind: f.kind } } } : {},
    ],
  }
  const [total, rows] = await Promise.all([
    prisma.umkm.count({ where }),
    prisma.umkm.findMany({
      where, select: cardSelect, skip: (page - 1) * PER_PAGE, take: PER_PAGE,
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
  return rows.map(toCard).map((u) => ({
    slug: u.slug, name: u.businessName, address: u.address, latitude: u.latitude!, longitude: u.longitude!,
    category: u.category?.name ?? "Lainnya", color: u.category?.color ?? "#1078B0",
  }))
}

export async function getPublic(slug: string) {
  const u = await prisma.umkm.findFirst({
    where: { ...PUBLIC_WHERE, slug },
    select: {
      ...cardSelect, ownerName: true, brand: true, establishedYear: true, landmark: true,
      acceptsOnline: true, acceptsWalkIn: true, hasDelivery: true, hasPickup: true, deliveryArea: true,
      openDays: true, openTime: true, closeTime: true, paymentMethods: true,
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
    deliveryArea: u.deliveryArea, openDays: u.openDays, openTime: u.openTime, closeTime: u.closeTime,
    paymentMethods: u.paymentMethods,
    products: u.products.map((p) => toProduct(p, ok.has("PRODUCT_PHOTO"))),
  }
}

export async function listPublicProducts(f: Filter, page: number, take = PER_PAGE) {
  const q = f.q?.trim()
  const where: Prisma.ProductWhereInput = {
    ...PUBLIC_PRODUCT,
    umkm: { ...PUBLIC_WHERE, ...(f.category ? { category: { slug: f.category } } : {}) },
    ...(f.kind === "PRODUCT" || f.kind === "SERVICE" ? { kind: f.kind } : {}),
    ...(f.featured ? { isFeatured: true } : {}),
    ...(q ? { name: { contains: q, mode: "insensitive" } } : {}),
  }
  const [total, rows] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where, skip: (page - 1) * take, take, orderBy: [{ isFeatured: "desc" }, { name: "asc" }, { id: "asc" }],
      select: { ...productSelect, umkm: { select: cardSelect } },
    }),
  ])
  return {
    total,
    items: rows.map(({ umkm, ...p }) => {
      const u = toCard(umkm)
      return {
        ...toProduct(p, umkm.consents.some((c) => c.consentType === "PRODUCT_PHOTO")),
        umkm: { slug: u.slug, businessName: u.businessName, whatsapp: u.whatsapp, category: u.category?.name ?? null },
      }
    }),
  }
}
export type PublicProduct = Awaited<ReturnType<typeof listPublicProducts>>["items"][number]

export async function publicStats() {
  const [umkm, products, categories] = await Promise.all([
    prisma.umkm.count({ where: PUBLIC_WHERE }),
    prisma.product.count({ where: { ...PUBLIC_PRODUCT, umkm: PUBLIC_WHERE } }),
    prisma.category.findMany({
      where: { isActive: true }, orderBy: { name: "asc" },
      select: { id: true, name: true, slug: true, color: true, _count: { select: { umkm: { where: PUBLIC_WHERE } } } },
    }),
  ])
  return { umkm, products, categories }
}
