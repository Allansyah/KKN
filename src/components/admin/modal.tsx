"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { Loader2 } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import type { Result } from "@/lib/action"

/** Kerangka dialog dan tombol simpan yang dipakai semua formulir kecil di dashboard. */
export function useSave(selesai?: () => void) {
  const router = useRouter()
  const [sibuk, mulai] = useTransition()
  const jalan = (fn: () => Promise<Result>, pesan = "Tersimpan.") => mulai(async () => {
    const r = await fn().catch((): Result => ({ ok: false, error: "Koneksi terputus. Coba lagi." }))
    if (!r.ok) { toast.error(r.error); return }
    toast.success(pesan)
    selesai?.()
    router.refresh()
  })
  return { sibuk, jalan }
}
export const Simpan = ({ sibuk, children = "Simpan" }: { sibuk: boolean; children?: React.ReactNode }) => <Button type="submit" size="lg" className="self-start" disabled={sibuk}>{sibuk && <Loader2 className="animate-spin" />}{children}</Button>

export function Modal({ title, trigger, children }: { title: string; trigger: React.ReactNode; children: (tutup: () => void) => React.ReactNode }) {
  const [buka, setBuka] = useState(false)
  return (
    <Dialog open={buka} onOpenChange={setBuka}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto" aria-describedby={undefined}>
        <DialogHeader><DialogTitle>{title}</DialogTitle></DialogHeader>{children(() => setBuka(false))}
      </DialogContent>
    </Dialog>
  )
}
