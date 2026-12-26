"use client"

import { useMemo, useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { Pencil, Search } from "lucide-react"
import { toast } from "sonner"
import { UserDialog } from "@/features/pengguna/components/pengguna-dialogs"
import { unlockStaff } from "@/features/pengguna/pengguna.actions"

export type UserRow = {
  id: string
  name: string
  email: string
  username: string | null
  mustChangePassword: boolean
  initials: string
  roleId: string
  roleName: string
  roleLabel: string
  roleGroup: "super" | "admin" | "staff"
  areaLabel: string
  lastActiveLabel: string
  isActive: boolean
  isLocked: boolean
}

type RoleOption = { id: string; label: string }
type TabMode = "all" | "admin" | "staff" | "locked"

function UnlockLink({ id, name }: { id: string; name: string }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()

  const handleUnlock = () => {
    startTransition(async () => {
      const res = await unlockStaff(id)
      if (!res.ok) {
        toast.error(res.error)
        return
      }
      toast.success(`Akses masuk untuk ${name} berhasil dibuka.`)
      router.refresh()
    })
  }

  return (
    <button type="button" className="usr-action-btn" disabled={pending} onClick={handleUnlock}>
      {pending ? "Membuka..." : "Buka Kunci"}
    </button>
  )
}

function avatarTone(u: UserRow) {
  if (u.isLocked) return "is-locked"
  if (!u.isActive) return "is-inactive"
  if (u.roleGroup === "super") return "is-super"
  if (u.roleGroup === "admin") return "is-admin"
  return "is-staff"
}

function statusMeta(u: UserRow) {
  if (u.isLocked) return { cls: "is-locked", text: "Terkunci" }
  if (!u.isActive) return { cls: "is-inactive", text: "Nonaktif" }
  if (u.mustChangePassword) return { cls: "is-pending", text: "Belum ganti sandi" }
  return { cls: "is-active", text: "Aktif" }
}

export function PenggunaTable({
  users,
  roles,
}: {
  users: UserRow[]
  roles: RoleOption[]
}) {
  const [tab, setTab] = useState<TabMode>("all")
  const [search, setSearch] = useState("")

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return users.filter((u) => {
      if (tab === "admin" && u.roleGroup === "staff") return false
      if (tab === "staff" && u.roleGroup !== "staff") return false
      if (tab === "locked" && !u.isLocked) return false
      if (!q) return true
      return (
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.username ?? "").includes(q) ||
        u.roleLabel.toLowerCase().includes(q) ||
        u.areaLabel.toLowerCase().includes(q)
      )
    })
  }, [users, tab, search])

  return (
    <section className="usr-card" aria-label="Daftar akun pengguna">
      <div className="usr-toolbar">
        <div className="usr-tabs" role="tablist" aria-label="Filter kelompok pengguna">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "all"}
            className={`usr-tab is-all${tab === "all" ? " is-active" : ""}`}
            onClick={() => setTab("all")}
          >
            Semua <b>{users.length}</b>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "admin"}
            className={`usr-tab is-neutral${tab === "admin" ? " is-active" : ""}`}
            onClick={() => setTab("admin")}
          >
            Admin &amp; Kelurahan
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "staff"}
            className={`usr-tab is-neutral${tab === "staff" ? " is-active" : ""}`}
            onClick={() => setTab("staff")}
          >
            Petugas KKN
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "locked"}
            className={`usr-tab is-locked${tab === "locked" ? " is-active" : ""}`}
            onClick={() => setTab("locked")}
          >
            Terkunci
          </button>
        </div>

        <label className="usr-search">
          <Search size={15} aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama, NIM, atau email..."
            aria-label="Cari nama, NIM, atau email"
          />
        </label>
      </div>

      {filtered.length === 0 ? (
        <div className="usr-empty">
          {users.length === 0
            ? "Belum ada akun pengguna terdaftar."
            : "Tidak ada akun yang cocok dengan filter pencarian."}
        </div>
      ) : (
        <>
          <div className="usr-table-scroll">
            <table className="usr-table">
              <thead>
                <tr>
                  <th>Pengguna</th>
                  <th>Peran</th>
                  <th>Wilayah Tugas</th>
                  <th>Terakhir Aktif</th>
                  <th>Status</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((u) => {
                  const st = statusMeta(u)
                  const dialogVal = {
                    id: u.id,
                    name: u.name,
                    email: u.email,
                    username: u.username ?? "",
                    roleId: u.roleId,
                    isActive: u.isActive,
                    password: "",
                  }
                  return (
                    <tr key={u.id} className={u.isLocked ? "is-locked-row" : undefined}>
                      <td>
                        <div className="usr-identity">
                          <span className={`usr-avatar ${avatarTone(u)}`} aria-hidden="true">
                            {u.initials}
                          </span>
                          <div className="usr-id-text">
                            <span className="usr-name">{u.name}</span>
                            <span className="usr-email">{u.username ? `NIM ${u.username}` : u.email}</span>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className={`usr-role-pill is-${u.roleGroup}`}>{u.roleLabel}</span>
                      </td>
                      <td className="usr-area">{u.areaLabel}</td>
                      <td className="usr-last-active">{u.lastActiveLabel}</td>
                      <td>
                        <span className={`usr-status-pill ${st.cls}`}>{st.text}</span>
                      </td>
                      <td>
                        <div className="usr-row-actions">
                          {u.isLocked ? (
                            <UnlockLink id={u.id} name={u.name} />
                          ) : (
                            <UserDialog roles={roles} value={dialogVal}>
                              <button type="button" className="usr-action-btn" aria-label={`Atur akses ${u.name}`}>
                                <Pencil size={14} aria-hidden="true" />
                                Atur Akses
                              </button>
                            </UserDialog>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          <div className="usr-mobile-list">
            {filtered.map((u) => {
              const st = statusMeta(u)
              const dialogVal = {
                id: u.id,
                name: u.name,
                email: u.email,
                username: u.username ?? "",
                roleId: u.roleId,
                isActive: u.isActive,
                password: "",
              }
              return (
                <div key={u.id} className={`usr-mitem${u.isLocked ? " is-locked-row" : ""}`}>
                  <div className="usr-mhead">
                    <div className="usr-identity" style={{ minWidth: 0 }}>
                      <span className={`usr-avatar ${avatarTone(u)}`} aria-hidden="true">
                        {u.initials}
                      </span>
                      <div className="usr-id-text">
                        <span className="usr-name">{u.name}</span>
                        <span className="usr-email">{u.username ? `NIM ${u.username}` : u.email}</span>
                      </div>
                    </div>
                    <span className={`usr-status-pill ${st.cls}`}>{st.text}</span>
                  </div>

                  <div className="usr-mmeta">
                    <span className={`usr-role-pill is-${u.roleGroup}`}>{u.roleLabel}</span>
                    <span>{u.areaLabel}</span>
                  </div>

                  <div className="usr-mfoot">
                    <span className="usr-last-active">{u.lastActiveLabel}</span>
                    <div className="usr-row-actions">
                      {u.isLocked && <UnlockLink id={u.id} name={u.name} />}
                      <UserDialog roles={roles} value={dialogVal}>
                        <button type="button" className="usr-action-btn" aria-label={`Atur akses ${u.name}`}>
                          <Pencil size={14} aria-hidden="true" />
                          Atur Akses
                        </button>
                      </UserDialog>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </>
      )}

      <div className="usr-foot">
        <span>
          Menampilkan {filtered.length} pengguna (dari {users.length} akun terdaftar)
        </span>
        <span>Pendaftaran publik dinonaktifkan; akun dibuat oleh Super Admin</span>
      </div>
    </section>
  )
}
