import "./review.css"
import { Instrument_Sans, Red_Hat_Display } from "next/font/google"
import Image from "next/image"
import Link from "next/link"
import { notFound } from "next/navigation"
import { AlertTriangle, Check, CircleCheck, CircleX, ExternalLink, Package, PackagePlus, Pencil, RotateCcw, Star, Trash2 } from "lucide-react"
import { approveProductAction } from "@/features/produk/produk.actions"
import { assignAction, assistanceAction, deleteUmkmAction, restoreUmkmAction } from "@/features/umkm/umkm.actions"
import { featureAction } from "@/features/verifikasi/verifikasi.actions"
import { ActionButton } from "@/components/admin/action-button"
import { AutoSelect } from "@/components/admin/auto-select"
import { PageHeader, Panel } from "@/components/admin/page-header"
import { ProductDialog } from "@/features/produk/components/product-dialog"
import { ReviewPhoto } from "@/features/verifikasi/components/review-photo"
import { ReviewPanel } from "@/features/verifikasi/components/review-panel"
import { toOptions } from "@/components/list-tools"
import { LeafletMap } from "@/features/peta/components/map"
import { PublicationBadge, VerificationBadge } from "@/features/umkm/components/status-badge"
import { Button } from "@/components/ui/button"
import { requireUser } from "@/lib/auth"
import { rupiah, tanggalJam, wilayah } from "@/lib/format"
import {
  ASSISTANCE_LABEL, ASSISTANCE_STATUS_LABEL, AVAILABILITY_LABEL, BUSINESS_STATUS_LABEL, CONSENT_TEXT, IMAGE_TYPE_LABEL, LEGAL_LABEL,
  PLATFORM_LABEL, PUBLICATION_LABEL, VERIFICATION_LABEL, keys,
} from "@/lib/labels"
import { can, canAddProduct, canDeleteUmkm, canEditUmkm, canViewUmkm, needsProductReview } from "@/lib/permissions"
import { prisma } from "@/lib/prisma"
import { getSettings } from "@/features/pengaturan/pengaturan.schema"
import { findDuplicates, umkmInclude } from "@/features/umkm/umkm.service"

const display = Red_Hat_Display({ subsets: ["latin"], variable: "--font-review-heading" })
const body = Instrument_Sans({ subsets: ["latin"] })

const ya = (b: boolean) => (b ? "Ya" : "Tidak")

function Data({ rows }: { rows: [string, React.ReactNode][] }) {
  return (
    <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
      {rows.map(([k, v]) => <div key={k} className="min-w-0"><dt className="text-muted-foreground">{k}</dt><dd className="mt-0.5 font-medium break-words whitespace-pre-line">{v || "Belum diisi"}</dd></div>)}
    </dl>
  )
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser()
  const { id } = await params
  const u = await prisma.umkm.findUnique({
    where: { id },
    include: {
      ...umkmInclude, category: true, scale: true,
      answers: { include: { question: true }, orderBy: { question: { sortOrder: "asc" } } }, enumerator: { select: { name: true } }, updatedBy: { select: { name: true } },
      consents: { include: { recordedBy: { select: { name: true } } } },
      verificationLogs: { orderBy: { createdAt: "desc" }, include: { reviewer: { select: { name: true } } } },
    },
  })
  if (!u || !canViewUmkm(user, u)) notFound()
  const atur = can(user, "umkm.editAll")
  const verifikasi = can(user, "umkm.verify") && !u.deletedAt
  const publikasi = can(user, "umkm.publish") && !u.deletedAt
  const [settings, duplikat, petugas] = await Promise.all([
    getSettings(), verifikasi ? findDuplicates(u) : [], atur ? prisma.user.findMany({ where: { OR: [{ isActive: true }, { id: u.enumeratorId }] }, orderBy: { name: "asc" }, select: { id: true, name: true } }) : [],
  ])
  const granted = new Set(u.consents.filter(c => c.isGranted).map(c => c.consentType))
  const profil = granted.has("PROFILE")
  return (
    <div data-review-page="" className={`${display.variable} ${body.className} mx-auto max-w-5xl text-[#1a1b1f] [--card:white] [--navy:#002555] [--border:#c4c6d1] [--muted-foreground:#43474f]`}>
      <nav aria-label="Breadcrumb" className="mb-2 flex gap-2 text-xs text-muted-foreground"><Link className="hover:underline" href="/admin/umkm">Data UMKM</Link><span aria-hidden>/</span><span aria-current="page">Periksa Data</span></nav>
      <PageHeader title={u.businessName} text={<span className="mt-2 flex flex-wrap gap-2"><VerificationBadge status={u.verificationStatus} /><PublicationBadge status={u.publicationStatus} /></span>}>
        {u.publicationStatus === "PUBLISHED" && profil && !u.deletedAt && <Button asChild size="lg" variant="outline"><Link href={`/umkm/${u.slug}`}><ExternalLink />Lihat publik</Link></Button>}
        {publikasi && <ActionButton size="lg" variant="outline" action={featureAction.bind(null, id, !u.isFeatured)}><Star className={u.isFeatured ? "fill-cyan text-cyan" : ""} />{u.isFeatured ? "Batalkan unggulan" : "Jadikan unggulan"}</ActionButton>}
        {canEditUmkm(user, u) && <Button asChild size="lg"><Link href={`/admin/umkm/${id}/edit`}><Pencil />Edit</Link></Button>}
        {canDeleteUmkm(user, u) && <ActionButton size="lg" variant="ghost" className="text-destructive" action={deleteUmkmAction.bind(null, id)} success="Data dihapus." redirectTo="/admin/umkm" confirm={{ title: "Hapus data", text: "Data hilang dari daftar dan website publik, tetapi masih bisa dipulihkan oleh super admin." }}><Trash2 />Hapus</ActionButton>}
        {u.deletedAt && <ActionButton size="lg" action={restoreUmkmAction.bind(null, id)} success="Data dipulihkan."><RotateCcw />Pulihkan</ActionButton>}
      </PageHeader>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(15rem,1fr)]">
        <div className="flex min-w-0 flex-col gap-5">
          {duplikat.length > 0 && (
            <div className="rounded-xl bg-amber-50 p-4 text-sm text-amber-950">
              <p className="flex items-center gap-2 font-semibold"><AlertTriangle className="size-4" />Mungkin data ganda: nama atau nomornya sama</p>
              <ul className="mt-2 list-inside list-disc">{duplikat.map((d) => <li key={d.id}><Link className="underline" href={`/admin/umkm/${d.id}`}>{d.businessName}</Link>, didata {d.enumerator.name}</li>)}</ul>
            </div>
          )}
          <Panel title="Identitas"><Data rows={[
            ["Pemilik", u.ownerName], ["Kontak pemilik (internal)", u.privatePhone], ["Kategori", u.category?.name],
            ["Merek", u.brand], ["Tahun mulai", u.establishedYear],
            ["Skala usaha (internal)", u.scale?.name], ["Bisa dipasarkan online (internal)", u.onlineReady === null ? null : ya(u.onlineReady)], ["Status usaha", BUSINESS_STATUS_LABEL[u.businessStatus]], ["Deskripsi", u.description],
          ]} /></Panel>
          <Panel title="Lokasi usaha">
            <p className="mb-3 inline-block rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold">{granted.has("LOCATION") ? "Lokasi disetujui untuk peta publik" : "Internal · Tidak tampil di peta publik"}</p>
            <Data rows={[["Alamat", u.address], ["Wilayah", wilayah(u.rw, u.rt)], ["Kelurahan, kecamatan, kota", [u.kelurahan, u.kecamatan, u.city].join(", ")], ["Patokan", u.landmark], ["Usaha rumahan", ya(u.isHomeBased)], ["Koordinat", u.latitude !== null ? `${u.latitude}, ${u.longitude}` : null]]} />
            {u.latitude !== null && u.longitude !== null && <div className="mt-4"><LeafletMap picked={{ lat: u.latitude, lng: u.longitude }} className="rounded-xl border h-64" /></div>}
          </Panel>
          <Panel title={`Foto dokumentasi (${u.images.length})`}>
            {u.images.length ? <>
              <p className="mb-3 text-xs text-muted-foreground">Klik foto untuk memperbesar.</p>
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">{u.images.map(i => (
                <li key={i.id}><ReviewPhoto url={i.imageUrl} caption={[IMAGE_TYPE_LABEL[i.imageType], i.altText].filter(Boolean).join(": ")}
                  shared={granted.has(i.imageType === "PRODUCT" || i.imageType === "PACKAGING" ? "PRODUCT_PHOTO" : "BUSINESS_PHOTO")} /></li>
              ))}</ul>
            </> : <p className="text-sm text-muted-foreground">Belum ada foto.</p>}
          </Panel>
          <Panel>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-bold text-navy">Produk dan jasa ({u.products.length})</h2>
            {canAddProduct(user, u) && (
              <ProductDialog umkm={[{ id, name: u.businessName }]} review={needsProductReview(user, u)}>
                <Button variant="outline" aria-label="Tambah produk" className="rounded-full bg-blue-50 text-[#084d85]"><PackagePlus />Produk</Button>
              </ProductDialog>
            )}
            </div>
            {!u.products.length && <p className="text-sm text-muted-foreground">Belum ada produk.</p>}
            <ul className="divide-y">
              {u.products.map((p) => (
                <li key={p.id} className="flex flex-wrap gap-3 py-3 text-sm">
                  {p.images[0] ? <Image src={p.images[0].imageUrl} alt={p.name} width={72} height={72} className="size-12 rounded-lg object-cover" /> : <span className="grid size-16 place-items-center rounded-lg bg-muted text-muted-foreground"><Package aria-hidden /></span>}
                  <div className="min-w-0 flex-1 basis-32">
                    <p className="flex flex-wrap items-center gap-2 font-semibold">{p.name}<span className={`rounded-full px-2 py-0.5 text-xs ${p.availability === "AVAILABLE" ? "bg-green-100 text-green-900" : "bg-muted text-muted-foreground"}`}>{AVAILABILITY_LABEL[p.availability]}</span>{p.isFeatured && <Star className="ml-1 inline size-3.5 fill-cyan text-cyan" aria-label="Unggulan" />}</p>
                    <p>{p.price !== null ? `${rupiah(p.price)}${p.priceUnit ? ` / ${p.priceUnit}` : ""}` : "Harga belum diisi"}{p.price !== null && !p.showPrice && " (harga tidak ditampilkan)"}</p>
                    <p className="text-muted-foreground">{[p.variants.join(", "), !p.isPublished && "tidak ditampilkan ke publik"].filter(Boolean).join(", ")}</p>
                    {p.description && <p className="mt-1">{p.description}</p>}
                    {p.needsReview && <p className="mt-1 font-semibold text-amber-900">Menunggu persetujuan sebelum tampil di website</p>}
                  </div>
                  {publikasi && p.needsReview && <ActionButton variant="outline" className="ml-auto self-start" aria-label={`Setujui ${p.name}`} action={approveProductAction.bind(null, p.id)} success="Produk disetujui."><Check />Setujui</ActionButton>}
                </li>
              ))}
            </ul>
          </Panel>
          <Panel title="Legalitas (internal)"><Data rows={[["NIB", LEGAL_LABEL[u.nibStatus]], ["Nomor NIB", u.nibNumber], ["Sertifikat halal", LEGAL_LABEL[u.halalStatus]], ["PIRT atau izin lain", LEGAL_LABEL[u.permitStatus]], ["Sertifikasi lain", u.otherCertification]]} /></Panel>
          <Panel title="Pemesanan dan tautan">
            <Data rows={[
              ["WhatsApp bisnis", u.whatsapp], ["Telepon alternatif (internal)", u.altPhone], ["Pesanan online", ya(u.acceptsOnline)], ["Beli langsung", ya(u.acceptsWalkIn)],
              ["Layanan antar", u.hasDelivery ? `Ya${u.deliveryArea ? `, ${u.deliveryArea}` : ""}` : "Tidak"], ["Ambil langsung", ya(u.hasPickup)],
              ["Operasional", [u.openDays.join(", "), u.openTime && `${u.openTime} - ${u.closeTime ?? "selesai"}`].filter(Boolean).join("\n")], ["Pembayaran", u.paymentMethods.join(", ")],
            ]} />
            {u.socialLinks.length > 0 && <ul className="mt-4 flex flex-col gap-1 text-sm">{u.socialLinks.map((s) => <li key={s.id}>{PLATFORM_LABEL[s.platform]}: <a className="break-all text-biru underline" href={s.url} target="_blank" rel="noopener noreferrer">{s.url}</a></li>)}</ul>}
          </Panel>
          <Panel title="Kebutuhan dan potensi (internal)">
            <Data rows={[["Kendala", u.survey?.challenges], ["Harapan", u.survey?.hopes], ["Catatan petugas", u.survey?.notes]]} />
            {u.assistance.length > 0 && (
              <ul className="mt-4 flex flex-col gap-2 text-sm">
                {u.assistance.map((a) => (
                  <li key={a.id} className="grid items-center gap-2 sm:grid-cols-[1fr_12rem]">{ASSISTANCE_LABEL[a.assistanceType]}
                    {atur ? <AutoSelect label={`Status ${ASSISTANCE_LABEL[a.assistanceType]}`} value={a.status} options={toOptions(ASSISTANCE_STATUS_LABEL)} action={assistanceAction.bind(null, a.id)} /> : <span className="text-muted-foreground">{ASSISTANCE_STATUS_LABEL[a.status]}</span>}
                  </li>
                ))}
              </ul>
            )}
          </Panel>
          {u.answers.length > 0 && (
            <Panel title="Jawaban pertanyaan tambahan (internal)">
              <dl className="flex flex-col gap-4 text-sm">
                {u.answers.map((a) => (
                  <div key={a.id} className="min-w-0">
                    <dt className="text-muted-foreground">{a.question.label}{!a.question.isActive && " (pertanyaan nonaktif)"}</dt>
                    <dd className="font-semibold break-words whitespace-pre-line">
                      {a.question.type === "PHOTO" ? (
                        <span className="mt-1 grid grid-cols-3 gap-2">
                          {(a.value as { url: string; altText: string }[]).map((f) => <a key={f.url} href={f.url} target="_blank" rel="noopener noreferrer" className="relative block aspect-4/3"><Image src={f.url} alt={f.altText || a.question.label} fill sizes="160px" className="rounded-lg object-cover" /></a>)}
                        </span>
                      ) : Array.isArray(a.value) ? (a.value as string[]).join(", ") : String(a.value)}
                    </dd>
                  </div>
                ))}
              </dl>
            </Panel>
          )}
        </div>

        <div className="flex min-w-0 flex-col gap-4 lg:sticky lg:top-6">
          {(verifikasi || publikasi) && (u.verificationStatus === "PENDING" || u.verificationStatus === "VERIFIED" || u.verificationStatus === "REJECTED" || u.verificationStatus === "REVISION") && (
            <Panel title="Keputusan"><ReviewPanel id={id} revision={u.revision} verification={u.verificationStatus} publication={u.publicationStatus} canVerify={verifikasi} canPublish={publikasi} criteria={settings.criteria} profileConsent={profil} /></Panel>
          )}
          <Panel title="Pendataan">
            <Data rows={[["Petugas", u.enumerator.name], ["Kelengkapan", `${u.survey?.completenessPercentage ?? 0}%`], ["Dibuat", tanggalJam(u.createdAt)], ["Diperbarui", `${tanggalJam(u.updatedAt)} oleh ${u.updatedBy.name}`]]} />
            {atur && <div className="mt-4"><p className="mb-1 text-sm text-muted-foreground">Alihkan ke petugas lain</p><AutoSelect label="Petugas penanggung jawab" value={u.enumeratorId} options={petugas.map((p) => ({ value: p.id, label: p.name }))} action={assignAction.bind(null, id)} /></div>}
          </Panel>
          <Panel title="Persetujuan pemilik">
            <ul className="flex flex-col gap-3 text-sm">
              {keys(CONSENT_TEXT).map((k) => {
                const c = u.consents.find((x) => x.consentType === k)
                const Icon = c?.isGranted ? CircleCheck : CircleX
                return (
                  <li key={k} className="relative pl-6"><Icon aria-hidden className={`absolute left-0 top-0.5 size-4 ${c?.isGranted ? "text-green-700" : "text-red-700"}`} /><span className={c?.isGranted ? "font-semibold text-emerald-800" : "font-semibold text-red-800"}>{c?.isGranted ? "Disetujui" : "Tidak disetujui"}</span><span className="block">{CONSENT_TEXT[k]}</span>
                    {c && <span className="block text-xs text-muted-foreground">{tanggalJam(c.recordedAt)}, dicatat {c.recordedBy.name}, versi {c.consentVersion}</span>}
                  </li>
                )
              })}
            </ul>
          </Panel>
          <Panel title="Riwayat keputusan">
            {!u.verificationLogs.length && <p className="text-sm text-muted-foreground">Belum pernah dikirim untuk verifikasi.</p>}
            <ol className="ml-1 grid gap-4 border-l text-sm">
              {u.verificationLogs.map((l) => (
                <li key={l.id} className="relative pl-4 before:absolute before:top-1.5 before:-left-1 before:size-2 before:rounded-full before:bg-[#296199]">
                  <p className="font-semibold">{l.previousStatus !== l.newStatus ? `${VERIFICATION_LABEL[l.previousStatus]} menjadi ${VERIFICATION_LABEL[l.newStatus]}` : `${PUBLICATION_LABEL[l.previousPublication]} menjadi ${PUBLICATION_LABEL[l.newPublication]}`}</p>
                  <p className="text-xs text-muted-foreground">{l.reviewer.name}, {tanggalJam(l.createdAt)}</p>
                  {l.notes && <p className="mt-1 whitespace-pre-line">{l.notes}</p>}
                </li>
              ))}
            </ol>
          </Panel>
        </div>
      </div>
    </div>
  )
}
