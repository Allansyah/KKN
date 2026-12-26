/**
 * KHUSUS PENGUJIAN. Membuat isian formulir UMKM acak (beserta foto buatan) supaya penguji tidak mengetik satu per satu.
 * Tombolnya hanya tampil saat `npm run dev`, atau bila NEXT_PUBLIC_ISI_UJI="1". Semua nama dan nomor di sini rekaan.
 */
import { uploadBlob } from "@/features/survei/offline/draft"
import { simpanFoto } from "@/features/survei/offline/foto"
import { BATAS_WILAYAH, dalamBatas } from "@/features/peta/wilayah"
import { ASSISTANCE_LABEL, CONSENT_TEXT, DAYS, IMAGE_TYPE_LABEL, PAYMENTS, keys } from "@/lib/labels"
import { uuid } from "@/lib/format"
import {
  EMPTY_UMKM, berlaku, type AnswerValue, type Gambar, type ProductForm, type SurveyQ, type UmkmForm,
} from "@/features/umkm/umkm.schema"

const acak = (a: number, b: number) => a + Math.floor(Math.random() * (b - a + 1))
const salah = <T,>(xs: readonly T[]): T => xs[Math.floor(Math.random() * xs.length)]
const peluang = (p: number) => Math.random() < p
const beberapa = <T,>(xs: readonly T[], min = 1, maks = xs.length): T[] =>
  [...xs].sort(() => Math.random() - 0.5).slice(0, acak(min, Math.min(maks, xs.length)))
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "")

const DEPAN = ["Siti", "Budi", "Dewi", "Agus", "Rina", "Joko", "Sri", "Hendra", "Yuli", "Bambang", "Lilis", "Eko", "Wati", "Dian", "Rudi", "Nur", "Fitri", "Slamet", "Ani", "Imam"]
const BELAKANG = ["Rahayu", "Santoso", "Lestari", "Wijaya", "Hidayat", "Kusuma", "Pratama", "Susanti", "Hartono", "Wahyuni", "Setiawan", "Maulana", "Handayani", "Saputra"]
const JALAN = ["Medokan Semampir Indah", "Medokan Semampir AWS", "Medokan Semampir Blok", "Medokan Asri", "Medokan Ayu", "Medokan Semampir Lor", "Medokan Semampir Kidul"]
const PATOKAN = ["dekat masjid", "depan balai RW", "sebelah toko kelontong", "gang kedua dari jalan besar", "dekat musala", "seberang pos kamling", "samping lapangan voli"]

/** `kategori`: pola nama kategori yang cocok; bila admin mengganti nama kategori, dipilih acak. */
type Jenis = { usaha: string[]; produk: [string, number][]; jasa?: boolean; satuan: string; kategori: RegExp }
const JENIS: Jenis[] = [
  { usaha: ["Kue", "Kue Basah", "Jajanan Pasar"], produk: [["Kue lapis", 3000], ["Klepon", 2000], ["Bolu kukus", 2500], ["Onde-onde", 2000], ["Risoles", 3000], ["Pastel", 3000]], satuan: "per biji", kategori: /kuliner|makan/i },
  { usaha: ["Warung", "Dapur", "Depot"], produk: [["Nasi pecel", 12000], ["Rawon", 18000], ["Soto ayam", 15000], ["Lontong balap", 13000], ["Nasi campur", 15000], ["Tahu tek", 12000]], satuan: "per porsi", kategori: /kuliner|makan/i },
  { usaha: ["Es", "Minuman", "Jamu"], produk: [["Es teh jumbo", 5000], ["Jamu kunyit asam", 7000], ["Es degan", 8000], ["Kopi susu", 10000], ["Beras kencur", 7000]], satuan: "per gelas", kategori: /minum/i },
  { usaha: ["Keripik", "Camilan", "Kerupuk"], produk: [["Keripik singkong", 15000], ["Kerupuk ikan", 20000], ["Makaroni pedas", 10000], ["Keripik tempe", 12000], ["Rempeyek kacang", 15000]], satuan: "per bungkus", kategori: /olahan|kuliner/i },
  { usaha: ["Jahit", "Konveksi", "Butik"], produk: [["Permak celana", 15000], ["Jahit gamis", 120000], ["Seragam sekolah", 90000], ["Masker kain", 5000]], jasa: true, satuan: "per potong", kategori: /fashion|pakaian/i },
  { usaha: ["Laundry", "Cuci Kilat"], produk: [["Cuci setrika", 7000], ["Setrika saja", 5000], ["Cuci bed cover", 25000]], jasa: true, satuan: "per kg", kategori: /jasa/i },
  { usaha: ["Kerajinan", "Craft", "Anyaman"], produk: [["Tas rajut", 85000], ["Gantungan kunci", 10000], ["Bros flanel", 8000], ["Keranjang anyaman", 45000]], satuan: "per buah", kategori: /kerajinan/i },
]
const SIFAT = ["Barokah", "Mbak Sri", "Bu Rina", "Sejahtera", "Mandiri", "Berkah Jaya", "Arek Suroboyo", "Lancar", "Rejeki", "Nikmat", "Sumber Rasa", "Kartini"]
const TANTANGAN = ["Modal terbatas untuk menambah alat", "Pemasaran masih dari mulut ke mulut", "Bahan baku naik harga", "Belum punya kemasan yang menarik", "Kesulitan mengurus izin", "Pembeli sepi saat hujan"]
const HARAPAN = ["Ingin jualan online lewat marketplace", "Ingin punya NIB dan sertifikat halal", "Ingin ikut pelatihan foto produk", "Ingin dapat pinjaman modal lunak", "Ingin produk masuk toko oleh-oleh"]

function titik(): [number, number] {
  const lat = BATAS_WILAYAH.map((p) => p[0]), lng = BATAS_WILAYAH.map((p) => p[1])
  for (let i = 0; i < 200; i++) {
    const a = Math.min(...lat) + Math.random() * (Math.max(...lat) - Math.min(...lat))
    const b = Math.min(...lng) + Math.random() * (Math.max(...lng) - Math.min(...lng))
    if (dalamBatas(a, b)) return [Number(a.toFixed(6)), Number(b.toFixed(6))]
  }
  return BATAS_WILAYAH[0]
}
const telepon = () => `08${salah(["12", "13", "21", "22", "52", "57", "77", "78", "95", "96"])}${String(acak(10_000_000, 99_999_999))}`

/** Foto rekaan: gradasi warna acak, bentuk acak, dan tulisan. Setiap panggilan menghasilkan gambar lain. */
async function fotoRekaan(judul: string, sub: string): Promise<Blob> {
  const c = document.createElement("canvas")
  c.width = 1200; c.height = 900
  const g = c.getContext("2d")!
  const h = acak(0, 359)
  const grad = g.createLinearGradient(0, 0, c.width, c.height)
  grad.addColorStop(0, `hsl(${h} 65% 55%)`)
  grad.addColorStop(1, `hsl(${(h + acak(40, 140)) % 360} 70% 35%)`)
  g.fillStyle = grad
  g.fillRect(0, 0, c.width, c.height)
  for (let i = 0; i < acak(6, 14); i++) {
    g.fillStyle = `hsl(${acak(0, 359)} 70% ${acak(50, 85)}% / ${(Math.random() * 0.35 + 0.1).toFixed(2)})`
    g.beginPath()
    if (peluang(0.5)) g.arc(acak(0, 1200), acak(0, 900), acak(40, 260), 0, Math.PI * 2)
    else g.rect(acak(-100, 1100), acak(-100, 800), acak(80, 400), acak(80, 400))
    g.fill()
  }
  g.fillStyle = "rgb(0 0 0 / 0.45)"
  g.fillRect(0, 640, c.width, 260)
  g.fillStyle = "#fff"
  g.font = "bold 64px sans-serif"
  g.fillText(judul.slice(0, 30), 60, 740)
  g.font = "40px sans-serif"
  g.fillText(sub.slice(0, 45), 60, 810)
  g.font = "28px sans-serif"
  g.fillText("FOTO UJI", 60, 865)
  return new Promise((ok, gagal) => c.toBlob((b) => (b ? ok(b) : gagal(new Error("Foto uji gagal dibuat"))), "image/jpeg", 0.8))
}
async function foto(judul: string, sub: string): Promise<Gambar> {
  const isi = await fotoRekaan(judul, sub)
  const t = await simpanFoto(isi).catch(() => null) // seperti unggahan biasa: antre di perangkat, lalu terunggah saat disimpan
  return { ...(t ?? await uploadBlob(isi)), altText: sub }
}

function jawaban(q: SurveyQ): AnswerValue | Promise<AnswerValue> {
  switch (q.type) {
    case "SHORT_TEXT": return salah(["Ya, sudah berjalan", "Belum pernah", "Kadang-kadang", "Lewat WhatsApp", "Sekitar 2 orang"])
    case "LONG_TEXT": return `${salah(TANTANGAN)}. ${salah(HARAPAN)}.`
    case "NUMBER": return String(acak(1, 50))
    case "SINGLE_CHOICE": return q.options.length ? salah(q.options) : ""
    case "YES_NO": return salah(["Ya", "Tidak"])
    case "MULTI_CHOICE": return q.options.length ? beberapa(q.options) : []
    case "PHOTO": return Promise.all(Array.from({ length: acak(1, 2) }, (_, i) => foto(q.label, `Jawaban foto ${i + 1}`)))
  }
}

export async function buatIsianUji({ categories, scales, questions }: {
  categories: { id: string; name: string }[]; scales: { id: string }[]; questions: SurveyQ[]
}): Promise<UmkmForm> {
  const j = salah(JENIS)
  const nama = `${salah(j.usaha)} ${salah(SIFAT)}`
  const pemilik = `${salah(DEPAN)} ${salah(BELAKANG)}`
  const cocok = categories.filter((c) => j.kategori.test(c.name))
  const kat = cocok.length ? salah(cocok) : categories.length ? salah(categories) : null
  const [lat, lng] = titik()
  const nib = salah(["NONE", "IN_PROGRESS", "OWNED"] as const)
  const wa = telepon()
  const akun = slug(nama) + acak(1, 99)

  const produk: ProductForm[] = await Promise.all(beberapa(j.produk, 1, 4).map(async ([p, harga], n) => ({
    id: uuid(), name: p, kind: j.jasa ? "SERVICE" : "PRODUCT", category: kat?.name ?? "", priceUnit: j.satuan,
    description: `${p} buatan sendiri, ${salah(["dibuat setiap pagi", "bisa pesan dulu", "tanpa pengawet", "rasa khas rumahan", "dikerjakan rapi"])}.`,
    price: Math.round((harga * (0.8 + Math.random() * 0.6)) / 500) * 500, showPrice: peluang(0.8),
    variants: peluang(0.5) ? beberapa(["Original", "Pedas", "Manis", "Jumbo", "Mini", "Cokelat", "Keju"], 1, 3).join(", ") : "",
    availability: peluang(0.85) ? "AVAILABLE" : "OUT_OF_STOCK",
    acceptsCustomOrder: peluang(0.4), acceptsPreorder: peluang(0.4), isFeatured: n === 0, isPublished: true,
    images: await Promise.all(Array.from({ length: acak(1, 2) }, (_, i) => foto(p, `Foto produk ${i + 1}`))),
  })))

  const tipeFoto = ["MAIN", "STOREFRONT", ...beberapa(["PRODUCT", "PACKAGING", "PRODUCTION", "OTHER"] as const, 1, 3)] as const
  const images = await Promise.all(tipeFoto.map(async (t) => ({ ...(await foto(nama, IMAGE_TYPE_LABEL[t])), altText: "", imageType: t })))

  const answers: Record<string, AnswerValue> = {}
  for (const q of questions) {
    if (q.systemKey || q.isActive === false || (kat && !berlaku(q, kat.id))) continue
    answers[q.id] = await jawaban(q)
  }

  const persetujuan = Object.fromEntries(keys(CONSENT_TEXT).map((c) => [c, c === "ADMIN_DATA" || peluang(0.8)])) as UmkmForm["consents"]
  const hari = beberapa(DAYS, 4, 7)
  return {
    ...EMPTY_UMKM,
    businessName: nama, ownerName: pemilik, privatePhone: telepon(),
    categoryId: kat?.id ?? "", scaleId: scales.length ? salah(scales).id : "",
    onlineReady: salah(["YA", "BELUM"] as const), establishedYear: acak(1995, new Date().getFullYear()),
    brand: peluang(0.5) ? nama : "",
    description: `${nama} dikelola ${pemilik} sejak lama di Medokan Semampir. ${salah(["Melayani pesanan acara.", "Buka setiap hari untuk warga sekitar.", "Banyak pelanggan tetap dari kampung sebelah.", "Mulai mencoba jualan online."])}`,
    businessStatus: peluang(0.9) ? "ACTIVE" : "TEMPORARILY_CLOSED",
    address: `Jl. ${salah(JALAN)} ${acak(1, 9)} No. ${acak(1, 120)}`, rt: String(acak(1, 9)), rw: String(acak(1, 12)),
    landmark: salah(PATOKAN), latitude: lat, longitude: lng, isHomeBased: peluang(0.7),
    nibStatus: nib, nibNumber: nib === "OWNED" ? String(acak(1e12, 9.99e12)) : "",
    halalStatus: salah(["NONE", "IN_PROGRESS", "OWNED"] as const), permitStatus: salah(["NONE", "IN_PROGRESS", "OWNED"] as const),
    otherCertification: peluang(0.3) ? "PIRT" : "",
    products: produk,
    whatsapp: wa, altPhone: peluang(0.3) ? telepon() : "",
    acceptsOnline: peluang(0.6), acceptsWalkIn: peluang(0.8), hasDelivery: peluang(0.5), hasPickup: peluang(0.6),
    deliveryArea: peluang(0.5) ? salah(["Sekitar Sukolilo", "Surabaya Timur", "Satu kelurahan", "Radius 3 km"]) : "",
    openDays: DAYS.filter((d) => hari.includes(d)), openTime: `0${acak(5, 9)}:00`, closeTime: `${acak(15, 21)}:${salah(["00", "30"])}`,
    paymentMethods: PAYMENTS.filter((p) => p === "Tunai" || peluang(0.5)),
    social: {
      ...EMPTY_UMKM.social,
      INSTAGRAM: peluang(0.7) ? `https://instagram.com/${akun}` : "",
      FACEBOOK: peluang(0.4) ? `https://facebook.com/${akun}` : "",
      TIKTOK: peluang(0.4) ? `https://tiktok.com/@${akun}` : "",
      SHOPEE: peluang(0.3) ? `https://shopee.co.id/${akun}` : "",
    },
    images,
    challenges: salah(TANTANGAN), hopes: salah(HARAPAN),
    notes: "DATA UJI otomatis. Hapus sebelum sistem dipakai sungguhan.",
    assistance: beberapa(keys(ASSISTANCE_LABEL), 0, 3),
    answers, consents: persetujuan,
  }
}
