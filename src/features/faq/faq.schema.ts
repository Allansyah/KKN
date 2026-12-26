import { z } from "zod"
import { prisma } from "@/lib/prisma"

const t = (max: number) => z.string().trim().max(max)

export const faqItemSchema = z.object({
  id: z.string().min(1).max(60),
  question: t(240).min(5, "Pertanyaan minimal 5 karakter"),
  answer: t(2000).min(5, "Jawaban minimal 5 karakter"),
  category: t(60).default("Cara Memesan"),
  isPublished: z.boolean().default(true),
  isExpanded: z.boolean().default(false),
})

export const faqSettingsSchema = z.object({
  title: t(120).min(3, "Judul halaman minimal 3 karakter"),
  subtitle: t(300),
  items: z.array(faqItemSchema).max(50, "Maksimal 50 pertanyaan FAQ"),
})

export type FaqItem = z.infer<typeof faqItemSchema>
export type FaqSettings = z.infer<typeof faqSettingsSchema>

export const FAQ_TOPICS = [
  "Cara Memesan",
  "Variasi & Spesifikasi",
  "Pembayaran & Pengantaran",
  "Jam Buka & Bantuan",
] as const

export const DEFAULT_FAQ: FaqSettings = {
  title: "Pertanyaan Seputar Cara Memesan",
  subtitle: "Panduan lengkap memesan produk dan jasa UMKM Medokan Semampir langsung dari warga.",
  items: [
    {
      id: "faq-cara-pesan",
      category: "Cara Memesan",
      question: "Bagaimana cara memesan produk atau jasa di direktori ini?",
      answer: "Buka halaman Katalog UMKM atau Produk, pilih produk yang ingin dibeli untuk melihat detailnya, lalu klik tombol \"Pesan lewat WhatsApp\". Anda akan langsung diarahkan ke chat WhatsApp pengelola usaha dengan pesan berisi nama produk.",
      isPublished: true,
      isExpanded: true,
    },
    {
      id: "faq-variasi",
      category: "Variasi & Spesifikasi",
      question: "Bagaimana cara memilih variasi produk sebelum memesan?",
      answer: "Pada jendela preview produk, periksa bagian \"Pilihan tersedia\". Klik chip variasi yang Anda inginkan hingga aktif, lalu tekan tombol \"Pesan lewat WhatsApp\" — pilihan variasi Anda akan otomatis tercantum di pesan WhatsApp.",
      isPublished: true,
      isExpanded: false,
    },
    {
      id: "faq-preorder",
      category: "Variasi & Spesifikasi",
      question: "Bagaimana cara mengetahui produk tersedia, pre-order, atau bisa pesanan khusus?",
      answer: "Buka detail produk lalu lihat badge status (Tersedia atau Sedang habis) serta bagian \"Spesifikasi Produk\". Di sana tercantum informasi Pre-order, Pesanan Khusus, Satuan harga, serta layanan yang disediakan UMKM.",
      isPublished: true,
      isExpanded: false,
    },
    {
      id: "faq-pembayaran",
      category: "Pembayaran & Pengantaran",
      question: "Metode pembayaran dan pengantaran apa saja yang diterima?",
      answer: "Setiap UMKM mengatur metode pembayaran (misalnya Tunai, QRIS, Transfer bank, E-wallet, atau COD) dan cara layanan (Beli di tempat, Pesanan online, Ambil sendiri, atau Pesan antar). Informasi ini dapat dilihat di bagian Spesifikasi Produk maupun halaman Profil UMKM.",
      isPublished: true,
      isExpanded: false,
    },
    {
      id: "faq-tutup-no-wa",
      category: "Jam Buka & Bantuan",
      question: "Bagaimana jika usaha sedang tutup atau belum mencantumkan nomor WhatsApp?",
      answer: "Anda dapat memeriksa jam operasional yang tertera di kartu usaha untuk menghubungi kembali saat jam buka. Bila tombol WhatsApp belum tersedia, klik \"Kunjungi\" atau \"Lihat profil usaha\" untuk melihat alamat, rute peta, atau tautan media sosial dan marketplace usaha tersebut.",
      isPublished: true,
      isExpanded: false,
    },
    {
      id: "faq-transaksi-langsung",
      category: "Cara Memesan",
      question: "Apakah pembayaran dan transaksi dilakukan melalui website ini?",
      answer: "Tidak. Website ini merupakan direktori resmi informasi UMKM Kelurahan Medokan Semampir. Pemesanan, konfirmasi stok, dan pembayaran dilakukan langsung antara pembeli dan pelaku UMKM melalui WhatsApp, datang ke lokasi, atau kanal resmi usaha tersebut.",
      isPublished: true,
      isExpanded: false,
    },
  ],
}

export async function getFaqSettings(): Promise<FaqSettings> {
  const row = await prisma.siteSetting.findUnique({ where: { key: "faq" } })
  if (!row?.value) return DEFAULT_FAQ
  const parsed = faqSettingsSchema.safeParse(row.value)
  return parsed.success ? parsed.data : DEFAULT_FAQ
}
