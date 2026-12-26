"use client"

import { useEffect, useRef, useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { Eye, Search, Shapes } from "lucide-react"

export type ProdukFilterState = {
  tab: string
  q: string
  category: string
  pub: string
}

export function ProdukToolbar({
  state,
  counts,
  shown,
  categories,
}: {
  state: ProdukFilterState
  counts: {
    all: number
    publicCount: number
    emptyPrice: number
    review: number
  }
  shown: number
  categories: { value: string; label: string }[]
}) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [text, setText] = useState(state.q)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [])

  const pushFilter = (next: Partial<ProdukFilterState>) => {
    const merged: ProdukFilterState = {
      tab: next.tab !== undefined ? next.tab : state.tab,
      q: (next.q !== undefined ? next.q : text).trim(),
      category: next.category !== undefined ? next.category : state.category,
      pub: next.pub !== undefined ? next.pub : state.pub,
    }

    const params = new URLSearchParams()
    if (merged.tab === "review") params.set("status", "review")
    else if (merged.tab) params.set("tab", merged.tab)
    if (merged.q) params.set("q", merged.q)
    if (merged.category) params.set("category", merged.category)
    if (merged.pub) params.set("pub", merged.pub)

    const qs = params.toString()
    startTransition(() => {
      router.replace(qs ? `/admin/produk?${qs}` : "/admin/produk", { scroll: false })
    })
  }

  const handleSearchChange = (val: string) => {
    setText(val)
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => {
      pushFilter({ q: val })
    }, 250)
  }

  const pickTab = (tab: string) => {
    if (timerRef.current) clearTimeout(timerRef.current)
    pushFilter({ tab })
  }

  return (
    <section className="prd-filter-card" aria-label="Filter produk UMKM" data-pending={pending || undefined}>
      <div className="prd-tabs-row">
        <div className="prd-tabs" role="group" aria-label="Filter kelengkapan dan status produk">
          <button
            type="button"
            aria-pressed={state.tab === ""}
            className={`prd-tab is-all${state.tab === "" ? " is-active" : ""}`}
            onClick={() => pickTab("")}
          >
            <span>Semua</span>
            <b>{counts.all}</b>
          </button>

          <button
            type="button"
            aria-pressed={state.tab === "tayang"}
            className={`prd-tab is-available${state.tab === "tayang" ? " is-active" : ""}`}
            onClick={() => pickTab("tayang")}
          >
            <span>Tayang</span>
            <b>{counts.publicCount}</b>
          </button>

          <button
            type="button"
            aria-pressed={state.tab === "empty-price"}
            className={`prd-tab is-empty-price${state.tab === "empty-price" ? " is-active" : ""}`}
            onClick={() => pickTab("empty-price")}
          >
            <span>Harga Kosong</span>
            <b>{counts.emptyPrice}</b>
          </button>

          {(counts.review > 0 || state.tab === "review") && (
            <button
              type="button"
              aria-pressed={state.tab === "review"}
              className={`prd-tab is-empty-price${state.tab === "review" ? " is-active" : ""}`}
              onClick={() => pickTab("review")}
            >
              <span>Menunggu Persetujuan</span>
              <b>{counts.review}</b>
            </button>
          )}
        </div>

        <span className="prd-shown-pill">Menampilkan {shown} produk</span>
      </div>

      <div className="prd-controls-row">
        <label className="prd-input-wrap">
          <Search size={15} aria-hidden="true" />
          <input
            type="search"
            value={text}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="Cari nama produk atau UMKM..."
            aria-label="Cari nama produk atau UMKM"
          />
        </label>

        <label className="prd-select-wrap">
          <Shapes size={15} aria-hidden="true" />
          <select
            value={state.category}
            aria-label="Filter kategori"
            onChange={(e) => {
              if (timerRef.current) clearTimeout(timerRef.current)
              pushFilter({ category: e.target.value })
            }}
          >
            <option value="">Semua Kategori</option>
            {categories.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </label>

        <label className="prd-select-wrap">
          <Eye size={15} aria-hidden="true" />
          <select
            value={state.pub}
            aria-label="Filter status publikasi"
            onChange={(e) => {
              if (timerRef.current) clearTimeout(timerRef.current)
              pushFilter({ pub: e.target.value })
            }}
          >
            <option value="">Semua Publikasi</option>
            <option value="tayang">Tayang di Katalog</option>
            <option value="draf">Draf</option>
            <option value="review">Menunggu Persetujuan</option>
            <option value="hidden">Disembunyikan</option>
          </select>
        </label>
      </div>
    </section>
  )
}
