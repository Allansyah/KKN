"use client"

import { useActionState } from "react"
import { Loader2 } from "lucide-react"
import { login } from "@/features/auth/auth.actions"
import { FieldShell } from "@/components/form/fields"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

export function LoginForm({ ke }: { ke?: string }) {
  const [error, action, sibuk] = useActionState(login, null)
  return (
    <form action={action} className="flex flex-col gap-4">
      {ke && <input type="hidden" name="ke" value={ke} />}
      <FieldShell id="email" label="Email"><Input id="email" name="email" type="email" autoComplete="username" required className="max-md:h-12" /></FieldShell>
      <FieldShell id="password" label="Kata sandi"><Input id="password" name="password" type="password" autoComplete="current-password" required className="max-md:h-12" /></FieldShell>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <Button type="submit" size="xl" disabled={sibuk}>{sibuk && <Loader2 className="animate-spin" />}Masuk</Button>
    </form>
  )
}
