"use client"

import type { ComponentProps, ReactNode } from "react"
import { Search } from "lucide-react"
import "./admin-filters.css"

export function AdminSearchBar({ label, onSearch, children, ...input }: {
  label: string
  onSearch: (value: string) => void
  children: ReactNode
} & Pick<ComponentProps<"input">, "value" | "defaultValue" | "onChange" | "placeholder" | "ref">) {
  return <form className="af-search-row" role="search" aria-label={label} onSubmit={event => {
    event.preventDefault()
    onSearch(String(new FormData(event.currentTarget).get("q") ?? "").trim())
  }}>
    <label className="af-search-field">
      <Search size={18} aria-hidden="true" />
      <input {...input} name="q" type="search" aria-label={label} />
    </label>
    <button className="af-search-submit" type="submit">Cari</button>
    {children}
  </form>
}
