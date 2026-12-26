"use client"

import { Plus, Trash2 } from "lucide-react"
import { useFieldArray, useFormContext, useWatch } from "react-hook-form"
import { AreaField, CheckField, MultiCheck, SelectField, TextField } from "@/components/form/fields"
import { ImageUpload } from "@/features/survei/components/image-upload"
import { RtRw, TitikPeta, UsahaRumahan } from "@/features/survei/components/location-step"
import { ProductFields } from "@/features/produk/components/product-fields"
import { Button } from "@/components/ui/button"
import {
  ASSISTANCE_LABEL, BUSINESS_STATUS_LABEL, DAYS, IMAGE_TYPE_LABEL, LEGAL_LABEL, ONLINE_READY_LABEL, PAYMENTS, PLATFORM_LABEL,
} from "@/lib/labels"
import { emptyProduct, type UmkmForm as Values } from "@/features/umkm/umkm.schema"

export type Skala = { id: string; name: string; description: string | null }
const opsi = (o: Record<string, string>) => Object.entries(o).map(([value, label]) => ({ value, label }))
const sama = (a: readonly string[]) => a.map((x) => ({ value: x, label: x }))

/**
 * Satu isian sistem, dengan label dan petunjuk dari pengaturan admin.
 * Kolom datanya tetap (lib/form-fields), jadi yang bisa diubah hanya tampilannya.
 */
export function IsianSistemField({ k, label, hint, categories, scales }: {
  k: string; label: string; hint?: string; categories: { id: string; name: string }[]; scales: Skala[]
}) {
  switch (k) {
    case "businessName": return <TextField name="businessName" label={label} hint={hint} autoCapitalize="words" autoComplete="off" />
    case "brand": return <TextField name="brand" label={label} hint={hint} placeholder="Contoh: Rapi Laundry" />
    case "ownerName": return <TextField name="ownerName" label={label} hint={hint} autoCapitalize="words" autoComplete="off" />
    case "privatePhone": return <TextField name="privatePhone" label={label} hint={hint} internal type="tel" placeholder="0812..." />
    case "categoryId": return <SelectField name="categoryId" label={label} hint={hint} placeholder="Pilih kategori" options={categories.map((c) => ({ value: c.id, label: c.name }))} />
    case "scaleId": return <Skala label={label} hint={hint} scales={scales} />
    case "onlineReady": return <SelectField name="onlineReady" label={label} hint={hint} internal options={opsi(ONLINE_READY_LABEL)} />
    case "establishedYear": return <TextField name="establishedYear" label={label} hint={hint} number="decimal" placeholder="2019" />
    case "businessStatus": return <SelectField name="businessStatus" label={label} hint={hint} options={opsi(BUSINESS_STATUS_LABEL)} />
    case "description": return <AreaField name="description" label={label} hint={hint} rows={4} />
    case "fotoUtama": return <TypedImages type="MAIN" label={label} hint={hint} max={1} />

    case "titikPeta": return <TitikPeta label={label} hint={hint} />
    case "address": return <TextField name="address" label={label} hint={hint} />
    case "rtRw": return <RtRw label={label} hint={hint} />
    case "landmark": return <TextField name="landmark" label={label} hint={hint} placeholder="Contoh: sebelah balai RW" />
    case "isHomeBased": return <UsahaRumahan label={label} hint={hint} />

    case "nib": return <Nib label={label} hint={hint} />
    case "halalStatus": return <SelectField name="halalStatus" label={label} hint={hint} options={opsi(LEGAL_LABEL)} />
    case "permitStatus": return <SelectField name="permitStatus" label={label} hint={hint} options={opsi(LEGAL_LABEL)} />
    case "otherCertification": return <TextField name="otherCertification" label={label} hint={hint} internal />

    case "produk": return <Produk label={label} hint={hint} />

    case "whatsapp": return <TextField name="whatsapp" label={label} hint={hint} type="tel" placeholder="0812..." />
    case "altPhone": return <TextField name="altPhone" label={label} hint={hint} internal type="tel" />
    case "caraPesan": return (
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-semibold">{label}</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          <CheckField name="acceptsOnline" label="Menerima pesanan online" />
          <CheckField name="acceptsWalkIn" label="Menerima pembelian langsung" />
          <CheckField name="hasDelivery" label="Tersedia layanan antar" />
          <CheckField name="hasPickup" label="Bisa diambil langsung" />
        </div>
        {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      </fieldset>
    )
    case "deliveryArea": return <TextField name="deliveryArea" label={label} hint={hint} />
    case "jamBuka": return (
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-semibold">{label}</legend>
        <div className="grid grid-cols-2 gap-3">
          <TextField name="openTime" label="Jam buka" type="time" />
          <TextField name="closeTime" label="Jam tutup" type="time" />
        </div>
        {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      </fieldset>
    )
    case "openDays": return <MultiCheck rapat semua="Setiap hari" name="openDays" label={label} options={sama(DAYS)} />
    case "paymentMethods": return <MultiCheck rapat name="paymentMethods" label={label} options={sama(PAYMENTS)} />

    case "challenges": return <AreaField name="challenges" label={label} hint={hint} internal />
    case "assistance": return <MultiCheck name="assistance" label={label} options={opsi(ASSISTANCE_LABEL)} />
    case "hopes": return <AreaField name="hopes" label={label} hint={hint} internal />
    case "notes": return <AreaField name="notes" label={label} hint={hint} internal />
  }
  if (k.startsWith("social.") && k.slice(7) in PLATFORM_LABEL) {
    return <TextField name={k} label={label} hint={hint} type="url" inputMode="url" autoCapitalize="none" autoCorrect="off" placeholder="https://" />
  }
  if (k === "foto.BANNER") return <TypedImages type="BANNER" label={label} hint={hint} max={1} wide />
  if (k.startsWith("foto.") && k.slice(5) in IMAGE_TYPE_LABEL) return <TypedImages type={k.slice(5) as keyof typeof IMAGE_TYPE_LABEL} label={label} hint={hint} />
  return null
}

function Skala({ label, hint, scales }: { label: string; hint?: string; scales: Skala[] }) {
  const id = useWatch<Values, "scaleId">({ name: "scaleId" })
  const skala = scales.find((k) => k.id === id)
  return <SelectField name="scaleId" label={label} internal placeholder="Belum diketahui" options={scales.map((k) => ({ value: k.id, label: k.name }))} hint={skala?.description ?? hint ?? "Ditentukan dari modal usaha atau hasil penjualan per tahun"} />
}

function Nib({ label, hint }: { label: string; hint?: string }) {
  const status = useWatch<Values, "nibStatus">({ name: "nibStatus" })
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      {hint && <p className="text-sm text-muted-foreground sm:col-span-2">{hint}</p>}
      <SelectField name="nibStatus" label={label} options={opsi(LEGAL_LABEL)} />
      {status === "OWNED" && <TextField name="nibNumber" label="Nomor NIB" internal inputMode="numeric" maxLength={13} hint="13 angka, boleh dikosongkan" />}
    </div>
  )
}

function Produk({ label, hint }: { label: string; hint?: string }) {
  const { control, watch } = useFormContext<Values>()
  const { fields, append, remove } = useFieldArray({ control, name: "products", keyName: "rowKey" })
  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm font-semibold">{label}</p>
      {!fields.length && hint && <p className="text-sm text-muted-foreground">Belum ada produk. {hint}</p>}
      {fields.map((f, i) => (
        <details key={f.rowKey} open={i === fields.length - 1} className="rounded-lg border bg-card">
          <summary className="flex min-h-14 cursor-pointer items-center px-4 font-semibold">{i + 1}. {watch(`products.${i}.name`) || "Produk baru"}</summary>
          <div className="border-t p-4">
            <ProductFields prefix={`products.${i}.`} />
            <Button type="button" variant="ghost" size="lg" className="mt-3 text-destructive" onClick={() => { if (confirm("Hapus produk ini?")) remove(i) }}><Trash2 />Hapus produk</Button>
          </div>
        </details>
      ))}
      <Button type="button" size="xl" variant="outline" onClick={() => append(emptyProduct(), { shouldFocus: false })}><Plus />Tambah produk</Button>
    </div>
  )
}

function TypedImages({ type, label, hint, max, wide }: { type: keyof typeof IMAGE_TYPE_LABEL; label: string; hint?: string; max?: number; wide?: boolean }) {
  const { watch, setValue, getValues } = useFormContext<Values>()
  return (
    <ImageUpload
      label={label} hint={hint} max={max} wide={wide} value={watch("images").filter((i) => i.imageType === type)}
      onChange={(ubah) => {
        const semua = getValues("images")
        setValue("images", [
          ...semua.filter((i) => i.imageType !== type),
          ...ubah(semua.filter((i) => i.imageType === type)).map((i) => ({ ...i, imageType: type })),
        ], { shouldDirty: true })
      }}
    />
  )
}
