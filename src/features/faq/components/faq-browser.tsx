"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import { ArrowRight, ChevronDown, RotateCcw, Search, SearchX, SlidersHorizontal, Store, X } from "lucide-react"
import type { FaqItem } from "@/features/faq/faq.schema"
import "@/features/publik/components/directory/catalog.css"

type Props = {
  title: string
  subtitle: string
  items: FaqItem[]
}

export function FaqBrowser({ title, subtitle, items }: Props) {
  const [query, setQuery] = useState("")
  const [topic, setTopic] = useState("")
  const [draftTopic, setDraftTopic] = useState("")
  const [open, setOpen] = useState(false)
  const wrap = useRef<HTMLDivElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)

  const topics = useMemo(
    () => Array.from(new Set(items.map((item) => item.category.trim()).filter(Boolean))),
    [items],
  )

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return items.filter((item) => {
      const matchTopic = !topic || item.category.trim() === topic
      const matchQuery = !q || item.question.toLowerCase().includes(q) || item.answer.toLowerCase().includes(q)
      return matchTopic && matchQuery
    })
  }, [items, query, topic])

  useEffect(() => {
    if (!open) return
    const outside = (e: PointerEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false) }
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false)
        toggle.current?.focus()
      }
    }
    document.addEventListener("pointerdown", outside)
    document.addEventListener("keydown", esc)
    return () => {
      document.removeEventListener("pointerdown", outside)
      document.removeEventListener("keydown", esc)
    }
  }, [open])

  const activeCount = topic ? 1 : 0

  return (
    <>
      <section className="catalog-hero">
        <div className="home-wrap">
          <div>
            <h1>{title}</h1>
            {subtitle && <p className="home-wide-only faq-hero-subtitle">{subtitle}</p>}
          </div>

          <div className="catalog-search" ref={wrap}>
            <form
              id="catalog-search"
              role="search"
              onSubmit={(e) => {
                e.preventDefault()
                setQuery(searchRef.current?.value ?? "")
              }}
            >
              <Search size={19} aria-hidden="true" />
              <input
                ref={searchRef}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label="Cari pertanyaan cara memesan"
                placeholder="Cari pertanyaan cara memesan..."
              />
              <button type="submit" className="catalog-submit">Cari</button>
              <button
                type="button"
                ref={toggle}
                className="catalog-filter-btn"
                aria-controls="faq-filter-panel"
                aria-expanded={open}
                aria-label={activeCount ? `Filter, ${activeCount} aktif` : "Filter"}
                onClick={() => {
                  setDraftTopic(topic)
                  setOpen(!open)
                }}
              >
                <SlidersHorizontal size={18} aria-hidden="true" />
                {activeCount > 0 && <span className="catalog-filter-badge" aria-hidden="true">{activeCount}</span>}
              </button>
            </form>

            {open && (
              <form
                className="catalog-filter"
                id="faq-filter-panel"
                aria-label="Filter FAQ"
                onSubmit={(e) => {
                  e.preventDefault()
                  setTopic(draftTopic)
                  setOpen(false)
                  toggle.current?.focus()
                }}
              >
                <div className="catalog-filter-head">
                  <p>Filter</p>
                  <button
                    type="button"
                    aria-label="Tutup filter"
                    onClick={() => {
                      setOpen(false)
                      toggle.current?.focus()
                    }}
                  >
                    <X size={18} aria-hidden="true" />
                  </button>
                </div>

                <label>
                  <span>Topik pertanyaan</span>
                  <select value={draftTopic} onChange={(e) => setDraftTopic(e.target.value)}>
                    <option value="">Semua topik</option>
                    {topics.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </label>

                <div className="catalog-filter-foot">
                  <button
                    type="button"
                    className="catalog-reset"
                    onClick={() => {
                      setTopic("")
                      setDraftTopic("")
                      setQuery("")
                      setOpen(false)
                      toggle.current?.focus()
                    }}
                  >
                    <RotateCcw size={15} aria-hidden="true" />
                    Reset
                  </button>
                  <button type="submit" className="catalog-filter-done">Terapkan filter</button>
                </div>
              </form>
            )}
          </div>
        </div>
      </section>

      <section className="catalog-bar" aria-label="Hasil pencarian FAQ">
        <div className="home-wrap">
          <p role="status" className="catalog-count">{filtered.length} pertanyaan ditemukan</p>
          {topic && (
            <ul className="catalog-active" aria-label="Filter aktif">
              <li>
                <button
                  type="button"
                  className="faq-chip-clear"
                  aria-label={`Hapus filter ${topic}`}
                  onClick={() => setTopic("")}
                >
                  {topic}
                  <X size={14} aria-hidden="true" />
                </button>
              </li>
            </ul>
          )}
          <Link className="catalog-map-link" href="/produk">
            <Store size={15} aria-hidden="true" />
            Lihat Katalog Produk
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>
      </section>

      <section className="home-wrap faq-results" aria-label="Daftar pertanyaan FAQ">
        {items.length === 0 ? (
          <div className="faq-empty">
            <h2>Belum ada FAQ yang ditampilkan</h2>
            <p>Informasi panduan pemesanan sedang diperbarui oleh pengelola.</p>
          </div>
        ) : filtered.length > 0 ? (
          <div className="faq-list">
            {filtered.map((item) => (
              <details key={item.id} open={item.isExpanded || query.trim().length > 0} className="faq-item">
                <summary>
                  <div className="faq-item-head">
                    {item.category && <span className="faq-item-cat">{item.category}</span>}
                    <span className="faq-item-q">{item.question}</span>
                  </div>
                  <ChevronDown size={19} className="faq-chevron" aria-hidden="true" />
                </summary>
                <div className="faq-item-body">
                  <p>{item.answer}</p>
                </div>
              </details>
            ))}
          </div>
        ) : (
          <div className="faq-empty">
            <SearchX size={32} aria-hidden="true" />
            <h2>Pertanyaan tidak ditemukan</h2>
            <p>Coba kata kunci lain atau atur ulang filter topik pertanyaan.</p>
            <button
              type="button"
              className="faq-reset-btn"
              onClick={() => { setQuery(""); setTopic("") }}
            >
              Reset Semua Filter
            </button>
          </div>
        )}
      </section>
    </>
  )
}
