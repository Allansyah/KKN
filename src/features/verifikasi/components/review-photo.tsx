"use client"

import Image from "next/image"
import { ZoomIn } from "lucide-react"
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog"

export function ReviewPhoto({ url, caption, shared }: { url: string; caption: string; shared: boolean }) {
  return <Dialog>
    <DialogTrigger asChild>
      <button type="button" aria-label={`Perbesar foto: ${caption}`} className="group block w-full overflow-hidden rounded-lg border bg-card text-left">
        <span className="relative block aspect-4/3 overflow-hidden">
          <Image src={url} alt="" fill sizes="(min-width: 768px) 220px, 40vw" className="object-cover" />
          <span className={`absolute top-2 left-2 rounded-full px-2 py-0.5 text-xs font-semibold ${shared ? "bg-green-100 text-green-900" : "bg-slate-100 text-slate-800"}`}>{shared ? "Publik" : "Internal"}</span>
          <ZoomIn aria-hidden className="absolute right-2 bottom-2 size-6 rounded bg-black/60 p-1 text-white" />
        </span>
        <span className="block p-2 text-xs font-medium">{caption}</span>
      </button>
    </DialogTrigger>
    <DialogContent aria-describedby={undefined} className="max-h-[94dvh] sm:max-w-4xl">
      <DialogTitle className="pr-7">{caption}</DialogTitle>
      <div className="relative h-[70dvh]"><Image src={url} alt={caption} fill sizes="90vw" className="object-contain" /></div>
    </DialogContent>
  </Dialog>
}
