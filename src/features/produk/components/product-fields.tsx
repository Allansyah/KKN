"use client"

import { Package, Wrench } from "lucide-react"
import { useId } from "react"
import { useFormContext } from "react-hook-form"
import { AVAILABILITY_LABEL, KIND_LABEL } from "@/lib/labels"
import { CheckField, AreaField, SelectField, TextField } from "@/components/form/fields"
import { ImageUpload, type Uploaded } from "@/features/survei/components/image-upload"

const opsi = (o: Record<string, string>) => Object.entries(o).map(([value, label]) => ({ value, label }))
const jenisProduk = [
  { value: "PRODUCT", Icon: Package },
  { value: "SERVICE", Icon: Wrench },
] as const

/** Dipakai di formulir survei (prefix "products.0.") dan modul Produk (prefix kosong). */
export function ProductFields({ prefix = "" }: { prefix?: string }) {
  const { watch, setValue, getValues, register, getFieldState, formState } = useFormContext()
  const n = (s: string) => prefix + s
  const kindName = n("kind")
  const kindError = getFieldState(kindName, formState).error?.message
  const kindErrorId = useId()
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <TextField name={n("name")} label="Nama produk atau jasa" />
      <fieldset className="min-w-0" aria-describedby={kindError ? kindErrorId : undefined}>
        <legend className="mb-1.5 text-sm font-semibold">Jenis</legend>
        <div className="grid grid-cols-2 gap-2">
          {jenisProduk.map(({ value, Icon }) => (
            <label
              key={value}
              className="flex min-h-12 cursor-pointer items-center gap-2 rounded-lg border border-input bg-card px-3 py-2 text-sm font-semibold hover:border-primary has-checked:border-primary has-checked:bg-accent has-checked:text-accent-foreground has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring"
            >
              <Icon aria-hidden="true" className="size-4 shrink-0" />
              {KIND_LABEL[value]}
              <input type="radio" {...register(kindName)} value={value} className="ml-auto size-4 shrink-0 accent-primary" />
            </label>
          ))}
        </div>
        {kindError && <p id={kindErrorId} className="mt-1.5 text-sm text-destructive">{kindError}</p>}
      </fieldset>
      <TextField name={n("category")} label="Kategori produk" placeholder="Contoh: Kue basah" />
      <SelectField name={n("availability")} label="Ketersediaan" options={opsi(AVAILABILITY_LABEL)} />
      <TextField name={n("price")} label="Harga (Rp)" number="money" placeholder="15.000" hint="Boleh dikosongkan" />
      <TextField name={n("priceUnit")} label="Satuan harga" placeholder="Contoh: porsi, kg, pcs" />
      <AreaField name={n("description")} label="Deskripsi" className="sm:col-span-2" />
      <TextField name={n("variants")} label="Variasi" placeholder="Original, Pedas, Keju" hint="Pisahkan dengan koma" className="sm:col-span-2" />
      <CheckField name={n("showPrice")} label="Pemilik setuju harga ditampilkan" />
      <CheckField name={n("isPublished")} label="Produk boleh ditampilkan" />
      <CheckField name={n("acceptsCustomOrder")} label="Menerima pesanan khusus" />
      <CheckField name={n("acceptsPreorder")} label="Tersedia pre-order" />
      <CheckField name={n("isFeatured")} label="Produk unggulan" />
      <div className="sm:col-span-2">
        <ImageUpload
          label="Foto produk" value={(watch(n("images")) as Uploaded[]) ?? []}
          onChange={(ubah) => setValue(n("images"), ubah(getValues(n("images")) ?? []), { shouldDirty: true })}
        />
      </div>
    </div>
  )
}
