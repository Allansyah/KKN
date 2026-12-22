import type { Metadata } from "next"
import Link from "next/link"
import { LogOut } from "lucide-react"
import { logout } from "@/features/auth/auth.actions"
import { MobileNav, NavLinks, type NavItem } from "@/components/layout/admin-nav"
import { Brand } from "@/components/layout/logos"
import { Button } from "@/components/ui/button"
import { requireUser } from "@/lib/auth"
import { can, seesUmkm } from "@/lib/permissions"
import { prisma } from "@/lib/prisma"

export const metadata: Metadata = { title: "Dashboard", robots: { index: false } }

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser()
  const verifikasi = can(user, "umkm.verify")
  const publikasi = can(user, "umkm.publish")
  const [pending, produkBaru, role] = await Promise.all([
    verifikasi ? prisma.umkm.count({ where: { verificationStatus: "PENDING", deletedAt: null } }) : 0,
    publikasi ? prisma.product.count({ where: { needsReview: true, deletedAt: null, umkm: { deletedAt: null } } }) : 0,
    prisma.role.findUnique({ where: { name: user.role }, select: { description: true } }),
  ])
  const data = seesUmkm(user)
  const items = [
    { key: "dashboard", label: "Ringkasan" },
    data && { key: "umkm", label: "Data UMKM" },
    data && { key: "produk", label: "Produk", badge: produkBaru },
    verifikasi && { key: "verifikasi", label: "Verifikasi", badge: pending },
    can(user, "category.manage") && { key: "kategori", label: "Data master" },
    can(user, "survey.manage") && { key: "pertanyaan", label: "Pertanyaan survei" },
    can(user, "report.view") && { key: "laporan", label: "Laporan" },
    can(user, "user.manage") && { key: "pengguna", label: "Pengguna" },
    can(user, "audit.view") && { key: "audit", label: "Audit log" },
    can(user, "settings.manage") && { key: "pengaturan", label: "Pengaturan" },
  ].filter(Boolean) as NavItem[]

  const akun = (
    <div className="border-t pt-4 text-sm">
      <Link href="/admin/akun" className="block rounded-md px-3 py-2 hover:bg-accent">
        <span className="block truncate font-semibold">{user.name}</span>
        <span className="text-xs text-muted-foreground">{role?.description ?? user.role}</span>
      </Link>
      <form action={logout}><Button variant="ghost" className="h-11 w-full justify-start"><LogOut />Keluar</Button></form>
    </div>
  )
  return (
    <div className="flex min-h-dvh flex-col lg:flex-row">
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col gap-7 overflow-y-auto bg-secondary p-4 pt-6 lg:flex">
        <Link href="/" aria-label="Ke website publik"><Brand className="mx-2 h-11" /></Link>
        <NavLinks items={items} />
        <div className="mt-auto">{akun}</div>
      </aside>
      <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b bg-card px-3 lg:hidden">
        <MobileNav items={items} footer={akun} />
        <Link href="/" aria-label="Ke website publik"><Brand className="h-8" /></Link>
      </header>
      <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-10">{children}</main>
    </div>
  )
}
