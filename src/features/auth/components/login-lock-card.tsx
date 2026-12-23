"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { Clock, Loader2, LockKeyhole } from "lucide-react"
import { Button } from "@/components/ui/button"
import type { LoginState } from "@/features/auth/auth.actions"

type LoginLockCardProps = {
  lock: Extract<LoginState, { status: "locked" }>
  action: (form: FormData) => void
  pending: boolean
  onExpire: (checkedAt: number) => void
}

export function LoginLockCard({ lock, action, pending, onExpire }: LoginLockCardProps) {
  const { checkedAt, email, remainingMs, maxFailures } = lock
  const [seconds, setSeconds] = useState(() => Math.ceil(remainingMs / 1000))
  const heading = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    heading.current?.focus()
  }, [])

  useEffect(() => {
    const until = performance.now() + remainingMs
    const timer = window.setInterval(() => {
      const left = Math.ceil((until - performance.now()) / 1000)
      if (left <= 0) {
        window.clearInterval(timer)
        onExpire(checkedAt)
      } else {
        setSeconds(left)
      }
    }, 250)
    return () => window.clearInterval(timer)
  }, [checkedAt, onExpire, remainingMs])

  const countdown = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`
  return (
    <section aria-labelledby="login-lock-title" className="rounded-2xl border border-[#c0c1d0] bg-card p-6 text-center sm:p-8">
      <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-full bg-[#603200] text-white">
        <LockKeyhole aria-hidden="true" className="size-5" />
      </div>
      <h1 id="login-lock-title" ref={heading} tabIndex={-1} className="text-[1.375rem] leading-tight font-semibold text-foreground focus:outline-none">
        Akun dikunci sementara
      </h1>
      <p className="mt-2 text-sm leading-5 text-muted-foreground">
        Kami menjeda akses masuk setelah {maxFailures} kali percobaan gagal untuk melindungi akun Anda.
      </p>
      <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-[#c0c1d0] bg-[#f3f2f7] px-4 py-3 text-left text-xs leading-relaxed text-foreground">
        <Clock aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-[#603200]" />
        <p>
          Terbuka otomatis dalam <span role="timer" className="font-bold text-[#b91c1c] tabular-nums">{countdown}</span>.
        </p>
      </div>
      <form action={action} className="mt-5">
        <input type="hidden" name="intent" value="check-lock" />
        <input type="hidden" name="email" value={email} />
        <Button type="submit" size="lg" variant="secondary" disabled={pending} className="w-full bg-[#ececf2] text-foreground hover:bg-[#e0e0e9]">
          {pending && <Loader2 aria-hidden="true" className="animate-spin" />}Periksa status
        </Button>
      </form>
      <p className="mt-5 text-xs leading-relaxed text-muted-foreground">
        Bukan Anda?{" "}
        <Link href="/tentang" className="font-medium text-primary underline-offset-2 hover:underline focus-visible:underline">
          Hubungi pengelola
        </Link>
      </p>
    </section>
  )
}
