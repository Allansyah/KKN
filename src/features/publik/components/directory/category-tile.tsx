"use client"

import { useEffect, useRef, useState } from "react"
import Image from "next/image"
import Link from "next/link"

type Props = {
  href: string
  label: string
  count: number
  color: string
  images: string[]
  /** Urutan kartu untuk memberi jeda transisi agar tidak berganti serentak. */
  index?: number
}

const FADE_MS = 650
const INTERVAL_MS = 2800
const STAGGER_MS = 600

/** Kartu kategori beranda dengan slideshow cross-fade foto produk publik yang hemat DOM (maks. 2 layer gambar). */
export function CategoryTile({ href, label, count, color, images, index = 0 }: Props) {
  const [curr, setCurr] = useState(0)
  const [fading, setFading] = useState(false)
  const [paused, setPaused] = useState(false)
  const topImgRef = useRef<HTMLImageElement>(null)
  const loadedRef = useRef(new Set<string>())
  const total = images.length
  const next = total > 1 ? (curr + 1) % total : 0
  const nextSrc = images[next]

  useEffect(() => {
    if (total <= 1 || paused) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return

    let fadeTimer: ReturnType<typeof setTimeout> | undefined
    let swapTimer: ReturnType<typeof setTimeout> | undefined

    const schedule = (delay = INTERVAL_MS + index * STAGGER_MS) => {
      if (document.hidden) return
      fadeTimer = setTimeout(() => {
        const ready = loadedRef.current.has(nextSrc) || Boolean(topImgRef.current?.complete && topImgRef.current.naturalWidth > 0)
        if (ready) {
          setFading(true)
          swapTimer = setTimeout(() => {
            setCurr(next)
            setFading(false)
          }, FADE_MS + 40)
        } else {
          // Tunggu sebentar bila gambar berikutnya masih diunduh, lalu cek ulang.
          schedule(600)
        }
      }, delay)
    }

    schedule()
    const onVisibility = () => {
      clearTimeout(fadeTimer)
      clearTimeout(swapTimer)
      setFading(false)
      if (!document.hidden) schedule()
    }
    document.addEventListener("visibilitychange", onVisibility)

    return () => {
      clearTimeout(fadeTimer)
      clearTimeout(swapTimer)
      document.removeEventListener("visibilitychange", onVisibility)
    }
  }, [curr, next, nextSrc, total, paused, index])

  return (
    <Link
      data-reveal=""
      className="home-tile"
      href={href}
      style={{ backgroundColor: color }}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      {total > 0 && (
        <Image
          fill
          src={images[curr]}
          alt=""
          sizes="(min-width: 900px) 350px, 46vw"
          className="home-tile-img is-base"
        />
      )}
      {total > 1 && (
        <Image
          ref={topImgRef}
          fill
          src={nextSrc}
          alt=""
          sizes="(min-width: 900px) 350px, 46vw"
          className={`home-tile-img is-top${fading ? " is-in" : ""}`}
          onLoad={() => loadedRef.current.add(nextSrc)}
        />
      )}
      <span>
        <strong>{label}</strong>
        <small>{count} usaha<span className="home-wide-only"> terdaftar</span></small>
      </span>
    </Link>
  )
}
