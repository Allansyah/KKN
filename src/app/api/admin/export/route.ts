import { jsPDF } from "jspdf"
import autoTable from "jspdf-autotable"
import writeXlsxFile from "write-excel-file/node"
import type { Prisma } from "@prisma/client"
import { audit } from "@/lib/audit"
import { getCurrentUser } from "@/lib/auth"
import { tanggal, tanggalJam, wilayah } from "@/lib/format"
import { ASSISTANCE_LABEL, BUSINESS_STATUS_LABEL, LEGAL_LABEL, PUBLICATION_LABEL, VERIFICATION_LABEL } from "@/lib/labels"
import { can } from "@/lib/permissions"
import { prisma } from "@/lib/prisma"
import { allow } from "@/lib/rate-limit"
import { adminWhere } from "@/features/umkm/umkm.service"
import { flat } from "@/lib/search-params"
import { getStats } from "@/features/laporan/laporan.service"

const include = {
  category: true, scale: true, enumerator: { select: { name: true } }, survey: true, assistance: true, answers: true,
  _count: { select: { products: { where: { deletedAt: null } } } },
} satisfies Prisma.UmkmInclude
type Row = Prisma.UmkmGetPayload<{ include: typeof include }>
type Kolom = [judul: string, nilai: (u: Row) => string | number | null | undefined, pdf?: number]

/** Angka ketiga = lebar kolom (mm) di PDF; kolom tanpa angka hanya ada di Excel/CSV. */
const UMUM: Kolom[] = [
  ["Nama UMKM", (u) => u.businessName, 48], ["Kategori", (u) => u.category?.name, 32],
  ["RT/RW", (u) => wilayah(u.rw, u.rt), 26], ["Status usaha", (u) => BUSINESS_STATUS_LABEL[u.businessStatus], 24],
  ["Skala usaha", (u) => u.scale?.name], ["Bisa dipasarkan online", (u) => (u.onlineReady === null ? null : u.onlineReady ? "Ya" : "Belum")],
  ["Status NIB", (u) => LEGAL_LABEL[u.nibStatus], 27], ["Halal", (u) => LEGAL_LABEL[u.halalStatus]], ["PIRT/izin lain", (u) => LEGAL_LABEL[u.permitStatus]],
  ["Produk", (u) => u._count.products, 15], ["Verifikasi", (u) => VERIFICATION_LABEL[u.verificationStatus], 30],
  ["Publikasi", (u) => PUBLICATION_LABEL[u.publicationStatus], 30], ["Petugas", (u) => u.enumerator.name, 25],
  ["Tanggal pendataan", (u) => tanggal(u.createdAt), 20], ["Kelengkapan (%)", (u) => u.survey?.completenessPercentage],
]
const PRIVAT: Kolom[] = [
  ["Pemilik", (u) => u.ownerName], ["Kontak pemilik", (u) => u.privatePhone], ["WhatsApp", (u) => u.whatsapp],
  ["Telepon alternatif", (u) => u.altPhone], ["Alamat", (u) => u.address], ["Latitude", (u) => u.latitude], ["Longitude", (u) => u.longitude],
  ["Nomor NIB", (u) => u.nibNumber], ["Kendala", (u) => u.survey?.challenges], ["Harapan", (u) => u.survey?.hopes],
  ["Kebutuhan pendampingan", (u) => u.assistance.map((a) => ASSISTANCE_LABEL[a.assistanceType]).join("; ")],
]

/** Cegah teks isian dijalankan sebagai rumus saat CSV dibuka di Excel. */
function csv(v: string | number | null | undefined) {
  const s = v == null ? "" : String(v)
  const aman = typeof v === "string" && /^[=+\-@\t\r]/.test(s) ? `'${s}` : s
  return `"${aman.replace(/"/g, '""')}"`
}

export async function GET(req: Request) {
  const user = await getCurrentUser()
  if (!user) return new Response("Silakan masuk.", { status: 401 })
  if (!can(user, "report.view")) return new Response("Tidak punya hak akses.", { status: 403 })
  if (!allow(`ekspor:${user.id}`, 20, 5 * 60_000)) return new Response("Terlalu banyak ekspor. Coba lagi nanti.", { status: 429 })

  const f = await flat(Promise.resolve(Object.fromEntries(new URL(req.url).searchParams)))
  const format = f.format
  if (format !== "xlsx" && format !== "csv" && format !== "pdf") return new Response("Format tidak dikenal.", { status: 400 })
  const sensitif = f.sensitive === "1"
  if (sensitif && !can(user, "report.sensitive")) return new Response("Tidak berhak mengekspor kolom privat.", { status: 403 })
  if (sensitif && format === "pdf") return new Response("Kolom privat hanya tersedia di Excel dan CSV.", { status: 400 })

  const where = adminWhere(user, { ...f, trash: undefined })
  const rows = await prisma.umkm.findMany({ where, include, orderBy: { createdAt: "desc" } })
  // Jawaban pertanyaan tambahan bersifat internal, jadi hanya ikut di ekspor kolom privat. Satu kolom per pertanyaan.
  const pertanyaan = sensitif ? await prisma.surveyQuestion.findMany({ where: { systemKey: null }, orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] }) : []
  const jawaban: Kolom[] = pertanyaan.map((q) => [q.label, (u) => {
    const v = u.answers.find((a) => a.questionId === q.id)?.value
    if (v == null) return null
    if (q.type === "PHOTO") return `${(v as unknown[]).length} foto`
    return Array.isArray(v) ? v.join("; ") : String(v)
  }])
  const kolom = sensitif ? [...UMUM, ...PRIVAT, ...jawaban] : UMUM
  await audit(user.id, "EXPORT", "Umkm", null, { format, kolomPrivat: sensitif, jumlah: rows.length })

  let isi: Uint8Array
  let mime: string
  if (format === "csv") {
    const baris = [kolom.map(([j]) => csv(j)), ...rows.map((u) => kolom.map(([, n]) => csv(n(u))))]
    isi = new TextEncoder().encode("\uFEFF" + baris.map((b) => b.join(",")).join("\r\n"))
    mime = "text/csv; charset=utf-8"
  } else if (format === "xlsx") {
    const data = [
      kolom.map(([value]) => ({ value, fontWeight: "bold" as const, backgroundColor: "#E6F1F8" })),
      ...rows.map((u) => kolom.map(([, n]) => {
        const v = n(u)
        return v == null || v === "" ? null : typeof v === "number" ? { value: v, type: Number } : { value: v, type: String }
      })),
    ]
    isi = new Uint8Array(await writeXlsxFile(data, { columns: kolom.map(() => ({ width: 22 })), stickyRowsCount: 1, sheet: "UMKM" }).toBuffer())
    mime = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
  } else {
    const s = await getStats(where)
    const doc = new jsPDF({ orientation: "landscape" })
    doc.setFontSize(14).text("Laporan UMKM Kelurahan Medokan Semampir", 10, 14)
    doc.setFontSize(9).text(`Dicetak ${tanggalJam(new Date())} oleh ${user.name}`, 10, 20)
    const ringkas = (d: { name: string; total: number }[]) => d.filter((x) => x.total).map((x) => `${x.name}: ${x.total}`).join(", ") || "-"
    autoTable(doc, {
      startY: 25, theme: "plain", margin: { left: 10, right: 10 }, styles: { fontSize: 9, cellPadding: 1 }, columnStyles: { 0: { cellWidth: 35, fontStyle: "bold" } },
      body: [
        ["Total UMKM", String(s.total)], ["Total produk", String(s.products)], ["Kategori", ringkas(s.byCategory)], ["Wilayah", ringkas(s.byArea)],
        ["Verifikasi", ringkas(s.verification)], ["Publikasi", ringkas(s.publication)], ["Status NIB", ringkas(s.nib)],
        ["Petugas", ringkas(s.byEnumerator)],
      ],
    })
    const k = kolom.filter((x) => x[2])
    autoTable(doc, {
      startY: (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 4, margin: { left: 10, right: 10 },
      head: [k.map(([j]) => j)], body: rows.map((u) => k.map(([, n]) => String(n(u) ?? "-") || "-")),
      styles: { fontSize: 8, cellPadding: 1.5 }, headStyles: { fillColor: [8, 64, 112] },
      columnStyles: Object.fromEntries(k.map(([, , w], i) => [i, { cellWidth: w! }])),
    })
    isi = new Uint8Array(doc.output("arraybuffer"))
    mime = "application/pdf"
  }
  const nama = `laporan-umkm-${new Date().toISOString().slice(0, 10)}${sensitif ? "-PRIVAT" : ""}.${format}`
  return new Response(isi as BodyInit, {
    headers: { "Content-Type": mime, "Content-Disposition": `attachment; filename="${nama}"`, "Cache-Control": "no-store" },
  })
}
