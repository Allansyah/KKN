"use client"

import { useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { LogOut, Menu } from "lucide-react"
import { cn } from "cn"
import { LogoutForm } from "@/features/auth/components/logout-form"
import { MENU } from "@/components/layout/menu"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet"


export function PublicNav({ name, menu = MENU }: { name: string | null; menu?: readonly (readonly [string, string])[] }) {
  const path = usePathname()
  const [buka, setBuka] = useState(false)
  const tautan = menu.map(([href, label]) => {
    const aktif = href === "/" ? path === "/" : path.startsWith(href)
    return (
      <Link
        key={href} href={href} onClick={() => setBuka(false)} aria-current={aktif ? "page" : undefined}
        className={cn("flex min-h-11 items-center rounded-md px-4 text-base font-semibold text-navy hover:bg-accent", aktif && "bg-accent")}
      >{label}</Link>
    )
  })
  return (
    <>
      <nav aria-label="Menu utama" className="hidden items-center gap-1 lg:flex">{tautan}</nav>
      {name && (
        <div className="ml-2 hidden items-center gap-2 border-l pl-4 lg:flex">
          <span className="hidden max-w-[14ch] truncate text-sm font-semibold text-navy xl:inline" title={name}>{name}</span>
          <Button asChild variant="outline"><Link href="/admin" title={`Masuk sebagai ${name}`}>Dashboard</Link></Button>
          <LogoutForm><Button variant="ghost" aria-label="Keluar" title="Keluar"><LogOut /><span className="max-xl:hidden">Keluar</span></Button></LogoutForm>
        </div>
      )}
      <Sheet open={buka} onOpenChange={setBuka}>
        <SheetTrigger asChild><Button variant="ghost" size="icon-lg" className="lg:hidden" aria-label="Buka menu"><Menu className="size-5" /></Button></SheetTrigger>
        <SheetContent side="right" className="w-72 p-4" aria-describedby={undefined}>
          <SheetTitle>Menu</SheetTitle>
          <nav className="flex flex-col">{tautan}</nav>
          {name && (
            <div className="mt-auto border-t pt-4">
              <p className="truncate px-4 text-sm font-semibold text-navy" title={name}>{name}</p>
              <div className="mt-3 flex flex-col gap-2">
                <Button asChild className="h-11 w-full"><Link href="/admin" onClick={() => setBuka(false)}>Dashboard</Link></Button>
                <LogoutForm><Button variant="ghost" className="h-11 w-full justify-start"><LogOut />Keluar</Button></LogoutForm>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </>
  )
}
