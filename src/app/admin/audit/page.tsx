import Link from "next/link"
import { CalendarDays, ClipboardList, History, Search, ShieldAlert } from "lucide-react"
import type { Prisma } from "@prisma/client"
import { query as buildQuery } from "@/components/list-tools"
import { requireUser } from "@/lib/auth"
import { tanggal } from "@/lib/format"
import { AUDIT_LABEL } from "@/lib/labels"
import { prisma } from "@/lib/prisma"
import { flat, pageNo, type SearchParams } from "@/lib/search-params"
import { AuditToolbar, type AuditFilterId } from "./audit-toolbar"
import "./audit.css"

const PER = 50
const VALID_MODULES: readonly AuditFilterId[] = ["", "verifikasi", "data", "keamanan"]
const SECURITY_ACTIONS = [
  "LOGIN", "LOGOUT", "LOGIN_FAILED", "LOGIN_UNLOCK", "USER_CREATE", "USER_UPDATE",
  "USER_PASSWORD", "ROLE_PERMISSIONS", "ROLE_SAVE", "ROLE_DELETE", "SESSION_REVOKE_ALL",
]
const VERIFICATION_ACTIONS = ["VERIFICATION", "PUBLICATION", "PRODUCT_APPROVE"]

const MODULE_KEYWORDS: { term: string; clause: Prisma.AuditLogWhereInput }[] = [
  { term: "keamanan", clause: { action: { in: ["LOGIN", "LOGOUT", "LOGIN_FAILED", "LOGIN_UNLOCK", "SESSION_REVOKE_ALL"] } } },
  { term: "verifikasi", clause: { action: { in: VERIFICATION_ACTIONS } } },
  { term: "data umkm", clause: { entityType: "Umkm", action: { notIn: [...SECURITY_ACTIONS, ...VERIFICATION_ACTIONS] } } },
  { term: "produk", clause: { entityType: "Product", action: { notIn: VERIFICATION_ACTIONS } } },
  { term: "data master", clause: { OR: [{ entityType: { in: ["Category", "BusinessScale"] } }, { action: "RW_SAVE" }] } },
  { term: "survei", clause: { entityType: { in: ["SurveyQuestion", "FormStep"] } } },
  { term: "pengguna", clause: { OR: [{ entityType: { in: ["User", "Role"] }, action: { notIn: ["LOGIN", "LOGOUT", "LOGIN_FAILED", "LOGIN_UNLOCK", "SESSION_REVOKE_ALL"] } }] } },
  { term: "pengaturan", clause: { entityType: "SiteSetting" } },
  { term: "peringatan", clause: { action: "LOGIN_FAILED" } },
  { term: "berhasil", clause: { action: { not: "LOGIN_FAILED" } } },
]

const WIB = { timeZone: "Asia/Jakarta" } as const
const WIB_DATE_PARTS = new Intl.DateTimeFormat("en-US", {
  timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit", day: "2-digit",
})
const WAKTU = new Intl.DateTimeFormat("id-ID", { ...WIB, hour: "2-digit", minute: "2-digit", hour12: false })
const TANGGAL_AKTIVITAS = new Intl.DateTimeFormat("id-ID", { ...WIB, day: "numeric", month: "short" })

const rincian = (m: unknown) => Object.entries((m ?? {}) as Record<string, unknown>)
  .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(", ") : String(v)}`).join("; ")

function awalHariWib(now: Date) {
  const parts = Object.fromEntries(WIB_DATE_PARTS.formatToParts(now).map(({ type, value }) => [type, value]))
  return new Date(Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day)) - 7 * 60 * 60 * 1000)
}

function inisial(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  return parts.length > 1 ? `${parts[0][0]}${parts[1][0]}`.toUpperCase() : (parts[0]?.slice(0, 2) ?? "?").toUpperCase()
}

function modul(action: string, entityType: string) {
  if (SECURITY_ACTIONS.includes(action)) {
    return action.startsWith("LOGIN") || action === "LOGOUT" || action === "SESSION_REVOKE_ALL"
      ? { name: "Keamanan", key: "keamanan" }
      : { name: "Pengguna", key: "pengguna" }
  }
  if (VERIFICATION_ACTIONS.includes(action)) return { name: "Verifikasi", key: "verifikasi" }
  if (entityType === "Umkm") return { name: "Data UMKM", key: "umkm" }
  if (entityType === "Product") return { name: "Produk", key: "produk" }
  if (entityType === "Category" || entityType === "BusinessScale" || action === "RW_SAVE") {
    return { name: "Data Master", key: "master" }
  }
  if (entityType === "SurveyQuestion" || entityType === "FormStep") return { name: "Survei", key: "survei" }
  if (entityType === "User" || entityType === "Role") return { name: "Pengguna", key: "pengguna" }
  return { name: "Pengaturan", key: "pengaturan" }
}

function moduleClause(mod: AuditFilterId): Prisma.AuditLogWhereInput {
  if (mod === "verifikasi") return { action: { in: VERIFICATION_ACTIONS } }
  if (mod === "keamanan") return { action: { in: SECURITY_ACTIONS } }
  if (mod === "data") return { action: { notIn: [...SECURITY_ACTIONS, ...VERIFICATION_ACTIONS] } }
  return {}
}

export default async function Page({ searchParams }: { searchParams: SearchParams }) {
  await requireUser("audit.view")
  const f = await flat(searchParams)
  const page = pageNo(f)
  const now = new Date()
  const today = awalHariWib(now)
  const tomorrow = new Date(today.getTime() + 24 * 60 * 60 * 1000)

  const selectedFilter: AuditFilterId = VALID_MODULES.find((id) => id === f.module) ?? ""
  const roleId = f.role?.trim() ?? ""
  const search = f.q?.trim() ?? ""

  const roles = await prisma.role.findMany({
    orderBy: { description: "asc" },
    select: { id: true, description: true },
  })
  const validRoleId = roles.some((r) => r.id === roleId) ? roleId : ""

  const roleEmails = validRoleId
    ? (await prisma.user.findMany({ where: { roleId: validRoleId }, select: { email: true } })).map((u) => u.email)
    : []

  const baseClauses: Prisma.AuditLogWhereInput[] = []
  if (f.action) baseClauses.push({ action: f.action })
  if (f.user) baseClauses.push({ userId: f.user })
  if (validRoleId) {
    baseClauses.push({
      OR: [
        { user: { is: { roleId: validRoleId } } },
        ...(roleEmails.length ? [{ action: "LOGIN_FAILED", entityId: { in: roleEmails } }] : []),
      ],
    })
  }
  if (search) {
    const qLower = search.toLocaleLowerCase("id")
    const matchingLabels = Object.entries(AUDIT_LABEL)
      .filter(([action, label]) => `${action} ${label}`.toLocaleLowerCase("id").includes(qLower))
      .map(([action]) => action)
    const matchingModules = MODULE_KEYWORDS
      .filter(({ term }) => term.includes(qLower))
      .map(({ clause }) => clause)

    baseClauses.push({
      OR: [
        { action: { contains: search, mode: "insensitive" } },
        ...(matchingLabels.length ? [{ action: { in: matchingLabels } }] : []),
        ...matchingModules,
        { entityType: { contains: search, mode: "insensitive" } },
        { entityId: { contains: search, mode: "insensitive" } },
        { user: { is: { name: { contains: search, mode: "insensitive" } } } },
        { user: { is: { email: { contains: search, mode: "insensitive" } } } },
        { user: { is: { role: { description: { contains: search, mode: "insensitive" } } } } },
        ...("sistem".includes(qLower) ? [{ userId: null, action: { not: "LOGIN_FAILED" } }] : []),
      ],
    })
  }

  const baseWhere: Prisma.AuditLogWhereInput = baseClauses.length ? { AND: baseClauses } : {}
  const activeModClause = moduleClause(selectedFilter)
  const where: Prisma.AuditLogWhereInput =
    selectedFilter ? { AND: [...baseClauses, activeModClause] } : baseWhere

  const hariIni = { createdAt: { gte: today, lt: tomorrow } }

  const [
    allCount,
    verifikasiCount,
    dataCount,
    keamananCount,
    rows,
    aktivitasHariIni,
    dataHariIni,
    peringatanHariIni,
  ] = await Promise.all([
    prisma.auditLog.count({ where: baseWhere }),
    prisma.auditLog.count({ where: { AND: [...baseClauses, moduleClause("verifikasi")] } }),
    prisma.auditLog.count({ where: { AND: [...baseClauses, moduleClause("data")] } }),
    prisma.auditLog.count({ where: { AND: [...baseClauses, moduleClause("keamanan")] } }),
    prisma.auditLog.findMany({
      where,
      skip: (page - 1) * PER,
      take: PER,
      orderBy: { createdAt: "desc" },
      include: { user: { select: { name: true, email: true, role: { select: { description: true } } } } },
    }),
    prisma.auditLog.count({ where: hariIni }),
    prisma.auditLog.count({ where: { ...hariIni, action: { notIn: SECURITY_ACTIONS } } }),
    prisma.auditLog.count({ where: { ...hariIni, action: "LOGIN_FAILED" } }),
  ])

  const counts: Record<AuditFilterId, number> = {
    "": allCount,
    verifikasi: verifikasiCount,
    data: dataCount,
    keamanan: keamananCount,
  }
  const total = counts[selectedFilter]
  const totalPages = Math.max(1, Math.ceil(total / PER))
  const startIdx = total === 0 ? 0 : (page - 1) * PER + 1
  const endIdx = total === 0 ? 0 : Math.min(total, (page - 1) * PER + rows.length)

  return (
    <div className="audit-page">
      <header className="audit-header">
        <div>
          <h1>Audit Log Aktivitas</h1>
          <p>Rekam jejak perubahan data UMKM, verifikasi kelurahan, pembaruan kuesioner, dan aktivitas keamanan akun.</p>
        </div>
        <span className="audit-date">
          <CalendarDays size={15} aria-hidden />
          Hari ini ({tanggal(now)})
        </span>
      </header>

      <section className="audit-stats" aria-label="Ringkasan aktivitas audit hari ini">
        <article className="audit-stat">
          <div>
            <span>Aktivitas Hari Ini</span>
            <strong>{aktivitasHariIni.toLocaleString("id-ID")}</strong>
            <small>Tercatat otomatis oleh sistem</small>
          </div>
          <span className="audit-stat-icon is-blue">
            <History size={18} aria-hidden />
          </span>
        </article>
        <article className="audit-stat">
          <div>
            <span>Verifikasi &amp; Data</span>
            <strong>{dataHariIni.toLocaleString("id-ID")}</strong>
            <small>Pembaruan UMKM &amp; master data</small>
          </div>
          <span className="audit-stat-icon is-green">
            <ClipboardList size={18} aria-hidden />
          </span>
        </article>
        <article className="audit-stat">
          <div>
            <span>Peringatan Keamanan</span>
            <strong>{peringatanHariIni.toLocaleString("id-ID")}</strong>
            <small>Percobaan masuk gagal</small>
          </div>
          <span className="audit-stat-icon is-amber">
            <ShieldAlert size={18} aria-hidden />
          </span>
        </article>
      </section>

      <section className="audit-card" aria-label="Daftar aktivitas audit">
        <AuditToolbar
          selectedModule={selectedFilter}
          query={search}
          roleId={validRoleId}
          roles={roles}
          counts={counts}
        />

        {rows.length ? (
          <div className="audit-table-scroll">
            <table className="audit-table">
              <thead>
                <tr>
                  {["Waktu", "Pelaku", "Aktivitas", "Modul", "Status"].map((label) => (
                    <th key={label} scope="col">
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((log) => {
                  const actor = log.user?.name ?? (log.action === "LOGIN_FAILED" ? log.entityId : "Sistem")
                  const actorDetail =
                    log.user?.role.description ??
                    log.user?.email ??
                    (log.action === "LOGIN_FAILED" ? "Percobaan masuk gagal" : "Aktivitas sistem")
                  const section = modul(log.action, log.entityType)
                  const warning = log.action === "LOGIN_FAILED"
                  return (
                    <tr key={log.id}>
                      <td className="audit-time">
                        <time dateTime={log.createdAt.toISOString()}>
                          {TANGGAL_AKTIVITAS.format(log.createdAt)}, {WAKTU.format(log.createdAt)}
                        </time>
                      </td>
                      <td>
                        <div className="audit-actor">
                          <span aria-hidden className="audit-avatar">
                            {inisial(actor ?? "Sistem")}
                          </span>
                          <span>
                            <strong>{actor}</strong>
                            <small>{actorDetail}</small>
                          </span>
                        </div>
                      </td>
                      <td className="audit-activity">
                        <strong>{AUDIT_LABEL[log.action] ?? log.action}</strong>
                        <small>{rincian(log.metadata) || (warning ? "Percobaan masuk tidak berhasil" : log.entityType)}</small>
                      </td>
                      <td>
                        <span className="audit-module" data-module={section.key}>
                          {section.name}
                        </span>
                      </td>
                      <td>
                        <span className="audit-status" data-warning={warning}>
                          {warning ? "Peringatan" : "Berhasil"}
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="audit-empty">
            <Search size={22} aria-hidden />
            <strong>{search || validRoleId || selectedFilter ? "Tidak ada aktivitas yang cocok" : "Belum ada catatan"}</strong>
            <span>Coba ubah kata kunci atau filter yang dipilih.</span>
          </div>
        )}

        <footer className="audit-footer">
          <span role="status">
            {total > 0
              ? `Menampilkan ${startIdx.toLocaleString("id-ID")}–${endIdx.toLocaleString("id-ID")} dari ${total.toLocaleString("id-ID")} aktivitas`
              : "Menampilkan 0 aktivitas"}
          </span>

          <div className="audit-footer-right">
            <span>Log perubahan mencatat nama kolom, bukan isi kolom.</span>
            {totalPages > 1 && (
              <nav className="audit-pager" aria-label="Navigasi halaman audit">
                {page > 1 ? (
                  <Link href={`/admin/audit${buildQuery(f, { page: String(page - 1) })}`} className="audit-pager-btn">
                    Sebelumnya
                  </Link>
                ) : (
                  <span className="audit-pager-btn" aria-disabled="true">
                    Sebelumnya
                  </span>
                )}
                <span className="audit-pager-idx">
                  {page} / {totalPages}
                </span>
                {page < totalPages ? (
                  <Link href={`/admin/audit${buildQuery(f, { page: String(page + 1) })}`} className="audit-pager-btn">
                    Berikutnya
                  </Link>
                ) : (
                  <span className="audit-pager-btn" aria-disabled="true">
                    Berikutnya
                  </span>
                )}
              </nav>
            )}
          </div>
        </footer>
      </section>
    </div>
  )
}
