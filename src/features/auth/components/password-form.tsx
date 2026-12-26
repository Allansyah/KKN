"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { Check, Eye, EyeOff, Loader2, X } from "lucide-react"
import { toast } from "sonner"
import { cn } from "cn"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { changePassword } from "@/features/auth/auth.actions"
import type { Result } from "@/lib/action"

/** Perkiraan kekuatan sederhana: panjang dan keragaman jenis karakter. Hanya panduan, aturan wajib tetap di server. */
function kekuatan(s: string): 0 | 1 | 2 | 3 | 4 {
  if (!s) return 0
  const jenis = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((r) => r.test(s)).length
  if (s.length < 8) return 1
  if (s.length >= 12 && jenis >= 3) return 4
  if (s.length >= 10 && jenis >= 2) return 3
  return jenis >= 2 ? 2 : 1
}
const LABEL = ["", "Lemah", "Cukup", "Kuat", "Sangat kuat"] as const
const WARNA = ["", "bg-destructive", "bg-amber-500", "bg-emerald-600", "bg-emerald-700"] as const

function Sandi({ id, label, value, onChange, auto, describedBy }: {
  id: string; label: string; value: string; onChange: (v: string) => void; auto: string; describedBy?: string
}) {
  const [lihat, setLihat] = useState(false)
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold">{label}</label>
      <div className="relative">
        <Input id={id} type={lihat ? "text" : "password"} autoComplete={auto} required value={value} maxLength={72}
          aria-describedby={describedBy} onChange={(e) => onChange(e.target.value)} className="h-12 pr-12 text-base" />
        <button type="button" onClick={() => setLihat(!lihat)} aria-label={lihat ? `Sembunyikan ${label.toLowerCase()}` : `Tampilkan ${label.toLowerCase()}`}
          aria-pressed={lihat}
          className="absolute inset-y-0 right-0 grid w-12 place-items-center rounded-r-md text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring">
          {lihat ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
    </div>
  )
}

/** `sementara`: dipakai di /ganti-sandi, untuk sandi yang diberikan admin. */
export function PasswordForm({ sementara = false }: { sementara?: boolean }) {
  const router = useRouter()
  const [d, setD] = useState({ lama: "", baru: "", ulang: "" })
  const [sibuk, mulai] = useTransition()
  const skor = kekuatan(d.baru)
  const syarat = [
    { ok: d.baru.length >= 8, teks: "Minimal 8 karakter" },
    { ok: !!d.baru && d.baru !== d.lama, teks: sementara ? "Berbeda dari sandi sementara" : "Berbeda dari sandi lama" },
    { ok: !!d.ulang && d.baru === d.ulang, teks: "Kedua sandi baru sama" },
  ]
  const siap = !!d.lama && syarat.every((s) => s.ok)

  return (
    <form className="flex w-full max-w-md flex-col gap-5" onSubmit={(e) => {
      e.preventDefault()
      if (!siap) return
      mulai(async () => {
        const r = await changePassword(d).catch((): Result => ({ ok: false, error: "Koneksi terputus. Coba lagi." }))
        if (r.ok) router.push("/login?sandi=baru")
        else toast.error(r.error)
      })
    }}>
      <Sandi id="p-lama" label={sementara ? "Kata sandi sementara" : "Kata sandi lama"} value={d.lama} auto="current-password" onChange={(lama) => setD({ ...d, lama })} />

      <div className="flex flex-col gap-2.5">
        <Sandi id="p-baru" label="Kata sandi baru" value={d.baru} auto="new-password" describedBy="p-kekuatan p-syarat" onChange={(baru) => setD({ ...d, baru })} />
        <div id="p-kekuatan" className="flex items-center gap-3" aria-live="polite">
          <div className="grid flex-1 grid-cols-4 gap-1.5" aria-hidden="true">
            {[1, 2, 3, 4].map((i) => <span key={i} className={cn("h-1.5 rounded-full bg-muted", i <= skor && WARNA[skor])} />)}
          </div>
          <span className="w-24 text-right text-xs font-medium text-muted-foreground">{skor ? LABEL[skor] : "Belum diisi"}</span>
        </div>
      </div>

      <Sandi id="p-ulang" label="Ulangi kata sandi baru" value={d.ulang} auto="new-password" onChange={(ulang) => setD({ ...d, ulang })} />

      <ul id="p-syarat" className="flex flex-col gap-2 rounded-lg bg-muted/60 p-4 text-sm" aria-label="Syarat kata sandi">
        {syarat.map((s) => (
          <li key={s.teks} className={cn("flex items-center gap-2.5", s.ok ? "text-emerald-800" : "text-muted-foreground")}>
            <span className={cn("grid size-5 shrink-0 place-items-center rounded-full", s.ok ? "bg-emerald-600 text-white" : "bg-background ring-1 ring-border")}>
              {s.ok ? <Check size={13} strokeWidth={3} /> : <X size={11} className="opacity-50" />}
            </span>
            {s.teks}<span className="sr-only">{s.ok ? " (terpenuhi)" : " (belum)"}</span>
          </li>
        ))}
        <li className="pl-7.5 text-xs text-muted-foreground">Saran: gabungkan huruf besar, huruf kecil, angka, atau simbol.</li>
      </ul>

      <Button type="submit" size="xl" disabled={sibuk || !siap} className="w-full">
        {sibuk && <Loader2 className="animate-spin" />}{sementara ? "Simpan dan lanjutkan" : "Ganti kata sandi"}
      </Button>
    </form>
  )
}
