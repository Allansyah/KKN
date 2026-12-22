"use client"

import { useTransition } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { NativeSelect } from "@/components/ui/native-select"
import type { Result } from "@/lib/action"

/** Select yang langsung menyimpan saat nilainya diganti. */
export function AutoSelect({ value, options, action, label }: { value: string; options: { value: string; label: string }[]; action: (v: string) => Promise<Result>; label: string }) {
  const router = useRouter()
  const [sibuk, mulai] = useTransition()
  return (
    <NativeSelect
      aria-label={label} value={value} disabled={sibuk}
      onChange={(e) => { const v = e.target.value; mulai(async () => { const r = await action(v); if (r.ok) toast.success("Tersimpan."); else toast.error(r.error); router.refresh() }) }}
    >
      {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </NativeSelect>
  )
}
