"use client"

import { useEffect, useRef, useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { Search } from "lucide-react"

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
      <div className="audit-tabs" role="group" aria-label="Filter jenis aktivitas">
        {AUDIT_FILTERS.map((filter) => {
          const active = selectedModule === filter.id
          return (
            <button
              key={filter.id || "semua"}
              type="button"
              aria-pressed={active}
              className="audit-tab"
              onClick={() => {
                if (timerRef.current) clearTimeout(timerRef.current)
                pushFilter({ module: filter.id })
              }}
            >
              <span>{filter.label}</span>
              <b>{counts[filter.id].toLocaleString("id-ID")}</b>
            </button>
          )
        })}
      </div>

      <div className="audit-controls">
        <label className="audit-search-field">
          <span className="sr-only">Cari pelaku atau aktivitas</span>
          <Search size={15} aria-hidden="true" />
          <input
            type="search"
            value={text}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="Cari pelaku atau aktivitas..."
          />
        </label>

        <label className="sr-only" htmlFor="audit-role">
          Filter role
        </label>
        <select
          id="audit-role"
          className="audit-role-select"
          value={roleId}
          aria-label="Filter role"
          onChange={(e) => {
            if (timerRef.current) clearTimeout(timerRef.current)
            pushFilter({ role: e.target.value })
          }}
        >
          <option value="">Semua Role</option>
          {roles.map((role) => (
            <option key={role.id} value={role.id}>
              {role.description}
            </option>
          ))}
        </select>
      </div>
    </div>
  )
}
