"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  Briefcase,
  Clock,
  Coffee,
  LocateFixed,
  MapPin,
  Navigation,
  Phone,
  RotateCcw,
  Search,
  SearchX,
  Shirt,
  SlidersHorizontal,
  Store,
  Tag,
  Utensils,
  X,
} from "lucide-react"
import { query } from "@/components/list-tools"
import { rwOptions } from "@/features/master/wilayah"
import { LeafletMap } from "@/features/peta/components/map"
import type { Pin } from "@/features/peta/components/leaflet-map"
import { waLink } from "@/lib/format"
import type { Filter } from "@/lib/search-params"

type CategoryStat = { name: string; count: number }

type Props = {
  pins: Pin[]
  totalPins: number
  openCount: number
  categoryStats: CategoryStat[]
  filter: Filter
  isFiltered: boolean
  initialSlug?: string
}

function categoryIcon(name: string) {
  const lower = name.toLowerCase()
  if (lower.includes("minum") || lower.includes("kopi")) return Coffee
  if (lower.includes("makan") || lower.includes("kuliner") || lower.includes("cemilan")) return Utensils
  if (lower.includes("fashion") || lower.includes("pakaian") || lower.includes("busana")) return Shirt
  if (lower.includes("jasa") || lower.includes("layanan")) return Briefcase
  return Tag
}

export function PetaExplorer({
  pins,
  totalPins,
  openCount,
  categoryStats,
  filter,
  isFiltered,
  initialSlug,
}: Props) {
  const router = useRouter()
  const [selectedSlug, setSelectedSlug] = useState<string>(initialSlug ?? pins[0]?.slug ?? "")
  const [focusRequest, setFocusRequest] = useState<{ slug: string; seq: number } | null>(null)
  const [resetKey, setResetKey] = useState(0)
  const [filterOpen, setFilterOpen] = useState(false)

  const mapPaneRef = useRef<HTMLElement>(null)
  const filterWrapRef = useRef<HTMLDivElement>(null)
  const filterBtnRef = useRef<HTMLButtonElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const cardRefs = useRef<Map<string, HTMLElement>>(new Map())

  const activeSlug = useMemo(() => {
    if (selectedSlug === "") return null
    if (pins.some((p) => p.slug === selectedSlug)) return selectedSlug
    return pins[0]?.slug ?? null
  }, [pins, selectedSlug])

  useEffect(() => () => clearTimeout(debounceRef.current), [])

  useEffect(() => {
    if (searchRef.current && document.activeElement !== searchRef.current) {
      searchRef.current.value = filter.q ?? ""
    }
  }, [filter.q])

  useEffect(() => {
    if (!filterOpen) return
    const onOutside = (e: PointerEvent) => {
      if (!filterWrapRef.current?.contains(e.target as Node)) setFilterOpen(false)
    }
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setFilterOpen(false)
        filterBtnRef.current?.focus()
      }
    }
    document.addEventListener("pointerdown", onOutside)
    document.addEventListener("keydown", onEsc)
    return () => {
      document.removeEventListener("pointerdown", onOutside)
      document.removeEventListener("keydown", onEsc)
    }
  }, [filterOpen])

  function applyFilter(patch: Record<string, string | undefined>) {
    clearTimeout(debounceRef.current)
    router.replace(`/peta${query(filter, { ...patch, page: undefined })}`, { scroll: false })
  }

  function submitSearch(value: string) {
    clearTimeout(debounceRef.current)
    applyFilter({ q: value.trim() || undefined })
  }

  function selectFromCard(slug: string) {
    setSelectedSlug(slug)
    setFocusRequest((prev) => ({ slug, seq: (prev?.seq ?? 0) + 1 }))
    if (typeof window !== "undefined" && window.innerWidth < 1024 && mapPaneRef.current) {
      const top = mapPaneRef.current.getBoundingClientRect().top
      if (top < 56 || top > window.innerHeight * 0.5) {
        mapPaneRef.current.scrollIntoView({ behavior: "smooth", block: "start" })
      }
    }
  }

  function selectFromMap(slug: string | null) {
    setSelectedSlug(slug ?? "")
    if (slug && typeof window !== "undefined" && window.innerWidth >= 1024) {
      const el = cardRefs.current.get(slug)
      el?.scrollIntoView({ behavior: "smooth", block: "nearest" })
    }
  }

  function resetPosition() {
    setResetKey((n) => n + 1)
    if (!activeSlug && pins[0]) setSelectedSlug(pins[0].slug)
  }

  const isAllActive = !filter.category && filter.status !== "open"
  const activeFilterCount = [filter.category, filter.area, filter.status === "open" ? "open" : undefined].filter(Boolean).length
  const rwLabel = filter.area ? rwOptions.find((r) => r.value === filter.area)?.label ?? `RW ${filter.area}` : null

  return (
    <div className="peta-shell">
      {/* Sidebar Kategori Peta (tanpa Profile & Settings) */}
      <aside className="peta-sidebar-rail" data-lenis-prevent="" aria-label="Kategori lokasi UMKM">
        <p className="peta-rail-label">Jelajahi Lokasi</p>
        <nav className="peta-rail-nav">
          <button
            type="button"
            onClick={() => applyFilter({ category: undefined, status: undefined })}
            aria-current={isAllActive ? "true" : undefined}
            className={`peta-rail-item${isAllActive ? " is-active" : ""}`}
          >
            <Store size={17} aria-hidden="true" />
            <span>Semua UMKM</span>
            <span className="peta-rail-badge">{totalPins}</span>
          </button>

          <button
            type="button"
            onClick={() => applyFilter({ status: filter.status === "open" ? undefined : "open" })}
            aria-pressed={filter.status === "open"}
            className={`peta-rail-item${filter.status === "open" ? " is-active" : ""}`}
          >
            <Clock size={17} aria-hidden="true" />
            <span>Sedang Buka</span>
            <span className="peta-rail-badge">{openCount}</span>
          </button>

          <div className="peta-rail-divider" aria-hidden="true" />

          {categoryStats.map((cat) => {
            const Icon = categoryIcon(cat.name)
            const active = filter.category === cat.name
            return (
              <button
                key={cat.name}
                type="button"
                onClick={() => applyFilter({ category: active ? undefined : cat.name })}
                aria-pressed={active}
                className={`peta-rail-item${active ? " is-active" : ""}`}
              >
                <Icon size={17} aria-hidden="true" />
                <span>{cat.name}</span>
                <span className="peta-rail-badge">{cat.count}</span>
              </button>
            )
          })}
        </nav>
      </aside>

      {/* Area Kerja Kanan: Bar Pencarian + Daftar Kartu & Peta */}
      <div className="peta-workspace-main">
        <div className="peta-topbar">
          <div className="peta-search-wrap" ref={filterWrapRef}>
            <form
              className="peta-search-box"
              role="search"
              onSubmit={(e) => {
                e.preventDefault()
                submitSearch(searchRef.current?.value ?? "")
              }}
            >
              <Search size={18} className="peta-search-icon" aria-hidden="true" />
              <input
                ref={searchRef}
                type="search"
                defaultValue={filter.q ?? ""}
                aria-label="Cari nama usaha, jalan, atau RW"
                placeholder="Cari nama usaha, alamat, atau RW..."
                onChange={(e) => {
                  const val = e.currentTarget.value
                  clearTimeout(debounceRef.current)
                  debounceRef.current = setTimeout(() => submitSearch(val), 350)
                }}
              />
              {filter.q && (
                <button
                  type="button"
                  className="peta-search-clear"
                  aria-label="Hapus kata kunci"
                  onClick={() => {
                    if (searchRef.current) searchRef.current.value = ""
                    submitSearch("")
                  }}
                >
                  <X size={15} aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                ref={filterBtnRef}
                className="peta-filter-trigger"
                aria-expanded={filterOpen}
                aria-controls="peta-filter-popover"
                aria-label={activeFilterCount ? `Filter peta, ${activeFilterCount} aktif` : "Filter peta"}
                onClick={() => setFilterOpen((v) => !v)}
              >
                <SlidersHorizontal size={17} aria-hidden="true" />
                {activeFilterCount > 0 && <span className="peta-filter-dot" aria-hidden="true">{activeFilterCount}</span>}
              </button>
            </form>

            {filterOpen && (
              <form
                id="peta-filter-popover"
                className="peta-filter-popover"
                aria-label="Filter wilayah dan kategori peta"
                onSubmit={(e) => {
                  e.preventDefault()
                  const data = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>
                  applyFilter({
                    category: data.category || undefined,
                    area: data.area || undefined,
                    status: data.status || undefined,
                    q: searchRef.current?.value.trim() || undefined,
                  })
                  setFilterOpen(false)
                  filterBtnRef.current?.focus()
                }}
              >
                <div className="peta-filter-head">
                  <p>Filter Lokasi</p>
                  <button
                    type="button"
                    aria-label="Tutup filter"
                    onClick={() => {
                      setFilterOpen(false)
                      filterBtnRef.current?.focus()
                    }}
                  >
                    <X size={17} aria-hidden="true" />
                  </button>
                </div>

                <label>
                  <span>Kategori usaha</span>
                  <select name="category" defaultValue={filter.category ?? ""}>
                    <option value="">Semua kategori</option>
                    {categoryStats.map((c) => (
                      <option key={c.name} value={c.name}>{c.name}</option>
                    ))}
                  </select>
                </label>

                <label>
                  <span>Wilayah RW</span>
                  <select name="area" defaultValue={filter.area ?? ""}>
                    <option value="">Semua RW</option>
                    {rwOptions.map((r) => (
                      <option key={r.value} value={r.value}>{r.label}</option>
                    ))}
                  </select>
                </label>

                <label>
                  <span>Status buka</span>
                  <select name="status" defaultValue={filter.status ?? ""}>
                    <option value="">Semua status</option>
                    <option value="open">Sedang buka</option>
                  </select>
                </label>

                <div className="peta-filter-actions">
                  <button
                    type="button"
                    className="peta-filter-reset"
                    onClick={() => {
                      if (searchRef.current) searchRef.current.value = ""
                      applyFilter({ q: undefined, category: undefined, area: undefined, status: undefined })
                      setFilterOpen(false)
                      filterBtnRef.current?.focus()
                    }}
                  >
                    <RotateCcw size={14} aria-hidden="true" />
                    <span>Reset</span>
                  </button>
                  <button type="submit" className="peta-filter-apply">Terapkan</button>
                </div>
              </form>
            )}
          </div>

          <div className="peta-topbar-meta">
            <span className="peta-count-pill" role="status">{pins.length} lokasi</span>
            {rwLabel && (
              <button type="button" className="peta-active-chip" onClick={() => applyFilter({ area: undefined })}>
                <span>{rwLabel}</span>
                <X size={13} aria-hidden="true" />
              </button>
            )}
            {filter.category && (
              <button type="button" className="peta-active-chip" onClick={() => applyFilter({ category: undefined })}>
                <span>{filter.category}</span>
                <X size={13} aria-hidden="true" />
              </button>
            )}
            {filter.status === "open" && (
              <button type="button" className="peta-active-chip" onClick={() => applyFilter({ status: undefined })}>
                <span>Sedang buka</span>
                <X size={13} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {/* Kolom Kartu Horizontal Kiri & Peta Kanan */}
        <div className="peta-split">
          <div className="peta-cards-col" data-lenis-prevent="" aria-label="Daftar UMKM di peta">
            {pins.length > 0 ? (
              pins.map((item) => {
                const isSelected = activeSlug === item.slug
                const isOpen = item.status === "Buka"
                const addrText = item.address || (item.rw ? `Wilayah RW ${item.rw}, Medokan Semampir` : "Kel. Medokan Semampir")
                const hoursText = item.hours
                  ? `${item.hours}${item.status ? ` · ${item.status}` : ""}`
                  : (item.status ? `${item.category} · ${item.status}` : item.category)

                return (
                  <article
                    key={item.slug}
                    ref={(el) => {
                      if (el) cardRefs.current.set(item.slug, el)
                      else cardRefs.current.delete(item.slug)
                    }}
                    onClick={() => selectFromCard(item.slug)}
                    className={`peta-ref-card${isSelected ? " is-selected" : ""}`}
                  >
                    <div className="peta-ref-media">
                      {item.image ? (
                        <Image src={item.image} alt={item.name} fill sizes="(max-width: 767px) 130px, 190px" />
                      ) : (
                        <div className="peta-ref-fallback" aria-hidden="true">
                          <Store size={26} />
                        </div>
                      )}
                      <span className={`peta-ref-ribbon${isOpen ? " is-open" : ""}`}>
                        {item.rw ? `RW ${item.rw}` : item.category}
                      </span>
                    </div>

                    <div className="peta-ref-body">
                      <div className="peta-ref-head">
                        <h2>{item.name}</h2>
                        <MapPin
                          size={17}
                          className={`peta-ref-pin${isSelected ? " is-active" : ""}`}
                          aria-hidden="true"
                        />
                      </div>

                      <p className="peta-ref-addr">{addrText}</p>
                      <p className="peta-ref-hours">{hoursText}</p>

                      <div className="peta-ref-actions">
                        {item.whatsapp && (
                          <a
                            href={waLink(item.whatsapp)}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="peta-icon-btn"
                            aria-label={`Hubungi WhatsApp ${item.name}`}
                            title="Chat WhatsApp"
                          >
                            <Phone size={15} aria-hidden="true" />
                          </a>
                        )}
                        <a
                          href={`https://www.google.com/maps/dir/?api=1&destination=${item.latitude},${item.longitude}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="peta-icon-btn"
                          aria-label={`Rute ke ${item.name}`}
                          title="Buka rute Google Maps"
                        >
                          <Navigation size={15} aria-hidden="true" />
                        </a>
                        <Link
                          href={`/umkm/${item.slug}`}
                          onClick={(e) => e.stopPropagation()}
                          className="peta-more-btn"
                        >
                          Selengkapnya
                        </Link>
                      </div>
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
          </div>

          <section ref={mapPaneRef} className="peta-map-pane" data-lenis-prevent="" aria-label="Peta interaktif sebaran UMKM">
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
      </div>
    </div>
  )
}
