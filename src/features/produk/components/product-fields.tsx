"use client"

import { useFormContext } from "react-hook-form"
import { AVAILABILITY_LABEL, KIND_LABEL } from "@/lib/labels"
import { CheckField, AreaField, SelectField, TextField } from "@/components/form/fields"
import { ImageUpload, type Uploaded } from "@/features/survei/components/image-upload"

const opsi = (o: Record<string, string>) => Object.entries(o).map(([value, label]) => ({ value, label }))

/** Dipakai di formulir survei (prefix "products.0.") dan modul Produk (prefix kosong). */
export function ProductFields({ prefix = "" }: { prefix?: string }) {
  const { watch, setValue, getValues } = useFormContext()
  const n = (s: string) => prefix + s
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <TextField name={n("name")} label="Nama produk atau jasa" />
      <SelectField name={n("kind")} label="Jenis" options={opsi(KIND_LABEL)} />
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
