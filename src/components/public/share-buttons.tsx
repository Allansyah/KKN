"use client"

import { Download, Share2 } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"

export function ShareButtons({ title, url, qr, file }: { title: string; url: string; qr: string; file: string }) {
  async function bagikan() {
    try {
      if (navigator.share) await navigator.share({ title, url })
      else {
        await navigator.clipboard.writeText(url)
        toast.success("Tautan disalin.")
      }
    } catch (e) {
      if ((e as Error).name !== "AbortError") toast.error(`Tautan tidak bisa disalin otomatis: ${url}`)
    }
  }
  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="outline" size="lg" onClick={bagikan}><Share2 />Bagikan</Button>
      <Button asChild variant="outline" size="lg"><a href={qr} download={file}><Download />Unduh QR</a></Button>
    </div>
  )
}
