"use client"

import { useEffect, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { Download, FileSpreadsheet, FileText, Lock } from "lucide-react"

export type PeriodOption = { key: string; label: string }

export function LaporanActions({
  period,
  options,
  exportBaseQuery,
  canSensitive,
}: {
  period: string
  options: PeriodOption[]
  exportBaseQuery: Record<string, string | undefined>
  canSensitive: boolean
}) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onPointerDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setOpen(false)
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false)
    }
    document.addEventListener("mousedown", onPointerDown)
    document.addEventListener("keydown", onKeyDown)
    return () => {
      document.removeEventListener("mousedown", onPointerDown)
      document.removeEventListener("keydown", onKeyDown)
    }
  }, [open])

  const buildExportHref = (format: "pdf" | "xlsx" | "csv", sensitive?: boolean) => {
    const params = new URLSearchParams()
    for (const [k, v] of Object.entries(exportBaseQuery)) {
      if (v) params.set(k, v)
    }
    params.set("format", format)
    if (sensitive) params.set("sensitive", "1")
    return `/api/admin/export?${params.toString()}`
  }

  const handlePeriodChange = (value: string) => {
    const params = new URLSearchParams()
    if (value && value !== "all") params.set("periode", value)
    const qs = params.toString()
    router.push(qs ? `/admin/laporan?${qs}` : "/admin/laporan")
  }

  return (
    <div className="lap-actions">
      <div className="lap-period-wrap">
        <select
          aria-label="Pilih periode laporan"
          className="lap-period-select"
          value={period}
          onChange={(e) => handlePeriodChange(e.target.value)}
        >
          {options.map((opt) => (
            <option key={opt.key} value={opt.key}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      <div className="lap-export-wrap" ref={menuRef}>
        <button
          type="button"
          className="lap-btn-primary"
          aria-expanded={open}
          aria-haspopup="menu"
          onClick={() => setOpen((v) => !v)}
        >
          <FileText size={15} aria-hidden="true" />
          <span>Susun Rekap Kelurahan</span>
        </button>

        {open && (
          <div className="lap-export-menu" role="menu">
            <div>
              <div className="lap-export-heading">Unduh Rekap Laporan</div>
              <p className="lap-export-sub">Format berkas mengikuti periode yang sedang aktif.</p>
            </div>

            <div className="lap-export-links">
              <a
                href={buildExportHref("pdf")}
                download
                role="menuitem"
                className="lap-export-link"
                onClick={() => setOpen(false)}
              >
                <span>
                  <FileText size={15} aria-hidden="true" />
                  Rekap Kelurahan (PDF)
                </span>
                <small>PDF</small>
              </a>
              <a
                href={buildExportHref("xlsx")}
                download
                role="menuitem"
                className="lap-export-link"
                onClick={() => setOpen(false)}
              >
                <span>
                  <FileSpreadsheet size={15} aria-hidden="true" />
                  Data Tabel Lengkap
                </span>
                <small>XLSX</small>
              </a>
              <a
                href={buildExportHref("csv")}
                download
                role="menuitem"
                className="lap-export-link"
                onClick={() => setOpen(false)}
              >
                <span>
                  <Download size={15} aria-hidden="true" />
                  Data Mentah CSV
                </span>
                <small>CSV</small>
              </a>
            </div>

            {canSensitive && (
              <div className="lap-export-divider">
                <div className="lap-export-note">
                  Kolom privat berisi kontak pemilik, alamat lengkap, dan nomor NIB. Hanya untuk arsip kelurahan dan tercatat di audit log.
                </div>
                <div className="lap-export-links">
                  <a
                    href={buildExportHref("xlsx", true)}
                    download
                    role="menuitem"
                    className="lap-export-link"
                    onClick={() => setOpen(false)}
                  >
                    <span>
                      <Lock size={14} aria-hidden="true" />
                      Excel + Kolom Privat
                    </span>
                    <small>XLSX</small>
                  </a>
                  <a
                    href={buildExportHref("csv", true)}
                    download
                    role="menuitem"
                    className="lap-export-link"
                    onClick={() => setOpen(false)}
                  >
                    <span>
                      <Lock size={14} aria-hidden="true" />
                      CSV + Kolom Privat
                    </span>
                    <small>CSV</small>
                  </a>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
