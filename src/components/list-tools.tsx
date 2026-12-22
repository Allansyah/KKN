import Link from "next/link"
import { ChevronLeft, ChevronRight, SearchX } from "lucide-react"
import { Button } from "@/components/ui/button"
import { NativeSelect } from "@/components/ui/native-select"
import type { Filter } from "@/lib/search-params"

export function query(f: Filter, ubah: Filter = {}) {
  const p = new URLSearchParams()
  for (const [k, v] of Object.entries({ ...f, ...ubah })) if (v) p.set(k, v)
  return p.size ? `?${p}` : ""
}

export function Pagination({ path, filter, page, total, perPage }: { path: string; filter: Filter; page: number; total: number; perPage: number }) {
  const akhir = Math.max(1, Math.ceil(total / perPage))
  if (akhir === 1) return null
  return (
    <nav aria-label="Halaman" className="mt-10 flex items-center justify-center gap-3 text-sm">
      {page > 1 && (
        <Button asChild variant="outline"><Link href={path + query(filter, { page: String(page - 1) })}><ChevronLeft />Sebelumnya</Link></Button>
      )}
      <span className="tabular-nums">Halaman {page} dari {akhir}</span>
      {page < akhir && (
        <Button asChild variant="outline"><Link href={path + query(filter, { page: String(page + 1) })}>Berikutnya<ChevronRight /></Link></Button>
      )}
    </nav>
  )
}

export type Option = { value: string; label: string }
export const toOptions = (o: Record<string, string>): Option[] => Object.entries(o).map(([value, label]) => ({ value, label }))

export function FilterSelect({ name, label, options, filter }: { name: string; label: string; options: Option[]; filter: Filter }) {
  return (
    <label className="flex min-w-0 flex-col gap-1 text-xs font-semibold text-muted-foreground">
      {label}
      <NativeSelect name={name} defaultValue={filter[name] ?? ""} className="text-foreground">
        <option value="">Semua</option>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </NativeSelect>
    </label>
  )
}

export function Empty({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl bg-secondary px-6 py-16 text-center">
      <SearchX className="size-8 text-muted-foreground" aria-hidden />
      <p className="text-title font-semibold">{title}</p>
      {children && <div className="max-w-md text-sm text-muted-foreground">{children}</div>}
    </div>
  )
}
