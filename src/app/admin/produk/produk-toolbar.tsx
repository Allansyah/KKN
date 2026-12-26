"use client"

import { AdminSearchBar } from "@/components/admin/admin-search-bar"
import { AdminFilters } from "@/components/admin/admin-filters"
import { useEffect, useRef, useState, useTransition } from "react"
import { useRouter } from "next/navigation"

export type ProdukFilterState = {
  tab: string
  q: string
  category: string
  pub: string
  kind: string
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
      kind: next.kind ?? state.kind,
      pub: next.pub !== undefined ? next.pub : state.pub,
    }

    const params = new URLSearchParams()
    if (merged.tab === "review") params.set("status", "review")
    else if (merged.tab) params.set("tab", merged.tab)
    if (merged.q) params.set("q", merged.q)
    if (merged.category) params.set("category", merged.category)
    if (merged.pub) params.set("pub", merged.pub)

    if (merged.kind) params.set("kind", merged.kind)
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

  return (
    <section className="prd-filter-card" aria-label="Filter produk UMKM" data-pending={pending || undefined}>
      <div className="prd-tabs-row">
        <span className="prd-shown-pill">Menampilkan {shown} produk</span>
      </div>

      <AdminSearchBar
        value={text}
        onChange={(e) => handleSearchChange(e.target.value)}
        placeholder="Cari nama produk atau UMKM..."
        label="Cari nama produk atau UMKM"
        onSearch={value => { if (timerRef.current) clearTimeout(timerRef.current); pushFilter({ q: value }) }}
      >
        <AdminFilters fields={[
          { name: "tab", label: "Kelompok produk", value: state.tab, options: [
            { value: "", label: `Semua (${counts.all})` }, { value: "tayang", label: `Tayang (${counts.publicCount})` },
            { value: "empty-price", label: `Harga kosong (${counts.emptyPrice})` },
            { value: "review", label: `Menunggu persetujuan (${counts.review})` }] },
          { name: "category", label: "Kategori usaha", value: state.category, all: "Semua kategori", options: categories },
          { name: "kind", label: "Jenis penawaran", value: state.kind, all: "Produk dan jasa", options: [
            { value: "PRODUCT", label: "Produk" }, { value: "SERVICE", label: "Jasa" }] },
          { name: "pub", label: "Status publikasi", value: state.pub, all: "Semua publikasi", options: [
            { value: "tayang", label: "Tayang di katalog" }, { value: "draf", label: "Draf" },
            { value: "review", label: "Menunggu persetujuan" }, { value: "hidden", label: "Disembunyikan" }] },
        ]} onApply={values => { if (timerRef.current) clearTimeout(timerRef.current); pushFilter(values) }}/>
      </AdminSearchBar>
    </section>
  )
}
