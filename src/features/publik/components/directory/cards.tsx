import Image from "next/image"
import Link from "next/link"
import { Clock3, MapPin, MessageCircle, Navigation, Package, Store } from "lucide-react"
import type { PublicCard, PublicProduct } from "@/features/publik/publik.service"
import { rupiah, waLink } from "@/lib/format"
import { openingStatus, type Schedule } from "@/features/publik/opening-status"
import { ProductPreview } from "@/features/publik/components/product-preview"

function Hours({ shop, now }: { shop: Schedule; now: Date }) {
  const { openTime, closeTime } = shop
  const label = openingStatus(shop, now)
  return <div className="home-meta home-hours"><Clock3 size={16} /><span>{openTime && closeTime ? `${openTime} – ${closeTime}` : "Jam belum diisi"}</span>
    <span className={`home-status ${label === "Buka" ? "is-open" : ""}`}>{label}</span></div>
}

function RouteLink({ shop }: { shop: Pick<PublicCard, "latitude" | "longitude"> }) {
  if (shop.latitude == null || shop.longitude == null) return null
  return <a className="home-action" href={`https://www.google.com/maps/dir/?api=1&destination=${shop.latitude},${shop.longitude}`} target="_blank" rel="noopener noreferrer"><Navigation size={15} />Rute</a>
}

function Photo({ src, alt, product = false }: { src?: string; alt: string; product?: boolean }) {
  return <div className={`home-photo ${product ? "square" : ""}`}>
    {src ? <Image fill src={src} alt={alt} sizes={product ? "(min-width: 900px) 250px, 45vw" : "(min-width: 900px) 350px, 45vw"} />
      : product ? <Package size={36} aria-label="Produk tanpa foto" /> : <Store size={36} aria-label="Usaha tanpa foto" />}
  </div>
}

function Avatar({ src }: { src?: string }) {
  return <span className="home-avatar" aria-hidden="true">{src ? <Image fill src={src} alt="" sizes="36px" /> : <Store size={15} />}</span>
}

export function BusinessCard({ shop, now }: { shop: PublicCard; now: Date }) {
  const coverSrc = shop.banner ?? shop.images[0]?.url
  const avatarSrc = shop.images[0]?.url ?? shop.banner ?? undefined
  return <article data-reveal="" className="home-card">
    <Photo src={coverSrc} alt={shop.images[0]?.alt ?? shop.businessName} />
    <div className="home-card-body">
      <div className="home-identity"><Avatar src={avatarSrc} /><div><h3>{shop.businessName}</h3><small>{shop.category?.name}{shop.rw && <span className="home-mobile-only">{shop.category && " · "}RW {shop.rw}</span>}</small></div>{shop.rw && <small className="home-rw">RW {shop.rw}</small>}</div>
      <Hours shop={shop} now={now} />
      {shop.address && <div className="home-meta"><MapPin size={16} /><span>{shop.address}</span></div>}
      <div className="home-actions"><Link className="home-action primary" href={`/umkm/${shop.slug}`}>Lihat Profil</Link><RouteLink shop={shop} /></div>
    </div>
  </article>
}

export function LocalProduct({ product: p, now }: { product: PublicProduct; now: Date }) {
  const shop = p.umkm
  return <article data-reveal="" className="home-card home-product">
    <ProductPreview product={p} shop={shop}>
      <button type="button" className="pv-trigger" aria-label={`Lihat detail ${p.name}`}><Photo product src={p.images[0]?.url} alt={p.images[0]?.alt ?? p.name} /></button>
    </ProductPreview>
    <h3>{p.name}</h3>
    {p.price !== null && <p className="home-price">{rupiah(p.price)} {p.priceUnit && <small>/ {p.priceUnit}</small>}</p>}
    <Link className="home-seller" href={`/umkm/${shop.slug}`}><Avatar src={shop.image} /><span>{shop.businessName}</span></Link>
    <Hours shop={shop} now={now} />
    <div className="home-actions">
      {shop.whatsapp ? <a className="home-action order" href={waLink(shop.whatsapp, p.name)} target="_blank" rel="noopener noreferrer"><MessageCircle size={15} />{p.availability === "OUT_OF_STOCK" ? "Tanya stok" : "Pesan Sekarang"}</a>
        : <Link className="home-action primary" href={`/umkm/${shop.slug}`}>Lihat usaha</Link>}
      <RouteLink shop={shop} />
    </div>
  </article>
}
