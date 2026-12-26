"use client"

import { useEffect, useRef, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { Dialog as D } from "radix-ui"
import { ChevronLeft, ChevronRight, MessageCircle, Package, Store, X } from "lucide-react"
import { rupiah, waLink } from "@/lib/format"
import { AVAILABILITY_LABEL, KIND_LABEL } from "@/lib/labels"
import type { PublicProduct } from "@/features/publik/publik.service"
import "./product-preview.css"

type Produk = Pick<PublicProduct,
  "name" | "kind" | "category" | "description" | "price" | "priceUnit" | "variants" | "availability" |
  "acceptsCustomOrder" | "acceptsPreorder" | "images">
type Toko = {
  businessName: string
  slug: string
  whatsapp: string | null
  image?: string
  brand?: string | null
  category?: string | null
  categorySlug?: string | null
  rw?: string | null
  acceptsOnline?: boolean
  acceptsWalkIn?: boolean
  hasDelivery?: boolean
  hasPickup?: boolean
  deliveryArea?: string | null
  paymentMethods?: string[]
}

const PANJANG = 220

/**
 * Detail produk dalam jendela, mengikuti pola umum marketplace: galeri geser, harga, pilihan, cara pesan, penjual,
 * dan tombol pesan yang selalu terlihat. HP: sheet dari bawah. Tablet: satu kolom. Desktop: dua kolom.
 * Datanya sama dengan kartu (sudah disaring persetujuan pemilik di publik.service), jadi tidak ada data tambahan yang terbuka.
 * `children` adalah pemicu (foto kartu). `tokoSendiri`: di halaman profil usaha, tautan ke profil disembunyikan.
 */
export function ProductPreview({ product: p, shop, tokoSendiri = false, children }: {
  product: Produk; shop: Toko; tokoSendiri?: boolean; children: React.ReactNode
}) {
  const [wadah, setWadah] = useState<HTMLElement | null>(null)
  return (
    <D.Root onOpenChange={(buka) => {
      // Dipasang di dalam .home-page supaya font dan warna halaman publik ikut berlaku.
      if (buka) setWadah(document.querySelector<HTMLElement>(".home-page"))
    }}>
      <D.Trigger asChild>{children}</D.Trigger>
      <D.Portal container={wadah}>
        <D.Overlay className="pv-overlay" />
        <D.Content className="pv-box" aria-describedby={undefined}
          onOpenAutoFocus={(e) => { e.preventDefault(); (e.currentTarget as HTMLElement).focus() }}>
          <Isi p={p} shop={shop} tokoSendiri={tokoSendiri} />
        </D.Content>
      </D.Portal>
    </D.Root>
  )
}

function Isi({ p, shop, tokoSendiri }: { p: Produk; shop: Toko; tokoSendiri: boolean }) {
  const [lengkap, setLengkap] = useState(false)
  const [varianAktif, setVarianAktif] = useState<number | null>(null)
  const [fotoTarget, setFotoTarget] = useState<{ index: number; seq: number } | null>(null)
  const habis = p.availability === "OUT_OF_STOCK"
  const panjang = (p.description?.length ?? 0) > PANJANG || (p.description?.split("\n").length ?? 0) > 4
  const varianTerpilih = varianAktif !== null ? p.variants[varianAktif] ?? null : null

  const layanan = [
    shop.acceptsWalkIn && "Beli di tempat",
    shop.acceptsOnline && "Pesanan online",
    shop.hasPickup && "Ambil sendiri",
    shop.hasDelivery && (shop.deliveryArea ? `Pesan antar (${shop.deliveryArea})` : "Pesan antar"),
  ].filter((x): x is string => Boolean(x))

  const specs: { label: string; value: string }[] = [
    {
      label: "Kategori",
      value: shop.category || p.category?.trim() || KIND_LABEL[p.kind],
    },
    { label: "Jenis", value: KIND_LABEL[p.kind] },
    ...(shop.brand?.trim() ? [{ label: "Merek", value: shop.brand.trim() }] : []),
    { label: "Ketersediaan", value: AVAILABILITY_LABEL[p.availability] },
    ...(p.priceUnit?.trim() ? [{ label: "Satuan", value: p.priceUnit.trim() }] : []),
    { label: "Pre-order", value: p.acceptsPreorder ? "Tersedia" : "Tidak" },
    { label: "Pesanan Khusus", value: p.acceptsCustomOrder ? "Ya (bisa custom)" : "Tidak" },
    ...(layanan.length > 0 ? [{ label: "Layanan", value: layanan.join(", ") }] : []),
    ...(shop.paymentMethods?.length ? [{ label: "Pembayaran", value: shop.paymentMethods.join(", ") }] : []),
    ...(shop.rw !== undefined
      ? [{ label: "Lokasi Usaha", value: shop.rw ? `RW ${shop.rw}, Kel. Medokan Semampir, Surabaya` : "Kel. Medokan Semampir, Surabaya" }]
      : []),
  ]

  return (
    <>
      <div className="pv-head">
        <span className="pv-handle" aria-hidden="true" />
        <span className="pv-head-title">Detail {KIND_LABEL[p.kind].toLowerCase()}</span>
        <D.Close className="pv-close" aria-label="Tutup"><X size={20} /></D.Close>
      </div>

      <Galeri images={p.images} name={p.name} target={fotoTarget} />

      <div className="pv-side">
        <div className="pv-info">
          <p className={`pv-price${p.price === null ? " is-muted" : ""}`}>
            {p.price !== null ? <>{rupiah(p.price)}{p.priceUnit && <span> / {p.priceUnit}</span>}</> : "Harga belum dicantumkan"}
          </p>
          <D.Title className="pv-title">{p.name}</D.Title>
          <p className="pv-tags">
            <span>{p.category || KIND_LABEL[p.kind]}</span>
            <span className={habis ? "is-out" : "is-in"}>{AVAILABILITY_LABEL[p.availability]}</span>
          </p>

          {p.variants.length > 0 && (
            <section className="pv-section">
              <div className="pv-section-head">
                <h3>Pilihan tersedia</h3>
                {varianTerpilih && <span className="pv-picked">Dipilih: {varianTerpilih}</span>}
              </div>
              <ul className="pv-chips">
                {p.variants.map((v, i) => (
                  <li key={i}>
                    <button
                      type="button"
                      className="pv-chip"
                      aria-pressed={varianAktif === i}
                      onClick={() => {
                        const next = varianAktif === i ? null : i
                        setVarianAktif(next)
                        if (next !== null && p.images.length > 1 && next < p.images.length) {
                          setFotoTarget((prev) => ({ index: next, seq: (prev?.seq ?? 0) + 1 }))
                        }
                      }}
                    >
                      {v}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="pv-section">
            <h3>Spesifikasi {KIND_LABEL[p.kind]}</h3>
            <dl className="pv-specs">
              {specs.map((row) => (
                <div key={row.label} className="pv-spec-row">
                  <dt>{row.label}</dt>
                  <dd>{row.value}</dd>
                </div>
              ))}
            </dl>
          </section>

          {p.description && (
            <section className="pv-section">
              <h3>Deskripsi</h3>
              <p className={`pv-desc${panjang && !lengkap ? " is-clamped" : ""}`}>{p.description}</p>
              {panjang && <button type="button" className="pv-more" aria-expanded={lengkap} onClick={() => setLengkap(!lengkap)}>
                {lengkap ? "Tampilkan lebih sedikit" : "Baca selengkapnya"}
              </button>}
            </section>
          )}

          <section className="pv-section pv-seller">
            <span className="pv-avatar" aria-hidden="true">{shop.image ? <Image src={shop.image} alt="" fill sizes="44px" /> : <Store size={18} />}</span>
            <span className="pv-seller-name"><small>Dijual oleh</small><strong>{shop.businessName}</strong></span>
            {!tokoSendiri && <Link href={`/umkm/${shop.slug}`} className="pv-seller-link">Kunjungi</Link>}
          </section>
        </div>

        <div className="pv-cta">
          {shop.whatsapp
            ? <a className="pv-order" href={waLink(shop.whatsapp, p.name, varianTerpilih)} target="_blank" rel="noopener noreferrer"><MessageCircle size={18} />{habis ? "Tanya stok lewat WhatsApp" : "Pesan lewat WhatsApp"}</a>
            : tokoSendiri ? <p className="pv-cta-note">Penjual belum mencantumkan WhatsApp. Lihat cara pesan di halaman ini.</p>
              : <Link className="pv-order" href={`/umkm/${shop.slug}`}><Store size={18} />Lihat profil usaha</Link>}
        </div>
      </div>
    </>
  )
}

/** Galeri geser (scroll-snap) dengan penghitung, tombol panah (perangkat ber-mouse), dan thumbnail (layar lebar). */
function Galeri({ images, name, target }: { images: Produk["images"]; name: string; target?: { index: number; seq: number } | null }) {
  const jalur = useRef<HTMLDivElement>(null)
  const [aktif, setAktif] = useState(0)
  const banyak = images.length > 1
  const ke = (i: number) => {
    const el = jalur.current
    if (!el) return
    const n = (i + images.length) % images.length
    const halus = !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    el.scrollTo({ left: n * el.clientWidth, behavior: halus ? "smooth" : "auto" })
    setAktif(n)
  }

  useEffect(() => {
    if (!target || !images.length) return
    const el = jalur.current
    if (!el) return
    const n = (target.index + images.length) % images.length
    const halus = !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    el.scrollTo({ left: n * el.clientWidth, behavior: halus ? "smooth" : "auto" })
  }, [target, images.length])

  if (!images.length) return <div className="pv-gallery"><div className="pv-empty"><Package size={44} aria-hidden="true" /><span>Belum ada foto</span></div></div>

  return (
    <div className="pv-gallery">
      <div className="pv-stage">
        <div ref={jalur} className="pv-track" role="group" aria-roledescription="galeri" aria-label={`Foto ${name}`}
          onScroll={(e) => { const el = e.currentTarget; setAktif(Math.round(el.scrollLeft / Math.max(1, el.clientWidth))) }}>
          {images.map((img, i) => (
            <div key={i} className="pv-slide" aria-label={`Foto ${i + 1} dari ${images.length}`} aria-hidden={i !== aktif}>
              <Image src={img.url} alt={img.alt} fill sizes="(min-width: 960px) 500px, (min-width: 640px) 600px, 100vw" priority={i === 0} />
            </div>
          ))}
        </div>
        {banyak && <>
          <button type="button" className="pv-nav is-prev" aria-label="Foto sebelumnya" onClick={() => ke(aktif - 1)}><ChevronLeft size={20} /></button>
          <button type="button" className="pv-nav is-next" aria-label="Foto berikutnya" onClick={() => ke(aktif + 1)}><ChevronRight size={20} /></button>
          <span className="pv-count" aria-live="polite">{aktif + 1}/{images.length}</span>
        </>}
      </div>
      {banyak && (
        <div className="pv-thumbs">
          {images.map((img, i) => (
            <button key={i} type="button" className="pv-thumb" aria-pressed={i === aktif} aria-label={`Lihat foto ${i + 1}`} onClick={() => ke(i)}>
              <Image src={img.url} alt="" fill sizes="56px" />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
