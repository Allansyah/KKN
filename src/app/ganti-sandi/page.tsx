import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { LogOut } from "lucide-react"
import { Brand } from "@/components/layout/logos"
import { Button } from "@/components/ui/button"
import { logout } from "@/features/auth/auth.actions"
import { PasswordForm } from "@/features/auth/components/password-form"
import { getCurrentUser, getPendingUser } from "@/lib/auth"

export const metadata: Metadata = { title: "Ganti kata sandi", robots: { index: false } }

/** Satu-satunya halaman untuk akun dengan sandi sementara (dibuat atau di-reset admin). */
export default async function Page() {
  const u = await getPendingUser()
  if (!u) redirect((await getCurrentUser()) ? "/admin/dashboard" : "/login")
  return (
    <main className="m-auto flex w-full max-w-md flex-col gap-8 p-6 sm:p-10">
      <Brand className="h-14" />
      <div>
        <h1 className="text-[clamp(1.75rem,3vw,2.25rem)] leading-tight font-extrabold text-navy">Buat kata sandi baru</h1>
        <p className="mt-3 text-muted-foreground">
          Halo {u.name}. Kata sandi Anda masih sementara dari admin. Ganti dulu dengan kata sandi Anda sendiri sebelum memakai sistem.
        </p>
      </div>
      <PasswordForm sementara />
      <form action={logout}><Button type="submit" variant="ghost" className="text-muted-foreground"><LogOut />Keluar</Button></form>
    </main>
  )
}
