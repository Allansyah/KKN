import { cache } from "react"
import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeft, Clock, ExternalLink, MapPin, MessageCircle, Star, Store } from "lucide-react"
import QRCode from "qrcode"
import { LeafletMap } from "@/features/peta/components/map"
import { ProductCard } from "@/features/publik/components/product-card"
import { ShareButtons } from "@/features/publik/components/share-buttons"
import { Button } from "@/components/ui/button"
import { waLink } from "@/lib/format"
import { BUSINESS_STATUS_LABEL, PLATFORM_LABEL } from "@/lib/labels"
import { getPublic } from "@/features/publik/publik.service"

type Props = { params: Promise<{ slug: string }> }
const ambil = cache(getPublic)

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const u = await ambil((await params).slug)
  if (!u) return { title: "Usaha tidak ditemukan" }
  return { title: u.businessName, description: u.description?.slice(0, 160), openGraph: { title: u.businessName, images: u.images[0] ? [u.images[0].url] : [] } }
}

export default async function Page({ params }: Props) {
  const u = await ambil((await params).slug)
  if (!u) notFound()
  const url = new URL(`/umkm/${u.slug}`, process.env.APP_URL || "http://localhost:3000").href
  const qr = await QRCode.toDataURL(url, { width: 600, margin: 2, color: { dark: "#084070" } })
  const layanan = [u.acceptsOnline && "Pesanan online", u.acceptsWalkIn && "Beli langsung di tempat", u.hasDelivery && `Antar${u.deliveryArea ? ` (${u.deliveryArea})` : ""}`, u.hasPickup && "Ambil sendiri"].filter(Boolean)
  const info: [string, React.ReactNode][] = ([
    ["Pemilik", u.ownerName], ["Merek", u.brand], ["Berdiri sejak", u.establishedYear], ["Layanan", layanan.join(", ")], ["Pembayaran", u.paymentMethods.join(", ")],
  ] as [string, React.ReactNode][]).filter(([, v]) => v)
  return (
    <>
      <div className="field">
        <div className="wadah grid gap-x-16 gap-y-8 pt-6 lg:grid-cols-2 lg:pt-10">
          <div className="min-w-0 lg:pb-20">
            <Link href="/umkm" className="tautan"><ArrowLeft className="size-4" />Katalog UMKM</Link>
            <h1 className="mt-6 text-display font-extrabold lg:mt-8">{u.businessName}</h1>
            <p className="mt-5 text-lead text-di-navy">{u.category?.name}</p>
            {(u.isFeatured || u.businessStatus !== "ACTIVE") && (
              <p className="mt-3 flex flex-wrap gap-x-5 gap-y-2 font-semibold">
                {u.isFeatured && <span className="inline-flex items-center gap-2"><Star className="size-5 fill-langit text-langit" aria-hidden />UMKM unggulan</span>}
                {u.businessStatus !== "ACTIVE" && <span>{BUSINESS_STATUS_LABEL[u.businessStatus]}</span>}
              </p>
            )}
            {u.whatsapp && <Button asChild size="xl" className="mt-8 max-sm:w-full"><a href={waLink(u.whatsapp)} target="_blank" rel="noopener noreferrer"><MessageCircle />Hubungi lewat WhatsApp</a></Button>}
          </div>
          <div className="relative -mb-12 aspect-4/3 overflow-hidden rounded-xl bg-accent lg:-mb-20 lg:aspect-auto lg:min-h-120">
            {u.images[0] ? <Image src={u.images[0].url} alt={u.images[0].alt} fill priority sizes="(max-width: 1024px) 100vw, 640px" className="object-cover" /> : <Store className="absolute inset-0 m-auto size-20 text-biru" strokeWidth={1} aria-hidden />}
          </div>
        </div>
      </div>

      <section className="wadah grid gap-x-16 gap-y-10 pt-24 pb-16 lg:grid-cols-2 lg:pt-32 lg:pb-24" aria-label="Profil usaha">
        <div className="min-w-0">
          {u.description && <p className="max-w-[56ch] text-lead whitespace-pre-line">{u.description}</p>}
          {u.images.length > 1 && (
            <ul className="mt-8 grid grid-cols-3 gap-3 sm:grid-cols-4" aria-label="Galeri foto">
              {u.images.slice(1).map((i) => <li key={i.url}><a href={i.url} target="_blank" rel="noopener" className="relative block aspect-square rounded-lg"><Image src={i.url} alt={i.alt} fill sizes="160px" className="rounded-lg object-cover" /></a></li>)}
            </ul>
          )}
        </div>
        <div className="flex min-w-0 flex-col gap-6">
          {(u.openDays.length > 0 || u.openTime) && <p className="flex gap-4"><Clock className="size-6 shrink-0 text-biru" aria-hidden /><span>{u.openDays.length === 7 ? "Setiap hari" : u.openDays.join(", ")}{u.openTime && <span className="block text-muted-foreground">{u.openTime} - {u.closeTime ?? "selesai"}</span>}</span></p>}
          <p className="flex gap-4"><MapPin className="size-6 shrink-0 text-biru" aria-hidden /><span className="min-w-0 break-words">{u.address ?? "Medokan Semampir"}{u.rw && `, ${u.rt ? `RT ${u.rt} / ` : ""}RW ${u.rw}`}{u.landmark && <span className="block text-muted-foreground">Patokan: {u.landmark}</span>}</span></p>
          {info.length > 0 && <dl className="grid grid-cols-[8rem_minmax(0,1fr)] gap-y-3 border-t pt-6">{info.map(([k, v]) => <div key={k} className="contents"><dt className="text-muted-foreground">{k}</dt><dd className="min-w-0 break-words">{v}</dd></div>)}</dl>}
          {u.socialLinks.length > 0 && <div className="flex flex-wrap gap-2">{u.socialLinks.map((s) => <Button key={s.platform} asChild variant="outline" size="lg"><a href={s.url} target="_blank" rel="noopener noreferrer nofollow">{PLATFORM_LABEL[s.platform]}<ExternalLink /></a></Button>)}</div>}
        </div>
      </section>

      <section className="bg-secondary">
        <div className="bagian wadah">
          <h2 className="mb-8 text-section font-extrabold text-navy lg:mb-12">Produk dan jasa</h2>
          {u.products.length ? <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">{u.products.map((p) => <li key={p.id}><ProductCard p={p} whatsapp={u.whatsapp} /></li>)}</ul> : <p className="text-lead text-muted-foreground">Belum ada produk yang ditampilkan.</p>}
        </div>
      </section>

      <section className="bagian wadah grid gap-x-16 gap-y-12 lg:grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)]">
        {u.latitude !== null && u.longitude !== null ? (
          <div className="min-w-0">
            <h2 className="mb-8 text-section font-extrabold text-navy">Lokasi usaha</h2>
            <LeafletMap picked={{ lat: u.latitude, lng: u.longitude }} className="rounded-xl border h-96" />
            <a className="tautan mt-3 text-biru" href={`https://www.google.com/maps/dir/?api=1&destination=${u.latitude},${u.longitude}`} target="_blank" rel="noopener noreferrer">Petunjuk arah<ExternalLink className="size-4" /></a>
          </div>
        ) : <p className="max-w-[44ch] text-lead text-muted-foreground">Pemilik memilih tidak menampilkan titik lokasi. Hubungi usahanya untuk menanyakan alamat.</p>}
        <div>
          <h2 className="mb-8 text-section font-extrabold text-navy">Bagikan profil</h2>
          {/* eslint-disable-next-line @next/next/no-img-element -- data URL */}
          <img src={qr} alt={`QR Code profil ${u.businessName}`} width={200} height={200} className="mb-5 rounded-xl border" />
          <ShareButtons title={u.businessName} url={url} qr={qr} file={`qr-${u.slug}.png`} />
        </div>
      </section>
    </>
  )
}
