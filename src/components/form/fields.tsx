"use client"

import { useFormContext } from "react-hook-form"
import { cn } from "cn"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { NativeSelect } from "@/components/ui/native-select"
import { Textarea } from "@/components/ui/textarea"

type Dasar = { name: string; label: string; hint?: string; className?: string; internal?: boolean }

export function FieldShell({ id, label, hint, error, className, internal, children }: {
  id: string; label: string; hint?: string; error?: string; className?: string; internal?: boolean; children: React.ReactNode
}) {
  const wajib = label.endsWith(" (wajib)")
  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      <label htmlFor={id} className="text-sm font-semibold">
        {wajib ? label.slice(0, -" (wajib)".length) : label}
        {wajib && <span data-survey-required-fallback=""> (wajib)</span>}
        {internal && <span className="ml-2 rounded bg-muted px-1.5 py-0.5 text-xs font-normal text-muted-foreground">internal</span>}
        {wajib && <span className="hidden" data-survey-required="">Wajib</span>}
      </label>
      {children}
      {error ? <p id={`${id}-pesan`} className="text-sm text-destructive">{error}</p>
        : hint && <p id={`${id}-pesan`} className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  )
}

function useField(name: string) {
  const { register, getFieldState, formState } = useFormContext()
  const error = getFieldState(name, formState).error?.message
  const id = `f-${name.replaceAll(".", "-")}`
  return { register, error, id, aria: { id, "aria-invalid": !!error, "aria-describedby": `${id}-pesan` } }
}

const angka = (v: unknown) => {
  if (v === null || v === undefined || v === "") return null
  return typeof v === "number" ? v : Number(String(v).trim().replace(",", "."))
}
const uang = (v: unknown) => (typeof v === "string" && v !== "" ? Number(v.replace(/[.\s]/g, "")) : v === "" || v == null ? null : v)

export function TextField({ name, label, hint, className, internal, number, ...input }: Dasar & { number?: "decimal" | "money" } & Omit<React.ComponentProps<"input">, "name">) {
  const { register, error, id, aria } = useField(name)
  return (
    <FieldShell {...{ id, label, hint, error, className, internal }}>
      <Input
        enterKeyHint="next" {...input} {...aria} className="max-md:h-12"
        inputMode={number === "money" ? "numeric" : number ? "decimal" : input.inputMode}
        {...register(name, number ? { setValueAs: number === "money" ? uang : angka } : {})}
      />
    </FieldShell>
  )
}

export function AreaField({ name, label, hint, className, internal, rows = 3 }: Dasar & { rows?: number }) {
  const { register, error, id, aria } = useField(name)
  return (
    <FieldShell {...{ id, label, hint, error, className, internal }}>
      <Textarea rows={rows} {...aria} {...register(name)} />
    </FieldShell>
  )
}

export function SelectField({ name, label, hint, className, internal, options, placeholder }: Dasar & { options: { value: string; label: string }[]; placeholder?: string }) {
  const { register, error, id, aria } = useField(name)
  return (
    <FieldShell {...{ id, label, hint, error, className, internal }}>
      <NativeSelect className="max-md:h-12" {...aria} {...register(name)}>
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </NativeSelect>
    </FieldShell>
  )
}

export function CheckRow({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  return (
    <label className="flex min-h-13 cursor-pointer items-center gap-3 rounded-lg border border-input bg-card px-3 py-2.5 text-base select-none has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring md:text-sm has-[[data-state=checked]]:border-biru has-[[data-state=checked]]:bg-accent/50">
      <Checkbox checked={checked} onCheckedChange={(v) => onChange(v === true)} className="size-6" />
      <span>{label}{hint && <span className="mt-0.5 block text-xs text-muted-foreground">{hint}</span>}</span>
    </label>
  )
}

export function CheckField({ name, label, hint }: Omit<Dasar, "className">) {
  const { watch, setValue } = useFormContext()
  return <CheckRow label={label} hint={hint} checked={!!watch(name)} onChange={(v) => setValue(name, v, { shouldDirty: true })} />
}

/** Pilihan jamak yang disimpan sebagai array string. */
export function MultiCheck({ name, label, options, rapat, semua }: {
  name: string; label: string; options: { value: string; label: string }[]
  /** Dua kolom di HP, untuk pilihan berlabel pendek. */
  rapat?: boolean
  /** Label tombol untuk memilih semuanya sekaligus. */
  semua?: string
}) {
  const { watch, setValue } = useFormContext()
  const nilai: string[] = watch(name) ?? []
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-sm font-semibold">{label}</legend>
      {semua && <Button type="button" variant="outline" size="lg" className="mb-1 self-start" onClick={() => setValue(name, nilai.length === options.length ? [] : options.map((o) => o.value), { shouldDirty: true })}>{nilai.length === options.length ? "Kosongkan" : semua}</Button>}
      <div className={cn("grid gap-2 sm:grid-cols-2 lg:grid-cols-3", rapat && "grid-cols-2")}>
        {options.map((o) => (
          <CheckRow
            key={o.value} label={o.label} checked={nilai.includes(o.value)}
            onChange={(v) => setValue(name, options.map((x) => x.value).filter((x) => (x === o.value ? v : nilai.includes(x))), { shouldDirty: true })}
          />
        ))}
      </div>
    </fieldset>
  )
}
