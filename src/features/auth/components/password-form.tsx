"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Simpan } from "@/components/admin/modal"
import { FieldShell } from "@/components/form/fields"
import { Input } from "@/components/ui/input"
import { changePassword } from "@/features/auth/auth.actions"
import type { Result } from "@/lib/action"

/** `sementara`: dipakai di /ganti-sandi, untuk sandi yang diberikan admin. */
export function PasswordForm({ sementara = false }: { sementara?: boolean }) {
  const router = useRouter()
  const [d, setD] = useState({ lama: "", baru: "", ulang: "" })
  const [sibuk, mulai] = useTransition()
  const kolom = (k: keyof typeof d, label: string, auto: string) => (
    <FieldShell id={`p-${k}`} label={label}><Input id={`p-${k}`} type="password" autoComplete={auto} required value={d[k]} onChange={(e) => setD({ ...d, [k]: e.target.value })} /></FieldShell>
  )
  return (
    <form className="flex max-w-sm flex-col gap-4" onSubmit={(e) => {
      e.preventDefault()
      if (d.baru !== d.ulang) { toast.error("Ulangi kata sandi baru dengan sama."); return }
      mulai(async () => {
        const r = await changePassword(d).catch((): Result => ({ ok: false, error: "Koneksi terputus. Coba lagi." }))
        if (r.ok) router.push("/login?sandi=baru")
        else toast.error(r.error)
      })
    }}>
      {kolom("lama", sementara ? "Kata sandi sementara" : "Kata sandi lama", "current-password")}{kolom("baru", "Kata sandi baru (minimal 8 karakter)", "new-password")}{kolom("ulang", "Ulangi kata sandi baru", "new-password")}
      <Simpan sibuk={sibuk}>Ganti kata sandi</Simpan>
    </form>
  )
}
