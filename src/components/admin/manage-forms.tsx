"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { Loader2 } from "lucide-react"
import { toast } from "sonner"
import { changePassword } from "@/actions/auth"
import { saveCategory, saveRole, saveScale, saveSettings, saveUser } from "@/actions/admin"
import { CheckRow, FieldShell } from "@/components/forms/fields"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { NativeSelect } from "@/components/ui/native-select"
import { Textarea } from "@/components/ui/textarea"
import type { Result } from "@/lib/action"
import type { Settings } from "@/lib/settings"

export function useSave(selesai?: () => void) {
  const router = useRouter()
  const [sibuk, mulai] = useTransition()
  const jalan = (fn: () => Promise<Result>, pesan = "Tersimpan.") => mulai(async () => {
    const r = await fn().catch((): Result => ({ ok: false, error: "Koneksi terputus. Coba lagi." }))
    if (!r.ok) { toast.error(r.error); return }
    toast.success(pesan)
    selesai?.()
    router.refresh()
  })
  return { sibuk, jalan }
}
export const Simpan = ({ sibuk, children = "Simpan" }: { sibuk: boolean; children?: React.ReactNode }) => <Button type="submit" size="lg" className="self-start" disabled={sibuk}>{sibuk && <Loader2 className="animate-spin" />}{children}</Button>

export function Modal({ title, trigger, children }: { title: string; trigger: React.ReactNode; children: (tutup: () => void) => React.ReactNode }) {
  const [buka, setBuka] = useState(false)
  return (
    <Dialog open={buka} onOpenChange={setBuka}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto" aria-describedby={undefined}>
        <DialogHeader><DialogTitle>{title}</DialogTitle></DialogHeader>{children(() => setBuka(false))}
      </DialogContent>
    </Dialog>
  )
}

type Kategori = Parameters<typeof saveCategory>[0]
export function CategoryDialog({ value, children }: { value?: Kategori; children: React.ReactNode }) {
  return <Modal title={value ? "Edit kategori" : "Tambah kategori"} trigger={children}>{(t) => <CategoryForm awal={value} tutup={t} />}</Modal>
}
function CategoryForm({ awal, tutup }: { awal?: Kategori; tutup: () => void }) {
  const [d, setD] = useState<Kategori>(awal ?? { id: null, name: "", description: "", color: "#1078B0", isActive: true })
  const { sibuk, jalan } = useSave(tutup)
  return (
    <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); jalan(() => saveCategory(d)) }}>
      <FieldShell id="k-nama" label="Nama"><Input id="k-nama" required maxLength={60} value={d.name} onChange={(e) => setD({ ...d, name: e.target.value })} /></FieldShell>
      <FieldShell id="k-desk" label="Deskripsi"><Textarea id="k-desk" maxLength={200} value={d.description} onChange={(e) => setD({ ...d, description: e.target.value })} /></FieldShell>
      <FieldShell id="k-warna" label="Warna pin di peta"><Input id="k-warna" type="color" className="w-24 p-1" value={d.color} onChange={(e) => setD({ ...d, color: e.target.value })} /></FieldShell>
      <CheckRow label="Aktif (bisa dipilih di formulir)" checked={d.isActive} onChange={(isActive) => setD({ ...d, isActive })} />
      <Simpan sibuk={sibuk} />
    </form>
  )
}

type Akun = Parameters<typeof saveUser>[0]
type Role = { id: string; label: string }
export function UserDialog({ value, roles, children }: { value?: Akun; roles: Role[]; children: React.ReactNode }) {
  return <Modal title={value ? "Edit akun" : "Tambah akun"} trigger={children}>{(t) => <UserForm awal={value} roles={roles} tutup={t} />}</Modal>
}
function UserForm({ awal, roles, tutup }: { awal?: Akun; roles: Role[]; tutup: () => void }) {
  const [d, setD] = useState<Akun>(awal ?? { id: null, name: "", email: "", roleId: "", isActive: true, password: "" })
  const { sibuk, jalan } = useSave(tutup)
  return (
    <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); jalan(() => saveUser(d)) }}>
      <FieldShell id="a-nama" label="Nama"><Input id="a-nama" required maxLength={80} value={d.name} onChange={(e) => setD({ ...d, name: e.target.value })} /></FieldShell>
      <FieldShell id="a-email" label="Email"><Input id="a-email" type="email" required value={d.email} onChange={(e) => setD({ ...d, email: e.target.value })} /></FieldShell>
      <FieldShell id="a-role" label="Role"><NativeSelect id="a-role" required value={d.roleId} onChange={(e) => setD({ ...d, roleId: e.target.value })}><option value="">Pilih role</option>{roles.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}</NativeSelect></FieldShell>
      <FieldShell id="a-sandi" label={awal ? "Reset kata sandi" : "Kata sandi awal"} hint={awal ? "Kosongkan bila tidak diganti. Bila diisi, sesi lama akun ini langsung keluar." : "Minimal 8 karakter. Minta pemilik akun menggantinya setelah masuk."}><Input id="a-sandi" type="password" autoComplete="new-password" required={!awal} value={d.password} onChange={(e) => setD({ ...d, password: e.target.value })} /></FieldShell>
      <CheckRow label="Akun aktif" hint="Akun nonaktif tidak bisa masuk, datanya tetap ada" checked={d.isActive} onChange={(isActive) => setD({ ...d, isActive })} />
      <Simpan sibuk={sibuk} />
    </form>
  )
}

type Skala = Parameters<typeof saveScale>[0]
export function ScaleDialog({ value, children }: { value?: Skala; children: React.ReactNode }) {
  return <Modal title={value ? "Edit skala usaha" : "Tambah skala usaha"} trigger={children}>{(t) => <ScaleForm awal={value} tutup={t} />}</Modal>
}
function ScaleForm({ awal, tutup }: { awal?: Skala; tutup: () => void }) {
  const [d, setD] = useState<Skala>(awal ?? { id: null, name: "", description: "", isActive: true })
  const { sibuk, jalan } = useSave(tutup)
  return (
    <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); jalan(() => saveScale(d)) }}>
      <FieldShell id="s-nama" label="Nama"><Input id="s-nama" required maxLength={40} value={d.name} onChange={(e) => setD({ ...d, name: e.target.value })} /></FieldShell>
      <FieldShell id="s-desk" label="Kriteria" hint="Tampil sebagai petunjuk untuk petugas saat memilih skala."><Textarea id="s-desk" maxLength={300} value={d.description} onChange={(e) => setD({ ...d, description: e.target.value })} /></FieldShell>
      <CheckRow label="Aktif (bisa dipilih di formulir)" checked={d.isActive} onChange={(isActive) => setD({ ...d, isActive })} />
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

export function SettingsForm({ value }: { value: Settings }) {
  const [d, setD] = useState({ ...value, criteria: value.criteria.join("\n") })
  const { sibuk, jalan } = useSave()
  const isi = (k: Exclude<keyof Settings, "criteria"> | "criteria", label: string, rows = 0, hint?: string) => {
    const p = { id: `s-${k}`, value: d[k], onChange: (e: { target: { value: string } }) => setD({ ...d, [k]: e.target.value }) }
    return <FieldShell id={p.id} label={label} hint={hint}>{rows ? <Textarea rows={rows} {...p} /> : <Input {...p} />}</FieldShell>
  }
  return (
    <form className="flex max-w-2xl flex-col gap-5" onSubmit={(e) => { e.preventDefault(); jalan(() => saveSettings({ ...d, criteria: d.criteria.split("\n").map((s) => s.trim()).filter(Boolean) })) }}>
      {isi("heroTitle", "Judul halaman utama")}
      {isi("heroText", "Penjelasan halaman utama", 3)}
      {isi("profile", "Profil singkat kelurahan", 5, "Isi hanya informasi yang sudah dikonfirmasi pihak kelurahan.")}
      {isi("about", "Tentang sistem", 6)}
      {isi("manager", "Nama pengelola")}
      {isi("contactAddress", "Alamat kantor kelurahan", 2, "Kontak yang kosong tidak ditampilkan.")}
      {isi("contactPhone", "Telepon")}
      {isi("contactEmail", "Email")}
      {isi("criteria", "Kriteria kurasi sebelum publikasi", 7, "Satu kriteria per baris. Semuanya harus dicentang pemeriksa saat mempublikasikan.")}
      <Simpan sibuk={sibuk}>Simpan pengaturan</Simpan>
    </form>
  )
}

export function PasswordForm() {
  const router = useRouter()
  const [d, setD] = useState({ lama: "", baru: "", ulang: "" })
  const [sibuk, mulai] = useTransition()
  const kolom = (k: keyof typeof d, label: string, auto: string) => (
    <FieldShell id={`p-${k}`} label={label}><Input id={`p-${k}`} type="password" autoComplete={auto} required value={d[k]} onChange={(e) => setD({ ...d, [k]: e.target.value })} /></FieldShell>
  )
  return (
    <form className="flex max-w-sm flex-col gap-4" onSubmit={(e) => {
      e.preventDefault()
      if (d.baru !== d.ulang) { toast.error("Ulangi kata sandi baru dengan sama."); return }
      mulai(async () => {
        const r = await changePassword(d).catch((): Result => ({ ok: false, error: "Koneksi terputus. Coba lagi." }))
        if (r.ok) router.push("/login?sandi=baru")
        else toast.error(r.error)
      })
    }}>
      {kolom("lama", "Kata sandi lama", "current-password")}{kolom("baru", "Kata sandi baru", "new-password")}{kolom("ulang", "Ulangi kata sandi baru", "new-password")}
      <Simpan sibuk={sibuk}>Ganti kata sandi</Simpan>
    </form>
  )
}
