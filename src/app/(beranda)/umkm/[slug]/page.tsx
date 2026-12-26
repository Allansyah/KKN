import { cache } from "react"
import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"
import { notFound } from "next/navigation"
import {
  ArrowLeft, ArrowRight, Banknote, Clock3, ExternalLink, Map, MapPin, Navigation, Package, Phone, Store, User,
} from "lucide-react"
import QRCode from "qrcode"
import { ProductPreview } from "@/features/publik/components/product-preview"
import { LeafletMap } from "@/features/peta/components/map"
import { DirectoryShell, getDirectoryContext } from "@/features/publik/components/directory/directory-shell"
import { openingStatus } from "@/features/publik/opening-status"
import { getPublic } from "@/features/publik/publik.service"
import { rupiah, waLink } from "@/lib/format"
import { PLATFORM_LABEL } from "@/lib/labels"
import { ProfileGallery } from "./profile-gallery"
import { ProfileShare } from "./profile-share"
import "./profile.css"

export const dynamic = "force-dynamic"

type Props = { params: Promise<{ slug: string }> }
const ambil = cache(getPublic)

const WA_PATH = "M12.04 2a9.9 9.9 0 0 0-8.44 15.1L2 22l5.05-1.56A9.92 9.92 0 1 0 12.04 2zm0 18.14a8.22 8.22 0 0 1-4.19-1.15l-.3-.18-3 .93.96-2.92-.2-.31a8.23 8.23 0 1 1 6.73 3.63zm4.52-6.16c-.25-.12-1.46-.72-1.69-.8-.22-.08-.39-.12-.55.13-.17.25-.64.8-.78.97-.14.17-.29.19-.54.06a6.75 6.75 0 0 1-1.99-1.23 7.47 7.47 0 0 1-1.38-1.71c-.14-.25-.02-.38.11-.5.11-.11.25-.29.37-.44.12-.14.16-.25.25-.41.08-.17.04-.31-.02-.44-.06-.12-.55-1.33-.76-1.82-.2-.48-.4-.41-.55-.42h-.47c-.16 0-.43.06-.65.31-.23.25-.86.84-.86 2.04 0 1.21.88 2.38 1 2.54.12.17 1.73 2.65 4.2 3.71.59.25 1.05.41 1.4.52.59.19 1.13.16 1.55.1.47-.07 1.46-.6 1.67-1.17.2-.58.2-1.07.14-1.17-.06-.1-.23-.16-.48-.29z"

function WaSvg({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d={WA_PATH} />
    </svg>
  )
}

function formatWaDisplay(phone: string): string {
  const d = phone.replace(/\D/g, "")
  if (d.startsWith("62") && d.length >= 10) {
    const rest = d.slice(2)
    const p1 = rest.slice(0, 3)
    const p2 = rest.slice(3, 7)
    const p3 = rest.slice(7)
    return `+62 ${[p1, p2, p3].filter(Boolean).join("-")}`
  }
  return phone
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const u = await ambil((await params).slug)
  if (!u) return { title: "Usaha tidak ditemukan" }
  const ogImg = u.images[0]?.url ?? u.banner
  return {
    title: `${u.businessName} - Profil UMKM`,
    description: u.description?.slice(0, 160),
    openGraph: { title: u.businessName, images: ogImg ? [ogImg] : [] },
  }
}

export default async function Page({ params }: Props) {
  const slug = (await params).slug
  const [u, context] = await Promise.all([ambil(slug), getDirectoryContext()])
  if (!u) notFound()

  const now = new Date()
  const statusLabel = openingStatus(u, now)
  const isOpen = statusLabel === "Buka"
  const url = new URL(`/umkm/${u.slug}`, process.env.APP_URL || "http://localhost:3000").href
  const qr = await QRCode.toDataURL(url, { width: 600, margin: 1, color: { dark: "#002555", light: "#FFFFFF" } })

  const bannerImg = u.banner ?? u.images[1]?.url ?? u.images[0]?.url ?? null
  const featuredImg = u.images[0] ?? (u.banner ? { url: u.banner, alt: u.businessName } : null)

  const subDesktop = [u.category?.name, u.rw && `RW ${u.rw}`, "Terverifikasi"].filter(Boolean).join(" · ")
  const subMobile = [u.category?.name, u.rw && `RW ${u.rw}`].filter(Boolean).join(" · ")

  const daysText = u.openDays.length === 7 ? "Senin - Minggu" : u.openDays.join(", ")
  const clockText = u.openTime ? `${u.openTime} - ${u.closeTime ?? "selesai"}` : ""
  const fullHours = [daysText, clockText].filter(Boolean).join(", ")
  const shortHours = u.openTime ? `${u.openTime} - ${u.closeTime ?? "selesai"} WIB` : null

  const fullAddress = [
    u.address,
    u.rw ? `${u.rt ? `RT ${u.rt} / ` : ""}RW ${u.rw}` : null,
    u.address ? "Kel. Medokan Semampir" : "Medokan Semampir",
  ].filter(Boolean).join(", ")

  const layanan = [
    u.acceptsOnline && "Pesanan online",
    u.acceptsWalkIn && "Beli di tempat",
    u.hasDelivery && `Pesan antar${u.deliveryArea ? ` (${u.deliveryArea})` : ""}`,
    u.hasPickup && "Ambil sendiri",
  ].filter(Boolean).join(", ")

  const hasCoords = u.latitude !== null && u.longitude !== null
  const routeUrl = hasCoords ? `https://www.google.com/maps/dir/?api=1&destination=${u.latitude},${u.longitude}` : null
  const bothMobileCtas = !!(u.whatsapp && routeUrl)

  const galleryPhotos = u.images.slice(0, 8)
  const pinItem = hasCoords ? [{
    slug: u.slug,
    name: u.businessName,
    status: statusLabel,
    rw: u.rw,
    image: featuredImg?.url,
    whatsapp: u.whatsapp,
    address: u.address,
    latitude: u.latitude!,
    longitude: u.longitude!,
    category: u.category?.name ?? "UMKM",
    color: "#002555",
  }] : []

  return (
    <DirectoryShell context={context}>
      {/* 1. Header Banner Foto dengan Overlay Gelap */}
      <section className={`profile-hero ${bannerImg ? "" : "no-banner"}`}>
        <div className="profile-hero-bg" aria-hidden="true">
          {bannerImg && <Image src={bannerImg} alt="" fill priority sizes="100vw" />}
          <div className="profile-hero-overlay" />
        </div>

        <div className="home-wrap profile-hero-grid">
          <div className="profile-hero-left">
            <div>
              <Link href="/umkm" className="profile-back-desktop">
                <ArrowLeft size={17} aria-hidden="true" />
                <span>Kembali ke Katalog UMKM</span>
              </Link>
              <Link href="/umkm" className="profile-back-mobile">
                <ArrowLeft size={15} aria-hidden="true" />
                <span>Katalog</span>
              </Link>
            </div>

            {/* Judul Desktop */}
            <div className="profile-desktop-head">
              <div className="profile-title-row">
                <h1>{u.businessName}</h1>
                {statusLabel && <span className={`profile-status-pill ${isOpen ? "is-open" : ""}`}>{statusLabel}</span>}
              </div>
              <p className="profile-subtitle">{subDesktop}</p>
            </div>

            {/* Identitas Ringkas Mobile */}
            <div className="profile-mobile-head">
              <div className="profile-mobile-avatar">
                {featuredImg
                  ? <Image src={featuredImg.url} alt={featuredImg.alt} fill sizes="64px" />
                  : <Store size={26} aria-hidden="true" />}
              </div>
              <div className="profile-mobile-meta">
                <div className="profile-mobile-title-row">
                  <h1>{u.businessName}</h1>
                  {statusLabel && <span className={`profile-status-pill ${isOpen ? "is-open" : ""}`}>{statusLabel}</span>}
                </div>
                {subMobile && <p className="profile-mobile-sub">{subMobile}</p>}
                {shortHours && <p className="profile-mobile-hours">{shortHours}</p>}
              </div>
            </div>

            {(u.whatsapp || routeUrl) && (
              <div className={`profile-hero-ctas ${bothMobileCtas ? "" : "single"}`}>
                {u.whatsapp && (
                  <a href={waLink(u.whatsapp)} target="_blank" rel="noopener noreferrer" className="profile-wa-cta">
                    <WaSvg className="wa-icon" />
                    <span className="desktop-label">Hubungi lewat WhatsApp</span>
                    <span className="mobile-label">WhatsApp</span>
                  </a>
                )}
                {routeUrl && (
                  <a href={routeUrl} target="_blank" rel="noopener noreferrer" className="profile-route-mobile">
                    <Navigation size={16} aria-hidden="true" />
                    <span>Rute</span>
                  </a>
                )}
              </div>
            )}
          </div>

          {/* Foto Utama Usaha di Kanan (menumpuk di bawah banner pada desktop) */}
          <div className="profile-hero-featured">
            <div className="profile-featured-frame">
              {featuredImg
                ? <Image src={featuredImg.url} alt={featuredImg.alt} fill priority sizes="(max-width: 1024px) 45vw, 460px" />
                : <Store size={56} strokeWidth={1.25} aria-label="Usaha tanpa foto" />}
            </div>
          </div>
        </div>
      </section>

      {/* 2. Konten Utama Profil */}
      <section className="profile-main">
        <div className="home-wrap profile-main-stack">
          {/* Tentang Usaha & Dokumentasi Foto */}
          {(u.description || galleryPhotos.length > 0) && (
            <div className="profile-about-wrap">
              {u.description && (
                <div>
                  <h2 className="profile-h2">Tentang Usaha</h2>
                  <p className="profile-desc">{u.description}</p>
                </div>
              )}
              {galleryPhotos.length > 0 && <ProfileGallery images={galleryPhotos} />}
            </div>
          )}

          {/* Informasi Usaha */}
          <div data-reveal="" className="profile-divider-section">
            <h2 className="profile-h2">
              <span className="home-wide-only">Informasi Usaha</span>
              <span className="home-mobile-only">Informasi &amp; Lokasi</span>
            </h2>

            <div className="profile-info-grid">
              {fullHours && (
                <div className="profile-info-item desktop-only">
                  <Clock3 size={19} aria-hidden="true" />
                  <div className="profile-info-text">
                    <span className="profile-info-label">Jam Operasional</span>
                    <span className="profile-info-val">{fullHours}</span>
                  </div>
                </div>
              )}

              <div className="profile-info-item">
                <MapPin size={19} aria-hidden="true" />
                <div className="profile-info-text">
                  <span className="profile-info-label">Alamat Lengkap</span>
                  <span className="profile-info-val">
                    {fullAddress}
                    {u.landmark && <span className="home-wide-only">{` (${u.landmark})`}</span>}
                  </span>
                </div>
              </div>

              {u.paymentMethods.length > 0 && (
                <div className="profile-info-item">
                  <Banknote size={19} aria-hidden="true" />
                  <div className="profile-info-text">
                    <span className="profile-info-label">Metode Pembayaran</span>
                    <span className="profile-info-val">
                      <span className="home-mobile-only">Pembayaran: </span>
                      {u.paymentMethods.join(", ")}
                    </span>
                  </div>
                </div>
              )}

              {u.whatsapp && (
                <div className="profile-info-item">
                  <Phone size={19} aria-hidden="true" />
                  <div className="profile-info-text">
                    <span className="profile-info-label">Kontak Pengelola</span>
                    <span className="profile-info-val">{formatWaDisplay(u.whatsapp)}</span>
                  </div>
                </div>
              )}

              {(u.ownerName || layanan) && (
                <div className="profile-info-item desktop-only">
                  <User size={19} aria-hidden="true" />
                  <div className="profile-info-text">
                    <span className="profile-info-label">{u.ownerName ? "Pengelola & Layanan" : "Layanan"}</span>
                    <span className="profile-info-val">
                      {[u.ownerName, u.establishedYear && `Sejak ${u.establishedYear}`, layanan].filter(Boolean).join(" · ")}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {u.socialLinks.length > 0 && (
              <div className="profile-socials">
                {u.socialLinks.map((s) => (
                  <a key={s.platform} href={s.url} target="_blank" rel="noopener noreferrer nofollow" className="profile-social-pill">
                    <span>{PLATFORM_LABEL[s.platform]}</span>
                    <ExternalLink size={13} aria-hidden="true" />
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* Daftar Produk */}
          <div id="daftar-produk" className="profile-divider-section">
            <div data-reveal="" className="profile-section-head">
              <h2 className="profile-h2">Produk</h2>
              <Link href={`/produk?q=${encodeURIComponent(u.businessName)}`} className="profile-outline-link">
                <span>Lihat Semua Produk</span>
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>

            {u.products.length > 0 ? (
              <div className="profile-products-grid">
                {u.products.map((p) => (
                  <ProductPreview
                      key={p.id}
                      className="profile-product-card"
                      product={p}
                      shop={{
                        businessName: u.businessName,
                        slug: u.slug,
                        whatsapp: u.whatsapp,
                        image: featuredImg?.url,
                        brand: u.brand,
                        category: u.category?.name ?? null,
                        categorySlug: u.category?.slug ?? null,
                        rw: u.rw,
                        acceptsOnline: u.acceptsOnline,
                        acceptsWalkIn: u.acceptsWalkIn,
                        hasDelivery: u.hasDelivery,
                        hasPickup: u.hasPickup,
                        deliveryArea: u.deliveryArea,
                        paymentMethods: u.paymentMethods,
                      }}
                      tokoSendiri
                    >
                      <button type="button" data-pv-open="" aria-haspopup="dialog" className="profile-product-photo pv-trigger" aria-label={`Lihat detail ${p.name}`}>
                        {p.images[0]
                          ? <Image src={p.images[0].url} alt={p.images[0].alt} fill sizes="(max-width: 767px) 48vw, 260px" />
                          : <Package size={32} aria-hidden="true" />}
                      </button>

                    <div className="profile-product-body">
                      <div className="profile-product-copy">
                        <h3>{p.name}</h3>
                        {p.description && <p className="profile-product-desc">{p.description}</p>}
                        {/* Harga tampil di atas tombol pada tampilan mobile */}
                        {p.price !== null && (
                          <span className="profile-product-price home-mobile-only">
                            {rupiah(p.price)} {p.priceUnit && <span>/{p.priceUnit}</span>}
                          </span>
                        )}
                      </div>

                      <div className="profile-product-foot">
                        <span className="profile-product-price home-wide-only">
                          {p.price !== null
                            ? <>{rupiah(p.price)} {p.priceUnit && <span>/{p.priceUnit}</span>}</>
                            : <span>Tanya harga</span>}
                        </span>

                        {u.whatsapp && (
                          <a
                            href={waLink(u.whatsapp, p.name)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="profile-order-btn"
                          >
                            <WaSvg />
                            <span>{p.availability === "OUT_OF_STOCK" ? "Tanya" : "Pesan"}</span>
                          </a>
                        )}
                      </div>
                    </div>
                  </ProductPreview>
                ))}
              </div>
            ) : (
              <p className="profile-empty-note">Belum ada produk yang ditampilkan untuk usaha ini.</p>
            )}
          </div>
        </div>
      </section>

      {/* 3. Lokasi Usaha & Bagikan Profil (QR Code) */}
      <section className="profile-bottom-section">
        <div className="home-wrap profile-bottom-grid">
          <div data-reveal="" className="profile-location-col">
            <h2 className="profile-h2-lg">Lokasi Usaha</h2>

            {hasCoords ? (
              <>
                <div className="profile-map-card">
                  <LeafletMap pins={pinItem} labels className="h-full border-0 rounded-none" />
                </div>
                <div className="profile-map-links">
                  {context.mapEnabled && (
                    <Link href="/peta" className="profile-map-link">
                      <Map size={17} aria-hidden="true" />
                      <span className="home-wide-only">Lihat di Peta Sebaran UMKM</span>
                      <span className="home-mobile-only">Peta Sebaran UMKM</span>
                    </Link>
                  )}
                  {routeUrl && (
                    <a href={routeUrl} target="_blank" rel="noopener noreferrer" className="profile-map-link home-wide-only">
                      <Navigation size={16} aria-hidden="true" />
                      <span>Buka Petunjuk Arah</span>
                    </a>
                  )}
                </div>
              </>
            ) : (
              <p className="profile-location-private">
                Pemilik memilih tidak menampilkan titik lokasi di peta. Silakan hubungi pengelola usaha untuk menanyakan alamat lengkap.
              </p>
            )}
          </div>

          <div data-reveal="" className="profile-share-col">
            <h2 className="profile-h2-lg">Bagikan Profil</h2>
            <ProfileShare
              businessName={u.businessName}
              slug={u.slug}
              url={url}
              qr={qr}
              subtitle={subMobile}
              statusLabel={statusLabel}
              isOpen={isOpen}
              hours={shortHours}
              address={u.address ?? fullAddress}
              bannerUrl={bannerImg}
              photoUrl={featuredImg?.url ?? null}
            />
          </div>
        </div>
      </section>
    </DirectoryShell>
  )
}
