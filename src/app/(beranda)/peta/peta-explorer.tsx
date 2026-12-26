"use client"

import { useMemo, useRef, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import {
  ArrowRight,
  LocateFixed,
  MapPin,
  Navigation,
  SearchX,
  Store,
} from "lucide-react"
import { LeafletMap } from "@/features/peta/components/map"
import type { Pin } from "@/features/peta/components/leaflet-map"

type Props = {
  pins: Pin[]
  isFiltered: boolean
  initialSlug?: string
}

export function PetaExplorer({ pins, isFiltered, initialSlug }: Props) {
  const [selectedSlug, setSelectedSlug] = useState<string>(initialSlug ?? pins[0]?.slug ?? "")
  const [focusRequest, setFocusRequest] = useState<{ slug: string; seq: number } | null>(null)
  const [resetKey, setResetKey] = useState(0)

  const mapPaneRef = useRef<HTMLElement>(null)
  const cardRefs = useRef<Map<string, HTMLElement>>(new Map())

  const activeSlug = useMemo(() => {
    if (selectedSlug === "") return null
    if (pins.some((p) => p.slug === selectedSlug)) return selectedSlug
    return pins[0]?.slug ?? null
  }, [pins, selectedSlug])

  function selectFromCard(slug: string) {
    setSelectedSlug(slug)
    setFocusRequest((prev) => ({ slug, seq: (prev?.seq ?? 0) + 1 }))
    if (typeof window !== "undefined" && window.innerWidth < 900 && mapPaneRef.current) {
      const top = mapPaneRef.current.getBoundingClientRect().top
      if (top < 56 || top > window.innerHeight * 0.5) {
        mapPaneRef.current.scrollIntoView({ behavior: "smooth", block: "start" })
      }
    }
  }

  function selectFromMap(slug: string | null) {
    setSelectedSlug(slug ?? "")
    if (slug && typeof window !== "undefined" && window.innerWidth >= 900) {
      const el = cardRefs.current.get(slug)
      el?.scrollIntoView({ behavior: "smooth", block: "nearest" })
    }
  }

  function resetPosition() {
    setResetKey((n) => n + 1)
    if (!activeSlug && pins[0]) setSelectedSlug(pins[0].slug)
  }

  return (
    <>
      {/* Split Layout (Desktop) / Stacked Map + List (Mobile) */}
      <div className="peta-workspace">
        {/* Left Sidebar / Bottom Mobile List */}
        <aside className="peta-sidebar" aria-label="Daftar UMKM di peta">
          <div className="peta-sidebar-head">
   
          </div>

          <div className="peta-list">
            {pins.length > 0 ? (
              pins.map((item) => {
                const isSelected = activeSlug === item.slug
                const isOpen = item.status === "Buka"
                const addrText = item.address || (item.rw ? `Wilayah RW ${item.rw}, Medokan Semampir` : "Kel. Medokan Semampir")

                return (
                  <article
                    key={item.slug}
                    ref={(el) => {
                      if (el) cardRefs.current.set(item.slug, el)
                      else cardRefs.current.delete(item.slug)
                    }}
                    onClick={() => selectFromCard(item.slug)}
                    className={`peta-card ${isSelected ? "is-selected" : ""}`}
                  >
                    <div className="peta-card-top">
                      <div className="peta-card-avatar" aria-hidden="true">
                        {item.image
                          ? <Image src={item.image} alt="" fill sizes="36px" />
                          : <Store size={16} />}
                      </div>

                      <div className="peta-card-identity">
                        <div className="peta-card-title-row">
                          <h2>{item.name}</h2>
                          {item.rw && <span className="peta-card-rw">RW {item.rw}</span>}
                        </div>

                        <div className="peta-card-sub">
                          <span>{item.category}</span>
                          {item.hours && (
                            <>
                              <span className="home-wide-only" aria-hidden="true">·</span>
                              <span className="home-wide-only peta-card-hours">{item.hours}</span>
                            </>
                          )}
                          {item.status && (
                            <>
                              <span className="home-mobile-only" aria-hidden="true">·</span>
                              <span className={`peta-status-badge ${isOpen ? "is-open" : ""}`}>{item.status}</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="peta-card-address">
                      <MapPin size={15} aria-hidden="true" />
                      <span>{addrText}</span>
                    </div>

                    <div className="peta-card-actions">
                      <Link
                        href={`/umkm/${item.slug}`}
                        onClick={(e) => e.stopPropagation()}
                        className="peta-btn-profile"
                      >
                        Lihat Profil
                      </Link>
                      <a
                        href={`https://www.google.com/maps/dir/?api=1&destination=${item.latitude},${item.longitude}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="peta-btn-route"
                      >
                        <Navigation size={14} aria-hidden="true" />
                        <span>Rute</span>
                      </a>
                    </div>
                  </article>
                )
              })
            ) : (
              <div className="peta-empty">
                <SearchX size={28} aria-hidden="true" />
                <h2>Tidak ada titik usaha yang cocok</h2>
                <p>Ubah kata kunci pencarian atau pilih wilayah RW dan kategori lainnya.</p>
                {isFiltered && (
                  <Link href="/peta" scroll={false} className="peta-empty-reset">
                    Reset Filter
                  </Link>
                )}
              </div>
            )}

            <Link href="/umkm" className="peta-all-link">
              <span>Lihat Semua Usaha</span>
              <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </div>
        </aside>

        {/* Right Pane / Top Mobile Map */}
        <section ref={mapPaneRef} className="peta-map-pane" aria-label="Peta interaktif sebaran UMKM">
          <LeafletMap
            pins={pins}
            pillPins
            isFiltered={isFiltered}
            scroll
            activeSlug={activeSlug}
            focusRequest={focusRequest}
            resetKey={resetKey}
            onSelect={selectFromMap}
            className="h-full border-0 rounded-none"
          />

          <button type="button" className="peta-reset-btn" onClick={resetPosition}>
            <LocateFixed size={15} aria-hidden="true" />
            <span className="home-wide-only">Reset posisi</span>
            <span className="home-mobile-only">Reset</span>
          </button>
        </section>
      </div>
    </>
  )
}
