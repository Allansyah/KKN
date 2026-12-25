"use client"

import { useEffect, useRef, useState } from "react"
import Form from "next/form"
import Link from "next/link"
import { ArrowRight, Check, Map, RotateCcw, Search, SlidersHorizontal } from "lucide-react"
import { rwOptions } from "@/features/master/wilayah"
import { KIND_LABEL } from "@/lib/labels"
import type { Filter } from "@/lib/search-params"

type Option = { value: string; label: string }
type Props = { filter: Filter; categories: Option[]; total: number; mapEnabled: boolean }

export function CatalogFilters({ filter, categories, total, mapEnabled }: Props) {
  const [expanded, setExpanded] = useState(!!(filter.area || filter.status || filter.kind))
  const form = useRef<HTMLFormElement>(null)
  const search = useRef<HTMLInputElement>(null)
  const debounce = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  useEffect(() => () => clearTimeout(debounce.current), [])
  useEffect(() => {
    if (search.current && document.activeElement !== search.current) search.current.value = filter.q ?? ""
  }, [filter.q])

  function submit() {
    clearTimeout(debounce.current)
    form.current?.requestSubmit()
  }
  function select(name: string, label: string, placeholder: string, options: Option[]) {
    return <select key={name + (filter[name] ?? "")} name={name} aria-label={label} form="catalog-search" defaultValue={filter[name] ?? ""} onChange={submit}>
      <option value="">{placeholder}</option>
      {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  }

  return <>
    <section className="catalog-hero"><div className="home-wrap">
      <h1>Katalog UMKM<span className="home-wide-only"> Medokan Semampir</span></h1>
      <Form action="/umkm" id="catalog-search" ref={form} role="search" replace scroll={false} onSubmit={() => clearTimeout(debounce.current)}>
        <Search size={19} /><input name="q" ref={search} type="search" defaultValue={filter.q ?? ""} aria-label="Cari nama usaha, produk, atau RW" placeholder="Cari nama usaha, produk, atau RW..."
          onChange={() => { clearTimeout(debounce.current); debounce.current = setTimeout(submit, 350) }} />
        <button type="submit">Cari</button>
      </Form>
    </div></section>
    <section className="catalog-explore" aria-labelledby="catalog-explore-title"><div className="home-wrap">
      <h2 id="catalog-explore-title">Jelajahi UMKM</h2>
      <p>Pilih kategori usaha yang ingin Anda lihat.</p>
      <fieldset key={filter.category ?? ""} className="catalog-pills">
        <legend className="sr-only">Kategori usaha</legend>
        {[{ value: "", label: "Semua" }, ...categories].map(category => <label key={category.value}>
          <input className="sr-only" type="radio" name="category" form="catalog-search" value={category.value}
            defaultChecked={(filter.category ?? "") === category.value} onChange={submit} />
          <span><Check size={16} aria-hidden="true" />{category.label}</span>
        </label>)}
      </fieldset>
      <p role="status" className="catalog-count">{total} usaha ditemukan</p>
    </div></section>
    <section className="catalog-tools" aria-label="Filter tambahan"><div className="home-wrap">
      <button type="button" aria-controls="catalog-more" aria-expanded={expanded} className="catalog-toggle" onClick={() => setExpanded(!expanded)}>
        <SlidersHorizontal size={15} />Filter lainnya
      </button>
      {mapEnabled && <Link className="catalog-map-link" href="/peta"><Map size={15} />Lihat Peta Sebaran<ArrowRight size={14} /></Link>}
      <div className="catalog-more" id="catalog-more" hidden={!expanded}>
        {select("area", "Wilayah RW", "Semua RW", rwOptions)}
        {select("status", "Status buka", "Semua status", [{ value: "open", label: "Sedang buka" }])}
        {select("kind", "Jenis penawaran", "Semua jenis", Object.entries(KIND_LABEL).map(([value, label]) => ({ value, label })))}
        <Link className="catalog-reset" href="/umkm" scroll={false} onClick={() => {
          clearTimeout(debounce.current)
          if (search.current) search.current.value = ""
        }}><RotateCcw size={15} />Reset</Link>
      </div>
    </div></section>
  </>
}
