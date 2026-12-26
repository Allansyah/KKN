import "./review.css"
import Image from "next/image"
import Link from "next/link"
import { notFound } from "next/navigation"
import { AlertTriangle, Check, CircleCheck, CircleMinus, CircleX, ClipboardCheck, ExternalLink, Eye, EyeOff, Package, Plus, Pencil, RotateCcw, Star, Trash2 } from "lucide-react"
import { approveProductAction } from "@/features/produk/produk.actions"
import { assignAction, assistanceAction, deleteUmkmAction, restoreUmkmAction } from "@/features/umkm/umkm.actions"
import { featureAction } from "@/features/verifikasi/verifikasi.actions"
import { ActionButton } from "@/components/admin/action-button"
import { AutoSelect } from "@/components/admin/auto-select"
import { BannerEditor } from "@/features/umkm/components/banner-editor"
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
import { can, canAddProduct, canDeleteUmkm, canEditBanner, canEditUmkm, canViewUmkm, needsProductReview } from "@/lib/permissions"
import { prisma } from "@/lib/prisma"
import { getSettings } from "@/features/pengaturan/pengaturan.schema"
import { findDuplicates, umkmInclude } from "@/features/umkm/umkm.service"

const ya = (b: boolean) => (b ? "Ya" : "Tidak")

function Panel({ title, tool, children }: { title: string; tool?: React.ReactNode; children: React.ReactNode }) {
  return <section className="review-panel"><div className="review-panel-heading"><h2>{title}</h2>{tool}</div>{children}</section>
}

function Data({ rows }: { rows: [string, React.ReactNode][] }) {
  return <dl className="review-fields">{rows.map(([label, value]) =>
    <div key={label}><dt>{label}</dt><dd>{value === "" || value == null ? "Belum diisi" : value}</dd></div>
  )}</dl>
}

const consentLabels = {
  PROFILE: "Profil usaha", BUSINESS_PHOTO: "Foto usaha", PRODUCT_PHOTO: "Foto produk",
  WHATSAPP: "WhatsApp bisnis", SOCIAL_LINKS: "Media sosial dan marketplace", LOCATION: "Alamat dan titik peta",
  OWNER_NAME: "Nama pemilik", ADMIN_DATA: "Penggunaan data untuk administrasi kelurahan",
} satisfies Record<keyof typeof CONSENT_TEXT, string>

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
  const bannerRow = u.images.find(i => i.imageType === "BANNER") ?? null
  const banner = bannerRow?.imageUrl ?? null
  const fotoDok = u.images.filter(i => i.imageType !== "BANNER")
  const sortedBizPhotos = [...fotoDok]
    .filter(i => i.imageType !== "PRODUCT" && i.imageType !== "PACKAGING")
    .sort((a, b) => Number(b.imageType === "MAIN") - Number(a.imageType === "MAIN"))
  const fallbackBanner = sortedBizPhotos[1]?.imageUrl ?? sortedBizPhotos[0]?.imageUrl ?? null
  const bannerCandidates = [...new Map(
    sortedBizPhotos.map(i => [i.storageKey, { key: i.storageKey, url: i.imageUrl, label: IMAGE_TYPE_LABEL[i.imageType] }]),
  ).values()]
  const bannerSubtitle = [u.category?.name, u.rw && `RW ${u.rw}`].filter(Boolean).join(" · ")
  const coordinates = u.latitude !== null && u.longitude !== null ? { lat: u.latitude, lng: u.longitude } : null
  const locationShared = granted.has("LOCATION")
  const showDecision = (verifikasi || publikasi) && u.verificationStatus !== "DRAFT"
  const recordLabel = (c: typeof u.consents[number]) => `${c.recordedBy.name} · ${tanggalJam(c.recordedAt)} · v${c.consentVersion}`
  const recordLabels = new Set(u.consents.map(recordLabel))
  return (
    <div data-review-page="" className="review-page">
      <header className="review-header"><div>
        <h1>{u.businessName}</h1>
        <div className="review-badges"><VerificationBadge status={u.verificationStatus} /><PublicationBadge status={u.publicationStatus} /></div>
      </div><div className="review-actions">
        {showDecision && <a className="review-jump" href="#keputusan"><ClipboardCheck size={14}/>Keputusan</a>}
        {u.publicationStatus === "PUBLISHED" && profil && !u.deletedAt && <Button asChild size="lg" variant="outline"><Link href={`/umkm/${u.slug}`}><ExternalLink />Lihat publik</Link></Button>}
        {publikasi && <ActionButton size="lg" variant="outline" action={featureAction.bind(null, id, !u.isFeatured)}><Star className={u.isFeatured ? "fill-cyan text-cyan" : ""} />{u.isFeatured ? "Batalkan unggulan" : "Jadikan unggulan"}</ActionButton>}
        {canEditUmkm(user, u) && <Button asChild size="lg"><Link href={`/admin/umkm/${id}/edit`}><Pencil />Edit</Link></Button>}
        {canDeleteUmkm(user, u) && <ActionButton size="lg" variant="ghost" className="text-destructive" action={deleteUmkmAction.bind(null, id)} success="Data dihapus." redirectTo="/admin/umkm" confirm={{ title: "Hapus data", text: "Data hilang dari daftar dan website publik, tetapi masih bisa dipulihkan oleh super admin." }}><Trash2 />Hapus</ActionButton>}
        {u.deletedAt && <ActionButton size="lg" action={restoreUmkmAction.bind(null, id)} success="Data dipulihkan."><RotateCcw />Pulihkan</ActionButton>}
      </div></header>

      <div className="review-layout">
        <div className="review-main">
          {duplikat.length > 0 && (
            <div className="rounded-xl bg-amber-50 p-4 text-sm text-amber-950">
              <p className="flex items-center gap-2 font-semibold"><AlertTriangle className="size-4" />Mungkin data ganda: nama atau nomornya sama</p>
              <ul className="mt-2 list-inside list-disc">{duplikat.map((d) => <li key={d.id}><Link className="underline" href={`/admin/umkm/${d.id}`}>{d.businessName}</Link>, didata {d.enumerator.name}</li>)}</ul>
            </div>
          )}
          <Panel title="Identitas"><Data rows={[
            ["Pemilik", u.ownerName], ["Kontak pemilik (internal)", u.privatePhone], ["Kategori", u.category?.name],
            ["Merek", u.brand], ["Skala usaha (internal)", u.scale?.name],
            ["Status usaha", <span key="status" className={u.businessStatus === "ACTIVE" ? "review-positive" : undefined}>{BUSINESS_STATUS_LABEL[u.businessStatus]}</span>],
          ]} /><dl className="review-description"><dt>Deskripsi</dt><dd>{u.description || "Belum diisi"}</dd></dl></Panel>
          <Panel title="Lokasi usaha" tool={<span className="review-location-badge" data-shared={locationShared}>
            {locationShared ? <Eye size={13}/> : <EyeOff size={13}/>}
            {locationShared ? "Disetujui untuk peta publik" : "Internal · Tidak tampil di peta publik"}
          </span>}>
            <Data rows={[["Alamat", u.address], ["Wilayah", wilayah(u.rw, u.rt)], ["Kelurahan, kecamatan, kota", [u.kelurahan, u.kecamatan, u.city].filter(Boolean).join(", ")], ["Koordinat", coordinates ? `${coordinates.lat}, ${coordinates.lng}` : null]]} />
            {coordinates && <div className="review-map"><LeafletMap picked={coordinates} className="h-full" /></div>}
          </Panel>
          <Panel title="Banner profil publik">
            <BannerEditor
              umkmId={id}
              url={banner}
              currentKey={bannerRow?.storageKey ?? null}
              fallbackUrl={fallbackBanner}
              businessName={u.businessName}
              subtitle={bannerSubtitle}
              candidates={bannerCandidates}
              editable={canEditBanner(user, u)}
              shared={granted.has("BUSINESS_PHOTO")}
            />
          </Panel>
          <Panel title={`Foto dokumentasi (${fotoDok.length})`} tool={fotoDok.length > 0 && <small>Klik foto untuk memperbesar</small>}>
            {fotoDok.length ? <ul className="review-gallery">{fotoDok.map(i => (
                <li key={i.id}><ReviewPhoto url={i.imageUrl} caption={[IMAGE_TYPE_LABEL[i.imageType], i.altText].filter(Boolean).join(": ")}
                  shared={granted.has(i.imageType === "PRODUCT" || i.imageType === "PACKAGING" ? "PRODUCT_PHOTO" : "BUSINESS_PHOTO")} /></li>
              ))}</ul> : <p className="text-sm text-muted-foreground">Belum ada foto.</p>}
          </Panel>
          <Panel title={`Produk dan jasa (${u.products.length})`} tool={canAddProduct(user, u) && (
            <ProductDialog umkm={[{ id, name: u.businessName }]} review={needsProductReview(user, u)}>
              <Button variant="outline" aria-label="Tambah produk" className="review-add-product"><Plus />Produk</Button>
            </ProductDialog>
          )}>
            {!u.products.length && <p className="text-sm text-muted-foreground">Belum ada produk.</p>}
            <ul className="review-products divide-y">
              {u.products.map((p) => (
                <li key={p.id} className="flex flex-wrap gap-3 py-3 text-sm">
                  {p.images[0] ? <Image src={p.images[0].imageUrl} alt={p.name} width={72} height={72} className="size-12 rounded-lg object-cover" /> : <span className="grid size-12 place-items-center rounded-lg bg-muted text-muted-foreground"><Package aria-hidden /></span>}
                  <div className="min-w-0 flex-1 basis-32">
                    <p className="flex flex-wrap items-center gap-2 font-semibold">{p.name}<span className={`rounded-full px-2 py-0.5 text-xs ${p.availability === "AVAILABLE" ? "bg-green-100 text-green-900" : "bg-muted text-muted-foreground"}`}>{AVAILABILITY_LABEL[p.availability]}</span>{p.isFeatured && <Star className="ml-1 inline size-3.5 fill-cyan text-cyan" aria-label="Unggulan" />}</p>
                    <p className="review-price">{p.price !== null ? `${rupiah(p.price)}${p.priceUnit ? ` / ${p.priceUnit}` : ""}` : "Harga belum diisi"}{p.price !== null && !p.showPrice && " (harga tidak ditampilkan)"}</p>
                    <p className="text-muted-foreground">{[p.variants.join(", "), !p.isPublished && "tidak ditampilkan ke publik"].filter(Boolean).join(", ")}</p>
                    {p.description && <p className="review-product-description">{p.description}</p>}
                    {p.needsReview && <p className="mt-1 font-semibold text-amber-900">Menunggu persetujuan sebelum tampil di website</p>}
                  </div>
                  {publikasi && p.needsReview && <ActionButton variant="outline" className="ml-auto self-start" aria-label={`Setujui ${p.name}`} action={approveProductAction.bind(null, p.id)} success="Produk disetujui."><Check />Setujui</ActionButton>}
                </li>
              ))}
            </ul>
          </Panel>
          <Panel title="Legalitas (internal)"><Data rows={[["NIB", LEGAL_LABEL[u.nibStatus]], ["Nomor NIB", u.nibNumber], ["Sertifikat halal", LEGAL_LABEL[u.halalStatus]], ["PIRT atau izin lain", LEGAL_LABEL[u.permitStatus]], ...(u.otherCertification ? [["Sertifikasi lain", u.otherCertification] as [string, string]] : [])]} /></Panel>
          <details className="review-extra">
            <summary>Rincian pendataan lainnya</summary>
            <div className="review-extra-body">
              <Panel title="Informasi tambahan"><Data rows={[["Tahun mulai", u.establishedYear], ["Bisa dipasarkan online (internal)", u.onlineReady === null ? null : ya(u.onlineReady)], ["Patokan", u.landmark], ["Usaha rumahan", ya(u.isHomeBased)]]} /></Panel>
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
                        <dt className="text-muted-foreground">{a.question.label}{a.question.deletedAt ? " (di tempat sampah)" : !a.question.isActive && " (pertanyaan nonaktif)"}</dt>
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
          </details>
        </div>

        <aside className="review-side" aria-label="Pemeriksaan dan pendataan">
          {showDecision && <div id="keputusan">
            <Panel title="Keputusan"><ReviewPanel id={id} revision={u.revision} verification={u.verificationStatus} publication={u.publicationStatus} canVerify={verifikasi} canPublish={publikasi} criteria={settings.criteria} profileConsent={profil} /></Panel>
          </div>}
          <Panel title="Pendataan">
            <Data rows={[["Petugas", u.enumerator.name], ["Kelengkapan", <strong key="kelengkapan" className="review-positive">{u.survey?.completenessPercentage ?? 0}%</strong>], ["Dibuat", tanggalJam(u.createdAt)], ["Diperbarui", `${tanggalJam(u.updatedAt)} oleh ${u.updatedBy.name}`]]} />
            {atur && <div className="review-assign"><p>Alihkan ke petugas lain</p><AutoSelect label="Petugas penanggung jawab" value={u.enumeratorId} options={petugas.map((p) => ({ value: p.id, label: p.name }))} action={assignAction.bind(null, id)} /></div>}
          </Panel>
          <Panel title="Persetujuan pemilik">
            {recordLabels.size === 1 && <p className="review-record">Dicatat {recordLabels.values().next().value}</p>}
            <ul className="review-consents">
              {keys(consentLabels).map(k => {
                const c = u.consents.find(record => record.consentType === k)
                const Icon = !c ? CircleMinus : c.isGranted ? CircleCheck : CircleX
                const status = !c ? "Belum dicatat" : c.isGranted ? "Disetujui" : "Tidak disetujui"
                return <li key={k}><Icon size={15} aria-hidden="true" className={!c ? "text-muted-foreground" : c.isGranted ? "review-positive" : "text-red-700"} />
                  <div><span>{consentLabels[k]}</span><span className={c?.isGranted ? "sr-only" : "review-consent-status"}> · {status}</span>
                    {c && recordLabels.size > 1 && <small>{recordLabel(c)}</small>}
                  </div>
                </li>
              })}
            </ul>
          </Panel>
          <Panel title="Riwayat keputusan">
            {!u.verificationLogs.length && <p className="text-sm text-muted-foreground">Belum pernah dikirim untuk verifikasi.</p>}
            <ol className="review-history">
              {u.verificationLogs.map((l) => (
                <li key={l.id}>
                  <p className="font-semibold">{l.previousStatus !== l.newStatus ? `${VERIFICATION_LABEL[l.previousStatus]} menjadi ${VERIFICATION_LABEL[l.newStatus]}` : `${PUBLICATION_LABEL[l.previousPublication]} menjadi ${PUBLICATION_LABEL[l.newPublication]}`}</p>
                  <p className="text-xs text-muted-foreground">{l.reviewer.name}, {tanggalJam(l.createdAt)}</p>
                  {l.notes && <p className="mt-1 whitespace-pre-line">{l.notes}</p>}
                </li>
              ))}
            </ol>
          </Panel>
        </aside>
      </div>
    </div>
  )
}
