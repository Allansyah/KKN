"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { cn } from "cn"
import { LeafletMap } from "@/features/peta/components/map"
import type { Pin } from "@/features/peta/components/leaflet-map"

export function MapExplorer({ pins }: { pins: Pin[] }) {
  const [kategori, setKategori] = useState<string | null>(null)
  const tampil = useMemo(() => (kategori ? pins.filter((p) => p.category === kategori) : pins), [pins, kategori])
  const daftar = [...new Map(pins.map((p) => [p.category, p.color]))].sort((a, b) => a[0].localeCompare(b[0]))
  const tombol = (nama: string | null, warna?: string) => (
    <button
      key={nama ?? "semua"} type="button" aria-pressed={kategori === nama} onClick={() => setKategori(nama)}
      className={cn("inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-semibold", kategori === nama ? "border-biru bg-primary text-primary-foreground" : "bg-card hover:border-biru")}
    >{warna && <span className="size-3 rounded-full border border-card" style={{ background: warna }} aria-hidden />}{nama ?? "Semua kategori"}</button>
  )
  return (
    <>
      <div className="mb-4 flex flex-wrap gap-2">{tombol(null)}{daftar.map(([n, w]) => tombol(n, w))}</div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <LeafletMap pins={tampil} scroll className="rounded-xl border h-[70dvh] min-h-96" />
        <ul className="divide-y overflow-y-auto rounded-xl border bg-card lg:max-h-[65dvh]" data-lenis-prevent="" aria-label="Daftar usaha di peta">
          {tampil.map((p) => <li key={p.slug}><Link href={`/umkm/${p.slug}`} className="block p-4 hover:bg-accent"><span className="block font-semibold">{p.name}</span><span className="text-muted-foreground">{[p.category, p.address].filter(Boolean).join(", ")}</span></Link></li>)}
          {!tampil.length && <li className="p-4 text-sm text-muted-foreground">Belum ada usaha dengan lokasi yang dipublikasikan.</li>}
        </ul>
      </div>
    </>
  )
}
