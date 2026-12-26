"use client"

import { logout } from "@/features/auth/auth.actions"
import { siapKeluar } from "@/features/survei/offline/keluar"

/** Form keluar. Sebelum sesi diakhiri, data survei di perangkat dikunci atau dibersihkan (lihat siapKeluar). */
export function LogoutForm({ children, className }: { children: React.ReactNode; className?: string }) {
  return <form action={logout} className={className} onSubmit={(e) => { if (!siapKeluar()) e.preventDefault() }}>{children}</form>
}
