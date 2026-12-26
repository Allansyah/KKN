"use client"

import { Package, Plus, Wrench, X } from "lucide-react"
import { useId, useState } from "react"
import { useFormContext } from "react-hook-form"
import { AVAILABILITY_LABEL, KIND_LABEL } from "@/lib/labels"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { CheckField, AreaField, FieldShell, SelectField, TextField } from "@/components/form/fields"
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
      <VariantField name={n("variants")} />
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

function VariantField({ name }: { name: string }) {
  const { register, watch, setValue, getFieldState, formState } = useFormContext()
  const [draft, setDraft] = useState("")
  const [limitError, setLimitError] = useState<string | null>(null)
  const id = `f-${name.replaceAll(".", "-")}`
  const raw = (watch(name) as string | undefined) ?? ""
  const items = raw.split(",").map((s) => s.trim()).filter(Boolean)
  const fieldError = getFieldState(name, formState).error?.message
  const error = limitError || fieldError

  function commit(text: string, rest = "") {
    const added: string[] = []
    for (const part of text.split(",")) {
      const clean = part.trim()
      if (!clean) continue
      const exists = [...items, ...added].some((x) => x.toLowerCase() === clean.toLowerCase())
      if (!exists) added.push(clean)
    }
    if (!added.length) {
      setLimitError(null)
      setDraft(rest)
      return true
    }
    const next = [...items, ...added].join(", ")
    if (next.length > 300) {
      setLimitError("Total variasi maksimal 300 karakter.")
      return false
    }
    setLimitError(null)
    setValue(name, next, { shouldDirty: true, shouldValidate: true })
    setDraft(rest)
    return true
  }

  function remove(index: number) {
    setLimitError(null)
    setValue(name, items.filter((_, i) => i !== index).join(", "), { shouldDirty: true, shouldValidate: true })
  }

  return (
    <FieldShell
      id={id}
      label="Variasi"
      hint="Ketik nama variasi lalu tekan Enter, koma (,), atau tombol Tambah."
      error={error}
      className="sm:col-span-2"
    >
      <input type="hidden" {...register(name)} />
      <div className="flex gap-2">
        <Input
          id={id}
          type="text"
          value={draft}
          placeholder="Contoh: Original"
          aria-invalid={!!error}
          aria-describedby={`${id}-pesan`}
          className="max-md:h-12"
          onChange={(e) => {
            const val = e.target.value
            if (val.includes(",")) {
              const parts = val.split(",")
              const tail = parts.pop()?.trimStart() ?? ""
              commit(parts.join(","), tail)
            } else {
              if (limitError) setLimitError(null)
              setDraft(val)
            }
          }}
          onPaste={(e) => {
            const pasted = e.clipboardData.getData("text")
            if (pasted.includes(",")) {
              e.preventDefault()
              commit(`${draft}${pasted}`)
            }
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault()
              if (draft.trim()) commit(draft)
            }
          }}
          onBlur={() => {
            if (draft.trim()) commit(draft)
          }}
        />
        <Button
          type="button"
          variant="outline"
          className="h-11 shrink-0 max-md:h-12"
          disabled={!draft.trim()}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => { if (draft.trim()) commit(draft) }}
        >
          <Plus className="size-4" aria-hidden="true" />
          Tambah
        </Button>
      </div>
      {items.length > 0 && (
        <ul className="mt-1 flex flex-wrap gap-2" aria-label="Daftar variasi">
          {items.map((item, i) => (
            <li key={`${item}-${i}`}>
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-input bg-card py-1 pr-1.5 pl-3 text-sm font-medium text-foreground shadow-2xs">
                <span>{item}</span>
                <button
                  type="button"
                  onClick={() => remove(i)}
                  aria-label={`Hapus variasi ${item}`}
                  className="inline-flex size-6 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive focus-visible:outline-2 focus-visible:outline-ring"
                >
                  <X className="size-3.5" aria-hidden="true" />
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}
    </FieldShell>
  )
}
