/**
 * Data DEMO untuk development. Semua baris bertanda isDemo dan namanya diawali "[DEMO]".
 * Hapus dengan: npm run db:demo:hapus
 */
import fs from "fs/promises"
import path from "path"
import sharp from "sharp"
import { prisma } from "../src/lib/prisma"
import { saveImage } from "../src/lib/storage"
import { emptyProduct, EMPTY_UMKM, type ProductForm, type UmkmForm } from "../src/features/umkm/umkm.schema"
import { DEFAULT_SETTINGS, getSettings } from "../src/features/pengaturan/pengaturan.schema"
import { publishUmkm, reviewUmkm, submitUmkm } from "../src/features/verifikasi/verifikasi.service"
import { cleanupImages, saveUmkm } from "../src/features/umkm/umkm.service"

const DEMO_ASSETS = path.join(process.cwd(), "prisma", "demo-assets")

function slugifyAsset(value: string) {
  return value.toLowerCase().replace(/^\[demo\]\s*/i, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")
}

async function assetFoto(folder: "logos" | "banners" | "gallery" | "products", name: string, altText: string) {
  const filePath = path.join(DEMO_ASSETS, folder, `${slugifyAsset(name)}.webp`)
  const buf = await fs.readFile(filePath).catch(() => null)
  if (!buf) return null
  return { ...(await saveImage(buf)), altText }
}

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
  { nama: "Dapur Contoh", kat: "Kuliner dan makanan", warna: "#C2541B", rt: "02", rw: "01", lat: -7.3052, lng: 112.7831, produk: [["Botok tempe", 6000, "bungkus"], ["Sambal pencit", 20000, "botol"]], sampai: "PUBLISHED", unggulan: true },
  { nama: "Es Contoh Segar", kat: "Minuman", warna: "#1F7A8C", rt: "01", rw: "03", lat: -7.3079, lng: 112.7868, produk: [["Es rosela", 8000, "gelas"]], sampai: "PUBLISHED", unggulan: true },
  { nama: "Busana Contoh", kat: "Fashion dan pakaian", warna: "#8E3B7A", rt: "04", rw: "02", lat: -7.3101, lng: 112.7822, produk: [["Rok lilit batik", 95000, "pcs"]], sampai: "PUBLISHED" },
  { nama: "Anyaman Contoh", kat: "Kerajinan", warna: "#9A6B16", rt: "03", rw: "05", lat: -7.3036, lng: 112.7889, produk: [["Kipas tangan", 15000, "pcs"]], sampai: "PUBLISHED", tanpaLokasi: true },
  { nama: "Setrika Contoh", kat: "Jasa", warna: "#2F5DA8", rt: "02", rw: "04", lat: -7.3088, lng: 112.7801, produk: [["Setrika pakaian", 7000, "kg"]], sampai: "VERIFIED", jasa: true },
  { nama: "Lauk Contoh", kat: "Kuliner dan makanan", warna: "#C2541B", rt: "05", rw: "03", lat: -7.3066, lng: 112.7842, produk: [["Pepes tongkol", 12000, "bungkus"]], sampai: "PENDING" },
  { nama: "Toko Contoh Baru", kat: "Perdagangan", warna: "#176B45", rt: "", rw: "", lat: -7.3066, lng: 112.7842, produk: [], sampai: "DRAFT" },
  {
    nama: "Dapur Rantang Semampir", kat: "Kuliner dan makanan", warna: "#C2541B",
    rt: "03", rw: "01", lat: -7.3056, lng: 112.7845, sampai: "PUBLISHED",
    produk: [
      ["Nasi ayam bumbu rujak", 22000, "porsi"],
      ["Lontong balap", 15000, "porsi"],
      ["Rawon daging", 28000, "porsi"],
      ["Pecel pincuk", 14000, "porsi"],
      ["Pepes tongkol", 12000, "bungkus"],
      ["Botok tempe", 6000, "bungkus"],
      ["Sambal pencit", 18000, "botol"],
    ],
  },
  {
    nama: "Kedai Seduh Pandan", kat: "Minuman", warna: "#1F7A8C",
    rt: "01", rw: "02", lat: -7.3062, lng: 112.7861, sampai: "PUBLISHED",
    produk: [
      ["Es kopi pandan", 17000, "gelas"],
      ["Teh serai", 8000, "gelas"],
      ["Es rosela", 10000, "gelas"],
      ["Susu kurma", 16000, "botol"],
      ["Sinom", 9000, "botol"],
      ["Beras kencur", 10000, "botol"],
      ["Wedang jahe merah", 12000, "gelas"],
    ],
  },
  {
    nama: "Anyam Daun Lontar", kat: "Kerajinan", warna: "#9A6B16",
    rt: "02", rw: "03", lat: -7.3047, lng: 112.7883, sampai: "PUBLISHED",
    produk: [
      ["Tas pasar anyam", 85000, "buah"],
      ["Keranjang buah", 48000, "buah"],
      ["Tatakan gelas lontar", 24000, "set"],
      ["Kotak tisu anyam", 38000, "buah"],
      ["Kipas tangan", 18000, "buah"],
      ["Dompet koin lontar", 25000, "buah"],
      ["Tudung saji anyam", 65000, "buah"],
    ],
  },
  {
    nama: "Batik Pesisir Timur", kat: "Fashion dan pakaian", warna: "#8E3B7A",
    rt: "04", rw: "04", lat: -7.3059, lng: 112.7902, sampai: "PUBLISHED",
    produk: [
      ["Kemeja batik lengan pendek", 145000, "potong"],
      ["Blus batik cap", 125000, "potong"],
      ["Rok lilit batik", 95000, "potong"],
      ["Selendang motif ombak", 65000, "lembar"],
      ["Kain batik pesisir", 180000, "lembar"],
      ["Ikat kepala batik", 30000, "buah"],
      ["Luaran batik katun", 155000, "potong"],
    ],
  },
  {
    nama: "Kebun Rempah Medokan", kat: "Pertanian dan olahan", warna: "#5C7F1E",
    rt: "05", rw: "05", lat: -7.3038, lng: 112.7927, sampai: "PUBLISHED",
    produk: [
      ["Bibit serai dapur", 10000, "rumpun"],
      ["Bibit jahe merah", 15000, "polybag"],
      ["Tanaman daun kari", 25000, "pot"],
      ["Daun jeruk kering", 8000, "bungkus"],
      ["Kunyit bubuk", 12000, "bungkus"],
      ["Ketumbar sangrai", 9000, "bungkus"],
      ["Lengkuas segar", 7000, "ikat"],
    ],
  },
  {
    nama: "Laundry Rapi Semampir", kat: "Jasa", warna: "#2F5DA8",
    rt: "03", rw: "04", lat: -7.3051, lng: 112.7864, sampai: "PUBLISHED", jasa: true,
    produk: [
      ["Cuci lipat reguler", 6000, "kg"],
      ["Cuci setrika reguler", 9000, "kg"],
      ["Cuci setrika ekspres", 15000, "kg"],
      ["Setrika pakaian", 5000, "kg"],
      ["Cuci selimut", 18000, "lembar"],
      ["Cuci bed cover", 30000, "lembar"],
      ["Cuci sepatu kanvas", 25000, "pasang"],
    ],
  },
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
      ...emptyProduct(),
      name,
      price,
      priceUnit,
      showPrice: true,
      kind: d.jasa ? "SERVICE" as const : "PRODUCT" as const,
      isFeatured: i === 0,
      description: "Produk contoh untuk keperluan demo.",
      images: [await assetFoto("products", name, name) ?? await foto(name, d.warna)],
    })))
    const logoAsset = lengkap ? await assetFoto("logos", d.nama, `Logo [DEMO] ${d.nama}`) : null
    const bannerAsset = lengkap ? await assetFoto("banners", d.nama, `Banner profil [DEMO] ${d.nama}`) : null
    const storefrontAsset = lengkap ? await assetFoto("banners", d.nama, `Suasana usaha [DEMO] ${d.nama}`) : null
    const galleryAsset = lengkap ? await assetFoto("gallery", d.nama, `Dokumentasi produk [DEMO] ${d.nama}`) : null
    const businessImages = logoAsset
      ? [
          { ...logoAsset, imageType: "MAIN" as const },
          ...(bannerAsset ? [{ ...bannerAsset, imageType: "BANNER" as const }] : []),
          ...(storefrontAsset ? [{ ...storefrontAsset, imageType: "STOREFRONT" as const }] : []),
          ...(galleryAsset ? [{ ...galleryAsset, imageType: "PRODUCT" as const }] : []),
        ]
      // Tanpa logo: foto produk pertama menjadi foto utama, supaya kartu usaha tetap berfoto asli.
      : [{ ...((d.produk[0] && await assetFoto("products", d.produk[0][0], `[DEMO] ${d.nama}`)) || await foto(d.nama, d.warna)), imageType: "MAIN" as const }]
    const values: UmkmForm = {
      ...EMPTY_UMKM, businessName: `[DEMO] ${d.nama}`, categoryId: kat.id, rt: d.rt, rw: d.rw, products,
      ...(lengkap ? {
        ownerName: "Pemilik Contoh", privatePhone: `0800000001${n}0`, whatsapp: `0800000002${n}0`, address: "Alamat contoh", latitude: d.lat, longitude: d.lng,
        description: "Usaha contoh untuk memperlihatkan tampilan website. Bukan usaha sungguhan.", acceptsWalkIn: true, openDays: ["Senin", "Selasa", "Rabu", "Kamis", "Jumat"], openTime: "08:00", closeTime: "17:00", paymentMethods: ["Tunai", "QRIS"],
        nibStatus: (["NONE", "OWNED", "IN_PROGRESS"] as const)[n % 3], images: businessImages,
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
