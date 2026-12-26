import { IdCard, Lock, Plus, ShieldCheck, Trash2, UserPlus, Users } from "lucide-react"
import { deleteRole } from "@/features/pengguna/pengguna.actions"
import { ActionButton } from "@/components/admin/action-button"
import { RoleDialog, UserDialog, type IzinGrup } from "@/features/pengguna/components/pengguna-dialogs"
import { requireUser } from "@/lib/auth"
import { getLockedStaff, getLoginLockConfig } from "@/lib/login-lock"
import { ADMIN_KKN, PERMISSION_GROUPS, PERMISSIONS, SUPER_ADMIN, SUPER_ONLY } from "@/lib/permissions"
import { prisma } from "@/lib/prisma"
import { PenggunaTable, type UserRow } from "./pengguna-table"
import "./pengguna.css"

// Izin khusus super admin tidak bisa diberikan ke role lain, jadi tidak ditawarkan.
const GRUP: IzinGrup[] = PERMISSION_GROUPS
  .map((g) => ({
    page: g.page,
    items: g.items.filter((p) => !SUPER_ONLY.includes(p)).map((key) => ({ key, label: PERMISSIONS[key] })),
  }))
  .filter((g) => g.items.length)

const wibDateKey = new Intl.DateTimeFormat("sv-SE", { year: "numeric", month: "2-digit", day: "2-digit", timeZone: "Asia/Jakarta" })
const wibTime = new Intl.DateTimeFormat("id-ID", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Jakarta" })
const wibShortDate = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Jakarta" })

function inisial(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return "?"
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
}

function waktuAktif(date: Date | undefined, now: Date) {
  if (!date) return "Belum ada aktivitas"
  const diffMs = Math.max(0, now.getTime() - date.getTime())
  const diffMin = Math.floor(diffMs / 60_000)
  if (diffMin < 2) return "Baru saja"
  if (diffMin < 60) return `${diffMin} menit lalu`
  const today = wibDateKey.format(now)
  const target = wibDateKey.format(date)
  if (today === target) {
    const hours = Math.max(1, Math.floor(diffMin / 60))
    return `${hours} jam lalu`
  }
  const yesterday = wibDateKey.format(new Date(now.getTime() - 24 * 60 * 60_000))
  if (target === yesterday) return `Kemarin, ${wibTime.format(date).replace(".", ":")}`
  return wibShortDate.format(date)
}

function classifyRole(roleName: string, permissions: string[]): UserRow["roleGroup"] {
  if (roleName === SUPER_ADMIN) return "super"
  const isAdminRole = permissions.some((p) => p === "umkm.verify" || p === "umkm.publish" || p === "umkm.viewAll" || p === "user.manage")
  return isAdminRole ? "admin" : "staff"
}

function formatRwRange(rws: string[]) {
  const clean = [...new Set(rws.filter(Boolean))].sort((a, b) => a.localeCompare(b, "id", { numeric: true }))
  if (clean.length === 0) return ""
  if (clean.length === 1) return `RW ${clean[0]}`
  return `RW ${clean[0]} – RW ${clean[clean.length - 1]}`
}

export default async function Page() {
  await requireUser("user.manage")
  const now = new Date()

  const [users, roles, lockedStaff, lockCfg, lastLogs, distinctRws] = await Promise.all([
    prisma.user.findMany({
      orderBy: [{ isActive: "desc" }, { name: "asc" }],
      include: {
        role: true,
        _count: { select: { umkm: { where: { deletedAt: null } } } },
        umkm: { where: { deletedAt: null, rw: { not: null } }, select: { rw: true }, distinct: ["rw"] },
      },
    }),
    prisma.role.findMany({ orderBy: { description: "asc" }, include: { _count: { select: { users: true } } } }),
    getLockedStaff(now.getTime()),
    getLoginLockConfig(),
    prisma.auditLog.groupBy({
      by: ["userId"],
      where: { userId: { not: null } },
      _max: { createdAt: true },
    }),
    prisma.umkm.findMany({
      where: { deletedAt: null, rw: { not: null } },
      select: { rw: true },
      distinct: ["rw"],
    }),
  ])

  const lockedIds = new Set(lockedStaff.map((s) => s.id))
  const lastActiveMap = new Map<string, Date>()
  for (const l of lastLogs) {
    if (l.userId && l._max.createdAt) lastActiveMap.set(l.userId, l._max.createdAt)
  }

  const allRwRange = formatRwRange(distinctRws.map((r) => r.rw ?? ""))
  const pilihan = roles.map((r) => ({ id: r.id, label: r.description }))
  const label = (k: string) => PERMISSIONS[k as keyof typeof PERMISSIONS]

  const rows: UserRow[] = users.map((u) => {
    const roleGroup = classifyRole(u.role.name, u.role.permissions)
    const userRws = u.umkm.map((x) => x.rw ?? "").filter(Boolean).sort((a, b) => a.localeCompare(b, "id", { numeric: true }))
    let areaLabel: string
    if (roleGroup === "super") {
      areaLabel = allRwRange ? `Semua RW (${allRwRange.replace(/RW /g, "")})` : "Semua RW"
    } else if (roleGroup === "admin") {
      areaLabel = u.role.permissions.includes("umkm.verify") ? "Semua RW (Verifikator)" : "Semua RW"
    } else if (userRws.length > 0) {
      areaLabel =
        userRws.length <= 2
          ? userRws.map((rw) => `RW ${rw}`).join(", ")
          : `RW ${userRws[0]} – RW ${userRws[userRws.length - 1]} (${userRws.length} RW)`
    } else {
      areaLabel = u._count.umkm > 0 ? `${u._count.umkm} UMKM didata` : "Belum ada pendataan"
    }

    return {
      id: u.id,
      name: u.name,
      email: u.email,
      username: u.username,
      mustChangePassword: u.mustChangePassword,
      initials: inisial(u.name),
      roleId: u.roleId,
      roleName: u.role.name,
      roleLabel: u.role.description,
      roleGroup,
      areaLabel,
      lastActiveLabel: waktuAktif(lastActiveMap.get(u.id), now),
      isActive: u.isActive,
      isLocked: lockedIds.has(u.id),
    }
  })

  // Urutkan agar Super Admin dan Admin/Kelurahan tampil di atas, diikuti Petugas KKN
  const groupOrder: Record<UserRow["roleGroup"], number> = { super: 0, admin: 1, staff: 2 }
  rows.sort((a, b) => Number(b.isActive) - Number(a.isActive) || groupOrder[a.roleGroup] - groupOrder[b.roleGroup] || a.name.localeCompare(b.name, "id"))

  const activeCount = users.filter((u) => u.isActive).length
  const staffRows = rows.filter((r) => r.roleGroup === "staff")
  const lockedCount = lockedIds.size
  const currentYear = now.getFullYear()

  return (
    <div className="usr-page">
      <header className="usr-head">
        <div>
          <h1>Pengelolaan Pengguna</h1>
          <p>Kelola akun Super Admin, pengelola kelurahan, dan petugas survei KKN Tematik {currentYear} beserta hak aksesnya.</p>
        </div>

        <UserDialog roles={pilihan}>
          <button type="button" className="usr-btn-add">
            <UserPlus size={16} aria-hidden="true" />
            <span>Tambah Akun</span>
          </button>
        </UserDialog>
      </header>

      <section className="usr-kpi-grid" aria-label="Ringkasan akun pengguna">
        <article className="usr-kpi-card">
          <div className="usr-kpi-copy">
            <span className="usr-kpi-label">Total Akun Terdaftar</span>
            <strong className="usr-kpi-value">{users.length.toLocaleString("id-ID")}</strong>
            <span className="usr-kpi-note is-success">
              {activeCount.toLocaleString("id-ID")} akun aktif periode {currentYear}
            </span>
          </div>
          <div className="usr-kpi-icon is-blue" aria-hidden="true">
            <Users size={20} />
          </div>
        </article>

        <article className="usr-kpi-card">
          <div className="usr-kpi-copy">
            <span className="usr-kpi-label">Petugas Survei KKN</span>
            <strong className="usr-kpi-value">{staffRows.length.toLocaleString("id-ID")}</strong>
            <span className="usr-kpi-note">
              {allRwRange ? `Bertugas di ${allRwRange}` : "Belum ada cakupan RW terdata"}
            </span>
          </div>
          <div className="usr-kpi-icon is-green" aria-hidden="true">
            <IdCard size={20} />
          </div>
        </article>

        <article className="usr-kpi-card">
          <div className="usr-kpi-copy">
            <span className="usr-kpi-label">Sesi Terkunci</span>
            <strong className="usr-kpi-value">{lockedCount.toLocaleString("id-ID")}</strong>
            <span className={`usr-kpi-note ${lockedCount > 0 ? "is-warning" : "is-success"}`}>
              {lockedCount > 0
                ? `Akibat ${lockCfg.maxFailures} kali gagal masuk`
                : "Tidak ada sesi yang terkunci"}
            </span>
          </div>
          <div className="usr-kpi-icon is-amber" aria-hidden="true">
            <Lock size={20} />
          </div>
        </article>
      </section>

      <PenggunaTable users={rows} roles={pilihan} />

      <section className="usr-card" aria-label="Pengaturan role dan hak akses">
        <div className="usr-roles-head">
          <div>
            <h2>Role &amp; Hak Akses</h2>
            <p>
              Role menentukan halaman dan tindakan yang boleh dipakai. Menu yang tidak diizinkan tidak muncul, dan server tetap menolaknya walau alamatnya diketik langsung.
            </p>
          </div>

          <RoleDialog groups={GRUP}>
            <button type="button" className="usr-btn-outline">
              <Plus size={15} aria-hidden="true" />
              <span>Tambah Role</span>
            </button>
          </RoleDialog>
        </div>

        <div className="usr-roles-list">
          {roles.map((r) => (
            <div key={r.id} className="usr-role-row">
              <div className="usr-role-info">
                <div className="usr-role-title">
                  <span>{r.description}</span>
                  <span className="usr-role-count">{r._count.users} akun</span>
                </div>
                <p className="usr-role-desc">
                  {r.name === SUPER_ADMIN
                    ? "Semua halaman dan tindakan."
                    : r.permissions.length
                      ? `${r.permissions.filter(label).map(label).join("; ")}.`
                      : "Hanya melihat ringkasan."}
                </p>
              </div>

              {r.name !== SUPER_ADMIN && (
                <div className="usr-row-actions">
                  <RoleDialog groups={GRUP} value={{ id: r.id, label: r.description, permissions: r.permissions }}>
                    <button type="button" className="usr-action-btn" aria-label={`Atur ${r.description}`}>
                      <ShieldCheck size={14} aria-hidden="true" />
                      Atur Izin
                    </button>
                  </RoleDialog>
                  {r.name !== ADMIN_KKN && r._count.users === 0 && (
                    <ActionButton
                      size="sm"
                      variant="outline"
                      className="usr-delete-btn h-9"
                      aria-label={`Hapus ${r.description}`}
                      action={deleteRole.bind(null, r.id)}
                      success="Role dihapus."
                      confirm={{ title: "Hapus role", text: `Role ${r.description} belum dipakai akun dan akan dihapus.` }}
                    >
                      <Trash2 />
                      Hapus
                    </ActionButton>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
