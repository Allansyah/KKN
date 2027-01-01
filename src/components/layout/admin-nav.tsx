"use client"

import { UrlAdminFilters } from "@/components/admin/admin-filters"
import { useEffect, useState, type ReactNode } from "react"
import Link from "next/link"
import { usePathname, useSearchParams } from "next/navigation"
import { Bell, ChevronRight, CircleHelp, ClipboardCheck, FileBarChart, History, LayoutGrid, ListTodo, Menu, Package, PanelLeft, Settings, Smartphone, Store, Tags, Users } from "lucide-react"
import { Brand } from "@/components/layout/logos"
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet"

const IKON = { pertanyaan: ListTodo, dashboard: LayoutGrid, umkm: Store, produk: Package, verifikasi: ClipboardCheck, kategori: Tags, faq: CircleHelp, laporan: FileBarChart, pengguna: Users, audit: History, pengaturan: Settings }
export type NavItem = { key: keyof typeof IKON; label: string; badge?: number; alerts?: number; href?: string }

/** Pengelompokan menu mengikuti alur kerja: pantau, kelola data, atur formulir dan laporan, lalu sistem. */
const GRUP: { label: string | null; keys: NavItem["key"][] }[] = [
  { label: null, keys: ["dashboard"] },
  { label: "Pendataan", keys: ["umkm", "produk", "verifikasi"] },
  { label: "Pengelolaan", keys: ["kategori", "pertanyaan", "faq", "laporan"] },
  { label: "Sistem", keys: ["pengguna", "audit", "pengaturan"] },
]

export function AdminShell({ items, notices, footer, periods, canSurvey = false, children }: {
  items: NavItem[]; notices: { href: string; text: string }[]; footer: ReactNode; periods: { key: string; label: string }[]; canSurvey?: boolean; children: ReactNode
}) {
  const path = usePathname()
  const params = useSearchParams()
  const [mobile, setMobile] = useState(false)
  const [compact, setCompact] = useState(false)
  // Pilihan menu ringkas diingat di browser ini.
  useEffect(() => {
    if (localStorage.getItem("adm-ringkas") === "1") setCompact(true)
  }, [])
  function ringkas() {
    setCompact(!compact)
    try { localStorage.setItem("adm-ringkas", compact ? "0" : "1") } catch { /* mode privat: tidak diingat */ }
  }
  const isDashboard = path === "/admin/dashboard" && params.get("rinci") !== "1"
  const isEdit = /^\/admin\/umkm\/[^/]+\/edit\/?$/.test(path)
  const isReview = !isEdit && /^\/admin\/umkm\/(?!baru(?:\/|$))[^/]+\/?$/.test(path)
  const reviewItem = isReview && items.find(item => item.key === "verifikasi")
  const active = reviewItem || items.find(item => path.startsWith(item.href ?? `/admin/${item.key}`))
  const CrumbIcon = active ? IKON[active.key] : LayoutGrid
  function nav() {
    return <nav className="adm-nav" aria-label="Menu admin">
      {GRUP.map(g => ({ ...g, list: items.filter(i => g.keys.includes(i.key)) })).filter(g => g.list.length > 0).map(g => <div key={g.label ?? "utama"} role="group" aria-label={g.label ?? "Utama"}>
        {g.label && <p aria-hidden="true">{g.label}</p>}
        {g.list.map(item => {
          const Icon = IKON[item.key]
          const alert = (item.alerts ?? 0) > 0
          return <Link key={item.key} href={item.href ?? `/admin/${item.key}`} aria-current={item === active ? "page" : undefined}
            title={item.label} onClick={() => setMobile(false)}>
            <Icon size={18} aria-hidden="true" /><span>{item.label}</span>
            {!!item.badge && <b data-alert={alert} aria-label={alert ? `${item.alerts} perlu ditindaklanjuti` : `${item.badge} data`}>{item.badge}</b>}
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
      <Smartphone size={17} aria-hidden="true" />
      <span>Buka Mode Survei</span>
    </Link>
  )
  return <div className="adm-shell" data-compact={compact}>
    <aside className="adm-side" data-lenis-prevent="">
      <div className="adm-brand"><Link href="/" aria-label="Ke website publik"><Brand className="h-9" /></Link>
        <button aria-label={compact ? "Perluas menu" : "Ringkas menu"} title={compact ? "Perluas menu" : "Ringkas menu"} aria-expanded={!compact} onClick={ringkas}><PanelLeft size={17} /></button>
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
            {/* Menu ditutup hanya saat tautan ditekan. Tombol Keluar ada di dalam form: bila menu ditutup saat
                itu juga, form ikut hilang dari halaman sebelum terkirim, sehingga keluar tidak pernah terjadi. */}
            {nav()}<div className="adm-side-foot" onClick={e => { if ((e.target as HTMLElement).closest("a")) setMobile(false) }}>{surveyLink}{footer}</div>
          </SheetContent>
        </Sheet></div>
        {isEdit ? <nav className="adm-crumb" aria-label="Lokasi halaman"><Store size={14}/><Link href="/admin/umkm">Data UMKM</Link><ChevronRight size={12}/><span aria-current="page">Edit Detail UMKM</span>
        </nav> : isReview ? <nav className="adm-crumb" aria-label="Lokasi halaman"><ClipboardCheck size={14}/><ChevronRight size={12}/>
          <Link href="/admin/umkm">Data UMKM</Link><ChevronRight size={12}/><span aria-current="page">Periksa Data</span>
        </nav> : <span className="adm-crumb"><CrumbIcon size={14}/><ChevronRight size={12}/>{active?.label ?? "Akun"}</span>}
        {isDashboard && <UrlAdminFilters fields={[{ name: "periode", label: "Periode ringkasan",
          value: periods.find(p => p.key === params.get("periode"))?.key ?? periods[0].key,
          options: periods.map(p => ({ value: p.key, label: p.label })) }]}/>}
        <details className="adm-alerts" key={path}><summary aria-label={notices.length ? `Notifikasi, ${notices.length} baru` : "Notifikasi"}><Bell size={16}/>{notices.length > 0 && <i/>}</summary>
          <div><strong>Notifikasi</strong>{notices.length ? notices.map(n => <Link key={n.href} href={n.href}>{n.text}</Link>) : <p>Belum ada antrean baru.</p>}</div>
        </details>
      </header>
      <main className="adm-main">{children}</main>
    </div>
  </div>
}
