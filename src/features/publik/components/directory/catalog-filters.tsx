"use client"

import { useEffect, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import Form from "next/form"
import Link from "next/link"
import { ArrowRight, Map, RotateCcw, Search, SlidersHorizontal, Store, X } from "lucide-react"
import { query } from "@/components/list-tools"
import { rwOptions } from "@/features/master/wilayah"
import { KIND_LABEL } from "@/lib/labels"
import type { Filter } from "@/lib/search-params"

import "./catalog.css"

type Option = { value: string; label: string }
type Props = { filter: Filter; categories: Option[]; total: number; path: "/umkm" | "/produk" | "/peta"; mapEnabled?: boolean }

const STATUS: Option[] = [{ value: "open", label: "Sedang buka" }]
const KIND: Option[] = Object.entries(KIND_LABEL).map(([value, label]) => ({ value, label }))

/** Bar pencarian katalog. Filter tambahan ada di panel yang dibuka dari tombol ikon di sebelah tombol Cari. */
export function CatalogFilters({ filter, categories, total, path, mapEnabled }: Props) {
  const products = path === "/produk"
  const map = path === "/peta"
  const searchLabel = {
    "/produk": "Cari produk, warung, atau RW",
    "/umkm": "Cari nama usaha, produk, atau RW",
    "/peta": "Cari nama usaha, jalan, atau RW",
  }[path]
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const form = useRef<HTMLFormElement>(null)
  const search = useRef<HTMLInputElement>(null)
  const wrap = useRef<HTMLDivElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)
  const debounce = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  const fields: { name: string; label: string; all: string; options: Option[] }[] = [
    { name: "category", label: "Kategori usaha", all: "Semua kategori", options: categories },
    { name: "area", label: "Wilayah RW", all: "Semua RW", options: rwOptions },
    { name: "status", label: "Status buka", all: "Semua status", options: STATUS },
  ]
  if (!map) fields.push({ name: "kind", label: "Jenis penawaran", all: "Produk dan jasa", options: KIND })
  if (products) fields.push({ name: "featured", label: "Produk unggulan", all: "Semua produk", options: [{ value: "1", label: "Hanya unggulan" }] })
  const active = fields.flatMap(f => {
    const o = f.options.find(x => x.value === filter[f.name])
    return o ? [{ name: f.name, label: o.label }] : []
  })

  useEffect(() => () => clearTimeout(debounce.current), [])
  useEffect(() => {
    if (search.current && document.activeElement !== search.current) search.current.value = filter.q ?? ""
  }, [filter.q])
  // Panel tertutup saat klik di luar atau menekan Escape, lalu fokus kembali ke tombol filter.
  useEffect(() => {
    if (!open) return
    const outside = (e: PointerEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false) }
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); toggle.current?.focus() } }
    document.addEventListener("pointerdown", outside)
    document.addEventListener("keydown", esc)
    return () => { document.removeEventListener("pointerdown", outside); document.removeEventListener("keydown", esc) }
  }, [open])

  function submit() {
    clearTimeout(debounce.current)
    form.current?.requestSubmit()
  }
  const without = (name: string) => path + query(filter, { [name]: undefined, page: undefined })

  return <>
    <section className="catalog-hero"><div className="home-wrap">
      <div>
        <h1>{map ? "Peta Sebaran UMKM" : <>{products ? "Katalog Produk" : "Katalog UMKM"}<span className="home-wide-only">{products ? " Lokal" : " Medokan Semampir"}</span></>}</h1>
        {products && <p className="home-wide-only products-subtitle">Temukan produk unggulan langsung dari pelaku UMKM Medokan Semampir.</p>}
      </div>
      <div className="catalog-search" ref={wrap}>
        <Form action={path} id="catalog-search" ref={form} role="search" replace scroll={false} onSubmit={() => clearTimeout(debounce.current)}>
          <Search size={19} aria-hidden="true" /><input name="q" ref={search} type="search" defaultValue={filter.q ?? ""} aria-label={searchLabel} placeholder={searchLabel + "..."}
            onChange={() => { clearTimeout(debounce.current); debounce.current = setTimeout(submit, 350) }} />
          {fields.map(f => filter[f.name] && <input key={f.name} type="hidden" name={f.name} value={filter[f.name]} />)}
          <button type="submit" className="catalog-submit">Cari</button>
          <button type="button" ref={toggle} className="catalog-filter-btn" aria-controls="catalog-filter" aria-expanded={open}
            aria-label={active.length ? `Filter, ${active.length} aktif` : "Filter"} onClick={() => setOpen(!open)}>
            <SlidersHorizontal size={18} aria-hidden="true" />
            {active.length > 0 && <span className="catalog-filter-badge" aria-hidden="true">{active.length}</span>}
          </button>
        </Form>
        {open && <form className="catalog-filter" id="catalog-filter" aria-label="Filter katalog" onSubmit={e => {
          e.preventDefault()
          clearTimeout(debounce.current)
          const selected = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>
          router.replace(path + query({ ...selected, q: search.current?.value.trim() }), { scroll: false })
          setOpen(false)
          toggle.current?.focus()
        }}>
            <div className="catalog-filter-head">
              <p>Filter</p>
              <button type="button" aria-label="Tutup filter" onClick={() => { setOpen(false); toggle.current?.focus() }}><X size={18} aria-hidden="true" /></button>
            </div>
            {fields.map(f => <label key={f.name + (filter[f.name] ?? "")}>
              <span>{f.label}</span>
              <select name={f.name} defaultValue={filter[f.name] ?? ""}>
                <option value="">{f.all}</option>
                {f.options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </label>)}
            <div className="catalog-filter-foot">
              <Link className="catalog-reset" href={path} scroll={false} onClick={() => {
                clearTimeout(debounce.current)
                if (search.current) search.current.value = ""
                setOpen(false)
                toggle.current?.focus()
              }}><RotateCcw size={15} aria-hidden="true" />Reset</Link>
              <button type="submit" className="catalog-filter-done">Terapkan filter</button>
            </div>
        </form>}
      </div>
    </div></section>
    <section className="catalog-bar" aria-label="Hasil pencarian"><div className="home-wrap">
      <p role="status" className="catalog-count">{total} {products ? "produk" : "usaha"} ditemukan</p>
      {active.length > 0 && <ul className="catalog-active" aria-label="Filter aktif">
        {active.map(a => <li key={a.name}><Link href={without(a.name)} scroll={false} aria-label={`Hapus filter ${a.label}`}>{a.label}<X size={14} aria-hidden="true" /></Link></li>)}
      </ul>}
      {products && <Link className="catalog-map-link" href="/umkm"><Store size={15} aria-hidden="true" />Lihat Katalog UMKM<ArrowRight size={14} aria-hidden="true" /></Link>}
      {mapEnabled && <Link className="catalog-map-link" href="/peta"><Map size={15} aria-hidden="true" />Lihat Peta Sebaran<ArrowRight size={14} aria-hidden="true" /></Link>}
    </div></section>
  </>
}
