"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { Loader2 } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import type { Result } from "@/lib/action"

/** Tombol server action dengan konfirmasi, isian catatan opsional, dan pesan hasil. */
export function ActionButton({ action, confirm, note, success = "Berhasil disimpan.", redirectTo, children, ...btn }: {
  action: (note: string) => Promise<Result>
  confirm?: { title: string; text: string }; note?: string; success?: string; redirectTo?: string
} & Omit<React.ComponentProps<typeof Button>, "action" | "onClick">) {
  const router = useRouter()
  const [buka, setBuka] = useState(false)
  const [catatan, setCatatan] = useState("")
  const [sibuk, mulai] = useTransition()
  const jalankan = () => mulai(async () => {
    const r = await action(catatan).catch((): Result => ({ ok: false, error: "Koneksi terputus. Coba lagi." }))
    if (!r.ok) { toast.error(r.error); return }
    toast.success(success)
    setBuka(false)
    setCatatan("")
    if (redirectTo) router.push(redirectTo)
    else router.refresh()
  })
  return (
    <>
      <Button {...btn} disabled={sibuk || btn.disabled} onClick={() => (confirm ? setBuka(true) : jalankan())}>
        {sibuk && <Loader2 className="animate-spin" />}{children}
      </Button>
      {confirm && (
        <Dialog open={buka} onOpenChange={setBuka}>
          <DialogContent>
            <DialogHeader><DialogTitle>{confirm.title}</DialogTitle><DialogDescription>{confirm.text}</DialogDescription></DialogHeader>
            {note && <label className="flex flex-col gap-1.5 text-sm font-semibold">{note}<Textarea rows={4} maxLength={1000} value={catatan} onChange={(e) => setCatatan(e.target.value)} /></label>}
            <DialogFooter>
              <Button variant="outline" onClick={() => setBuka(false)}>Batal</Button>
              <Button variant={btn.variant === "destructive" || btn.className?.includes("destructive") ? "destructive" : "default"} disabled={sibuk} onClick={jalankan}>{sibuk && <Loader2 className="animate-spin" />}{confirm.title}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </>
  )
}
