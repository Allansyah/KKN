"use client"

import { useEffect, useRef, useState } from "react"
import Form from "next/form"
import Link from "next/link"
import { ArrowRight, Map, RotateCcw, Search, SlidersHorizontal, X } from "lucide-react"
import { query } from "@/components/list-tools"
import { rwOptions } from "@/features/master/wilayah"
import { KIND_LABEL } from "@/lib/labels"
import type { Filter } from "@/lib/search-params"

type Option = { value: string; label: string }
type Props = { filter: Filter; categories: Option[]; total: number; mapEnabled: boolean }

const STATUS: Option[] = [{ value: "open", label: "Sedang buka" }]
const KIND: Option[] = Object.entries(KIND_LABEL).map(([value, label]) => ({ value, label }))

/** Bar pencarian katalog. Filter tambahan ada di panel yang dibuka dari tombol ikon di sebelah tombol Cari. */
export function CatalogFilters({ filter, categories, total, mapEnabled }: Props) {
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
    { name: "kind", label: "Jenis penawaran", all: "Produk dan jasa", options: KIND },
  ]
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
  const without = (name: string) => "/umkm" + query(filter, { [name]: undefined, page: undefined })

  return <>
    <section className="catalog-hero"><div className="home-wrap">
      <h1>Katalog UMKM<span className="home-wide-only"> Medokan Semampir</span></h1>
      <div className="catalog-search" ref={wrap}>
        <Form action="/umkm" id="catalog-search" ref={form} role="search" replace scroll={false} onSubmit={() => clearTimeout(debounce.current)}>
          <Search size={19} aria-hidden="true" /><input name="q" ref={search} type="search" defaultValue={filter.q ?? ""} aria-label="Cari nama usaha, produk, atau RW" placeholder="Cari nama usaha, produk, atau RW..."
            onChange={() => { clearTimeout(debounce.current); debounce.current = setTimeout(submit, 350) }} />
          <button type="submit" className="catalog-submit">Cari</button>
          <button type="button" ref={toggle} className="catalog-filter-btn" aria-controls="catalog-filter" aria-expanded={open}
            aria-label={active.length ? `Filter, ${active.length} aktif` : "Filter"} onClick={() => setOpen(!open)}>
            <SlidersHorizontal size={18} aria-hidden="true" />
            {active.length > 0 && <span className="catalog-filter-badge" aria-hidden="true">{active.length}</span>}
          </button>
          <div className="catalog-filter" id="catalog-filter" role="group" aria-label="Filter katalog" hidden={!open}>
            <div className="catalog-filter-head">
              <p>Filter</p>
              <button type="button" aria-label="Tutup filter" onClick={() => { setOpen(false); toggle.current?.focus() }}><X size={18} aria-hidden="true" /></button>
            </div>
            {fields.map(f => <label key={f.name + (filter[f.name] ?? "")}>
              <span>{f.label}</span>
              <select name={f.name} defaultValue={filter[f.name] ?? ""} onChange={submit}>
                <option value="">{f.all}</option>
                {f.options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </label>)}
            <div className="catalog-filter-foot">
              <Link className="catalog-reset" href="/umkm" scroll={false} onClick={() => {
                clearTimeout(debounce.current)
                if (search.current) search.current.value = ""
              }}><RotateCcw size={15} aria-hidden="true" />Reset</Link>
              <button type="button" className="catalog-filter-done" onClick={() => { setOpen(false); toggle.current?.focus() }}>Selesai</button>
            </div>
          </div>
        </Form>
      </div>
    </div></section>
    <section className="catalog-bar" aria-label="Hasil pencarian"><div className="home-wrap">
      <p role="status" className="catalog-count">{total} usaha ditemukan</p>
      {active.length > 0 && <ul className="catalog-active" aria-label="Filter aktif">
        {active.map(a => <li key={a.name}><Link href={without(a.name)} scroll={false} aria-label={`Hapus filter ${a.label}`}>{a.label}<X size={14} aria-hidden="true" /></Link></li>)}
      </ul>}
      {mapEnabled && <Link className="catalog-map-link" href="/peta"><Map size={15} aria-hidden="true" />Lihat Peta Sebaran<ArrowRight size={14} aria-hidden="true" /></Link>}
    </div></section>
  </>
}
