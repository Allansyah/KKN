import { Prisma } from "@prisma/client"
import { prisma } from "@/lib/prisma"
import type { Filter } from "@/lib/search-params"
import { audit } from "@/lib/audit"
import { ConflictError, UserError } from "@/lib/errors"
import { normalizePhone, slugify } from "@/lib/format"
import { CONSENT_TEXT, CONSENT_VERSION, PLATFORM_LABEL, keys } from "@/lib/labels"
import { can, canEditUmkm, needsProductReview, type Actor } from "@/lib/permissions"
import { deleteImage, imageUrl } from "@/lib/storage"
import { completeness, EMPTY_UMKM, fotoJawaban, terjawab, type AnswerValue, type ProductForm, type UmkmForm } from "@/features/umkm/umkm.schema"

const imgOrder = { orderBy: { sortOrder: "asc" } } as const
export const umkmInclude = {
  images: imgOrder,
  products: { where: { deletedAt: null }, orderBy: { sortOrder: "asc" }, include: { images: imgOrder } },
  socialLinks: true, consents: true, survey: true, assistance: true, answers: true,
} satisfies Prisma.UmkmInclude
type Full = Prisma.UmkmGetPayload<{ include: typeof umkmInclude }>
type FullProduct = Full["products"][number]

export const toProductForm = (p: FullProduct): ProductForm => ({
  id: p.id, name: p.name, kind: p.kind, category: p.category ?? "", description: p.description ?? "",
  price: p.price, priceUnit: p.priceUnit ?? "", showPrice: p.showPrice, variants: p.variants.join(", "),
  availability: p.availability, acceptsCustomOrder: p.acceptsCustomOrder, acceptsPreorder: p.acceptsPreorder,
  isFeatured: p.isFeatured, isPublished: p.isPublished,
  images: p.images.map((i) => ({ key: i.storageKey, url: i.imageUrl, altText: i.altText ?? "" })),
})

export function toForm(u: Full): UmkmForm {
  return {
    businessName: u.businessName, ownerName: u.ownerName ?? "", privatePhone: u.privatePhone ?? "",
    categoryId: u.categoryId ?? "", establishedYear: u.establishedYear,
    scaleId: u.scaleId ?? "", onlineReady: u.onlineReady === null ? "" : u.onlineReady ? "YA" : "BELUM",
    brand: u.brand ?? "", description: u.description ?? "", businessStatus: u.businessStatus,
    address: u.address ?? "", rt: u.rt ?? "", rw: u.rw ?? "", kelurahan: u.kelurahan, kecamatan: u.kecamatan,
    city: u.city, landmark: u.landmark ?? "", latitude: u.latitude, longitude: u.longitude, isHomeBased: u.isHomeBased,
    nibStatus: u.nibStatus, nibNumber: u.nibNumber ?? "", halalStatus: u.halalStatus, permitStatus: u.permitStatus,
    otherCertification: u.otherCertification ?? "",
    products: u.products.map(toProductForm),
    whatsapp: u.whatsapp ?? "", altPhone: u.altPhone ?? "", acceptsOnline: u.acceptsOnline,
    acceptsWalkIn: u.acceptsWalkIn, hasDelivery: u.hasDelivery, hasPickup: u.hasPickup,
    deliveryArea: u.deliveryArea ?? "", openDays: u.openDays, openTime: u.openTime ?? "", closeTime: u.closeTime ?? "",
    paymentMethods: u.paymentMethods,
    social: { ...EMPTY_UMKM.social, ...Object.fromEntries(u.socialLinks.map((s) => [s.platform, s.url])) },
    images: u.images.map((i) => ({ key: i.storageKey, url: i.imageUrl, altText: i.altText ?? "", imageType: i.imageType })),
    challenges: u.survey?.challenges ?? "", hopes: u.survey?.hopes ?? "", notes: u.survey?.notes ?? "",
    assistance: u.assistance.map((a) => a.assistanceType),
    answers: Object.fromEntries(u.answers.map((a) => [a.questionId, a.value as AnswerValue])),
    consents: { ...EMPTY_UMKM.consents, ...Object.fromEntries(u.consents.map((c) => [c.consentType, c.isGranted])) },
  }
}

const kosong = (s: string) => s || null
const nomor = (s: string) => (s ? normalizePhone(s) : null)
const duaDigit = (s: string) => (s ? s.padStart(2, "0") : null)

function scalars(d: UmkmForm) {
  return {
    businessName: d.businessName, brand: kosong(d.brand), ownerName: kosong(d.ownerName),
    privatePhone: nomor(d.privatePhone), categoryId: kosong(d.categoryId),
    scaleId: kosong(d.scaleId), onlineReady: d.onlineReady === "" ? null : d.onlineReady === "YA",
    description: kosong(d.description), establishedYear: d.establishedYear, businessStatus: d.businessStatus,
    address: kosong(d.address), rt: duaDigit(d.rt), rw: duaDigit(d.rw),
    kelurahan: d.kelurahan || EMPTY_UMKM.kelurahan, kecamatan: d.kecamatan || EMPTY_UMKM.kecamatan,
    city: d.city || EMPTY_UMKM.city, landmark: kosong(d.landmark), latitude: d.latitude, longitude: d.longitude,
    isHomeBased: d.isHomeBased,
    nibStatus: d.nibStatus, nibNumber: d.nibStatus === "OWNED" ? kosong(d.nibNumber) : null,
    halalStatus: d.halalStatus, permitStatus: d.permitStatus, otherCertification: kosong(d.otherCertification),
    whatsapp: nomor(d.whatsapp), altPhone: nomor(d.altPhone), acceptsOnline: d.acceptsOnline,
    acceptsWalkIn: d.acceptsWalkIn, hasDelivery: d.hasDelivery, hasPickup: d.hasPickup,
    deliveryArea: kosong(d.deliveryArea), openDays: d.openDays, openTime: kosong(d.openTime),
    closeTime: kosong(d.closeTime), paymentMethods: d.paymentMethods,
  }
}

/** Simpan satu produk beserta fotonya di dalam transaksi. */
/** `tinjau`: produk yang baru dibuat menunggu persetujuan dulu sebelum tampil (lihat needsProductReview). */
export async function writeProduct(tx: Prisma.TransactionClient, umkmId: string, p: ProductForm, sortOrder?: number, tinjau = false) {
  const data = {
    name: p.name, kind: p.kind, category: kosong(p.category), description: kosong(p.description),
    price: p.price, priceUnit: kosong(p.priceUnit), showPrice: p.showPrice,
    variants: p.variants.split(",").map((s) => s.trim()).filter(Boolean),
    availability: p.availability, acceptsCustomOrder: p.acceptsCustomOrder, acceptsPreorder: p.acceptsPreorder,
    isFeatured: p.isFeatured, isPublished: p.isPublished, deletedAt: null,
    ...(sortOrder === undefined ? {} : { sortOrder }),
  }
  const ada = await tx.product.findUnique({ where: { id: p.id }, select: { umkmId: true } })
  if (ada && ada.umkmId !== umkmId) throw new UserError("Produk tidak cocok dengan UMKM ini.")
  if (ada) await tx.product.update({ where: { id: p.id }, data })
  else await tx.product.create({ data: { ...data, id: p.id, umkmId, needsReview: tinjau } })
  await tx.productImage.deleteMany({ where: { productId: p.id } })
  await tx.productImage.createMany({
    data: p.images.map((i, n) => ({
      productId: p.id, storageKey: i.key, imageUrl: imageUrl(i.key), altText: kosong(i.altText), sortOrder: n,
    })),
  })
}

/** Hapus file yang tidak lagi dirujuk data mana pun. */
export async function cleanupImages(keysLama: string[]) {
  const site = await prisma.siteSetting.findUnique({ where: { key: "site" }, select: { value: true } })
  const siteVal = (site?.value as { aboutPhotoKey?: string; heroPhotoKey?: string } | null) ?? {}
  const sitePhotos = new Set([siteVal.aboutPhotoKey, siteVal.heroPhotoKey].filter(Boolean))
  for (const key of new Set(keysLama)) {
    if (!key || sitePhotos.has(key)) continue
    const [a, b, c, d] = await Promise.all([
      prisma.businessImage.count({ where: { storageKey: key } }),
      prisma.productImage.count({ where: { storageKey: key } }),
      prisma.surveyAnswer.count({ where: { imageKeys: { has: key } } }),
      prisma.category.count({ where: { coverKey: key } }),
    ])
    if (a + b + c + d === 0) await deleteImage(key).catch((e) => console.error("Gagal menghapus foto", key, e))
  }
}

const AUDIT_MERGE_MS = 10 * 60_000

export async function saveUmkm(
  user: Actor, id: string, d: UmkmForm, baseRevision: number | null, clientKey: string,
): Promise<{ revision: number }> {
  const lama = await prisma.umkm.findUnique({ where: { id }, include: umkmInclude })
  if (lama ? !canEditUmkm(user, lama) : !can(user, "umkm.create")) {
    throw new UserError("Data ini tidak dapat Anda ubah.")
  }
  // baseRevision null = pengguna secara sadar memilih menimpa. clientKey sama = kiriman ulang setelah respons hilang.
  if (lama && baseRevision !== null && baseRevision !== lama.revision && lama.lastClientKey !== clientKey) {
    throw new ConflictError()
  }
  if (d.categoryId && !(await prisma.category.findUnique({ where: { id: d.categoryId } }))) {
    throw new UserError("Kategori tidak ditemukan.")
  }
  if (d.scaleId && !(await prisma.businessScale.findUnique({ where: { id: d.scaleId } }))) {
    throw new UserError("Skala usaha tidak ditemukan.")
  }
  const jawaban = await answerRows(d.answers)
  const data = scalars(d)
  const revision = (lama?.revision ?? 0) + 1

  await prisma.$transaction(async (tx) => {
    const umum = {
      ...data, updatedById: user.id, revision, lastClientKey: clientKey,
      // slug dibekukan setelah pernah terbit supaya QR dan tautan yang beredar tetap berlaku
      ...(lama?.publishedAt ? {} : { slug: `${slugify(d.businessName)}-${id.slice(0, 6)}` }),
    }
    if (lama) {
      const r = await tx.umkm.updateMany({
        where: { id, revision: lama.revision, verificationStatus: lama.verificationStatus, deletedAt: null }, data: umum,
      })
      if (!r.count) throw new ConflictError()
    } else {
      await tx.umkm.create({ data: { ...umum, slug: umum.slug!, id, enumeratorId: user.id } })
    }

    await tx.businessImage.deleteMany({ where: { umkmId: id } })
    await tx.businessImage.createMany({
      data: d.images.map((i, n) => ({
        umkmId: id, storageKey: i.key, imageUrl: imageUrl(i.key), imageType: i.imageType, altText: kosong(i.altText), sortOrder: n,
      })),
    })
    // Sama seperti tambah produk dari halaman Produk: produk baru di UMKM yang sudah tayang menunggu persetujuan.
    const tinjau = lama ? needsProductReview(user, lama) : false
    for (const [n, p] of d.products.entries()) await writeProduct(tx, id, p, n, tinjau)
    await tx.product.updateMany({
      where: { umkmId: id, deletedAt: null, id: { notIn: d.products.map((p) => p.id) } }, data: { deletedAt: new Date() },
    })

    await tx.businessSocialLink.deleteMany({ where: { umkmId: id } })
    await tx.businessSocialLink.createMany({
      data: keys(PLATFORM_LABEL).filter((p) => d.social[p]).map((platform) => ({ umkmId: id, platform, url: d.social[platform] })),
    })

    for (const consentType of keys(CONSENT_TEXT)) {
      const isGranted = d.consents[consentType]
      const c = lama?.consents.find((x) => x.consentType === consentType)
      if (c ? c.isGranted === isGranted : !isGranted) continue
      const isi = { isGranted, consentVersion: CONSENT_VERSION, recordedById: user.id, recordedAt: new Date() }
      await tx.businessConsent.upsert({
        where: { umkmId_consentType: { umkmId: id, consentType } }, update: isi, create: { umkmId: id, consentType, ...isi },
      })
    }

    await tx.assistanceRequest.deleteMany({ where: { umkmId: id, status: "OPEN", assistanceType: { notIn: d.assistance } } })
    await tx.assistanceRequest.createMany({
      data: d.assistance.map((assistanceType) => ({ umkmId: id, assistanceType })), skipDuplicates: true,
    })

    const survei = {
      challenges: kosong(d.challenges), hopes: kosong(d.hopes), notes: kosong(d.notes), completenessPercentage: completeness(d),
    }
    await tx.businessSurvey.upsert({ where: { umkmId: id }, update: survei, create: { umkmId: id, ...survei } })

    // Hanya jawaban pertanyaan aktif yang diubah; jawaban pertanyaan nonaktif tetap tersimpan apa adanya.
    await tx.surveyAnswer.deleteMany({ where: { umkmId: id, questionId: { in: jawaban.kosong } } })
    for (const a of jawaban.isi) {
      await tx.surveyAnswer.upsert({
        where: { umkmId_questionId: { umkmId: id, questionId: a.questionId } },
        update: { value: a.value, imageKeys: a.imageKeys }, create: { umkmId: id, ...a },
      })
    }
    await auditSave(tx, user.id, id, lama ? changedFields(toForm(lama), d) : null, d.businessName)
  }, { timeout: 20_000 })

  if (lama) {
    const dulu = [...[...lama.images, ...lama.products.flatMap((p) => p.images)].map((i) => i.storageKey), ...lama.answers.flatMap((a) => a.imageKeys)]
    const kini = new Set([...d.images, ...d.products.flatMap((p) => p.images), ...fotoJawaban(d.answers)].map((i) => i.key))
    // Foto milik produk yang dihapus (soft delete) masih dirujuk database, jadi tidak ikut terhapus.
    await cleanupImages(dulu.filter((k) => !kini.has(k)))
  }
  return { revision }
}

/**
 * Cocokkan jawaban dengan pertanyaan aktif dan jenisnya. Jawaban untuk pertanyaan yang tidak dikenal atau
 * nonaktif diabaikan, sehingga klien tidak bisa menyelipkan data lain.
 */
async function answerRows(answers: Record<string, AnswerValue>) {
  const ids = Object.keys(answers)
  const qs = ids.length ? await prisma.surveyQuestion.findMany({ where: { id: { in: ids }, isActive: true, systemKey: null } }) : []
  const isi: { questionId: string; value: Prisma.InputJsonValue; imageKeys: string[] }[] = []
  const kosong: string[] = []
  for (const q of qs) {
    const v = answers[q.id]
    if (!terjawab(v)) { kosong.push(q.id); continue }
    const salah = () => { throw new UserError(`Jawaban "${q.label}" tidak sesuai jenisnya.`) }
    if (q.type === "PHOTO") {
      if (!Array.isArray(v) || v.some((x) => typeof x !== "object")) salah()
      const foto = (v as { key: string; altText: string }[]).map((x) => ({ key: x.key, url: imageUrl(x.key), altText: x.altText }))
      isi.push({ questionId: q.id, value: foto, imageKeys: foto.map((x) => x.key) })
    } else if (q.type === "MULTI_CHOICE") {
      if (!Array.isArray(v) || v.some((x) => typeof x !== "string" || !q.options.includes(x))) salah()
      isi.push({ questionId: q.id, value: v as string[], imageKeys: [] })
    } else {
      if (typeof v !== "string") salah()
      const t = (v as string).trim()
      if (q.type === "NUMBER" && !Number.isFinite(Number(t.replace(",", ".")))) throw new UserError(`Jawaban "${q.label}" harus angka.`)
      if (q.type === "SINGLE_CHOICE" && !q.options.includes(t)) salah()
      if (q.type === "YES_NO" && t !== "Ya" && t !== "Tidak") salah()
      isi.push({ questionId: q.id, value: t, imageKeys: [] })
    }
  }
  return { isi, kosong }
}

/** Nama kolom yang berubah. Nilainya sengaja tidak dicatat karena sebagian bersifat pribadi. */
function changedFields(a: UmkmForm, b: UmkmForm): string[] {
  return keys(a).flatMap((k) => {
    if (JSON.stringify(a[k]) === JSON.stringify(b[k])) return []
    if (k !== "consents") return [k]
    return keys(CONSENT_TEXT).filter((c) => a.consents[c] !== b.consents[c]).map((c) => `consent.${c}=${b.consents[c]}`)
  })
}

/** Autosave yang beruntun digabung menjadi satu catatan per 10 menit agar audit log tetap terbaca. */
async function auditSave(tx: Prisma.TransactionClient, userId: string, id: string, fields: string[] | null, name: string) {
  if (!fields) return audit(userId, "UMKM_CREATE", "Umkm", id, { name }, tx)
  if (!fields.length) return
  const akhir = await tx.auditLog.findFirst({ where: { entityId: id, entityType: "Umkm" }, orderBy: { createdAt: "desc" } })
  if (akhir?.action === "UMKM_UPDATE" && akhir.userId === userId && Date.now() - akhir.createdAt.getTime() < AUDIT_MERGE_MS) {
    const lama = ((akhir.metadata as { fields?: string[] } | null)?.fields) ?? []
    return tx.auditLog.update({ where: { id: akhir.id }, data: { metadata: { name, fields: [...new Set([...lama, ...fields])] } } })
  }
  return audit(userId, "UMKM_UPDATE", "Umkm", id, { name, fields }, tx)
}

const pilih = <const T extends string>(v: string | undefined, dari: readonly T[]) => dari.find((x) => x === v)

/** "03" = seluruh RW 03, "03-02" = RW 03 RT 02 */
export function areaWhere(area?: string): Prisma.UmkmWhereInput {
  const m = area?.match(/^(\d{2,3})(?:-(\d{2,3}))?$/)
  return m ? { rw: m[1], ...(m[2] ? { rt: m[2] } : {}) } : {}
}

function hari(s: string | undefined, akhir = false) {
  if (!s || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return undefined
  const d = new Date(`${s}T${akhir ? "23:59:59.999" : "00:00:00"}+07:00`)
  return Number.isNaN(d.getTime()) ? undefined : d
}

/** Filter bersama untuk tabel admin, laporan, dan ekspor. Cakupan data mengikuti hak akses pengguna. */
export function adminWhere(user: Actor, f: Filter): Prisma.UmkmWhereInput {
  const semua = can(user, "umkm.viewAll") || can(user, "umkm.editAll")
  const q = f.q?.trim()
  return {
    AND: [
      semua ? {} : { enumeratorId: user.id },
      { deletedAt: f.trash === "1" && can(user, "umkm.delete") ? { not: null } : null },
      f.enumerator ? { enumeratorId: f.enumerator } : {},
      f.category ? { categoryId: f.category } : {},
      f.featured === "1" ? { isFeatured: true } : {},
      areaWhere(f.area),
      {
        verificationStatus: pilih(f.verification, ["DRAFT", "PENDING", "REVISION", "VERIFIED", "REJECTED"]),
        publicationStatus: pilih(f.publication, ["UNPUBLISHED", "PUBLISHED", "HIDDEN"]),
        createdAt: { gte: hari(f.from), lte: hari(f.to, true) },
      },
      q ? { OR: [
        { businessName: { contains: q, mode: "insensitive" } },
        { ownerName: { contains: q, mode: "insensitive" } },
      ] } : {},
    ],
  }
}

export async function areaOptions(where: Prisma.UmkmWhereInput, denganRt = true) {
  const rows = await prisma.umkm.groupBy({ by: ["rw", "rt"], where: { ...where, rw: { not: null } }, orderBy: [{ rw: "asc" }, { rt: "asc" }] })
  const opsi: { value: string; label: string }[] = []
  for (const r of rows) {
    if (!opsi.some((o) => o.value === r.rw)) opsi.push({ value: r.rw!, label: `RW ${r.rw}` })
    if (denganRt && r.rt) opsi.push({ value: `${r.rw}-${r.rt}`, label: `RW ${r.rw} / RT ${r.rt}` })
  }
  return opsi
}

/** Peringatan (bukan blokir): nomor kontak atau nama usaha sama. */
export function findDuplicates(u: { id: string; businessName: string; privatePhone: string | null; whatsapp: string | null }) {
  const telp = [u.privatePhone, u.whatsapp].filter((x): x is string => !!x)
  return prisma.umkm.findMany({
    where: {
      id: { not: u.id }, deletedAt: null,
      OR: [
        { businessName: { equals: u.businessName, mode: "insensitive" } },
        ...(telp.length ? [{ privatePhone: { in: telp } }, { whatsapp: { in: telp } }] : []),
      ],
    },
    select: { id: true, businessName: true, enumerator: { select: { name: true } } }, take: 5,
  })
}
