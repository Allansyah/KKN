"use client"

import { useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { ClipboardCheck, FileBarChart, History, LayoutDashboard, ListTodo, Menu, Package, Settings, Store, Tags, Users } from "lucide-react"
import { cn } from "cn"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet"

const IKON = { pertanyaan: ListTodo, dashboard: LayoutDashboard, umkm: Store, produk: Package, verifikasi: ClipboardCheck, kategori: Tags, laporan: FileBarChart, pengguna: Users, audit: History, pengaturan: Settings }
export type NavItem = { key: keyof typeof IKON; label: string; badge?: number; href?: string }

export function NavLinks({ items, onNavigate }: { items: NavItem[]; onNavigate?: () => void }) {
  const path = usePathname()
  return (
    <nav aria-label="Menu admin" className="flex flex-col gap-1">
      {items.map(({ key, label, badge, href = `/admin/${key}` }) => {
        const Ikon = IKON[key]
        const aktif = path.startsWith(href)
        return (
          <Link
            key={key} href={href} onClick={onNavigate} aria-current={aktif ? "page" : undefined}
            className={cn("flex min-h-11 items-center gap-3 rounded-md px-3 text-sm font-semibold outline-none focus-visible:ring-[3px] focus-visible:ring-ring",
              aktif ? "bg-navy text-card" : "text-navy hover:bg-accent")}
          >
            <Ikon className="size-4.5" aria-hidden />{label}
            {!!badge && <span className="ml-auto rounded-full bg-langit px-2 py-0.5 text-xs font-semibold text-foreground tabular-nums">{badge}</span>}
          </Link>
        )
      })}
    </nav>
  )
}

export function MobileNav({ items, footer }: { items: NavItem[]; footer: React.ReactNode }) {
  const [buka, setBuka] = useState(false)
  return (
    <Sheet open={buka} onOpenChange={setBuka}>
      <SheetTrigger asChild><Button variant="ghost" size="icon-lg" aria-label="Buka menu"><Menu className="size-5" /></Button></SheetTrigger>
      <SheetContent side="left" className="w-72 overflow-y-auto p-4" aria-describedby={undefined}>
        <SheetTitle>Menu admin</SheetTitle>
        <NavLinks items={items} onNavigate={() => setBuka(false)} />
        <div className="mt-auto">{footer}</div>
      </SheetContent>
    </Sheet>
  )
}
