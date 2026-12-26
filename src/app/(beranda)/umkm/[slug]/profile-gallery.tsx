"use client"

import { useEffect, useRef, useState } from "react"
import Image from "next/image"
import { ChevronLeft, ChevronRight, X } from "lucide-react"

export type GalleryPhoto = { url: string; alt: string }

export function ProfileGallery({ images }: { images: GalleryPhoto[] }) {
  const [openIndex, setOpenIndex] = useState<number | null>(null)
  const touchX = useRef(0)

  const current = openIndex !== null ? ((openIndex % images.length) + images.length) % images.length : null
  const active = current !== null ? images[current] : null

  useEffect(() => {
    if (current === null) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenIndex(null)
      else if (e.key === "ArrowLeft") setOpenIndex((n) => (n === null ? null : n - 1))
      else if (e.key === "ArrowRight") setOpenIndex((n) => (n === null ? null : n + 1))
    }
    window.addEventListener("keydown", onKey)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener("keydown", onKey)
    }
  }, [current])

  if (!images.length) return null

  return (
    <>
      <div className="profile-gallery-grid" aria-label="Dokumentasi foto">
        {images.map((img, idx) => (
          <button
            key={`${img.url}-${idx}`}
            type="button"
            className="profile-gallery-thumb"
            aria-label={`Lihat foto: ${img.alt}`}
            onClick={() => setOpenIndex(idx)}
          >
            <Image src={img.url} alt={img.alt} fill sizes="(max-width: 767px) 24vw, 160px" />
          </button>
        ))}
      </div>

      {active && current !== null && (
        <div
          className="profile-lightbox"
          data-lenis-prevent=""
          role="dialog"
          aria-modal="true"
          aria-label="Pratinjau Dokumentasi Foto"
          onClick={(e) => { if (e.target === e.currentTarget) setOpenIndex(null) }}
          onTouchStart={(e) => { if (e.changedTouches[0]) touchX.current = e.changedTouches[0].clientX }}
          onTouchEnd={(e) => {
            if (!e.changedTouches[0] || images.length < 2) return
            const dx = e.changedTouches[0].clientX - touchX.current
            if (Math.abs(dx) > 40) setOpenIndex(dx > 0 ? current - 1 : current + 1)
          }}
        >
          <div className="profile-lightbox-top">
            <span className="profile-lightbox-counter">{current + 1} / {images.length}</span>
            <button type="button" className="profile-modal-close" aria-label="Tutup pratinjau" onClick={() => setOpenIndex(null)}>
              <X size={20} />
            </button>
          </div>

          <div className="profile-lightbox-stage">
            {images.length > 1 && (
              <button
                type="button"
                className="profile-lightbox-nav"
                aria-label="Foto sebelumnya"
                onClick={(e) => { e.stopPropagation(); setOpenIndex(current - 1) }}
              >
                <ChevronLeft size={24} />
              </button>
            )}

            <div className="profile-lightbox-frame">
              {/* eslint-disable-next-line @next/next/no-img-element -- ukuran asli foto penuh di lightbox */}
              <img src={active.url} alt={active.alt} />
            </div>

            {images.length > 1 && (
              <button
                type="button"
                className="profile-lightbox-nav"
                aria-label="Foto berikutnya"
                onClick={(e) => { e.stopPropagation(); setOpenIndex(current + 1) }}
              >
                <ChevronRight size={24} />
              </button>
            )}
          </div>

          <p className="profile-lightbox-caption">{active.alt}</p>
        </div>
      )}
    </>
  )
}
