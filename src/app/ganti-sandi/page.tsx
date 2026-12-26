import type { Metadata } from "next"
import Link from "next/link"
import { redirect } from "next/navigation"
import { KeyRound, LogOut, ShieldCheck, Smartphone } from "lucide-react"
import { Brand, Partners } from "@/components/layout/logos"
import { logout } from "@/features/auth/auth.actions"
import { PasswordForm } from "@/features/auth/components/password-form"
import { getCurrentUser, getPendingUser } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

export const metadata: Metadata = { title: "Buat kata sandi baru", robots: { index: false } }

const POIN = [
  { ikon: KeyRound, judul: "Sandi sementara hanya untuk masuk pertama", teks: "Sandi dari admin tidak berlaku lagi setelah Anda membuat sandi sendiri." },
  { ikon: ShieldCheck, judul: "Hanya Anda yang tahu", teks: "Sandi disimpan teracak. Admin pun tidak bisa melihatnya, hanya bisa meresetnya." },
  { ikon: Smartphone, judul: "Satu sandi untuk semua perangkat", teks: "Dipakai juga untuk masuk ke Mode Survei di HP." },
]

const inisial = (nama: string) => nama.split(/\s+/).filter((k) => /^[A-Za-z]/.test(k)).slice(0, 2).map((k) => k[0]!.toUpperCase()).join("")

/** Satu-satunya halaman untuk akun dengan sandi sementara (dibuat atau di-reset admin). */
export default async function Page() {
  const u = await getPendingUser()
  if (!u) redirect((await getCurrentUser()) ? "/admin/dashboard" : "/login")
  const peran = await prisma.role.findUnique({ where: { name: u.role }, select: { description: true } })

  return (
    <main className="grid flex-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
      <aside className="field hidden flex-col justify-between gap-12 p-12 lg:flex xl:p-16">
        <div className="flex flex-col gap-4">
          <p className="text-sm font-semibold text-[var(--langit)]">Keamanan akun</p>
          <p className="max-w-[20ch] text-section leading-tight font-extrabold text-balance">Satu langkah lagi sebelum mulai mendata</p>
        </div>
        <ul className="flex max-w-md flex-col gap-7">
          {POIN.map(({ ikon: Ikon, judul, teks }) => (
            <li key={judul} className="flex gap-4">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white/10 text-[var(--langit)]"><Ikon size={20} aria-hidden="true" /></span>
              <span><strong className="block font-semibold">{judul}</strong><span className="mt-1 block text-sm text-muted-foreground">{teks}</span></span>
            </li>
          ))}
        </ul>
        <p className="text-sm text-muted-foreground">Sistem Informasi Pendataan dan Pemetaan UMKM Kelurahan Medokan Semampir</p>
      </aside>

      <div className="m-auto flex w-full max-w-md flex-col gap-8 px-6 py-10 sm:px-10">
        <Link href="/" className="self-start" aria-label="Ke halaman utama"><Brand className="h-12 sm:h-14" /></Link>

        <div className="flex items-center gap-3 rounded-xl border bg-card p-3 pr-4">
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-navy text-sm font-bold text-white" aria-hidden="true">{inisial(u.name) || "?"}</span>
          <span className="min-w-0 flex-1">
            <strong className="block truncate text-sm font-semibold">{u.name}</strong>
            <span className="block truncate text-xs text-muted-foreground">{peran?.description ?? u.role}</span>
          </span>
          <form action={logout}>
            <button type="submit" className="flex min-h-10 items-center gap-1.5 rounded-md px-2.5 text-sm text-muted-foreground hover:bg-muted hover:text-foreground">
              <LogOut size={16} aria-hidden="true" />Bukan Anda?
            </button>
          </form>
        </div>

        <div>
          <h1 className="text-[clamp(1.75rem,3vw,2.25rem)] leading-tight font-extrabold text-navy">Buat kata sandi baru</h1>
          <p className="mt-3 text-muted-foreground">
            Akun Anda masih memakai sandi sementara dari admin. Buat sandi Anda sendiri untuk mulai memakai sistem.
          </p>
        </div>

        <PasswordForm sementara />

        <p className="text-sm text-muted-foreground">Setelah disimpan, Anda diminta masuk sekali lagi dengan sandi baru.</p>
        <div className="lg:hidden"><Partners /></div>
      </div>
    </main>
  )
}
