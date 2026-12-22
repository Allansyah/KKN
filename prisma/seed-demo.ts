/**
 * Data DEMO untuk development. Semua baris bertanda isDemo dan namanya diawali "[DEMO]".
 * Hapus dengan: npm run db:demo:hapus
 */
import sharp from "sharp"
import { prisma } from "../src/lib/prisma"
import { saveImage } from "../src/lib/storage"
import { emptyProduct, EMPTY_UMKM, type ProductForm, type UmkmForm } from "../src/features/umkm/umkm.schema"
import { DEFAULT_SETTINGS, getSettings } from "../src/features/pengaturan/pengaturan.schema"
import { publishUmkm, reviewUmkm, submitUmkm } from "../src/features/verifikasi/verifikasi.service"
import { cleanupImages, saveUmkm } from "../src/features/umkm/umkm.service"

async function hapus() {
  const where = { umkm: { isDemo: true } }
  const foto = [
    ...(await prisma.businessImage.findMany({ where })), ...(await prisma.productImage.findMany({ where: { product: where } })),
  ].map((i) => i.storageKey)
  const { count } = await prisma.umkm.deleteMany({ where: { isDemo: true } })
  await cleanupImages(foto)
  console.log(`${count} UMKM demo dihapus.`)
}

async function foto(teks: string, warna: string) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800"><rect width="1200" height="800" fill="${warna}"/><circle cx="980" cy="180" r="260" fill="#fff" opacity=".12"/><circle cx="160" cy="700" r="320" fill="#fff" opacity=".1"/><text x="70" y="420" font-family="Helvetica,Arial" font-size="76" font-weight="700" fill="#fff">${teks}</text><text x="70" y="490" font-family="Helvetica,Arial" font-size="36" fill="#fff">Gambar contoh</text></svg>`
  return { ...(await saveImage(await sharp(Buffer.from(svg)).png().toBuffer())), altText: "" }
}

const DATA: { nama: string; kat: string; warna: string; rt: string; rw: string; lat: number; lng: number; produk: [string, number, string][]; sampai: "DRAFT" | "PENDING" | "VERIFIED" | "PUBLISHED"; unggulan?: boolean; tanpaLokasi?: boolean; jasa?: boolean }[] = [
  { nama: "Dapur Contoh", kat: "Kuliner dan makanan", warna: "#C2541B", rt: "02", rw: "01", lat: -7.3052, lng: 112.7831, produk: [["Nasi campur", 15000, "porsi"], ["Sambal botol", 25000, "botol"]], sampai: "PUBLISHED", unggulan: true },
  { nama: "Es Contoh Segar", kat: "Minuman", warna: "#1F7A8C", rt: "01", rw: "03", lat: -7.3079, lng: 112.7868, produk: [["Es kopi susu", 12000, "gelas"]], sampai: "PUBLISHED", unggulan: true },
  { nama: "Jahit Contoh Rapi", kat: "Fashion dan pakaian", warna: "#8E3B7A", rt: "04", rw: "02", lat: -7.3101, lng: 112.7822, produk: [["Jahit seragam", 120000, "setel"]], sampai: "PUBLISHED", jasa: true },
  { nama: "Anyaman Contoh", kat: "Kerajinan", warna: "#9A6B16", rt: "03", rw: "05", lat: -7.3036, lng: 112.7889, produk: [["Tas anyam", 85000, "pcs"]], sampai: "PUBLISHED", tanpaLokasi: true },
  { nama: "Servis Contoh", kat: "Jasa", warna: "#2F5DA8", rt: "02", rw: "04", lat: -7.3088, lng: 112.7801, produk: [["Servis AC", 75000, "unit"]], sampai: "VERIFIED", jasa: true },
  { nama: "Kue Contoh", kat: "Kuliner dan makanan", warna: "#C2541B", rt: "05", rw: "03", lat: -7.3066, lng: 112.7842, produk: [["Kue lapis", 3000, "potong"]], sampai: "PENDING" },
  { nama: "Toko Contoh Baru", kat: "Perdagangan", warna: "#176B45", rt: "", rw: "", lat: -7.3066, lng: 112.7842, produk: [], sampai: "DRAFT" },
]

async function main() {
  if (process.env.NODE_ENV === "production") throw new Error("Data demo tidak boleh dibuat di production.")
  await hapus()
  if (process.argv.includes("--hapus")) return
  const admin = await prisma.user.findFirst({ where: { role: { name: "SUPER_ADMIN" }, isActive: true }, include: { role: true } })
  if (!admin) throw new Error("Jalankan npm run db:seed dulu.")
  const user = { id: admin.id, role: admin.role.name, permissions: admin.role.permissions }
  const criteria = (await getSettings()).criteria ?? DEFAULT_SETTINGS.criteria
  for (const [n, d] of DATA.entries()) {
    const id = crypto.randomUUID()
    const kat = await prisma.category.findUniqueOrThrow({ where: { name: d.kat } })
    const lengkap = d.sampai !== "DRAFT"
    const products: ProductForm[] = await Promise.all(d.produk.map(async ([name, price, priceUnit], i) => ({
      ...emptyProduct(), name, price, priceUnit, showPrice: true, kind: d.jasa ? "SERVICE" as const : "PRODUCT" as const, isFeatured: i === 0, description: "Produk contoh untuk keperluan demo.", images: [await foto(name, d.warna)],
    })))
    const values: UmkmForm = {
      ...EMPTY_UMKM, businessName: `[DEMO] ${d.nama}`, categoryId: kat.id, rt: d.rt, rw: d.rw, products,
      ...(lengkap ? {
        ownerName: "Pemilik Contoh", privatePhone: `0800000001${n}0`, whatsapp: `0800000002${n}0`, address: "Alamat contoh", latitude: d.lat, longitude: d.lng,
        description: "Usaha contoh untuk memperlihatkan tampilan website. Bukan usaha sungguhan.", acceptsWalkIn: true, openDays: ["Senin", "Selasa", "Rabu", "Kamis", "Jumat"], openTime: "08:00", closeTime: "17:00", paymentMethods: ["Tunai", "QRIS"],
        nibStatus: (["NONE", "OWNED", "IN_PROGRESS"] as const)[n % 3], images: [{ ...(await foto(d.nama, d.warna)), imageType: "MAIN" as const }],
        consents: { PROFILE: true, BUSINESS_PHOTO: true, PRODUCT_PHOTO: true, WHATSAPP: true, SOCIAL_LINKS: true, LOCATION: !d.tanpaLokasi, OWNER_NAME: false, ADMIN_DATA: true },
      } : {}),
    }
    const { revision } = await saveUmkm(user, id, values, 0, crypto.randomUUID())
    await prisma.umkm.update({ where: { id }, data: { isDemo: true, isFeatured: !!d.unggulan } })
    if (lengkap) await submitUmkm(user, id)
    if (d.sampai === "VERIFIED" || d.sampai === "PUBLISHED") await reviewUmkm(user, id, { decision: "VERIFIED", notes: "Data demo", revision })
    if (d.sampai === "PUBLISHED") await publishUmkm(user, id, criteria)
  }
  console.log(`${DATA.length} UMKM demo dibuat.`)
}

main().catch((e) => { console.error(e); process.exitCode = 1 }).finally(() => prisma.$disconnect())
