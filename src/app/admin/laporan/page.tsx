import { BadgeCheck, Flag, Store } from "lucide-react"
import { requireUser } from "@/lib/auth"
import { can } from "@/lib/permissions"
import { getStats, reportPeriods } from "@/features/laporan/laporan.service"
import { adminWhere } from "@/features/umkm/umkm.service"
import { flat, type Filter, type SearchParams } from "@/lib/search-params"
import { LaporanActions } from "./laporan-actions"
import { RwTable } from "./rw-table"
import "./laporan.css"

const CATEGORY_COLORS = ["#002555", "#296199", "#296199", "#1b3b6f", "#15803d", "#b45309"]

function periodRange(key: string): { from?: string; to?: string } {
  if (/^\d{4}$/.test(key)) return { from: `${key}-01-01`, to: `${key}-12-31` }
  const m = key.match(/^(\d{4})-(\d{2})$/)
  if (!m) return {}
  const year = Number(m[1])
  const month = Number(m[2])
  const lastDay = String(new Date(Date.UTC(year, month, 0)).getUTCDate()).padStart(2, "0")
  return { from: `${m[1]}-${m[2]}-01`, to: `${m[1]}-${m[2]}-${lastDay}` }
}

function pctInt(part: number, total: number) {
  return total > 0 ? Math.round((part / total) * 100) : 0
}

function pctDecimal(part: number, total: number) {
  if (total <= 0) return "0%"
  const val = (part / total) * 100
  return `${val.toLocaleString("id-ID", { maximumFractionDigits: 1 })}%`
}

export default async function Page({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireUser("report.view")
  const raw = await flat(searchParams)

  const { options: periodOptions } = reportPeriods()

  const activePeriod = periodOptions.some((o) => o.key === raw.periode) ? raw.periode! : "all"
  const range = activePeriod === "all" ? { from: raw.from, to: raw.to } : periodRange(activePeriod)
  const filter: Filter = { ...raw, ...range, trash: undefined }

  const s = await getStats(adminWhere(user, filter))

  const verifiedCount = s.verification.find((v) => v.key === "VERIFIED")?.total ?? 0
  const totalRw = s.byRw.length
  const achievedRw = s.byRw.filter((r) => r.achieved).length
  const needPushRw = Math.max(0, totalRw - achievedRw)

  const exportBaseQuery: Record<string, string | undefined> = {
    from: filter.from,
    to: filter.to,
    category: filter.category,
    area: filter.area,
    verification: filter.verification,
    publication: filter.publication,
    enumerator: filter.enumerator,
    q: filter.q,
  }

  return (
    <div className="lap-page">
      <header className="lap-head">
        <div className="lap-head-title">
          <h1>Laporan &amp; Rekapitulasi UMKM</h1>
          <p>Pantau capaian pendataan per wilayah RW, distribusi kategori usaha, serta kelengkapan legalitas UMKM.</p>
        </div>

        <LaporanActions
          period={activePeriod}
          options={periodOptions}
          exportBaseQuery={exportBaseQuery}
          canSensitive={can(user, "report.sensitive")}
        />
      </header>

      <section className="lap-kpi-grid" aria-label="Ringkasan capaian pendataan">
        <article className="lap-kpi-card">
          <div className="lap-kpi-copy">
            <span className="lap-kpi-label">Total UMKM Terdata</span>
            <strong className="lap-kpi-value">{s.total.toLocaleString("id-ID")}</strong>
            <span className="lap-kpi-note is-success">
              {s.publicTotal.toLocaleString("id-ID")} tayang di katalog · {s.products.toLocaleString("id-ID")} produk
            </span>
          </div>
          <div className="lap-kpi-icon is-blue" aria-hidden="true">
            <Store size={20} />
          </div>
        </article>

        <article className="lap-kpi-card">
          <div className="lap-kpi-copy">
            <span className="lap-kpi-label">Terverifikasi Kelurahan</span>
            <strong className="lap-kpi-value">{verifiedCount.toLocaleString("id-ID")}</strong>
            <span className="lap-kpi-note">{pctDecimal(verifiedCount, s.total)} tingkat validasi data</span>
          </div>
          <div className="lap-kpi-icon is-green" aria-hidden="true">
            <BadgeCheck size={20} />
          </div>
        </article>

        <article className="lap-kpi-card">
          <div className="lap-kpi-copy">
            <span className="lap-kpi-label">RW Mencapai Target</span>
            <strong className="lap-kpi-value">
              {achievedRw} / {totalRw}
            </strong>
            <span className={`lap-kpi-note ${needPushRw > 0 ? "is-warning" : totalRw > 0 ? "is-success" : ""}`}>
              {totalRw === 0
                ? "Belum ada wilayah RW terdata"
                : needPushRw > 0
                  ? `${needPushRw} RW perlu pendataan lanjutan`
                  : "Seluruh RW terdata mencapai target"}
            </span>
          </div>
          <div className="lap-kpi-icon is-amber" aria-hidden="true">
            <Flag size={20} />
          </div>
        </article>
      </section>

      <section className="lap-mid-grid">
        <article className="lap-card">
          <div className="lap-card-head">
            <div>
              <h2>Distribusi Kategori Usaha</h2>
              <p>Proporsi {s.total.toLocaleString("id-ID")} UMKM terdata berdasarkan bidang usaha</p>
            </div>
            <span className="lap-chip-blue">{s.byCategory.length} Kategori</span>
          </div>

          {s.byCategory.length === 0 ? (
            <div className="lap-empty">Belum ada data kategori usaha pada periode ini.</div>
          ) : (
            <div className="lap-cat-list">
              {s.byCategory.map((cat, idx) => {
                const pct = pctInt(cat.total, s.total)
                const color = CATEGORY_COLORS[idx % CATEGORY_COLORS.length]
                return (
                  <div key={cat.name} className="lap-cat-item">
                    <div className="lap-cat-row">
                      <span className="lap-cat-name">{cat.name}</span>
                      <span className="lap-cat-count">
                        {cat.total.toLocaleString("id-ID")} UMKM ({pct}%)
                      </span>
                    </div>
                    <div className="lap-bar-track" aria-hidden="true">
                      <div
                        className="lap-bar-fill"
                        style={{ width: `${Math.max(pct > 0 ? 3 : 0, pct)}%`, backgroundColor: color }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </article>

        <article className="lap-card">
          <div className="lap-card-head">
            <div>
              <h2>Kelengkapan Legalitas</h2>
              <p>Status kepemilikan izin usaha terdaftar</p>
            </div>
          </div>

          <div className="lap-legal-list">
            <div className="lap-legal-item">
              <div className="lap-legal-text">
                <span className="lap-legal-title">Memiliki NIB (OSS)</span>
                <span className="lap-legal-sub">
                  {s.legality.nibOwned.toLocaleString("id-ID")} dari {s.total.toLocaleString("id-ID")} UMKM
                </span>
              </div>
              <span className="lap-pct-pill is-green">{pctInt(s.legality.nibOwned, s.total)}%</span>
            </div>

            <div className="lap-legal-item">
              <div className="lap-legal-text">
                <span className="lap-legal-title">Sertifikat Halal (BPJPH)</span>
                <span className="lap-legal-sub">
                  {s.legality.halalOwned.toLocaleString("id-ID")} dari {s.total.toLocaleString("id-ID")} UMKM
                </span>
              </div>
              <span className="lap-pct-pill is-blue">{pctInt(s.legality.halalOwned, s.total)}%</span>
            </div>

            <div className="lap-legal-item">
              <div className="lap-legal-text">
                <span className="lap-legal-title">Izin P-IRT / BPOM</span>
                <span className="lap-legal-sub">
                  {s.legality.permitOwned.toLocaleString("id-ID")} dari {s.total.toLocaleString("id-ID")} UMKM
                </span>
              </div>
              <span className="lap-pct-pill is-blue">{pctInt(s.legality.permitOwned, s.total)}%</span>
            </div>

            <div className="lap-legal-item is-priority">
              <div className="lap-legal-text">
                <span className="lap-legal-title">Belum Memiliki Izin</span>
                <span className="lap-legal-sub">
                  {s.legality.noneOwned.toLocaleString("id-ID")} UMKM prioritas pendampingan
                </span>
              </div>
              <span className="lap-pct-pill is-amber">{pctInt(s.legality.noneOwned, s.total)}%</span>
            </div>
          </div>
        </article>
      </section>

      <RwTable rows={s.byRw} />
    </div>
  )
}
