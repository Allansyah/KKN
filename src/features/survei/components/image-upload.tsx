"use client"

import { createContext, useContext, useEffect, useRef, useState } from "react"
import Image from "next/image"
import { Camera, ImagePlus, Loader2, RefreshCw, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { uploadBlob } from "@/features/survei/offline/draft"
import { ambilFoto, fotoLokal, hapusFoto, simpanFoto } from "@/features/survei/offline/foto"
export type Uploaded = { key: string; url: string; altText: string }

/** Perkecil di perangkat supaya hemat kuota saat survei. Server tetap memeriksa dan mengodekan ulang. */
export async function compress(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file)
  const s = Math.min(1, 1600 / Math.max(bmp.width, bmp.height))
  const c = document.createElement("canvas")
  c.width = Math.round(bmp.width * s)
  c.height = Math.round(bmp.height * s)
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height)
  return new Promise((ok, gagal) => c.toBlob((b) => (b ? ok(b) : gagal(new Error("Gambar tidak dapat diproses"))), "image/jpeg", 0.85))
}

/** Aktif di formulir pendataan: foto disimpan di perangkat dulu, lalu diunggah bersama isiannya. */
export const PhotoQueue = createContext(false)

async function upload(file: File, antre: boolean): Promise<Uploaded> {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) throw new Error(`${file.name}: foto harus JPG, PNG, atau WebP.`)
  const kecil = await compress(file).catch(() => { throw new Error(`${file.name}: file rusak atau bukan gambar.`) })
  const tersimpan = antre ? await simpanFoto(kecil).catch(() => null) : null // memori HP penuh atau diblokir: unggah langsung
  return { ...(tersimpan ?? await uploadBlob(kecil)), altText: "" }
}

function Pratinjau({ foto, alt }: { foto: Uploaded; alt: string }) {
  const lokal = fotoLokal(foto.url)
  const [url, setUrl] = useState("")
  useEffect(() => {
    if (!lokal) return
    let buat = "", lepas = false
    void ambilFoto(foto.key).then((isi) => { if (isi && !lepas) setUrl(buat = URL.createObjectURL(isi)) }).catch(() => {})
    return () => { lepas = true; URL.revokeObjectURL(buat) }
  }, [foto.key, lokal])
  if (!lokal) return <Image src={foto.url} alt={alt} fill sizes="(max-width: 640px) 50vw, 240px" className="object-cover" />
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element -- berkas masih di perangkat */}
      {url && <img src={url} alt={alt} className="absolute inset-0 size-full object-cover" />}
      <span className="absolute inset-x-0 bottom-0 bg-navy px-2 py-1 text-xs font-semibold text-card">Belum terunggah</span>
    </>
  )
}

export function ImageUpload({ label, hint, value, onChange, max = 8, wide = false }: {
  label: string; hint?: string; value: Uploaded[]; max?: number; wide?: boolean
  /** Menerima fungsi pengubah agar unggahan paralel tidak saling menimpa. */
  onChange: (ubah: (lama: Uploaded[]) => Uploaded[]) => void
}) {
  const antre = useContext(PhotoQueue)
  const galeri = useRef<HTMLInputElement>(null)
  const kamera = useRef<HTMLInputElement>(null)
  const ganti = useRef<string | null>(null)
  const [sibuk, setSibuk] = useState(0)

  function terima(e: React.ChangeEvent<HTMLInputElement>) {
    const f = [...(e.target.files ?? [])]
    e.target.value = ""
    if (f.length) void pilih(f)
  }
  async function pilih(files: File[]) {
    const target = ganti.current
    ganti.current = null
    const muat = target ? files.slice(0, 1) : files.slice(0, max - value.length)
    if (!target && files.length > muat.length) toast.warning(`Maksimal ${max} foto. Sebagian tidak diunggah.`)
    setSibuk(muat.length)
    for (const f of muat) {
      try {
        const baru = await upload(f, antre)
        if (target) void hapusFoto(target)
        onChange((lama) => (target ? lama.map((i) => (i.key === target ? { ...baru, altText: i.altText } : i)) : [...lama, baru]))
      } catch (e) {
        toast.error((e as Error).message)
      }
      setSibuk((n) => n - 1)
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div><p className="text-sm font-semibold">{label}</p>{hint && <p className="text-sm text-muted-foreground">{hint}</p>}</div>
      {value.length > 0 && (
        <ul className={wide ? "grid grid-cols-1 gap-3 sm:max-w-lg" : "grid grid-cols-2 gap-3 sm:grid-cols-3"}>
          {value.map((i, n) => (
            <li key={i.key} className="overflow-hidden rounded-lg border bg-card">
              <div className={wide ? "relative aspect-[16/7] bg-accent" : "relative aspect-4/3 bg-accent"}><Pratinjau foto={i} alt={i.altText || `${label} ${n + 1}`} /></div>
              <Input
                aria-label={`Keterangan ${label} ${n + 1}`} placeholder="Keterangan foto" maxLength={120} value={i.altText}
                className="rounded-none border-x-0 shadow-none"
                onChange={(e) => onChange((lama) => lama.map((x) => (x.key === i.key ? { ...x, altText: e.target.value } : x)))}
              />
              <div className="flex">
                <Button type="button" variant="ghost" className="h-12 flex-1 rounded-none" disabled={sibuk > 0} onClick={() => { ganti.current = i.key; galeri.current?.click() }}><RefreshCw />Ganti</Button>
                <Button type="button" variant="ghost" size="icon-lg" className="size-12 rounded-none text-destructive" aria-label={`Hapus ${label} ${n + 1}`} onClick={() => { onChange((lama) => lama.filter((x) => x.key !== i.key)); if (fotoLokal(i.url)) void hapusFoto(i.key) }}><Trash2 /></Button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {sibuk > 0 && <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" />Memproses {sibuk} foto...</p>}
      {value.length < max && (
        <div className="flex gap-2">
          <Button type="button" variant="outline" size="xl" className="flex-1 pointer-fine:hidden" disabled={sibuk > 0} onClick={() => { ganti.current = null; kamera.current?.click() }}><Camera />Kamera</Button>
          <Button type="button" variant="outline" size="xl" className="pointer-coarse:flex-1" disabled={sibuk > 0} onClick={() => { ganti.current = null; galeri.current?.click() }}><ImagePlus /><span className="pointer-coarse:hidden">Tambah foto</span><span className="pointer-fine:hidden">Galeri</span></Button>
        </div>
      )}
      <input ref={galeri} type="file" accept="image/jpeg,image/png,image/webp" multiple={max > 1} className="hidden" aria-label={`Pilih ${label}`} onChange={terima} />
      <input ref={kamera} type="file" accept="image/jpeg" capture="environment" className="hidden" aria-label={`Ambil ${label} dengan kamera`} onChange={terima} />
    </div>
  )
}
