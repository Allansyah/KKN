"use client"

import { useEffect, useRef } from "react"
import { useRouter } from "next/navigation"
import { MapPin, Search, Shapes } from "lucide-react"
import { query, type Option } from "@/components/list-tools"
import type { Filter } from "@/lib/search-params"

type Counts = {
  all: number
  verified: number
  pending: number
  featured: number
  trash: number
}

type Props = {
  filter: Filter
  counts: Counts
  shown: number
  categories: Option[]
  rwOptions: Option[]
  canDelete: boolean
}

export function UmkmToolbar({ filter, counts, shown, categories, rwOptions, canDelete }: Props) {
  const router = useRouter()
  const searchRef = useRef<HTMLInputElement>(null)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  useEffect(() => () => clearTimeout(debounceRef.current), [])
  useEffect(() => {
    if (searchRef.current && document.activeElement !== searchRef.current) {
      searchRef.current.value = filter.q ?? ""
    }
  }, [filter.q])

  function navigate(patch: Filter) {
    clearTimeout(debounceRef.current)
    const qVal = searchRef.current ? searchRef.current.value.trim() : (filter.q ?? "")
    const url = "/admin/umkm" + query(filter, {
      q: qVal || undefined,
      ...patch,
      page: undefined,
    })
    router.replace(url, { scroll: false })
  }

  const activeTab = filter.trash === "1"
    ? "trash"
    : filter.featured === "1"
      ? "featured"
      : filter.verification === "VERIFIED"
        ? "verified"
        : filter.verification === "PENDING"
          ? "pending"
          : "all"

  return (
    <section className="umkm-filter-card" aria-label="Filter Data UMKM">
      <div className="umkm-tabs-row">
        <div className="umkm-tabs" role="group" aria-label="Filter status UMKM">
          <button
            type="button"
            aria-pressed={activeTab === "all"}
            className={`umkm-tab is-all ${activeTab === "all" ? "is-active" : ""}`}
            onClick={() => navigate({ verification: undefined, featured: undefined, trash: undefined })}
          >
            <span>Semua</span>
            <b>{counts.all}</b>
          </button>

          <button
            type="button"
            aria-pressed={activeTab === "verified"}
            className={`umkm-tab is-verified ${activeTab === "verified" ? "is-active" : ""}`}
            onClick={() => navigate({ verification: "VERIFIED", featured: undefined, trash: undefined })}
          >
            <span>Terverifikasi</span>
            <b>{counts.verified}</b>
          </button>

          <button
            type="button"
            aria-pressed={activeTab === "pending"}
            className={`umkm-tab is-pending ${activeTab === "pending" ? "is-active" : ""}`}
            onClick={() => navigate({ verification: "PENDING", featured: undefined, trash: undefined })}
          >
            <span>Menunggu</span>
            <b>{counts.pending}</b>
          </button>

          <button
            type="button"
            aria-pressed={activeTab === "featured"}
            className={`umkm-tab is-featured ${activeTab === "featured" ? "is-active" : ""}`}
            onClick={() => navigate({ verification: undefined, featured: "1", trash: undefined })}
          >
            <span>Unggulan</span>
            <b>{counts.featured}</b>
          </button>

          {canDelete && (counts.trash > 0 || activeTab === "trash") && (
            <button
              type="button"
              aria-pressed={activeTab === "trash"}
              className={`umkm-tab is-trash ${activeTab === "trash" ? "is-active" : ""}`}
              onClick={() => navigate({ verification: undefined, featured: undefined, trash: "1" })}
            >
              <span>Terhapus</span>
              <b>{counts.trash}</b>
            </button>
          )}
        </div>

        <span className="umkm-shown-pill" role="status">
          Menampilkan {shown} usaha
        </span>
      </div>

      <form
        className="umkm-controls-row"
        onSubmit={(e) => {
          e.preventDefault()
          navigate({ q: searchRef.current?.value.trim() || undefined })
        }}
      >
        <div className="umkm-input-wrap">
          <Search size={16} aria-hidden="true" />
          <input
            ref={searchRef}
            type="search"
            defaultValue={filter.q ?? ""}
            aria-label="Cari nama usaha atau pemilik"
            placeholder="Cari nama usaha atau pemilik..."
            onChange={(e) => {
              const val = e.target.value
              clearTimeout(debounceRef.current)
              debounceRef.current = setTimeout(() => {
                navigate({ q: val.trim() || undefined })
              }, 300)
            }}
          />
        </div>

        <div className="umkm-select-wrap">
          <Shapes size={16} aria-hidden="true" />
          <select
            aria-label="Filter kategori usaha"
            value={filter.category ?? ""}
            onChange={(e) => navigate({ category: e.target.value || undefined })}
          >
            <option value="">Semua Kategori</option>
            {categories.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
          </select>
        </div>

        <div className="umkm-select-wrap">
          <MapPin size={16} aria-hidden="true" />
          <select
            aria-label="Filter wilayah RW"
            value={filter.area ?? ""}
            onChange={(e) => navigate({ area: e.target.value || undefined })}
          >
            <option value="">Semua RW</option>
            {rwOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>
      </form>
    </section>
  )
}
