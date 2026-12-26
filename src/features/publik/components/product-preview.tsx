"use client"

import { useRef, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { Dialog as D } from "radix-ui"
import { ChevronLeft, ChevronRight, Clock3, MessageCircle, Package, Palette, Store, X } from "lucide-react"
import { rupiah, waLink } from "@/lib/format"
import { AVAILABILITY_LABEL, KIND_LABEL } from "@/lib/labels"
import type { PublicProduct } from "@/features/publik/publik.service"
import "./product-preview.css"

type Produk = Pick<PublicProduct,
  "name" | "kind" | "category" | "description" | "price" | "priceUnit" | "variants" | "availability" |
  "acceptsCustomOrder" | "acceptsPreorder" | "images">
type Toko = { businessName: string; slug: string; whatsapp: string | null; image?: string }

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
  const habis = p.availability === "OUT_OF_STOCK"
  const panjang = (p.description?.length ?? 0) > PANJANG || (p.description?.split("\n").length ?? 0) > 4
  const pesan = [
    p.acceptsPreorder && { ikon: Clock3, teks: "Bisa pre-order", sub: "Pesan dulu, dibuat atau disiapkan kemudian" },
    p.acceptsCustomOrder && { ikon: Palette, teks: "Terima pesanan khusus", sub: "Bisa minta ukuran, jumlah, atau model sendiri" },
  ].filter((x) => !!x)

  return (
    <>
      <div className="pv-head">
        <span className="pv-handle" aria-hidden="true" />
        <span className="pv-head-title">Detail {KIND_LABEL[p.kind].toLowerCase()}</span>
        <D.Close className="pv-close" aria-label="Tutup"><X size={20} /></D.Close>
      </div>

      <Galeri images={p.images} name={p.name} />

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
              <h3>Pilihan tersedia</h3>
              <ul className="pv-chips">{p.variants.map((v, i) => <li key={i}>{v}</li>)}</ul>
            </section>
          )}

          {pesan.length > 0 && (
            <section className="pv-section">
              <h3>Cara pesan</h3>
              <ul className="pv-flags">{pesan.map(({ ikon: Ikon, teks, sub }) => (
                <li key={teks}><Ikon size={18} aria-hidden="true" /><span><strong>{teks}</strong><small>{sub}</small></span></li>
              ))}</ul>
            </section>
          )}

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
            ? <a className="pv-order" href={waLink(shop.whatsapp, p.name)} target="_blank" rel="noopener noreferrer"><MessageCircle size={18} />{habis ? "Tanya stok lewat WhatsApp" : "Pesan lewat WhatsApp"}</a>
            : tokoSendiri ? <p className="pv-cta-note">Penjual belum mencantumkan WhatsApp. Lihat cara pesan di halaman ini.</p>
              : <Link className="pv-order" href={`/umkm/${shop.slug}`}><Store size={18} />Lihat profil usaha</Link>}
        </div>
      </div>
    </>
  )
}

/** Galeri geser (scroll-snap) dengan penghitung, tombol panah (perangkat ber-mouse), dan thumbnail (layar lebar). */
function Galeri({ images, name }: { images: Produk["images"]; name: string }) {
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
