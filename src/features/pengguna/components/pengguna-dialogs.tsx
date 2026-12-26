"use client"

import { useState } from "react"
import { Modal, Simpan, useSave } from "@/components/admin/modal"
import { CheckRow, FieldShell } from "@/components/form/fields"
import { Input } from "@/components/ui/input"
import { NativeSelect } from "@/components/ui/native-select"
import { saveRole, saveUser } from "@/features/pengguna/pengguna.actions"

type Akun = Parameters<typeof saveUser>[0]
type Role = { id: string; label: string }
export function UserDialog({ value, roles, children }: { value?: Akun; roles: Role[]; children: React.ReactNode }) {
  return <Modal title={value ? "Edit akun" : "Tambah akun"} trigger={children}>{(t) => <UserForm awal={value} roles={roles} tutup={t} />}</Modal>
}
function UserForm({ awal, roles, tutup }: { awal?: Akun; roles: Role[]; tutup: () => void }) {
  const [d, setD] = useState<Akun>(awal ?? { id: null, name: "", email: "", username: "", roleId: "", isActive: true, password: "" })
  const { sibuk, jalan } = useSave(tutup)
  return (
    <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); jalan(() => saveUser(d)) }}>
      <FieldShell id="a-nama" label="Nama"><Input id="a-nama" required maxLength={80} value={d.name} onChange={(e) => setD({ ...d, name: e.target.value })} /></FieldShell>
      <FieldShell id="a-email" label="Email"><Input id="a-email" type="email" required value={d.email} onChange={(e) => setD({ ...d, email: e.target.value })} /></FieldShell>
      <FieldShell id="a-nim" label="NIM / NIP (opsional)" hint="Bila diisi, akun bisa masuk memakai nomor ini selain email."><Input id="a-nim" inputMode="numeric" pattern="\d{6,20}" maxLength={20} value={d.username ?? ""} onChange={(e) => setD({ ...d, username: e.target.value.replace(/\D/g, "") })} /></FieldShell>
      <FieldShell id="a-role" label="Role"><NativeSelect id="a-role" required value={d.roleId} onChange={(e) => setD({ ...d, roleId: e.target.value })}><option value="">Pilih role</option>{roles.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}</NativeSelect></FieldShell>
      <FieldShell id="a-sandi" label={awal ? "Reset kata sandi" : "Kata sandi awal"} hint={awal ? "Kosongkan bila tidak diganti. Bila diisi, sesi lama akun ini keluar dan pemiliknya wajib mengganti sandi saat masuk." : "Minimal 8 karakter. Ini sandi sementara: pemilik akun wajib menggantinya saat pertama masuk."}><Input id="a-sandi" type="password" autoComplete="new-password" required={!awal} value={d.password} onChange={(e) => setD({ ...d, password: e.target.value })} /></FieldShell>
      <CheckRow label="Akun aktif" hint="Akun nonaktif tidak bisa masuk, datanya tetap ada" checked={d.isActive} onChange={(isActive) => setD({ ...d, isActive })} />
      <Simpan sibuk={sibuk} />
    </form>
  )
}

export type IzinGrup = { page: string; items: { key: string; label: string }[] }
type RoleIsi = { id: string | null; label: string; permissions: string[] }
/** Buat atau ubah role. Izin dikelompokkan per halaman dengan bahasa sehari-hari. */
export function RoleDialog({ value, groups, children }: { value?: RoleIsi; groups: IzinGrup[]; children: React.ReactNode }) {
  return <Modal title={value ? `Atur role ${value.label}` : "Tambah role"} trigger={children}>{(t) => <RoleForm awal={value} groups={groups} tutup={t} />}</Modal>
}
function RoleForm({ awal, groups, tutup }: { awal?: RoleIsi; groups: IzinGrup[]; tutup: () => void }) {
  const [d, setD] = useState<RoleIsi>(awal ?? { id: null, label: "", permissions: [] })
  const { sibuk, jalan } = useSave(tutup)
  const atur = (key: string, v: boolean) => setD({ ...d, permissions: v ? [...d.permissions, key] : d.permissions.filter((x) => x !== key) })
  return (
    <form className="flex flex-col gap-5" onSubmit={(e) => { e.preventDefault(); jalan(() => saveRole(d), "Role tersimpan. Izinnya langsung berlaku.") }}>
      <FieldShell id="r-nama" label="Nama role" hint="Contoh: Pihak kelurahan, Dosen pembimbing"><Input id="r-nama" required maxLength={60} value={d.label} onChange={(e) => setD({ ...d, label: e.target.value })} /></FieldShell>
      <p className="text-sm text-muted-foreground">Ringkasan selalu bisa dibuka. Centang apa saja yang boleh dilakukan role ini.</p>
      {groups.map((g) => (
        <fieldset key={g.page} className="flex flex-col gap-2">
          <legend className="mb-2 text-sm font-semibold">{g.page}</legend>
          {g.items.map((o) => <CheckRow key={o.key} label={o.label} checked={d.permissions.includes(o.key)} onChange={(v) => atur(o.key, v)} />)}
        </fieldset>
      ))}
      <Simpan sibuk={sibuk}>Simpan role</Simpan>
    </form>
  )
}
