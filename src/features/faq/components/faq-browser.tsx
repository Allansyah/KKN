"use client"

import { useEffect, useRef, useState, type CSSProperties } from "react"
import Image from "next/image"
import Link from "next/link"
import { ArrowLeft, ArrowRight } from "lucide-react"
import type { FaqItem } from "@/features/faq/faq.schema"

type Props = {
  title: string
  items: FaqItem[]
}

const IMAGES = [
  "/figure vektor baru/karakter utama.webp",
  "/figure vektor baru/pilih produk dan variasi.webp",
  "/figure vektor baru/Cek Stok, Pre-order & Pesanan Khusus.webp",
  "/figure vektor baru/bayar dan terima pesanan.webp",
  "/figure vektor baru/pesan lewat.webp",
  "/figure vektor baru/Transaksi Langsung Pembeli & UMKM.webp",
  "/figure vektor baru/karakter kartu bantuan.webp",
] as const

function pickImage(item: FaqItem, index: number) {
  if (index < 6) return IMAGES[index]
  const text = `${item.category} ${item.question}`.toLowerCase()
  if (text.includes("tutup") || text.includes("bantuan") || text.includes("jam")) return IMAGES[6]
  if (text.includes("transaksi") || text.includes("langsung")) return IMAGES[5]
  if (text.includes("whatsapp") || text.includes("chat")) return IMAGES[4]
  if (text.includes("bayar") || text.includes("pembayaran") || text.includes("antar")) return IMAGES[3]
  if (text.includes("stok") || text.includes("pre-order") || text.includes("khusus")) return IMAGES[2]
  if (text.includes("variasi") || text.includes("spesifikasi")) return IMAGES[1]
  return IMAGES[index % IMAGES.length]
}

const EXIT_MS = 380
const ENTER_MS = 660
const TRANSITION_STYLE = { "--transition-start-opacity": 1 } as CSSProperties

export function FaqBrowser({ title, items }: Props) {
  const [slideIdx, setSlideIdx] = useState(0)
  const [slideSeq, setSlideSeq] = useState(0)
  const [phase, setPhase] = useState<"idle" | "exiting" | "entering">("idle")
  const [hasInteracted, setHasInteracted] = useState(false)
  const exitTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const enterTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  useEffect(() => () => {
    clearTimeout(exitTimer.current)
    clearTimeout(enterTimer.current)
  }, [])

  const safeIdx = items.length ? slideIdx % items.length : 0
  const current = items[safeIdx]
  const imageSrc = current ? pickImage(current, safeIdx) : IMAGES[0]
  const numLabel = String(safeIdx + 1).padStart(2, "0")
  const clipSizeClass =
    safeIdx === 0
      ? " is-enlarged-01"
      : safeIdx === 1 || safeIdx === 3 || safeIdx === 4
        ? " is-enlarged"
        : ""

  function goToSlide(targetIdx: number) {
    if (items.length <= 1 || targetIdx < 0) return
    const nextIdx = targetIdx % items.length
    if (nextIdx === safeIdx && phase === "idle") return
    clearTimeout(exitTimer.current)
    clearTimeout(enterTimer.current)
    setHasInteracted(true)

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setSlideIdx(nextIdx)
      setSlideSeq((s) => s + 1)
      setPhase("idle")
      return
    }

    setPhase("exiting")
    exitTimer.current = setTimeout(() => {
      setSlideIdx(nextIdx)
      setSlideSeq((s) => s + 1)
      setPhase("entering")
      enterTimer.current = setTimeout(() => {
        setPhase("idle")
      }, ENTER_MS)
    }, EXIT_MS)
  }

  return (
    <section className="faq-gusto-band" aria-label="Panduan interaktif cara memesan">
      <h1 className="sr-only">{title}</h1>

      <div className="home-wrap">
        {current ? (
          <div className="faq-gusto-grid">
            <div className="faq-gusto-left">
              <div
                key={`copy-${current.id}-${safeIdx}`}
                className={`faq-gusto-copy${hasInteracted ? " is-animated" : ""}${phase === "exiting" ? " is-exiting" : ""}`}
              >
                <div className="faq-slide-mask">
                  <span className="faq-gusto-index faq-layer-1" style={TRANSITION_STYLE}>— {numLabel}</span>
                </div>
                <div className="faq-slide-mask">
                  <h2 className="faq-layer-1" style={TRANSITION_STYLE}>{current.question}</h2>
                </div>
                <div className="faq-slide-mask">
                  <div className="faq-gusto-detail faq-layer-2" style={TRANSITION_STYLE}>
                    <h3>{current.category || "Panduan Pemesanan"}</h3>
                    <p>{current.answer}</p>
                    <Link href="/produk" className="faq-gusto-link">
                      <span>Jelajahi Katalog Produk</span>
                      <ArrowRight size={15} aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </div>

              {items.length > 1 && (
                <div className="faq-gusto-controls">
                  <div className="faq-gusto-dots" role="tablist" aria-label="Pilih pertanyaan FAQ">
                    {items.map((item, i) => (
                      <button
                        key={item.id}
                        type="button"
                        role="tab"
                        aria-selected={i === safeIdx}
                        aria-label={`Pertanyaan ${i + 1}: ${item.question}`}
                        className={`faq-gusto-dot${i === safeIdx ? " is-active" : ""}`}
                        onClick={() => goToSlide(i)}
                      />
                    ))}
                  </div>

                  <div className="faq-gusto-arrows">
                    <button
                      type="button"
                      aria-label="Pertanyaan sebelumnya"
                      className="faq-gusto-arrow"
                      disabled={safeIdx === 0}
                      onClick={() => goToSlide(safeIdx - 1)}
                    >
                      <ArrowLeft size={16} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label="Pertanyaan berikutnya"
                      className="faq-gusto-arrow"
                      onClick={() => goToSlide(safeIdx + 1)}
                    >
                      <ArrowRight size={16} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="faq-gusto-stage" aria-hidden="true">
              <div
                key={`bg-${slideSeq}`}
                className={`faq-stage-bg-layer${phase === "exiting" ? " is-exiting" : phase === "entering" ? " is-entering" : ""}`}
              >
                <svg
                  className="faq-gusto-poly"
                  viewBox="0 0 440 420"
                  fill="none"
                >
                  <path
                    d="M375.7 145.0 Q391.6 160.2 386.2 181.6 L356.7 300.0 Q351.4 321.3 330.3 327.4 L213.0 361.0 Q191.8 367.1 176.0 351.8 L88.3 267.0 Q72.4 251.8 77.8 230.4 L107.3 112.0 Q112.6 90.7 133.7 84.6 L251.0 51.0 Q272.2 44.9 288.0 60.2 Z"
                    fill="#147bac"
                  />
                  <path
                    d="M327.8 111.5 Q347.6 121.2 349.2 143.1 L357.7 264.8 Q359.2 286.8 341.0 299.1 L239.8 367.3 Q221.6 379.6 201.8 370.0 L92.2 316.5 Q72.4 306.8 70.8 284.9 L62.3 163.2 Q60.8 141.2 79.0 128.9 L180.2 60.7 Q198.4 48.4 218.2 58.0 Z"
                    fill="#b8eae0"
                  />
                </svg>
              </div>

              <div className={`faq-gusto-figure-clip${clipSizeClass}`}>
                <div
                  key={`fig-${slideSeq}`}
                  style={TRANSITION_STYLE}
                  className={`faq-gusto-figure${phase === "exiting" ? " is-exiting" : phase === "entering" ? " is-entering" : ""}`}
                >
                  <Image
                    src={imageSrc}
                    alt=""
                    fill
                    priority
                    sizes="(max-width: 767px) 300px, 475px"
                  />
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="faq-empty">
            <h2>Belum ada FAQ yang ditampilkan</h2>
            <p>Informasi panduan pemesanan sedang diperbarui oleh pengelola.</p>
          </div>
        )}
      </div>
    </section>
  )
}
