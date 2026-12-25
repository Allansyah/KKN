"use client"

import { useState, type ReactNode } from "react"
import Link from "next/link"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { Bell, ChevronRight, ClipboardCheck, FileBarChart, History, LayoutGrid, ListTodo, Menu, Package, PanelLeft, Settings, Smartphone, Store, Tags, Users } from "lucide-react"
import { Brand } from "@/components/layout/logos"
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet"

const IKON = { pertanyaan: ListTodo, dashboard: LayoutGrid, umkm: Store, produk: Package, verifikasi: ClipboardCheck, kategori: Tags, laporan: FileBarChart, pengguna: Users, audit: History, pengaturan: Settings }
export type NavItem = { key: keyof typeof IKON; label: string; badge?: number; alerts?: number; href?: string }

export function AdminShell({ items, footer, periods, canSurvey = false, children }: {
  items: NavItem[]; footer: ReactNode; periods: { key: string; label: string }[]; canSurvey?: boolean; children: ReactNode
}) {
  const path = usePathname()
  const params = useSearchParams()
  const router = useRouter()
  const [mobile, setMobile] = useState(false)
  const [compact, setCompact] = useState(false)
  const isDashboard = path === "/admin/dashboard" && params.get("rinci") !== "1"
  const isEdit = /^\/admin\/umkm\/[^/]+\/edit\/?$/.test(path)
  const isReview = !isEdit && /^\/admin\/umkm\/(?!baru(?:\/|$))[^/]+\/?$/.test(path)
  const reviewItem = isReview && items.find(item => item.key === "verifikasi")
  const active = reviewItem || items.find(item => path.startsWith(item.href ?? `/admin/${item.key}`))
  const CrumbIcon = active ? IKON[active.key] : LayoutGrid
  const notifications = items.filter(item => (item.alerts ?? 0) > 0)
  function nav() {
    return <nav className="adm-nav" aria-label="Menu admin">
      {[items.filter(i => !["pengguna", "audit", "pengaturan"].includes(i.key)), items.filter(i => ["pengguna", "audit", "pengaturan"].includes(i.key))].map((group, index) => group.length > 0 && <div key={index}>
        {index === 1 && <p>Lainnya</p>}
        {group.map(item => {
          const Icon = IKON[item.key]
          return <Link key={item.key} href={item.href ?? `/admin/${item.key}`} aria-current={item === active ? "page" : undefined}
            title={item.label} aria-label={item.label} onClick={() => setMobile(false)}>
            <Icon size={16} /><span>{item.label}</span>{!!item.badge && <b data-alert={item.key === "verifikasi"}>{item.badge}</b>}
          </Link>
        })}
      </div>)}
    </nav>
  }
  const surveyLink = canSurvey && (
    <Link
      href="/survei"
      prefetch={false}
      className="adm-survey-btn"
      title="Buka Mode Survei tampilan HP (mendukung offline)"
      onClick={() => setMobile(false)}
    >
      <Smartphone size={16} aria-hidden="true" />
      <span>Mode Survei</span>
    </Link>
  )
  return <div className="adm-shell" data-compact={compact}>
    <aside className="adm-side">
      <div className="adm-brand"><Link href="/" aria-label="Ke website publik"><Brand className="h-9" /></Link>
        <button aria-label={compact ? "Perluas menu" : "Ringkas menu"} aria-expanded={!compact} onClick={() => setCompact(!compact)}><PanelLeft size={16} /></button>
      </div>
      {nav()}
      <div className="adm-side-foot">{surveyLink}{footer}</div>
    </aside>
    <div className="adm-workspace">
      <header className="adm-top">
        <div className="adm-mobile-trigger"><Sheet open={mobile} onOpenChange={setMobile}>
          <SheetTrigger asChild><button aria-label="Buka menu"><Menu size={19} /></button></SheetTrigger>
          <SheetContent side="left" className="adm-mobile-side" aria-describedby={undefined}>
            <SheetTitle className="sr-only">Menu admin</SheetTitle>
            <Link href="/" aria-label="Ke website publik"><Brand className="h-9" /></Link>
            {nav()}<div className="adm-side-foot" onClick={() => setMobile(false)}>{surveyLink}{footer}</div>
          </SheetContent>
        </Sheet></div>
        {isEdit ? <nav className="adm-crumb" aria-label="Lokasi halaman"><Store size={14}/><Link href="/admin/umkm">Data UMKM</Link><ChevronRight size={12}/><span aria-current="page">Edit Detail UMKM</span>
        </nav> : isReview ? <nav className="adm-crumb" aria-label="Lokasi halaman"><ClipboardCheck size={14}/><ChevronRight size={12}/>
          <Link href="/admin/umkm">Data UMKM</Link><ChevronRight size={12}/><span aria-current="page">Periksa Data</span>
        </nav> : <span className="adm-crumb"><CrumbIcon size={14}/><ChevronRight size={12}/>{active?.label ?? "Akun"}</span>}
        {canSurvey && (
          <Link href="/survei" prefetch={false} className="adm-top-survey" title="Buka Mode Survei tampilan HP">
            <Smartphone size={14} aria-hidden="true" />
            <span>Mode Survei</span>
          </Link>
        )}
        {isDashboard && <select aria-label="Filter periode" value={periods.find(p => p.key === params.get("periode"))?.key ?? periods[0].key}
          onChange={e => router.push(`/admin/dashboard?periode=${e.target.value}`, { scroll: false })}>
          {periods.map(p => <option key={p.key} value={p.key}>{p.label}</option>)}
        </select>}
        <details className="adm-alerts" key={path}><summary aria-label="Notifikasi"><Bell size={16}/>{notifications.length > 0 && <i/>}</summary>
          <div><strong>Notifikasi</strong>{notifications.length ? notifications.map(item =>
            <Link key={item.key} href={item.key === "produk" ? "/admin/produk?status=review" : "/admin/verifikasi"}>{item.alerts} {item.key === "produk" ? "produk perlu diperiksa" : "UMKM menunggu verifikasi"}</Link>
          ) : <p>Belum ada antrean baru.</p>}</div>
        </details>
      </header>
      <main className="adm-main">{children}</main>
    </div>
  </div>
}
