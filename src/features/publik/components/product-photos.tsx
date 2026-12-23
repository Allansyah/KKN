"use client"

import { useState } from "react"
import Image from "next/image"
import { ChevronLeft, ChevronRight, Package } from "lucide-react"

export function ProductPhotos({ images, name }: { images: { url: string; alt: string }[]; name: string }) {
  const [index, setIndex] = useState(0)
  const current = index < images.length ? index : 0
  const photo = images[current]
  const control = "grid size-11 place-items-center rounded-full bg-black/70 text-white hover:bg-black/90"

  return (
    <div className="relative aspect-4/3 bg-accent">
      {photo ? (
        <a href={photo.url} target="_blank" rel="noopener noreferrer" aria-label={`Perbesar foto ${current + 1} dari ${name}`}>
          <Image src={photo.url} alt={photo.alt || name} fill sizes="(max-width: 640px) 50vw, 280px" className="object-cover" />
        </a>
      ) : <Package className="absolute inset-0 m-auto size-11 text-biru" strokeWidth={1.25} aria-hidden />}
      {images.length > 1 && (
        <div className="absolute inset-x-2 bottom-2 flex items-center justify-between">
          <button type="button" className={control} aria-label={`Foto sebelumnya untuk ${name}`} onClick={() => setIndex((current - 1 + images.length) % images.length)}><ChevronLeft /></button>
          <span aria-live="polite" className="rounded-full bg-black/70 px-2 py-1 text-xs text-white">{current + 1} / {images.length}</span>
          <button type="button" className={control} aria-label={`Foto berikutnya untuk ${name}`} onClick={() => setIndex((current + 1) % images.length)}><ChevronRight /></button>
        </div>
      )}
    </div>
  )
}
