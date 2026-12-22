"use client"

import { useState } from "react"
import { Loader2, LocateFixed, X } from "lucide-react"
import { useFormContext } from "react-hook-form"
import { Button } from "@/components/ui/button"
import { CheckField, TextField } from "@/components/form/fields"
import { LeafletMap } from "@/features/peta/components/map"
import { dalamWilayah, type UmkmForm } from "@/features/umkm/umkm.schema"

/** Blok titik peta: GPS, peta, dan koordinat selalu bersama supaya titik tidak terpisah dari petanya. */
export function TitikPeta({ label, hint }: { label: string; hint?: string }) {
  const { watch, setValue } = useFormContext<UmkmForm>()
  const [lat, lng] = watch(["latitude", "longitude"])
  const [gps, setGps] = useState<{ sibuk?: boolean; pesan?: string }>({})
  const ada = typeof lat === "number" && typeof lng === "number" && !Number.isNaN(lat) && !Number.isNaN(lng)

  function pasang(a: number | null, b: number | null) {
    const bulat = (x: number | null) => (x === null ? null : Math.round(x * 1e6) / 1e6)
    setValue("latitude", bulat(a), { shouldDirty: true, shouldValidate: true })
    setValue("longitude", bulat(b), { shouldDirty: true, shouldValidate: true })
  }
  function ambil() {
    if (!window.isSecureContext || !navigator.geolocation) {
      setGps({ pesan: "GPS hanya bisa dipakai bila website dibuka lewat HTTPS. Ketuk titik lokasinya di peta." })
      return
    }
    setGps({ sibuk: true })
    navigator.geolocation.getCurrentPosition(
      (p) => { pasang(p.coords.latitude, p.coords.longitude); setGps({ pesan: `Akurasi GPS sekitar ${Math.round(p.coords.accuracy)} meter. Geser pin bila kurang tepat.` }) },
      (e) => setGps({ pesan: e.code === e.PERMISSION_DENIED ? "Izin lokasi ditolak. Ketuk titik lokasinya di peta." : "GPS gagal. Ketuk titik lokasinya di peta." }),
      { enableHighAccuracy: true, timeout: 10_000 },
    )
  }

  return (
      <div className="flex flex-col gap-3">
        <p className="text-sm font-semibold">{label}</p>
        <Button type="button" size="xl" variant={ada ? "outline" : "default"} onClick={ambil} disabled={gps.sibuk} className="sm:self-start">
          {gps.sibuk ? <Loader2 className="animate-spin" /> : <LocateFixed />}Ambil lokasi saya
        </Button>
        {gps.pesan && <p className="text-sm text-muted-foreground" role="status">{gps.pesan}</p>}
        <LeafletMap picked={ada ? { lat, lng } : null} onPick={pasang} className="rounded-xl border h-64 sm:h-80" />
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">{hint}</p>
          {ada && <Button type="button" size="lg" variant="ghost" className="-mr-4" onClick={() => pasang(null, null)}><X />Hapus titik</Button>}
        </div>
        {ada && !dalamWilayah(lat, lng) && (
          <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">Titik ini di luar batas Kelurahan Medokan Semampir. Periksa lagi sebelum melanjutkan.</p>
        )}
        <details className="rounded-lg border bg-card">
          <summary className="flex min-h-13 cursor-pointer items-center px-4 font-semibold">Koordinat dan kelurahan</summary>
          <div className="grid gap-5 border-t p-4 sm:grid-cols-2">
            <TextField name="latitude" label="Latitude" number="decimal" />
            <TextField name="longitude" label="Longitude" number="decimal" />
            <TextField name="kelurahan" label="Kelurahan" />
            <TextField name="kecamatan" label="Kecamatan" />
            <TextField name="city" label="Kota" />
          </div>
        </details>
      </div>
  )
}

export function RtRw({ label, hint }: { label: string; hint?: string }) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-sm font-semibold">{label}</legend>
      <div className="grid grid-cols-2 gap-3">
        <TextField name="rt" label="RT" inputMode="numeric" placeholder="02" />
        <TextField name="rw" label="RW" inputMode="numeric" placeholder="03" />
      </div>
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </fieldset>
  )
}

export function UsahaRumahan({ label, hint }: { label: string; hint?: string }) {
  const rumahan = useFormContext<UmkmForm>().watch("isHomeBased")
  return (
    <div>
      <CheckField name="isHomeBased" label={label} hint={hint} />
      {rumahan && (
        <p className="mt-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
          Tanyakan apakah pemilik bersedia alamat dan titik rumahnya tampil. Bila tidak, jangan centang persetujuan lokasi di langkah Persetujuan. Datanya tetap tersimpan internal, dan publik hanya melihat RW.
        </p>
      )}
    </div>
  )
}
