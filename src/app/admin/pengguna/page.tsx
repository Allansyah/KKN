import { Pencil, Plus, Trash2 } from "lucide-react"
import { deleteRole } from "@/features/pengguna/pengguna.actions"
import { ActionButton } from "@/components/admin/action-button"
import { RoleDialog, UserDialog, type IzinGrup } from "@/features/pengguna/components/pengguna-dialogs"
import { PageHeader, Panel } from "@/components/admin/page-header"
import { Button } from "@/components/ui/button"
import { requireUser } from "@/lib/auth"
import { ADMIN_KKN, PERMISSION_GROUPS, PERMISSIONS, SUPER_ADMIN, SUPER_ONLY } from "@/lib/permissions"
import { prisma } from "@/lib/prisma"

// Izin khusus super admin tidak bisa diberikan ke role lain, jadi tidak ditawarkan.
const GRUP: IzinGrup[] = PERMISSION_GROUPS
  .map((g) => ({ page: g.page, items: g.items.filter((p) => !SUPER_ONLY.includes(p)).map((key) => ({ key, label: PERMISSIONS[key] })) }))
  .filter((g) => g.items.length)

export default async function Page() {
  await requireUser("user.manage")
  const [users, roles] = await Promise.all([
    prisma.user.findMany({ orderBy: [{ isActive: "desc" }, { name: "asc" }], include: { role: true, _count: { select: { umkm: { where: { deletedAt: null } } } } } }),
    prisma.role.findMany({ orderBy: { description: "asc" }, include: { _count: { select: { users: true } } } }),
  ])
  const pilihan = roles.map((r) => ({ id: r.id, label: r.description }))
  const label = (k: string) => PERMISSIONS[k as keyof typeof PERMISSIONS]
  return (
    <>
      <PageHeader title="Pengguna" text="Satu akun untuk satu orang, supaya audit log bisa dipertanggungjawabkan.">
        <UserDialog roles={pilihan}><Button size="lg"><Plus />Tambah akun</Button></UserDialog>
      </PageHeader>
      <ul className="mb-10 divide-y rounded-xl border bg-card">
        {users.map((u) => (
          <li key={u.id} className="flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
            <div className="min-w-0"><p className="font-semibold">{u.name}{!u.isActive && <span className="ml-2 font-normal text-destructive">(nonaktif)</span>}</p><p className="break-all text-muted-foreground">{u.email}</p><p className="text-muted-foreground">{u.role.description}, {u._count.umkm} UMKM didata</p></div>
            <UserDialog roles={pilihan} value={{ id: u.id, name: u.name, email: u.email, roleId: u.roleId, isActive: u.isActive, password: "" }}><Button variant="outline" aria-label={`Edit ${u.name}`}><Pencil />Edit</Button></UserDialog>
          </li>
        ))}
      </ul>
      <Panel title="Role dan hak akses">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <p className="max-w-[60ch] text-sm text-muted-foreground">Role menentukan halaman dan tindakan yang boleh dipakai. Menu yang tidak diizinkan tidak muncul, dan server tetap menolaknya walau alamatnya diketik langsung.</p>
          <RoleDialog groups={GRUP}><Button size="lg"><Plus />Tambah role</Button></RoleDialog>
        </div>
        <ul className="divide-y">
          {roles.map((r) => (
            <li key={r.id} className="flex flex-wrap items-start justify-between gap-3 py-4 text-sm">
              <div className="min-w-0 flex-1 basis-72">
                <p className="font-semibold">{r.description} <span className="font-normal text-muted-foreground">({r._count.users} akun)</span></p>
                <p className="mt-1 text-muted-foreground">
                  {r.name === SUPER_ADMIN ? "Semua halaman dan tindakan." : r.permissions.length ? r.permissions.filter(label).map(label).join("; ") + "." : "Hanya melihat ringkasan."}
                </p>
              </div>
              {r.name !== SUPER_ADMIN && (
                <div className="flex gap-1">
                  <RoleDialog groups={GRUP} value={{ id: r.id, label: r.description, permissions: r.permissions }}><Button variant="outline" aria-label={`Atur ${r.description}`}><Pencil />Atur</Button></RoleDialog>
                  {r.name !== ADMIN_KKN && r._count.users === 0 && (
                    <ActionButton variant="ghost" className="text-destructive" aria-label={`Hapus ${r.description}`} action={deleteRole.bind(null, r.id)} success="Role dihapus." confirm={{ title: "Hapus role", text: `Role ${r.description} belum dipakai akun dan akan dihapus.` }}><Trash2 />Hapus</ActionButton>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      </Panel>
    </>
  )
}
