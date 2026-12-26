"use client"

import { useRef, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { Dialog as D } from "radix-ui"
import { ChevronLeft, ChevronRight, MessageCircle, Minus, Package, Plus, Store, X } from "lucide-react"
import { rupiah, waPesanan } from "@/lib/format"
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
const MAKS_JUMLAH = 999
/** Elemen interaktif di dalam kartu tetap menjalankan fungsinya sendiri (tautan toko, WhatsApp, rute). */
const INTERAKTIF = "a, button, input, select, textarea, label, [role=button]"

/**
 * Detail produk dalam jendela, mengikuti pola umum marketplace: galeri geser, harga, pilihan, jumlah, penjual,
 * dan tombol pesan yang selalu terlihat. HP: sheet dari bawah. Tablet: satu kolom. Desktop: dua kolom.
 * Datanya sama dengan kartu (sudah disaring persetujuan pemilik di publik.service), jadi tidak ada data tambahan yang terbuka.
 *
 * Komponen ini merender `<article>` kartu produk (className diteruskan); `children` adalah isi kartu.
 * Klik di mana saja pada kartu membuka jendela, kecuali tautan/tombol lain di dalamnya.
 * Untuk keyboard, kartu wajib punya satu tombol ber-atribut `data-pv-open` (biasanya fotonya); fokus kembali ke sana saat ditutup.
 * `tokoSendiri`: di halaman profil usaha, tautan ke profil disembunyikan.
 */
export function ProductPreview({ product: p, shop, tokoSendiri = false, className, children }: {
  product: Produk; shop: Toko; tokoSendiri?: boolean; className: string; children: React.ReactNode
}) {
  const [buka, setBuka] = useState(false)
  const [wadah, setWadah] = useState<HTMLElement | null>(null)
  const kartu = useRef<HTMLElement>(null)
  const bukaJendela = () => {
    // Dipasang di dalam .home-page supaya font dan warna halaman publik ikut berlaku.
    setWadah(document.querySelector<HTMLElement>(".home-page"))
    setBuka(true)
  }
  return (
    <>
      <article ref={kartu} data-reveal="" className={`${className} pv-card`} onClick={(e) => {
        const t = e.target as Element
        if (t.closest(INTERAKTIF) && !t.closest("[data-pv-open]")) return
        if (window.getSelection()?.toString()) return // sedang menyeleksi teks
        bukaJendela()
      }}>{children}</article>
      <D.Root open={buka} onOpenChange={setBuka}>
        <D.Portal container={wadah}>
          <D.Overlay className="pv-overlay" data-lenis-prevent="" />
          <D.Content className="pv-box" data-lenis-prevent="" aria-describedby={undefined}
            onOpenAutoFocus={(e) => { e.preventDefault(); (e.currentTarget as HTMLElement).focus() }}
            onCloseAutoFocus={(e) => { e.preventDefault(); kartu.current?.querySelector<HTMLElement>("[data-pv-open]")?.focus() }}>
            <Isi p={p} shop={shop} tokoSendiri={tokoSendiri} />
          </D.Content>
        </D.Portal>
      </D.Root>
    </>
  )
}

function Isi({ p, shop, tokoSendiri }: { p: Produk; shop: Toko; tokoSendiri: boolean }) {
  const [lengkap, setLengkap] = useState(false)
  const adaVarian = p.variants.length > 0
  // Tanpa varian: satu jumlah (minimal 1). Dengan varian: jumlah per varian (boleh 0), satu varian langsung terisi 1.
  const [jumlahVarian, setJumlahVarian] = useState<number[]>(() => p.variants.map(() => (p.variants.length === 1 ? 1 : 0)))
  const [jumlahTunggal, setJumlahTunggal] = useState(1)
  const [perluPilih, setPerluPilih] = useState(false)
  const bagianVarian = useRef<HTMLElement>(null)
  const habis = p.availability === "OUT_OF_STOCK"
  const panjang = (p.description?.length ?? 0) > PANJANG || (p.description?.split("\n").length ?? 0) > 4
  const items = adaVarian ? p.variants.map((varian, i) => ({ varian, jumlah: jumlahVarian[i] ?? 0 })) : [{ varian: null, jumlah: jumlahTunggal }]
  const total = items.reduce((n, i) => n + i.jumlah, 0)
  const satuan = p.priceUnit?.trim() || "item"
  const ubahVarian = (i: number, n: number) => {
    setJumlahVarian((lama) => lama.map((x, j) => (j === i ? n : x)))
    if (n > 0) setPerluPilih(false)
  }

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

      <Galeri images={p.images} name={p.name} />

      <div className="pv-side" data-lenis-prevent="">
        <div className="pv-info">
          <p className={`pv-price${p.price === null ? " is-muted" : ""}`}>
            {p.price !== null ? <>{rupiah(p.price)}{p.priceUnit && <span> / {p.priceUnit}</span>}</> : "Harga belum dicantumkan"}
          </p>
          <D.Title className="pv-title">{p.name}</D.Title>
          <p className="pv-tags">
            <span>{p.category || KIND_LABEL[p.kind]}</span>
            <span className={habis ? "is-out" : "is-in"}>{AVAILABILITY_LABEL[p.availability]}</span>
          </p>

          {adaVarian && !shop.whatsapp && (
            <section className="pv-section" aria-labelledby="pv-varian">
              <h3 id="pv-varian">Varian tersedia</h3>
              <ul className="pv-chips">{p.variants.map((v, i) => <li key={i} className="pv-chip is-static">{v}</li>)}</ul>
            </section>
          )}

          {adaVarian && shop.whatsapp && (
            <section ref={bagianVarian} className={`pv-section${perluPilih && total === 0 ? " is-error" : ""}`} aria-labelledby="pv-varian">
              <div className="pv-section-head">
                <h3 id="pv-varian">Pilih varian dan jumlah{p.priceUnit ? <small> ({p.priceUnit})</small> : null}</h3>
                {total > 0 ? <span className="pv-picked">{total} {satuan} dipilih</span>
                  : perluPilih ? <span className="pv-picked is-error" role="alert">Isi jumlah minimal satu varian</span>
                    : <span className="pv-hint">Boleh lebih dari satu varian</span>}
              </div>
              <ul className="pv-variants">
                {p.variants.map((v, i) => (
                  <li key={i} className={`pv-variant${(jumlahVarian[i] ?? 0) > 0 ? " is-on" : ""}`}>
                    <span className="pv-variant-name" id={`pv-v-${i}`}>{v}</span>
                    <Stepper nilai={jumlahVarian[i] ?? 0} min={0} label={v} labelId={`pv-v-${i}`} ubah={(n) => ubahVarian(i, n)} />
                  </li>
                ))}
              </ul>
            </section>
          )}

          {!adaVarian && shop.whatsapp && (
            <section className="pv-section pv-qty-row">
              <h3 id="pv-jumlah">Jumlah{p.priceUnit ? <small> ({p.priceUnit})</small> : null}</h3>
              <Stepper nilai={jumlahTunggal} min={1} label="Jumlah" labelId="pv-jumlah" ubah={setJumlahTunggal} />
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
          {shop.whatsapp && p.price !== null && (
            <p className="pv-total"><span>Perkiraan total{total > 0 ? ` (${total} ${satuan})` : ""}</span><strong>{rupiah(p.price * total)}</strong></p>
          )}
          {shop.whatsapp
            ? <a className="pv-order" target="_blank" rel="noopener noreferrer"
                href={waPesanan(shop.whatsapp, { produk: p.name, items, satuan: p.priceUnit, harga: p.price, habis })}
                onClick={(e) => {
                  if (total === 0) {
                    e.preventDefault()
                    setPerluPilih(true)
                    bagianVarian.current?.scrollIntoView({ block: "center", behavior: "smooth" })
                    bagianVarian.current?.querySelector<HTMLElement>("button:not(:disabled)")?.focus({ preventScroll: true })
                  }
                }}><MessageCircle size={18} />{habis ? "Tanya stok lewat WhatsApp" : "Pesan lewat WhatsApp"}</a>
            : tokoSendiri ? <p className="pv-cta-note">Penjual belum mencantumkan WhatsApp. Lihat cara pesan di halaman ini.</p>
              : <Link className="pv-order" href={`/umkm/${shop.slug}`}><Store size={18} />Lihat profil usaha</Link>}
        </div>
      </div>
    </>
  )
}

/** Penambah/pengurang jumlah: tombol −/+ dan kolom angka (0 atau 1 sampai MAKS_JUMLAH). */
function Stepper({ nilai, min, label, labelId, ubah }: {
  nilai: number; min: number; label: string; labelId: string; ubah: (n: number) => void
}) {
  const batasi = (n: number) => Math.min(MAKS_JUMLAH, Math.max(min, n))
  return (
    <div className="pv-qty" role="group" aria-labelledby={labelId}>
      <button type="button" aria-label={`Kurangi ${label}`} disabled={nilai <= min} onClick={() => ubah(batasi(nilai - 1))}><Minus size={16} /></button>
      <input inputMode="numeric" aria-label={`Jumlah ${label}`} value={nilai}
        onChange={(e) => ubah(batasi(Number(e.target.value.replace(/\D/g, "")) || 0))}
        onFocus={(e) => e.currentTarget.select()} />
      <button type="button" aria-label={`Tambah ${label}`} disabled={nilai >= MAKS_JUMLAH} onClick={() => ubah(batasi(nilai + 1))}><Plus size={16} /></button>
    </div>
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
