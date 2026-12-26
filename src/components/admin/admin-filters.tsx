"use client"

import { useState } from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { RotateCcw, SlidersHorizontal, X } from "lucide-react"
import { Popover } from "radix-ui"
import "./admin-filters.css"

type Option = { value: string; label: string }
export type AdminFilterField = {
  name: string
  label: string
  value: string
  options: Option[]
  /** Kunci kosong atau pilihan pertama menjadi nilai bawaan. */
  all?: string
}

export function AdminFilters({ fields, onApply }: {
  fields: AdminFilterField[]
  onApply: (values: Record<string, string>) => void
}) {
  const [open, setOpen] = useState(false)
  const defaults = Object.fromEntries(fields.map(f => [f.name, f.all ? "" : f.options[0]?.value ?? ""]))
  const values = Object.fromEntries(fields.map(f => [f.name, f.value]))
  const active = fields.filter(f => f.value !== defaults[f.name] && f.options.some(o => o.value === f.value))
  function apply(next: Record<string, string>) {
    onApply(next)
    setOpen(false)
  }
  return <div className="af-controls">
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>
        <button type="button" className="af-trigger"><SlidersHorizontal size={16} aria-hidden /><span className="af-trigger-label">Filter</span>
          {active.length > 0 && <b aria-label={`${active.length} aktif`}>{active.length}</b>}
        </button>
      </Popover.Trigger>
      <Popover.Portal><Popover.Content className="af-panel" align="end" sideOffset={6} collisionPadding={10} aria-label="Filter">
        <div className="af-heading"><strong>Filter</strong><Popover.Close asChild><button type="button" aria-label="Tutup filter"><X size={18} /></button></Popover.Close></div>
        <form onSubmit={e => {
          e.preventDefault()
          e.stopPropagation()
          apply(Object.fromEntries(Array.from(new FormData(e.currentTarget), ([k, v]) => [k, String(v)])))
        }}>
          {fields.map(f => <label key={f.name}>{f.label}<select name={f.name} defaultValue={f.value}>
            {f.all && <option value="">{f.all}</option>}
            {f.options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select></label>)}
          <div className="af-actions"><button type="button" onClick={() => apply(defaults)}><RotateCcw size={14}/>Reset</button><button type="submit">Terapkan filter</button></div>
        </form>
      </Popover.Content></Popover.Portal>
    </Popover.Root>
    {active.length > 0 && <div className="af-chips">{active.map(f => {
      const label = f.options.find(o => o.value === f.value)!.label
      return <button key={f.name} type="button" className="af-chip" aria-label={`Hapus filter ${f.label}: ${label}`} onClick={() => apply({ ...values, [f.name]: defaults[f.name] })}>{label}<X size={13}/></button>
    })}</div>}
  </div>
}

/** Untuk halaman yang membaca filter dari searchParams di server. */
export function UrlAdminFilters({ fields, clear = [] }: { fields: AdminFilterField[]; clear?: string[] }) {
  const params = useSearchParams()
  const path = usePathname()
  const router = useRouter()
  return <AdminFilters fields={fields} onApply={values => {
    const next = new URLSearchParams(params.toString())
    for (const field of fields) {
      const value = values[field.name]
      if (value && (field.all || value !== field.options[0]?.value)) next.set(field.name, value)
      else next.delete(field.name)
    }
    for (const name of ["page", ...clear]) next.delete(name)
    router.replace(next.size ? path + "?" + next : path, { scroll: false })
  }}/>
}
