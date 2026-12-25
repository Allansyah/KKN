import type { Metadata } from "next"
import Link from "next/link"
import { ChevronDown, LogOut } from "lucide-react"
import { logout } from "@/features/auth/auth.actions"
import { AdminShell, type NavItem } from "@/components/layout/admin-nav"
import { dashboardPeriod } from "./dashboard/period"
import { Instrument_Sans, Red_Hat_Display } from "next/font/google"
import { adminWhere } from "@/features/umkm/umkm.service"
import "./admin-shell.css"
import { requireUser } from "@/lib/auth"
import { can, seesUmkm } from "@/lib/permissions"
import { prisma } from "@/lib/prisma"

const body = Instrument_Sans({ subsets: ["latin"], variable: "--admin-body" })
const display = Red_Hat_Display({ subsets: ["latin"], variable: "--admin-display" })

export const metadata: Metadata = { title: "Dashboard", robots: { index: false } }

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser()
  const verifikasi = can(user, "umkm.verify")
  const publikasi = can(user, "umkm.publish")
  const scope = adminWhere(user, {})
  const data = seesUmkm(user)
  const [pending, produkBaru, totalProduk] = await Promise.all([
    verifikasi ? prisma.umkm.count({ where: { ...scope, verificationStatus: "PENDING" } }) : 0,
    publikasi ? prisma.product.count({ where: { needsReview: true, deletedAt: null, umkm: scope } }) : 0,
    data ? prisma.product.count({ where: { deletedAt: null, umkm: scope } }) : 0,
  ])
  const items = [
    { key: "dashboard", label: "Ringkasan" },
    data && { key: "umkm", label: "Data UMKM" },
    data && { key: "produk", label: "Produk", badge: totalProduk, alerts: produkBaru },
    verifikasi && { key: "verifikasi", label: "Verifikasi", badge: pending, alerts: pending },
    can(user, "category.manage") && { key: "kategori", label: "Data master" },
    can(user, "survey.manage") && { key: "pertanyaan", label: "Pertanyaan survei" },
    can(user, "report.view") && { key: "laporan", label: "Laporan" },
    can(user, "user.manage") && { key: "pengguna", label: "Pengguna" },
    can(user, "audit.view") && { key: "audit", label: "Audit log" },
    can(user, "settings.manage") && { key: "pengaturan", label: "Pengaturan" },
  ].filter(Boolean) as NavItem[]

  const initials = user.name.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join("").toUpperCase()
  const akun = <div className="adm-account">
    <Link href="/admin/akun" title="Profil akun"><b>{initials}</b><span><strong>{user.name}</strong><small>{user.email}</small></span><ChevronDown size={14}/></Link>
    <form action={logout}><button title="Keluar" aria-label="Keluar"><LogOut size={14}/><span>Keluar</span></button></form>
  </div>
  return <div className={`${body.variable} ${display.variable}`}>
    <AdminShell items={items} footer={akun} periods={dashboardPeriod().options} canSurvey={can(user, "umkm.create")}>{children}</AdminShell>
  </div>
}
