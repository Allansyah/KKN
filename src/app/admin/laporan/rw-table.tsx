"use client"

import Link from "next/link"
import { useMemo, useState } from "react"
import { Search } from "lucide-react"
import type { RwRecap } from "@/features/laporan/laporan.service"

type TabMode = "all" | "achieved" | "need"

function barTone(row: RwRecap) {
  if (row.achieved && row.rate >= 98) return "is-green"
  if (row.achieved) return "is-blue"
  return "is-amber"
}

export function RwTable({ rows }: { rows: RwRecap[] }) {
  const [tab, setTab] = useState<TabMode>("all")
  const [search, setSearch] = useState("")

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return rows.filter((r) => {
      if (tab === "achieved" && !r.achieved) return false
      if (tab === "need" && r.achieved) return false
      if (!q) return true
      return (
        r.label.toLowerCase().includes(q) ||
        r.rw.toLowerCase().includes(q) ||
        r.coordinator.toLowerCase().includes(q)
      )
    })
  }, [rows, tab, search])

  return (
    <section className="lap-rw-card" aria-label="Rekapitulasi pendataan per wilayah RW">
      <div className="lap-rw-toolbar">
        <div className="lap-rw-tabs" role="tablist" aria-label="Filter status capaian RW">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "all"}
            className={`lap-rw-tab is-all${tab === "all" ? " is-active" : ""}`}
            onClick={() => setTab("all")}
          >
            Semua RW
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "achieved"}
            className={`lap-rw-tab is-achieved${tab === "achieved" ? " is-active" : ""}`}
            onClick={() => setTab("achieved")}
          >
            Target Tercapai
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "need"}
            className={`lap-rw-tab is-need${tab === "need" ? " is-active" : ""}`}
            onClick={() => setTab("need")}
          >
            Perlu Dorongan
          </button>
        </div>

        <label className="lap-rw-search">
          <Search size={15} aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari RW atau koordinator..."
            aria-label="Cari RW atau koordinator"
          />
        </label>
      </div>

      {filtered.length === 0 ? (
        <div className="lap-empty">
          {rows.length === 0
            ? "Belum ada data wilayah RW pada periode ini."
            : "Tidak ada wilayah RW yang cocok dengan filter pencarian."}
        </div>
      ) : (
        <>
          <div className="lap-table-scroll">
            <table className="lap-table">
              <thead>
                <tr>
                  <th>Wilayah</th>
                  <th>Koordinator KKN</th>
                  <th className="is-num">Terdata</th>
                  <th className="is-num">Terverifikasi</th>
                  <th className="is-num">Tayang</th>
                  <th>Capaian</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((row) => (
                  <tr key={row.rw || "__kosong__"}>
                    <td>
                      {row.rw ? (
                        <Link href={`/admin/umkm?area=${encodeURIComponent(row.rw)}`} className="lap-rw-name">
                          {row.label}
                        </Link>
                      ) : (
                        <span className="lap-rw-name">{row.label}</span>
                      )}
                    </td>
                    <td className="lap-rw-coord">
                      {row.coordinator}
                      {row.extraCoordinators > 0 && <small>+{row.extraCoordinators} petugas</small>}
                    </td>
                    <td className="is-num lap-num-strong">{row.total}</td>
                    <td className="is-num">{row.verified}</td>
                    <td className="is-num">{row.published}</td>
                    <td>
                      <div className="lap-progress-cell">
                        <div className="lap-progress-track" aria-hidden="true">
                          <div
                            className={`lap-progress-fill ${barTone(row)}`}
                            style={{ width: `${Math.min(100, row.rate)}%` }}
                          />
                        </div>
                        <span className="lap-progress-pct">{row.rate}%</span>
                      </div>
                    </td>
                    <td>
                      <span className={`lap-status-pill ${row.achieved ? "is-achieved" : "is-need"}`}>
                        {row.achieved ? "Tercapai" : "Perlu Dorongan"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="lap-rw-mobile">
            {filtered.map((row) => (
              <div key={row.rw || "__kosong__"} className="lap-rw-mitem">
                <div className="lap-rw-mhead">
                  <div>
                    {row.rw ? (
                      <Link href={`/admin/umkm?area=${encodeURIComponent(row.rw)}`} className="lap-rw-name">
                        {row.label}
                      </Link>
                    ) : (
                      <span className="lap-rw-name">{row.label}</span>
                    )}
                    <div className="lap-rw-coord">
                      {row.coordinator}
                      {row.extraCoordinators > 0 && <small>+{row.extraCoordinators} petugas</small>}
                    </div>
                  </div>
                  <span className={`lap-status-pill ${row.achieved ? "is-achieved" : "is-need"}`}>
                    {row.achieved ? "Tercapai" : "Perlu Dorongan"}
                  </span>
                </div>

                <div className="lap-rw-mstats">
                  <div className="lap-rw-mstat">
                    <span>Terdata</span>
                    <strong>{row.total}</strong>
                  </div>
                  <div className="lap-rw-mstat">
                    <span>Terverifikasi</span>
                    <strong>{row.verified}</strong>
                  </div>
                  <div className="lap-rw-mstat">
                    <span>Tayang</span>
                    <strong>{row.published}</strong>
                  </div>
                </div>

                <div className="lap-progress-cell">
                  <div className="lap-progress-track" style={{ flex: 1, width: "auto" }} aria-hidden="true">
                    <div
                      className={`lap-progress-fill ${barTone(row)}`}
                      style={{ width: `${Math.min(100, row.rate)}%` }}
                    />
                  </div>
                  <span className="lap-progress-pct">{row.rate}%</span>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      <div className="lap-rw-foot">
        <span>
          Menampilkan {filtered.length} wilayah RW (dari {rows.length} RW terdata)
        </span>
        <span>Diperbarui otomatis setiap verifikasi selesai</span>
      </div>
    </section>
  )
}
