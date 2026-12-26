"use client"

import { useRef, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Menu, X } from "lucide-react"
import { LogoutForm } from "@/features/auth/components/logout-form"

export function MobileNav({ menu, name }: { menu: readonly (readonly [string, string])[]; name: string | null }) {
  const path = usePathname()
  const [open, setOpen] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  return <div className="home-mobile-nav" onKeyDown={event => {
    if (event.key === "Escape" && open) {
      setOpen(false)
      trigger.current?.focus()
    }
  }}>
    <button type="button" ref={trigger} aria-controls="home-mobile-links" aria-expanded={open}
      aria-label={open ? "Tutup menu navigasi" : "Buka menu navigasi"} onClick={() => setOpen(!open)}>
      {open ? <X size={20} /> : <Menu size={20} />}
    </button>
    <nav id="home-mobile-links" aria-label="Navigasi utama" hidden={!open}>
      {menu.map(([href, label]) => {
        const aktif = href === "/" ? path === "/" : path.startsWith(href)
        return (
          <Link key={href} href={href} aria-current={aktif ? "page" : undefined} onClick={() => setOpen(false)}>
            {label}
          </Link>
        )
      })}
      {name && <><Link href="/admin" onClick={() => setOpen(false)}>Dashboard</Link><LogoutForm><button>Keluar</button></LogoutForm></>}
    </nav>
  </div>
}
