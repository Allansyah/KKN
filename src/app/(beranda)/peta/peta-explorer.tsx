"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import {
  ArrowRight,
  Check,
  ChevronDown,
  ListFilter,
  LocateFixed,
  MapPin,
  Navigation,
  RotateCcw,
  Search,
  SearchX,
  Store,
} from "lucide-react"
import { LeafletMap } from "@/features/peta/components/map"
import type { Pin } from "@/features/peta/components/leaflet-map"

const rwOptions = Array.from({ length: 9 }, (_, i) => {
  const value = String(i + 1).padStart(2, "0")
  return { value, label: `RW ${value}` }
})

type Props = {
  pins: Pin[]
  categories: string[]
  initialQuery?: string
  initialRw?: string
  initialCategory?: string
  initialSlug?: string
}

export function PetaExplorer({
  pins,
  categories,
  initialQuery = "",
  initialRw = "",
  initialCategory = "",
  initialSlug,
}: Props) {
  const [q, setQ] = useState(initialQuery)
  const [rw, setRw] = useState(initialRw)
  const [category, setCategory] = useState(initialCategory)
  const [catMenuOpen, setCatMenuOpen] = useState(false)
  const [selectedSlug, setSelectedSlug] = useState<string>(initialSlug ?? pins[0]?.slug ?? "")
  const [focusRequest, setFocusRequest] = useState<{ slug: string; seq: number } | null>(null)
  const [resetKey, setResetKey] = useState(0)

  const mapPaneRef = useRef<HTMLElement>(null)
  const catMenuRef = useRef<HTMLDivElement>(null)
  const cardRefs = useRef<Map<string, HTMLElement>>(new Map())

  useEffect(() => {
    if (!catMenuOpen) return
    function handlePointerDown(event: MouseEvent) {
      if (catMenuRef.current && !catMenuRef.current.contains(event.target as Node)) {
        setCatMenuOpen(false)
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setCatMenuOpen(false)
    }
    document.addEventListener("mousedown", handlePointerDown)
    document.addEventListener("keydown", handleKeyDown)
    return () => {
      document.removeEventListener("mousedown", handlePointerDown)
      document.removeEventListener("keydown", handleKeyDown)
    }
  }, [catMenuOpen])

  const baseFiltered = useMemo(() => {
    const keyword = q.trim().toLowerCase()
    return pins.filter((p) => {
      if (rw && p.rw !== rw) return false
      if (!keyword) return true
      const hay = [p.name, p.address, p.category, p.rw && `rw ${p.rw}`, p.rw && `rw ${Number(p.rw)}`]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
      return hay.includes(keyword)
    })
  }, [pins, q, rw])

  const categoryCounts = useMemo(() => {
    const map = new Map<string, number>()
    for (const p of baseFiltered) {
      map.set(p.category, (map.get(p.category) ?? 0) + 1)
    }
    return map
  }, [baseFiltered])

  const filtered = useMemo(() => {
    if (!category) return baseFiltered
    return baseFiltered.filter((p) => p.category === category)
  }, [baseFiltered, category])

  const activeSlug = useMemo(() => {
    if (selectedSlug === "") return null
    if (filtered.some((p) => p.slug === selectedSlug)) return selectedSlug
    return filtered[0]?.slug ?? null
  }, [filtered, selectedSlug])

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
    if (!activeSlug && filtered[0]) setSelectedSlug(filtered[0].slug)
  }

  function resetAllFilters() {
    setQ("")
    setRw("")
    setCategory("")
    setCatMenuOpen(false)
    setSelectedSlug(pins[0]?.slug ?? "")
    setResetKey((n) => n + 1)
  }

  function chooseCategory(next: string) {
    setCategory(next)
    setCatMenuOpen(false)
  }

  const hasActiveFilter = Boolean(q.trim() || rw || category)

  return (
    <>
      {/* Compact GIS Filter Toolbar */}
      <section className="peta-toolbar" aria-label="Filter peta UMKM">
        <div className="peta-toolbar-inner">
          <div className="peta-search-box">
            <Search size={16} aria-hidden="true" />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Cari nama usaha atau jalan..."
              aria-label="Cari nama usaha atau jalan"
            />
          </div>

          <div className="peta-toolbar-filters">
            <select
              value={rw}
              onChange={(e) => setRw(e.target.value)}
              aria-label="Filter wilayah RW"
              className={`peta-rw-select ${rw ? "is-active" : ""}`}
            >
              <option value="">Semua RW</option>
              {rwOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>

            <div ref={catMenuRef} className="peta-cat-dropdown">
              <button
                type="button"
                aria-haspopup="listbox"
                aria-expanded={catMenuOpen}
                aria-label="Filter kategori usaha"
                onClick={() => setCatMenuOpen((open) => !open)}
                className={`peta-cat-trigger ${category ? "is-active" : ""} ${catMenuOpen ? "is-open" : ""}`}
              >
                <ListFilter size={14} className="peta-cat-trigger-icon" aria-hidden="true" />
                <span className="peta-cat-trigger-label">{category || "Semua Kategori"}</span>
                <ChevronDown size={14} className="peta-cat-trigger-chevron" aria-hidden="true" />
              </button>

              {catMenuOpen && (
                <div className="peta-cat-menu" role="listbox" aria-label="Daftar kategori usaha">
                  <button
                    type="button"
                    role="option"
                    aria-selected={category === ""}
                    onClick={() => chooseCategory("")}
                    className={`peta-cat-option ${category === "" ? "is-selected" : ""}`}
                  >
                    <span className="peta-cat-option-name">Semua Kategori</span>
                    <span className="peta-cat-option-meta">
                      <span className="peta-cat-option-count">{baseFiltered.length}</span>
                      {category === "" && <Check size={14} aria-hidden="true" />}
                    </span>
                  </button>

                  {categories.length > 0 && <div className="peta-cat-menu-divider" role="separator" />}

                  {categories.map((cat) => {
                    const selected = category === cat
                    const count = categoryCounts.get(cat) ?? 0
                    return (
                      <button
                        key={cat}
                        type="button"
                        role="option"
                        aria-selected={selected}
                        onClick={() => chooseCategory(cat)}
                        className={`peta-cat-option ${selected ? "is-selected" : ""}`}
                      >
                        <span className="peta-cat-option-name">{cat}</span>
                        <span className="peta-cat-option-meta">
                          <span className="peta-cat-option-count">{count}</span>
                          {selected && <Check size={14} aria-hidden="true" />}
                        </span>
                      </button>
                    )
                  })}
                </div>
              )}
            </div>

            {hasActiveFilter && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="peta-toolbar-reset"
                title="Reset semua filter"
              >
                <RotateCcw size={13} aria-hidden="true" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Split Layout (Desktop) / Stacked Map + List (Mobile) */}
      <div className="peta-workspace">
        {/* Left Sidebar / Bottom Mobile List */}
        <aside className="peta-sidebar" aria-label="Daftar UMKM di peta">
          <div className="peta-sidebar-head">
            <div>
              <h1>Peta Sebaran UMKM</h1>
              <p>
                <span className="home-wide-only">Pilih usaha di daftar untuk menyorot lokasi di peta</span>
                <span className="home-mobile-only">Ketuk usaha untuk menyorot titik di peta</span>
              </p>
            </div>
            <span className="peta-count-badge">{filtered.length} UMKM</span>
          </div>

          <div className="peta-list">
            {filtered.length > 0 ? (
              filtered.map((item) => {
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
                {(q || rw || category) && (
                  <button type="button" onClick={resetAllFilters} className="peta-empty-reset">
                    Reset Filter
                  </button>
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
            pins={filtered}
            pillPins
            isFiltered={!!(q.trim() || rw || category)}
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
