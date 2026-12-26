"use client"

import { useActionState, useState } from "react"
import { Loader2 } from "lucide-react"
import { login } from "@/features/auth/auth.actions"
import { FieldShell } from "@/components/form/fields"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { LoginLockCard } from "./login-lock-card"

export function LoginForm({ ke, sandiDiganti }: { ke?: string; sandiDiganti?: boolean }) {
  const [state, action, sibuk] = useActionState(login, null)
  const [expiredCheck, setExpiredCheck] = useState<number | null>(null)
  if (state?.status === "locked" && state.checkedAt !== expiredCheck) {
    return <LoginLockCard key={state.checkedAt} lock={state} action={action} pending={sibuk} onExpire={setExpiredCheck} />
  }

  return (
    <div>
      <h1 className="text-[clamp(1.75rem,3vw,2.5rem)] leading-tight font-extrabold text-navy">Masuk ke dashboard</h1>
      <p className="mt-3 mb-8 text-muted-foreground">Untuk petugas KKN dan pengelola kelurahan. Akun dibuat oleh super admin.</p>
      {sandiDiganti && <p className="mb-5 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900">Kata sandi diganti. Masuk lagi dengan yang baru.</p>}
      <form action={action} className="flex flex-col gap-4">
        {ke && <input type="hidden" name="ke" value={ke} />}
        <FieldShell id="email" label="Email atau NIM"><Input id="email" name="email" type="text" inputMode="email" autoCapitalize="none" spellCheck={false} autoComplete="username" defaultValue={state?.status === "locked" ? state.email : undefined} required className="max-md:h-12" /></FieldShell>
        <FieldShell id="password" label="Kata sandi"><Input id="password" name="password" type="password" autoComplete="current-password" required className="max-md:h-12" /></FieldShell>
        {state?.status === "error" && <p role="alert" className="text-sm text-destructive">{state.message}</p>}
        <Button type="submit" size="xl" disabled={sibuk}>{sibuk && <Loader2 className="animate-spin" />}Masuk</Button>
      </form>
    </div>
  )
}
