"use client"

import { useEffect, useRef, useState } from "react"
import "leaflet/dist/leaflet.css"
import type * as L from "leaflet"
import { waLink } from "@/lib/format"
import { BATAS_WILAYAH, GAYA_PETA, dalamBatas } from "@/features/peta/wilayah"

export type Pin = {
  slug: string
  name: string
  address: string | null
  latitude: number
  longitude: number
  category: string
  color: string
  status?: string
  rw?: string | null
  hours?: string | null
  image?: string
  whatsapp?: string | null
}
type Titik = { lat: number; lng: number }

const ATRIBUSI = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>, batas wilayah OSM (ODbL)'
const KOSONG: Pin[] = []

/** Token warna CSS menjadi warna yang dipahami SVG Leaflet (rgb/hex), lewat kanvas. */
function warnaToken(token: string) {
  const el = document.createElement("span")
  el.style.color = `var(${token})`
  document.body.append(el)
  const ctx = document.createElement("canvas").getContext("2d")!
  ctx.fillStyle = getComputedStyle(el).color
  el.remove()
  return ctx.fillStyle
}

/**
 * Lapisan blur optik (backdrop-filter) di atas ubin peta (z-index 350) tetapi di bawah garis batas,
 * marker, dan popup, dengan lubang poligon Medokan Semampir agar hanya wilayah kelurahan yang tajam.
 */
function pasangLuarBlur(leaf: typeof L, map: L.Map) {
  const pane = map.createPane("luarWilayah")
  pane.style.zIndex = "350"
  pane.style.pointerEvents = "none"

  const veil = document.createElement("div")
  veil.className = "leaflet-luar-blur"
  pane.append(veil)

  const perbarui = () => {
    if (!(map as unknown as { _loaded?: boolean })._loaded) return
    const size = map.getSize()
    if (!size.x || !size.y) return
    leaf.DomUtil.setPosition(veil, map.containerPointToLayerPoint([0, 0]))
    veil.style.width = `${size.x}px`
    veil.style.height = `${size.y}px`

    const pts = BATAS_WILAYAH.map((ll) => map.latLngToContainerPoint(ll))
    // Putaran poligon dalam dibuat berlawanan jarum jam terhadap kotak luar agar aturan nonzero melubangi kelurahan.
    let area2 = 0
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i]
      const b = pts[(i + 1) % pts.length]
      area2 += a.x * b.y - b.x * a.y
    }
    const urut = area2 > 0 ? [...pts].reverse() : pts
    const dalam = urut.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ") + " Z"
    const w = size.x + 2
    const h = size.y + 2
    const path = `path("M-2 -2 H${w} V${h} H-2 Z ${dalam}")`
    veil.style.clipPath = path
    veil.style.setProperty("-webkit-clip-path", path)
  }

  const mulaiZoom = () => { veil.style.opacity = "0" }
  const selesaiZoom = () => {
    perbarui()
    veil.style.opacity = "1"
  }

  perbarui()
  map.on("move viewreset resize", perbarui)
  map.on("zoomstart", mulaiZoom)
  map.on("zoomend", selesaiZoom)
}

/** Hanya wilayah kelurahan yang fokus terlihat: area luar di-blur & disamarkan, geser dan zoom dikunci ke Medokan Semampir. */
function pasangWilayah(leaf: typeof L, map: L.Map, explorer = false) {
  const dunia: [number, number][] = [[-90, -180], [-90, 180], [90, 180], [90, -180]]
  leaf.polygon([dunia, BATAS_WILAYAH], {
    stroke: false,
    fillColor: explorer ? "#eef0f6" : warnaToken(GAYA_PETA.luar.warna),
    fillOpacity: explorer ? 0.66 : GAYA_PETA.luar.kepekatan,
    interactive: false,
  }).addTo(map)
  // Halo putih tipis agar tepi batas kelurahan kontras di antara area tajam dan area blur
  leaf.polygon(BATAS_WILAYAH, {
    color: "#ffffff",
    weight: 5,
    opacity: 0.82,
    fill: false,
    interactive: false,
  }).addTo(map)
  const batas = leaf.polygon(BATAS_WILAYAH, {
    color: explorer ? "#002555" : warnaToken(GAYA_PETA.batas.warna),
    weight: GAYA_PETA.batas.tebal,
    dashArray: explorer ? "7 6" : (GAYA_PETA.batas.putus || undefined),
    fill: explorer,
    fillColor: "#296199",
    fillOpacity: explorer ? 0.03 : 0,
    interactive: false,
  }).addTo(map)
  const kotak = batas.getBounds()
  const padding = leaf.point(18, 18)
  map.fitBounds(kotak, { padding: [18, 18], animate: false })
  map.setMaxBounds(kotak.pad(GAYA_PETA.ruangGeser))
  // Dipasang setelah fitBounds agar center dan zoom peta sudah terinisialisasi terlebih dahulu.
  pasangLuarBlur(leaf, map)
  // Zoom terjauh: seluruh Kelurahan Medokan Semampir pas di layar dan tidak bisa di-zoom out ke kecamatan lain.
  const kunciZoom = () => {
    const size = map.getSize()
    if (!size.x || !size.y) return
    const minZ = map.getBoundsZoom(kotak, false, padding)
    if (!Number.isFinite(minZ)) return
    map.setMinZoom(minZ)
    if (map.getZoom() < minZ) map.setZoom(minZ, { animate: false })
  }
  kunciZoom()
  map.on("resize", kunciZoom)
  return kotak
}

function ikon(leaf: typeof L, warna: string, ukuran: number) {
  return leaf.divIcon({
    className: "",
    html: `<span style="display:block;width:${ukuran}px;height:${ukuran}px;border-radius:50%;background:${/^#[0-9a-f]{6}$/i.test(warna) ? warna : "#1078B0"};border:3px solid var(--card);box-shadow:0 1px 6px color-mix(in oklab,var(--navy-dalam) 60%,transparent)"></span>`,
    iconSize: [ukuran, ukuran], iconAnchor: [ukuran / 2, ukuran / 2], popupAnchor: [0, -ukuran / 2],
  })
}

function buatIkonPil(leaf: typeof L, u: Pin, aktif: boolean) {
  const pil = document.createElement("div")
  pil.className = `peta-pill-pin${aktif ? " is-active" : ""}`
  if (u.image) {
    const img = document.createElement("img")
    img.src = u.image
    img.alt = ""
    pil.append(img)
  } else {
    const dot = document.createElement("span")
    dot.className = "peta-pill-dot"
    pil.append(dot)
  }
  const teks = document.createElement("span")
  teks.className = "peta-pill-text"
  teks.textContent = u.name
  pil.append(teks)

  const icon = leaf.divIcon({
    className: "peta-pill-icon",
    html: pil,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
    popupAnchor: [0, -18],
  })
  return { icon, pil }
}

function buatPopupPil(u: Pin) {
  const card = document.createElement("div")
  card.className = `peta-popup-card${u.whatsapp ? "" : " no-wa"}`

  if (u.image) {
    const img = document.createElement("img")
    img.className = "peta-popup-img"
    img.src = u.image
    img.alt = u.name
    card.append(img)
  }

  const body = document.createElement("div")
  body.className = "peta-popup-body"

  const title = document.createElement("a")
  title.className = "peta-popup-title"
  title.href = `/umkm/${u.slug}`
  title.textContent = u.name
  body.append(title)

  const metaText = [u.rw && `RW ${u.rw}`, u.category].filter(Boolean).join(" · ")
  if (metaText) {
    const meta = document.createElement("p")
    meta.className = "peta-popup-meta"
    meta.textContent = metaText
    body.append(meta)
  }

  if (u.address) {
    const addr = document.createElement("p")
    addr.className = "peta-popup-addr"
    addr.textContent = u.address
    body.append(addr)
  }

  const foot = document.createElement("div")
  foot.className = "peta-popup-foot"

  const leftWrap = document.createElement("div")
  leftWrap.className = "peta-popup-left"

  if (u.status) {
    const st = document.createElement("span")
    st.className = `peta-popup-status${u.status === "Buka" ? " is-open" : ""}`
    st.textContent = u.status
    leftWrap.append(st)
  }

  const profil = document.createElement("a")
  profil.className = "peta-popup-profil"
  profil.href = `/umkm/${u.slug}`
  profil.textContent = "Profil"
  leftWrap.append(profil)

  foot.append(leftWrap)

  if (u.whatsapp) {
    const wa = document.createElement("a")
    wa.className = "peta-popup-wa"
    wa.href = waLink(u.whatsapp)
    wa.target = "_blank"
    wa.rel = "noopener noreferrer"
    const icon = document.createElement("img")
    icon.src = "/ikon/whatsapp.svg"
    icon.alt = ""
    icon.width = 13
    icon.height = 13
    wa.append(icon, "WhatsApp")
    foot.append(wa)
  }

  body.append(foot)
  card.append(body)
  return card
}

export default function LeafletMapInner({
  pins = KOSONG,
  picked,
  onPick,
  className = "h-96 rounded-xl border",
  scroll = false,
  labels = false,
  mobilePreview = false,
  pillPins = false,
  isFiltered = false,
  activeSlug = null,
  focusRequest = null,
  resetKey = 0,
  onSelect,
}: {
  pins?: Pin[]
  /** Mode pilih lokasi: titik terpilih dan penanganannya. */
  picked?: Titik | null
  onPick?: (lat: number, lng: number) => void
  className?: string
  scroll?: boolean
  /** Peta pembuka: nama usaha selalu terlihat, dan sapuan satu jari tetap menggulir halaman. */
  labels?: boolean
  mobilePreview?: boolean
  /** Mode halaman Peta Sebaran: pin berbentuk pil dengan avatar dan sinkron dengan daftar direktori. */
  pillPins?: boolean
  isFiltered?: boolean
  activeSlug?: string | null
  focusRequest?: { slug: string; seq: number } | null
  resetKey?: number
  onSelect?: (slug: string | null) => void
}) {
  const wadah = useRef<HTMLDivElement>(null)
  const [siap, setSiap] = useState<{ leaf: typeof L; map: L.Map; grup: L.LayerGroup; batas: L.LatLngBounds } | null>(null)
  const pin = useRef<L.Marker | null>(null)
  const markerMap = useRef<Map<string, { marker: L.Marker; pil?: HTMLDivElement }>>(new Map())
  const activeSlugRef = useRef(activeSlug)
  const onPickRef = useRef(onPick)
  const onSelectRef = useRef(onSelect)
  const programmaticClose = useRef(false)

  useEffect(() => { activeSlugRef.current = activeSlug }, [activeSlug])
  useEffect(() => { onPickRef.current = onPick })
  useEffect(() => { onSelectRef.current = onSelect })

  useEffect(() => {
    let lepas = false
    let map: L.Map | undefined
    let ro: ResizeObserver | undefined
    const markerStore = markerMap.current
    ;(async () => {
      const leaf = (await import("leaflet")).default
      // leaflet.markercluster v2 (ESM): kelas diimpor langsung, bukan menempel di L.
      const { MarkerClusterGroup } = await import("leaflet.markercluster")
      if (lepas || !wadah.current) return
      map = leaf.map(wadah.current, {
        scrollWheelZoom: scroll,
        dragging: !(labels && !pillPins && leaf.Browser.mobile),
        maxBoundsViscosity: 1,
        zoomSnap: 0.25,
        zoomDelta: 0.5,
        maxZoom: GAYA_PETA.zoomMaks,
      })
      leaf.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: ATRIBUSI, maxZoom: GAYA_PETA.zoomMaks, crossOrigin: "anonymous",
      }).addTo(map)
      const batas = pasangWilayah(leaf, map, pillPins)
      const grup = new MarkerClusterGroup({
        showCoverageOnHover: false,
        maxClusterRadius: pillPins ? 22 : 40,
      }) as unknown as L.LayerGroup
      map.addLayer(grup)
      // Area di luar kelurahan tertutup, jadi ketukan di sana tidak menaruh pin.
      map.on("click", (e: L.LeafletMouseEvent) => {
        if (dalamBatas(e.latlng.lat, e.latlng.lng)) onPickRef.current?.(e.latlng.lat, e.latlng.lng)
      })
      if ("ResizeObserver" in window && wadah.current) {
        ro = new ResizeObserver(() => map?.invalidateSize())
        ro.observe(wadah.current)
      }
      setSiap({ leaf, map, grup, batas })
    })()
    return () => {
      lepas = true
      ro?.disconnect()
      markerStore.clear()
      map?.stop() // hentikan animasi zoom agar tidak berjalan di peta yang sudah dilepas
      map?.remove()
      pin.current = null
    }
  }, [scroll, labels, pillPins])

  useEffect(() => {
    if (!siap) return
    const { leaf, map, grup, batas } = siap
    programmaticClose.current = true
    grup.clearLayers()
    markerMap.current.clear()
    programmaticClose.current = false

    const markers: L.Marker[] = []
    for (const u of pins) {
      if (pillPins) {
        const isAktif = u.slug === activeSlugRef.current
        const { icon, pil } = buatIkonPil(leaf, u, isAktif)
        const popup = buatPopupPil(u)
        const penanda = leaf.marker([u.latitude, u.longitude], {
          icon,
          title: u.name,
          alt: u.name,
          zIndexOffset: isAktif ? 1000 : 0,
        }).bindPopup(popup, { className: "peta-leaflet-popup", maxWidth: 280, minWidth: 230, autoPanPadding: [24, 24] })

        penanda.on("click", () => {
          onSelectRef.current?.(u.slug)
        })
        penanda.on("popupclose", () => {
          if (!programmaticClose.current && activeSlugRef.current === u.slug) {
            onSelectRef.current?.(null)
          }
        })
        penanda.addTo(grup)
        markerMap.current.set(u.slug, { marker: penanda, pil })
        continue
      }

      // Isian pengguna dipasang lewat textContent, tidak pernah sebagai HTML.
      const kotak = document.createElement("div")
      const nama = document.createElement("strong")
      nama.textContent = u.name
      const info = document.createElement("div")
      info.textContent = [u.category, u.address].filter(Boolean).join(", ")
      kotak.append(nama, info)
      if (labels) {
        kotak.className = "home-pin"
        info.textContent = [u.rw && `RW ${u.rw}`, u.category].filter(Boolean).join(" · ")
        if (u.image) {
          const photo = document.createElement("img")
          photo.src = u.image
          photo.alt = ""
          kotak.prepend(photo)
        }
        if (mobilePreview && u.status) {
          const status = document.createElement("span")
          status.className = `home-popup-status home-status ${u.status === "Buka" ? "is-open" : ""}`
          status.textContent = u.status
          kotak.append(status)
        }
      }

      const actions = document.createElement("div")
      actions.className = "map-popup-actions"
      const detail = document.createElement("a")
      detail.href = `/umkm/${u.slug}`
      detail.textContent = "Lihat detail usaha"
      actions.append(detail)
      if (u.whatsapp) {
        const wa = document.createElement("a")
        wa.className = "map-popup-whatsapp"
        wa.href = waLink(u.whatsapp)
        wa.target = "_blank"
        wa.rel = "noopener noreferrer"
        const icon = document.createElement("img")
        icon.src = "/ikon/whatsapp.svg"
        icon.alt = ""
        icon.width = icon.height = 18
        wa.append(icon, "WhatsApp")
        actions.append(wa)
      }
      kotak.append(actions)
      const penanda = leaf.marker([u.latitude, u.longitude], { icon: ikon(leaf, u.color, 22), title: u.name, alt: u.name }).bindPopup(kotak)
      if (labels && (mobilePreview || window.innerWidth >= 768)) {
        const label = document.createElement("span")
        label.textContent = u.name
        if (mobilePreview && u.image) {
          const thumbnail = document.createElement("img")
          thumbnail.src = u.image
          thumbnail.alt = ""
          thumbnail.className = "home-pin-thumbnail"
          label.prepend(thumbnail)
        }
        penanda.bindTooltip(label, { interactive: mobilePreview, permanent: true, direction: "right", offset: [12, 0], className: "label-usaha", opacity: 1 })
      }
      penanda.addTo(grup)
      if (mobilePreview) markers.push(penanda)
    }

    if (pillPins) {
      if (isFiltered && pins.length) {
        map.fitBounds(leaf.latLngBounds(pins.map((p) => [p.latitude, p.longitude])), {
          maxZoom: 16.5,
          padding: [48, 48],
          animate: false,
        })
      } else {
        map.fitBounds(batas, { padding: [18, 18], animate: false })
      }
    } else if (pins.length === 1 && !mobilePreview) {
      map.fitBounds(leaf.latLngBounds(pins.map((p) => [p.latitude, p.longitude])), {
        maxZoom: 17,
        padding: [40, 40],
        animate: false,
      })
    } else {
      map.fitBounds(batas, { padding: [18, 18], animate: false })
    }

    if (pillPins && activeSlugRef.current) {
      const target = markerMap.current.get(activeSlugRef.current)
      if (target && map.hasLayer(target.marker)) {
        programmaticClose.current = true
        target.marker.openPopup()
        programmaticClose.current = false
      }
    }

    if (mobilePreview && window.matchMedia("(max-width: 767px)").matches) {
      const visible = markers.filter((marker) => map.hasLayer(marker))
      visible.sort((a, b) => map.distance(map.getCenter(), a.getLatLng()) - map.distance(map.getCenter(), b.getLatLng()))
      visible[0]?.openPopup()
    }
  }, [siap, pins, labels, mobilePreview, pillPins, isFiltered])

  // Sinkronkan sorotan pil saat usaha aktif berganti tanpa membuat ulang seluruh marker
  useEffect(() => {
    if (!siap || !pillPins) return
    const { map } = siap
    for (const [slug, item] of markerMap.current.entries()) {
      const aktif = slug === activeSlug
      item.pil?.classList.toggle("is-active", aktif)
      item.marker.setZIndexOffset(aktif ? 1000 : 0)
    }
    if (!activeSlug) {
      programmaticClose.current = true
      map.closePopup()
      programmaticClose.current = false
      return
    }
    const chosen = markerMap.current.get(activeSlug)
    if (chosen && map.hasLayer(chosen.marker) && !chosen.marker.isPopupOpen()) {
      programmaticClose.current = true
      chosen.marker.openPopup()
      programmaticClose.current = false
    }
  }, [siap, pillPins, activeSlug])

  // Fokuskan peta ke pin tertentu saat pengguna mengeklik kartu di daftar direktori
  useEffect(() => {
    if (!siap || !pillPins || !focusRequest) return
    const { map, grup } = siap
    const chosen = markerMap.current.get(focusRequest.slug)
    if (!chosen) return
    const cluster = grup as unknown as { zoomToShowLayer?: (layer: L.Layer, cb: () => void) => void }
    const buka = () => {
      programmaticClose.current = true
      map.panTo(chosen.marker.getLatLng(), { animate: true })
      chosen.marker.openPopup()
      programmaticClose.current = false
    }
    if (map.hasLayer(chosen.marker)) buka()
    else if (cluster.zoomToShowLayer) cluster.zoomToShowLayer(chosen.marker, buka)
  }, [siap, pillPins, focusRequest])

  // Tombol Reset Posisi: kembalikan fokus ke wilayah Kelurahan Medokan Semampir
  useEffect(() => {
    if (!siap || !pillPins || resetKey === 0) return
    const { leaf, map, batas } = siap
    if (isFiltered && pins.length) {
      map.fitBounds(leaf.latLngBounds(pins.map((p) => [p.latitude, p.longitude])), {
        maxZoom: 16.5,
        padding: [48, 48],
        animate: true,
      })
    } else {
      map.fitBounds(batas, { padding: [18, 18], animate: true })
    }
  }, [siap, pillPins, resetKey, pins, isFiltered])

  const lat = picked?.lat
  const lng = picked?.lng
  useEffect(() => {
    if (!siap) return
    const { leaf, map } = siap
    if (lat == null || lng == null) {
      pin.current?.remove()
      pin.current = null
      return
    }
    if (pin.current) pin.current.setLatLng([lat, lng])
    else {
      const m = leaf.marker([lat, lng], { icon: ikon(leaf, "#084070", 28), draggable: !!onPickRef.current }).addTo(map)
      m.on("dragend", () => onPickRef.current?.(m.getLatLng().lat, m.getLatLng().lng))
      pin.current = m
    }
    if (!map.getBounds().contains([lat, lng]) || map.getZoom() < 16) map.setView([lat, lng], 17, { animate: false })
  }, [siap, lat, lng])

  return <div ref={wadah} data-lenis-prevent="" className={`relative z-0 w-full bg-muted ${className}`} role="region" aria-label="Peta lokasi UMKM" />
}
