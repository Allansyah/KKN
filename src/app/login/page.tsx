import type { Metadata } from "next"
import Link from "next/link"
import { redirect } from "next/navigation"
import { LoginForm } from "@/features/auth/components/login-form"
import { Brand, Partners } from "@/components/layout/logos"
import { LeafletMap } from "@/features/peta/components/map"
import { getCurrentUser } from "@/lib/auth"
import { tujuanMasuk } from "@/lib/format"
import { listPins } from "@/features/publik/publik.service"

export const metadata: Metadata = { title: "Masuk", robots: { index: false } }

export default async function Page({ searchParams }: { searchParams: Promise<{ sandi?: string; ke?: string }> }) {
  const { sandi, ke } = await searchParams
  if (await getCurrentUser()) redirect(tujuanMasuk(ke))
  return (
    <main className="grid flex-1 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
      <div className="field hidden flex-col lg:flex">
        <p className="max-w-[26ch] p-12 text-section font-extrabold text-balance xl:p-16">Sistem Informasi Pendataan dan Pemetaan UMKM Kelurahan Medokan Semampir</p>
        <LeafletMap pins={await listPins()} labels className="min-h-72 flex-1" />
      </div>
      <div className="m-auto flex w-full max-w-md flex-col gap-10 p-6 sm:p-10">
        <Link href="/" className="self-start" aria-label="Ke halaman utama"><Brand className="h-14" /></Link>
        <div>
          <h1 className="text-[clamp(1.75rem,3vw,2.5rem)] leading-tight font-extrabold text-navy">Masuk ke dashboard</h1>
          <p className="mt-3 mb-8 text-muted-foreground">Untuk petugas KKN dan pengelola kelurahan. Akun dibuat oleh super admin.</p>
          {sandi && <p className="mb-5 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900">Kata sandi diganti. Masuk lagi dengan yang baru.</p>}
          <LoginForm ke={ke} />
        </div>
        <Partners />
      </div>
    </main>
  )
}
