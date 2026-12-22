"use client"

import { useEffect, useRef, useState } from "react"
import "leaflet/dist/leaflet.css"
import type * as L from "leaflet"
import { BATAS_WILAYAH, GAYA_PETA, dalamBatas } from "@/features/peta/wilayah"

export type Pin = { slug: string; name: string; address: string | null; latitude: number; longitude: number; category: string; color: string }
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

/** Hanya wilayah kelurahan yang terlihat: area luar ditutup, garis batas digambar, geser dan zoom dikunci. */
function pasangWilayah(leaf: typeof L, map: L.Map) {
  const dunia: [number, number][] = [[-90, -180], [-90, 180], [90, 180], [90, -180]]
  leaf.polygon([dunia, BATAS_WILAYAH], {
    stroke: false, fillColor: warnaToken(GAYA_PETA.luar.warna), fillOpacity: GAYA_PETA.luar.kepekatan, interactive: false,
  }).addTo(map)
  const batas = leaf.polygon(BATAS_WILAYAH, {
    color: warnaToken(GAYA_PETA.batas.warna), weight: GAYA_PETA.batas.tebal, dashArray: GAYA_PETA.batas.putus || undefined, fill: false, interactive: false,
  }).addTo(map)
  const kotak = batas.getBounds()
  map.fitBounds(kotak, { animate: false })
  map.setMaxBounds(kotak.pad(GAYA_PETA.ruangGeser))
  // Zoom terjauh: seluruh kelurahan pas di layar. Dihitung ulang bila ukuran peta berubah.
  const kunciZoom = () => map.setMinZoom(map.getBoundsZoom(kotak, false))
  kunciZoom()
  map.on("resize", kunciZoom)
}

function ikon(leaf: typeof L, warna: string, ukuran: number) {
  return leaf.divIcon({
    className: "",
    html: `<span style="display:block;width:${ukuran}px;height:${ukuran}px;border-radius:50%;background:${/^#[0-9a-f]{6}$/i.test(warna) ? warna : "#1078B0"};border:3px solid var(--card);box-shadow:0 1px 6px color-mix(in oklab,var(--navy-dalam) 60%,transparent)"></span>`,
    iconSize: [ukuran, ukuran], iconAnchor: [ukuran / 2, ukuran / 2], popupAnchor: [0, -ukuran / 2],
  })
}

export default function LeafletMapInner({ pins = KOSONG, picked, onPick, className = "h-96 rounded-xl border", scroll = false, labels = false }: {
  pins?: Pin[]
  /** Mode pilih lokasi: titik terpilih dan penanganannya. */
  picked?: Titik | null
  onPick?: (lat: number, lng: number) => void
  className?: string
  scroll?: boolean
  /** Peta pembuka: nama usaha selalu terlihat, dan sapuan satu jari tetap menggulir halaman. */
  labels?: boolean
}) {
  const wadah = useRef<HTMLDivElement>(null)
  const [siap, setSiap] = useState<{ leaf: typeof L; map: L.Map; grup: L.LayerGroup } | null>(null)
  const pin = useRef<L.Marker | null>(null)
  const onPickRef = useRef(onPick)
  useEffect(() => { onPickRef.current = onPick })

  useEffect(() => {
    let lepas = false
    let map: L.Map | undefined
    ;(async () => {
      const leaf = (await import("leaflet")).default
      // leaflet.markercluster v2 (ESM): kelas diimpor langsung, bukan menempel di L.
      const { MarkerClusterGroup } = await import("leaflet.markercluster")
      if (lepas || !wadah.current) return
      map = leaf.map(wadah.current, { scrollWheelZoom: scroll, dragging: !(labels && leaf.Browser.mobile), maxBoundsViscosity: 1, maxZoom: GAYA_PETA.zoomMaks })
      leaf.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { attribution: ATRIBUSI, maxZoom: GAYA_PETA.zoomMaks, crossOrigin: "anonymous" }).addTo(map)
      pasangWilayah(leaf, map)
      const grup = new MarkerClusterGroup({ showCoverageOnHover: false, maxClusterRadius: 40 }) as unknown as L.LayerGroup
      map.addLayer(grup)
      // Area di luar kelurahan tertutup, jadi ketukan di sana tidak menaruh pin.
      map.on("click", (e: L.LeafletMouseEvent) => { if (dalamBatas(e.latlng.lat, e.latlng.lng)) onPickRef.current?.(e.latlng.lat, e.latlng.lng) })
      setSiap({ leaf, map, grup })
    })()
    return () => {
      lepas = true
      map?.stop() // hentikan animasi zoom agar tidak berjalan di peta yang sudah dilepas
      map?.remove()
      pin.current = null
    }
  }, [scroll, labels])

  useEffect(() => {
    if (!siap) return
    const { leaf, map, grup } = siap
    grup.clearLayers()
    for (const u of pins) {
      // Isian pengguna dipasang lewat textContent, tidak pernah sebagai HTML.
      const kotak = document.createElement("div")
      const nama = document.createElement("strong")
      nama.textContent = u.name
      const info = document.createElement("div")
      info.textContent = [u.category, u.address].filter(Boolean).join(", ")
      const a = document.createElement("a")
      a.href = `/umkm/${u.slug}`
      a.textContent = "Lihat detail usaha"
      a.style.cssText = "display:inline-block;margin-top:6px;font-weight:600;color:var(--biru)"
      kotak.append(nama, info, a)
      const penanda = leaf.marker([u.latitude, u.longitude], { icon: ikon(leaf, u.color, 22), title: u.name, alt: u.name }).bindPopup(kotak)
      if (labels && window.innerWidth >= 768) {
        const label = document.createElement("span")
        label.textContent = u.name
        penanda.bindTooltip(label, { permanent: true, direction: "right", offset: [12, 0], className: "label-usaha", opacity: 1 })
      }
      penanda.addTo(grup)
    }
    if (pins.length) map.fitBounds(leaf.latLngBounds(pins.map((p) => [p.latitude, p.longitude])), { maxZoom: 16, padding: [40, 40], animate: false })
  }, [siap, pins, labels])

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

  return <div ref={wadah} className={`relative z-0 w-full bg-muted ${className}`} role="region" aria-label="Peta lokasi UMKM" />
}
