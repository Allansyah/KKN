"use client"

import { useRef, useState } from "react"
import Image from "next/image"
import { Check, ImagePlus, Loader2, MapPin, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { compress } from "@/features/survei/components/image-upload"
import { uploadBlob } from "@/features/survei/offline/draft"
import { Modal, Simpan, useSave } from "@/components/admin/modal"
import { CheckRow, FieldShell } from "@/components/form/fields"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { saveCategory, saveRwDescription, saveScale } from "@/features/master/master.actions"

const CATEGORY_PALETTE = [
  { hex: "#296199", name: "Biru Medokan" },
  { hex: "#002555", name: "Biru Navy" },
  { hex: "#15803D", name: "Hijau Daun" },
  { hex: "#C2410C", name: "Oranye Kuliner" },
  { hex: "#0F766E", name: "Toska" },
  { hex: "#6D28D9", name: "Ungu Kreatif" },
  { hex: "#B91C1C", name: "Merah Bata" },
  { hex: "#92400E", name: "Cokelat Kriya" },
  { hex: "#BE185D", name: "Magenta" },
  { hex: "#3730A3", name: "Nila" },
] as const

function pickDefaultColor(usedColors: string[]): string {
  const used = new Set(usedColors.map((c) => c.toUpperCase()))
  const unused = CATEGORY_PALETTE.find((p) => !used.has(p.hex.toUpperCase()))
  if (unused) return unused.hex
  return CATEGORY_PALETTE[usedColors.length % CATEGORY_PALETTE.length].hex
}

type Kategori = Parameters<typeof saveCategory>[0]

export function CategoryDialog({
  value,
  coverUrl = null,
  usedColors = [],
  children,
}: {
  value?: Kategori
  /** Sampul yang sedang tampil di beranda (unggahan atau gambar bawaan). */
  coverUrl?: string | null
  usedColors?: string[]
  children: React.ReactNode
}) {
  return (
    <Modal title={value ? "Edit kategori" : "Tambah kategori"} trigger={children}>
      {(t) => <CategoryForm awal={value} coverUrl={coverUrl} usedColors={usedColors} tutup={t} />}
    </Modal>
  )
}

function CategoryForm({
  awal,
  coverUrl,
  usedColors,
  tutup,
}: {
  awal?: Kategori
  coverUrl: string | null
  usedColors: string[]
  tutup: () => void
}) {
  const [d, setD] = useState<Kategori>(
    () =>
      awal ?? {
        id: null,
        name: "",
        description: "",
        color: pickDefaultColor(usedColors),
        isActive: true,
        coverKey: "",
      },
  )
  const { sibuk, jalan } = useSave(tutup)
  const [unggah, setUnggah] = useState(false)
  const [sampulBaru, setSampulBaru] = useState<string | null>(null)

  const currentUpper = d.color.toUpperCase()
  const inPalette = CATEGORY_PALETTE.some((p) => p.hex.toUpperCase() === currentUpper)
  const swatches = inPalette
    ? CATEGORY_PALETTE
    : [{ hex: d.color, name: "Warna Tersimpan" }, ...CATEGORY_PALETTE]
  const activeSwatch = swatches.find((p) => p.hex.toUpperCase() === currentUpper)
  const usedSet = new Set(
    usedColors
      .filter((c) => !awal || c.toUpperCase() !== awal.color.toUpperCase())
      .map((c) => c.toUpperCase()),
  )

  return (
    <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); if (!unggah) jalan(() => saveCategory(d)) }}>
      <FieldShell id="k-nama" label="Nama">
        <Input
          id="k-nama"
          required
          maxLength={60}
          placeholder="Contoh: Kuliner & Makanan"
          value={d.name}
          onChange={(e) => setD({ ...d, name: e.target.value })}
        />
      </FieldShell>

      <FieldShell id="k-desk" label="Deskripsi">
        <Textarea
          id="k-desk"
          maxLength={200}
          placeholder="Penjelasan singkat jenis usaha dalam kategori ini (opsional)"
          value={d.description}
          onChange={(e) => setD({ ...d, description: e.target.value })}
        />
      </FieldShell>

      <div className="flex flex-col gap-2.5">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-sm font-semibold text-foreground">Warna Pin &amp; Kartu Kategori</span>
          <span className="text-xs font-medium text-muted-foreground">
            {activeSwatch?.name ?? d.color}
            {!awal && " (dipilih otomatis)"}
          </span>
        </div>

        {/* Bulatan Palet Warna Siap Pakai */}
        <div role="radiogroup" aria-label="Pilih warna kategori" className="flex flex-wrap items-center gap-2.5">
          {swatches.map((item) => {
            const selected = item.hex.toUpperCase() === currentUpper
            const alreadyUsed = usedSet.has(item.hex.toUpperCase())
            return (
              <button
                key={item.hex}
                type="button"
                role="radio"
                aria-checked={selected}
                aria-label={`${item.name}${alreadyUsed ? " (sudah dipakai kategori lain)" : ""}`}
                title={`${item.name}${alreadyUsed ? " · Sudah dipakai kategori lain" : ""}`}
                onClick={() => setD({ ...d, color: item.hex })}
                style={{ backgroundColor: item.hex }}
                className={`relative grid size-8 cursor-pointer place-items-center rounded-full text-white transition-transform focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#296199] ${
                  selected
                    ? "scale-110 ring-2 ring-[#002555] ring-offset-2"
                    : "hover:scale-105 opacity-90 hover:opacity-100"
                }`}
              >
                {selected ? (
                  <Check className="size-4 stroke-[2.75]" aria-hidden="true" />
                ) : alreadyUsed ? (
                  <span className="size-1.5 rounded-full bg-white/65" aria-hidden="true" />
                ) : null}
              </button>
            )
          })}
        </div>

        {/* Pratinjau Langsung Pin Peta & Kartu Beranda */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#d5d8e2] bg-[#f4f6fa] px-3.5 py-2.5">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#c4c6d1] bg-white px-2.5 py-1 text-xs font-semibold text-[#1a1b1f] shadow-2xs">
              <span
                className="size-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: d.color }}
                aria-hidden="true"
              />
              <span className="max-w-[150px] truncate">{d.name.trim() || "Nama Kategori"}</span>
            </span>
            <span
              className="inline-grid size-6 place-items-center rounded-full text-white shadow-2xs"
              style={{ backgroundColor: d.color }}
              aria-hidden="true"
            >
              <MapPin className="size-3.5" />
            </span>
          </div>

          <span
            className="inline-flex items-center rounded-lg px-2.5 py-1 text-xs font-semibold text-white shadow-2xs"
            style={{ backgroundColor: d.color }}
          >
            Kartu Beranda
          </span>
        </div>
      </div>

      <SampulKategori
        url={d.coverKey === (awal?.coverKey ?? "") ? coverUrl : sampulBaru}
        bawaan={!d.coverKey && !!coverUrl && d.coverKey === (awal?.coverKey ?? "")}
        warna={d.color}
        sibuk={unggah}
        pilih={async (file) => {
          if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) { toast.error("Foto harus JPG, PNG, atau WebP."); return }
          setUnggah(true)
          try {
            const r = await uploadBlob(await compress(file))
            setSampulBaru(r.url)
            setD((x) => ({ ...x, coverKey: r.key }))
          } catch (e) {
            toast.error(e instanceof Error ? e.message : "Foto gagal diunggah.")
          } finally { setUnggah(false) }
        }}
        hapus={() => { setSampulBaru(null); setD((x) => ({ ...x, coverKey: "" })) }}
      />

      <CheckRow
        label="Aktif (bisa dipilih di formulir)"
        checked={d.isActive}
        onChange={(isActive) => setD({ ...d, isActive })}
      />
      <Simpan sibuk={sibuk} />
    </form>
  )
}

/** Foto sampul kartu kategori di beranda. Tanpa sampul, kartu memakai warna kategori. */
function SampulKategori({ url, bawaan, warna, sibuk, pilih, hapus }: {
  url: string | null; bawaan: boolean; warna: string; sibuk: boolean
  pilih: (file: File) => void; hapus: () => void
}) {
  const input = useRef<HTMLInputElement>(null)
  return (
    <div className="flex flex-col gap-2.5">
      <span className="text-sm font-semibold text-foreground">Foto sampul di beranda</span>
      <div className="flex items-center gap-3.5">
        <div className="relative grid aspect-4/3 w-32 shrink-0 place-items-center overflow-hidden rounded-lg text-white" style={{ backgroundColor: warna }}>
          {url ? <Image src={url} alt="" fill sizes="128px" className="object-cover" /> : <ImagePlus className="size-6 opacity-80" aria-hidden="true" />}
          {sibuk && <span className="absolute inset-0 grid place-items-center bg-black/45"><Loader2 className="size-5 animate-spin" aria-label="Mengunggah" /></span>}
        </div>
        <div className="flex min-w-0 flex-col gap-2">
          <p className="text-xs text-muted-foreground">
            {bawaan ? "Memakai gambar bawaan. " : url ? "" : "Belum ada sampul, kartu memakai warna kategori. "}
            Foto mendatar (4:3), JPG/PNG/WebP. Diperkecil otomatis.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" size="sm" disabled={sibuk} onClick={() => input.current?.click()}><ImagePlus />{url && !bawaan ? "Ganti foto" : "Unggah foto"}</Button>
            {url && !bawaan && <Button type="button" variant="ghost" size="sm" className="text-destructive" disabled={sibuk} onClick={hapus}><Trash2 />Hapus</Button>}
          </div>
        </div>
        <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" tabIndex={-1} aria-hidden="true"
          onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) pilih(f) }} />
      </div>
    </div>
  )
}

type Skala = Parameters<typeof saveScale>[0]
export function ScaleDialog({ value, children }: { value?: Skala; children: React.ReactNode }) {
  return <Modal title={value ? "Edit skala usaha" : "Tambah skala usaha"} trigger={children}>{(t) => <ScaleForm awal={value} tutup={t} />}</Modal>
}
function ScaleForm({ awal, tutup }: { awal?: Skala; tutup: () => void }) {
  const [d, setD] = useState<Skala>(awal ?? { id: null, name: "", description: "", isActive: true })
  const { sibuk, jalan } = useSave(tutup)
  return (
    <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); jalan(() => saveScale(d)) }}>
      <FieldShell id="s-nama" label="Nama"><Input id="s-nama" required maxLength={40} value={d.name} onChange={(e) => setD({ ...d, name: e.target.value })} /></FieldShell>
      <FieldShell id="s-desk" label="Kriteria" hint="Tampil sebagai petunjuk untuk petugas saat memilih skala."><Textarea id="s-desk" maxLength={300} value={d.description} onChange={(e) => setD({ ...d, description: e.target.value })} /></FieldShell>
      <CheckRow label="Aktif (bisa dipilih di formulir)" checked={d.isActive} onChange={(isActive) => setD({ ...d, isActive })} />
      <Simpan sibuk={sibuk} />
    </form>
  )
}

export function RwDialog({ rw, description, children }: { rw: string; description: string; children: React.ReactNode }) {
  return <Modal title={`Ubah RW ${rw}`} trigger={children}>{close =>
    <RwForm rw={rw} description={description} close={close} />
  }</Modal>
}
function RwForm({ rw, description, close }: { rw: string; description: string; close: () => void }) {
  const { sibuk, jalan } = useSave(close)
  return <form className="grid gap-4" onSubmit={event => {
    event.preventDefault()
    const text = String(new FormData(event.currentTarget).get("description") ?? "")
    jalan(() => saveRwDescription(rw, text))
  }}>
    <FieldShell label="Keterangan wilayah" id="rw-description">
      <Textarea id="rw-description" name="description" maxLength={200} defaultValue={description} />
    </FieldShell>
    <Simpan sibuk={sibuk} />
  </form>
}
