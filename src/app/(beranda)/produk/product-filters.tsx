"use client"

import { useEffect, useRef, useState } from "react"
import Form from "next/form"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowRight, RotateCcw, Search, SlidersHorizontal, Store } from "lucide-react"
import { query, type Option } from "@/components/list-tools"
import type { Filter } from "@/lib/search-params"

const rwOptions: Option[] = Array.from({ length: 9 }, (_, index) => {
  const value = String(index + 1).padStart(2, "0")
  return { value, label: `RW ${value}` }
})

type Props = {
  filter: Filter
  categories: Option[]
  total: number
}

export function ProductFilters({ filter, categories, total }: Props) {
  const router = useRouter()
  const [expanded, setExpanded] = useState(!!(filter.area || filter.status))
  const search = useRef<HTMLInputElement>(null)
  const debounce = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  useEffect(() => () => clearTimeout(debounce.current), [])
  useEffect(() => {
    if (search.current && document.activeElement !== search.current) {
      search.current.value = filter.q ?? ""
    }
  }, [filter.q])

  function apply(patch: Filter) {
    clearTimeout(debounce.current)
    const currentQ = search.current ? search.current.value.trim() : (filter.q ?? "")
    const nextUrl = "/produk" + query(filter, {
      q: currentQ || undefined,
      ...patch,
      page: undefined,
    })
    router.replace(nextUrl, { scroll: false })
  }

  function resetInput() {
    clearTimeout(debounce.current)
    if (search.current) search.current.value = ""
  }

  const hasSubFilter = !!(filter.area || filter.status)

  return (
    <>
      {/* 1. Compact Directory Header */}
      <section className="products-hero">
        <div className="home-wrap products-hero-inner">
          <div className="products-hero-copy">
            <h1>Katalog Produk<span className="home-wide-only"> Lokal</span></h1>
            <p className="home-wide-only">Temukan produk unggulan langsung dari pelaku UMKM Medokan Semampir.</p>
          </div>

          <Form
            action="/produk"
            role="search"
            replace
            scroll={false}
            className="products-search"
            onSubmit={() => clearTimeout(debounce.current)}
          >
            {filter.category && <input type="hidden" name="category" value={filter.category} />}
            {filter.area && <input type="hidden" name="area" value={filter.area} />}
            {filter.status && <input type="hidden" name="status" value={filter.status} />}
            {filter.kind && <input type="hidden" name="kind" value={filter.kind} />}
            {filter.featured && <input type="hidden" name="featured" value={filter.featured} />}
            <Search size={19} aria-hidden="true" />
            <input
              ref={search}
              name="q"
              type="search"
              defaultValue={filter.q ?? ""}
              aria-label="Cari produk, warung, atau RW"
              placeholder="Cari produk, warung, atau RW..."
              onChange={(e) => {
                const val = e.target.value
                clearTimeout(debounce.current)
                debounce.current = setTimeout(() => apply({ q: val.trim() || undefined }), 350)
              }}
            />
            <button type="submit">Cari</button>
          </Form>
        </div>
      </section>

      {/* 2a. Compact Sticky Filter Bar (Mobile) */}
      <section className="products-mobile-bar" aria-label="Filter produk">
        <div className="products-mobile-top">
          <p role="status" className="products-count">
            Menampilkan <strong>{total}</strong> produk
          </p>

          <div className="products-mobile-controls">
            <button
              type="button"
              aria-expanded={expanded}
              aria-controls="products-mobile-panel"
              className={`products-mobile-toggle ${expanded || hasSubFilter ? "is-active" : ""}`}
              onClick={() => setExpanded(!expanded)}
            >
              <SlidersHorizontal size={14} aria-hidden="true" />
              <span>Filter</span>
            </button>

            <select
              aria-label="Filter kategori produk"
              value={filter.category ?? ""}
              onChange={(e) => apply({ category: e.target.value || undefined })}
            >
              <option value="">Semua</option>
              {categories.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
            </select>
          </div>
        </div>

        <div id="products-mobile-panel" className="products-mobile-panel" hidden={!expanded}>
          <label className="products-mobile-field">
            <span>RW</span>
            <select
              aria-label="Wilayah RW"
              value={filter.area ?? ""}
              onChange={(e) => apply({ area: e.target.value || undefined })}
            >
              <option value="">Semua RW</option>
              {rwOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </label>

          <label className="products-mobile-field">
            <span>Status</span>
            <select
              aria-label="Status buka"
              value={filter.status ?? ""}
              onChange={(e) => apply({ status: e.target.value || undefined })}
            >
              <option value="">Semua</option>
              <option value="open">Buka</option>
            </select>
          </label>

          <Link href="/produk" scroll={false} className="products-mobile-reset" onClick={resetInput}>
            Reset
          </Link>
        </div>
      </section>

      {/* 2b. Top Horizontal Filter Bar (Desktop) */}
      <section className="products-desktop-bar" aria-label="Filter produk">
        <div className="home-wrap products-desktop-inner">
          <div className="products-desktop-row">
            <div className="products-desktop-selects">
              <select
                aria-label="Kategori Produk"
                value={filter.category ?? ""}
                onChange={(e) => apply({ category: e.target.value || undefined })}
              >
                <option value="">Semua Kategori</option>
                {categories.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>

              <select
                aria-label="Wilayah RW"
                value={filter.area ?? ""}
                onChange={(e) => apply({ area: e.target.value || undefined })}
              >
                <option value="">Semua RW</option>
                {rwOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>

              <select
                aria-label="Status Usaha"
                value={filter.status ?? ""}
                onChange={(e) => apply({ status: e.target.value || undefined })}
              >
                <option value="">Semua Status</option>
                <option value="open">Sedang Buka</option>
              </select>
            </div>

            <Link href="/produk" scroll={false} className="products-desktop-reset" onClick={resetInput}>
              <RotateCcw size={15} aria-hidden="true" />
              <span>Reset</span>
            </Link>
          </div>

          <div className="products-desktop-meta">
            <p role="status" className="products-count">
              Menampilkan <strong>{total}</strong> produk
            </p>
            <Link href="/umkm" className="products-catalog-link">
              <Store size={15} aria-hidden="true" />
              <span>Lihat Katalog UMKM</span>
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </>
  )
}
