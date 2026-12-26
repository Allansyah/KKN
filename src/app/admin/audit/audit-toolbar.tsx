"use client"

import { AdminSearchBar } from "@/components/admin/admin-search-bar"
import { AdminFilters } from "@/components/admin/admin-filters"
import { useEffect, useRef, useState, useTransition } from "react"
import { useRouter } from "next/navigation"

const AUDIT_FILTERS = [
  { id: "", label: "Semua Aktivitas" },
  { id: "verifikasi", label: "Verifikasi UMKM" },
  { id: "data", label: "Data & Survei" },
  { id: "keamanan", label: "Keamanan & Akun" },
] as const

export type AuditFilterId = (typeof AUDIT_FILTERS)[number]["id"]

export function AuditToolbar({
  selectedModule,
  query,
  roleId,
  roles,
  counts,
}: {
  selectedModule: AuditFilterId
  query: string
  roleId: string
  roles: { id: string; description: string }[]
  counts: Record<AuditFilterId, number>
}) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [text, setText] = useState(query)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [])

  const pushFilter = (next: { module?: string; q?: string; role?: string }) => {
    const mod = next.module !== undefined ? next.module : selectedModule
    const q = (next.q !== undefined ? next.q : text).trim()
    const role = next.role !== undefined ? next.role : roleId

    const params = new URLSearchParams()
    if (mod) params.set("module", mod)
    if (q) params.set("q", q)
    if (role) params.set("role", role)

    const qs = params.toString()
    startTransition(() => {
      router.replace(qs ? `/admin/audit?${qs}` : "/admin/audit", { scroll: false })
    })
  }

  const handleSearchChange = (value: string) => {
    setText(value)
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => {
      pushFilter({ q: value })
    }, 250)
  }

  return (
    <div className="audit-toolbar" data-pending={pending || undefined}>
      <AdminSearchBar
        label="Cari pelaku atau aktivitas"
        value={text}
        onChange={(e) => handleSearchChange(e.target.value)}
        placeholder="Cari pelaku atau aktivitas..."
        onSearch={value => { if (timerRef.current) clearTimeout(timerRef.current); pushFilter({ q: value }) }}
      >
        <AdminFilters fields={[
          { name: "module", label: "Jenis aktivitas", value: selectedModule, options: AUDIT_FILTERS.map(f => ({ value: f.id, label: `${f.label} (${counts[f.id]})` })) },
          { name: "role", label: "Peran pengguna", value: roleId, all: "Semua peran", options: roles.map(r => ({ value: r.id, label: r.description })) },
        ]} onApply={values => { if (timerRef.current) clearTimeout(timerRef.current); pushFilter(values) }}/>
      </AdminSearchBar>
    </div>
  )
}
