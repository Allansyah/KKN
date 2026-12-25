"use client"

import { useRef, useState, useTransition } from "react"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { Check, ImageOff, ImagePlus, Loader2, RefreshCw, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { compress } from "@/features/survei/components/image-upload"
import { setBannerAction } from "@/features/umkm/umkm.actions"

export type BannerCandidate = {
  key: string
  url: string
  label: string
}

async function unggah(file: File): Promise<string> {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) throw new Error("Foto harus JPG, PNG, atau WebP.")
  const kecil = await compress(file).catch(() => { throw new Error("File rusak atau bukan gambar.") })
  const form = new FormData()
  form.set("file", new File([kecil], "banner.jpg", { type: "image/jpeg" }))
  const res = await fetch("/api/admin/foto", { method: "POST", body: form }).catch(() => { throw new Error("Koneksi terputus. Coba lagi.") })
  const isi = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(isi.error ?? "Foto gagal diunggah.")
  return isi.key as string
}

/** Banner lebar di atas halaman profil publik & sampul kartu katalog. Tersimpan langsung dan dapat diganti kapan saja. */
export function BannerEditor({
  umkmId,
  url,
  currentKey = null,
  fallbackUrl = null,
  businessName,
  subtitle,
  candidates = [],
  editable,
  shared,
}: {
  umkmId: string
  url: string | null
  currentKey?: string | null
  fallbackUrl?: string | null
  businessName?: string
  subtitle?: string
  candidates?: BannerCandidate[]
  editable: boolean
  shared: boolean
}) {
  const router = useRouter()
  const input = useRef<HTMLInputElement>(null)
  const [sibuk, mulai] = useTransition()
  const [unggahan, setUnggahan] = useState(false)

  function simpan(key: string | null, pesan: string) {
    mulai(async () => {
      const r = await setBannerAction(umkmId, key).catch(() => ({ ok: false as const, error: "Koneksi terputus. Coba lagi." }))
      if (!r.ok) {
        toast.error(r.error)
        return
      }
      toast.success(pesan)
      router.refresh()
    })
  }

  async function pilih(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ""
    if (!file) return
    setUnggahan(true)
    try {
      simpan(await unggah(file), url ? "Banner UMKM berhasil diganti." : "Banner UMKM berhasil dipasang.")
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setUnggahan(false)
    }
  }

  const proses = sibuk || unggahan
  const previewUrl = url ?? fallbackUrl

  return (
    <div className="flex flex-col gap-3.5">
      {/* Pratinjau menyerupai header halaman profil publik */}
      <div className="relative aspect-[16/6] min-h-[150px] overflow-hidden rounded-xl border bg-[#002555]">
        {previewUrl ? (
          <>
            <Image
              src={previewUrl}
              alt="Pratinjau banner profil"
              fill
              sizes="(max-width: 1024px) 100vw, 680px"
              className="object-cover"
            />
            <div
              className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/60 to-black/35"
              aria-hidden="true"
            />
          </>
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-gradient-to-r from-[#002555] to-[#1b3b6f] px-4 text-center text-sm text-white/80">
            <ImageOff className="size-6" aria-hidden="true" />
            <span>Belum ada foto banner. Halaman profil memakai latar biru standar.</span>
          </div>
        )}

        <div className="relative z-10 flex h-full flex-col justify-between p-4 text-white">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold backdrop-blur-xs">
              Pratinjau Tampilan Publik
            </span>
            <span
              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                url ? "bg-[#dcfce7] text-[#14532d]" : fallbackUrl ? "bg-[#dbeafe] text-[#084d85]" : "bg-white/20 text-white"
              }`}
            >
              {url ? "Banner Khusus Aktif" : fallbackUrl ? "Otomatis dari Foto Usaha" : "Latar Standar"}
            </span>
          </div>

          {businessName && (
            <div className="max-w-lg">
              <p className="truncate text-lg font-bold leading-snug text-white drop-shadow-xs">{businessName}</p>
              {subtitle && <p className="truncate text-xs text-white/85">{subtitle}</p>}
            </div>
          )}
        </div>

        {proses && (
          <div className="absolute inset-0 z-20 grid place-items-center bg-white/75">
            <Loader2 className="size-6 animate-spin text-[#296199]" aria-label="Menyimpan banner" />
          </div>
        )}
      </div>

      <p className="text-xs text-muted-foreground">
        Foto lanskap lebar (disarankan 1600 × 600 px) tampil sebagai latar atas halaman profil UMKM dan sampul kartu katalog.
        {!shared && (
          <strong className="mt-1 block font-semibold text-amber-900">
            Pemilik belum menyetujui tampilan foto usaha, sehingga banner belum terlihat di halaman publik.
          </strong>
        )}
      </p>

      {editable && (
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" variant="outline" disabled={proses} onClick={() => input.current?.click()}>
              {url ? <RefreshCw /> : <ImagePlus />}
              {url ? "Ganti Banner" : "Unggah Banner"}
            </Button>
            {url && (
              <Button
                type="button"
                variant="ghost"
                className="text-destructive"
                disabled={proses}
                onClick={() => simpan(null, "Banner khusus dihapus.")}
              >
                <Trash2 />
                Hapus Banner
              </Button>
            )}
            <input
              ref={input}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              aria-label="Pilih foto banner"
              onChange={pilih}
            />
          </div>

          {candidates.length > 0 && (
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-muted-foreground">
                Atau pilih cepat dari foto dokumentasi usaha:
              </span>
              <div className="flex flex-wrap gap-2">
                {candidates.map((c) => {
                  const active = currentKey === c.key
                  return (
                    <button
                      key={c.key}
                      type="button"
                      disabled={proses || active}
                      title={`Gunakan ${c.label} sebagai banner`}
                      onClick={() => simpan(c.key, `${c.label} dijadikan banner profil.`)}
                      className={`group relative h-12 w-20 overflow-hidden rounded-lg border transition ${
                        active
                          ? "border-2 border-[#002555] ring-2 ring-[#8dbffd]"
                          : "border-slate-300 hover:border-[#296199]"
                      }`}
                    >
                      <Image src={c.url} alt={c.label} fill sizes="80px" className="object-cover" />
                      {active && (
                        <span className="absolute inset-0 grid place-items-center bg-[#002555]/55 text-white">
                          <Check className="size-4" aria-hidden="true" />
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
