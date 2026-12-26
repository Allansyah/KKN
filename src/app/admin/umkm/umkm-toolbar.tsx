"use client"

import { AdminSearchBar } from "@/components/admin/admin-search-bar"
import { AdminFilters } from "@/components/admin/admin-filters"
import { useEffect, useRef } from "react"
import { useRouter } from "next/navigation"
import { VERIFICATION_LABEL } from "@/lib/labels"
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

  return (
    <section className="umkm-filter-card" aria-label="Filter Data UMKM">
      <div className="umkm-tabs-row">
        <span className="umkm-shown-pill" role="status">
          Menampilkan {shown} usaha
        </span>
      </div>

      <AdminSearchBar
        ref={searchRef}
        defaultValue={filter.q ?? ""}
        label="Cari nama usaha atau pemilik"
        placeholder="Cari nama usaha atau pemilik..."
        onChange={(e) => {
          const val = e.target.value
          clearTimeout(debounceRef.current)
          debounceRef.current = setTimeout(() => {
            navigate({ q: val.trim() || undefined })
          }, 300)
        }}
        onSearch={value => navigate({ q: value || undefined })}
      >
        <AdminFilters fields={[
          { name: "verification", label: "Status verifikasi", value: filter.verification ?? "", all: `Semua status (${counts.all})`,
            options: Object.entries(VERIFICATION_LABEL).map(([value, label]) => ({
              value, label: value === "VERIFIED" ? `${label} (${counts.verified})` : value === "PENDING" ? `${label} (${counts.pending})` : label,
            })) },
          { name: "featured", label: "Usaha unggulan", value: filter.featured ?? "", all: "Semua usaha",
            options: [{ value: "1", label: `Unggulan (${counts.featured})` }] },
          ...(canDelete ? [{ name: "trash", label: "Arsip", value: filter.trash ?? "", all: "Data aktif",
            options: [{ value: "1", label: `Terhapus (${counts.trash})` }] }] : []),
          { name: "category", label: "Kategori usaha", value: filter.category ?? "", all: "Semua kategori", options: categories },
          { name: "area", label: "Wilayah RW", value: filter.area ?? "", all: "Semua RW", options: rwOptions },
        ]} onApply={navigate}/>
      </AdminSearchBar>
    </section>
  )
}
