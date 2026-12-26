"use client"

import { AdminSearchBar } from "@/components/admin/admin-search-bar"
import { AdminFilters } from "@/components/admin/admin-filters"
import { useState, type ReactNode } from "react"
import { MapPin, Shapes, ShieldCheck } from "lucide-react"

export type Reference = {
  id: string; code: string; name: string; description: string; count: number; active: boolean
  icon: ReactNode; actions?: ReactNode
}
export type ReferenceGroup = { label: string; rows: Reference[]; add?: ReactNode; footer: string }

export function ReferenceTable({ groups }: { groups: ReferenceGroup[] }) {
  const [tab, setTab] = useState(0)
  const [search, setSearch] = useState("")
  const group = groups[tab]
  const term = search.trim().toLocaleLowerCase("id")
  const rows = group.rows.filter(row => `${row.code} ${row.name}`.toLocaleLowerCase("id").includes(term))
  const active = groups[0].rows.filter(row => row.active).length
  const stats = [
    { label: "Kategori Usaha", note: `${active} kategori aktif di formulir survei`, Icon: Shapes },
    { label: "Wilayah RW Terdaftar", note: "RW 01 – RW 09 Medokan Semampir", Icon: MapPin },
    { label: "Jenis Legalitas & Izin", note: groups[2].rows.map(row => row.name).join(", "), Icon: ShieldCheck },
  ]
  function selectTab(index: number) {
    setTab(index)
    setSearch("")
  }
  return <div className="master-page">
    <header className="master-header"><div><h1>Data Master Referensi</h1>
      <p>Kelola daftar kategori usaha, cakupan wilayah RW, jenis legalitas dan izin, serta klasifikasi skala UMKM.</p>
    </div>{group.add}</header>
    <div className="master-stats">{stats.map(({ label, note, Icon }, i) =>
      <button type="button" className="master-stat" key={label} onClick={() => selectTab(i)} aria-label={`Lihat ${label}`}>
        <span className="master-stat-text"><span>{label}</span><strong>{groups[i].rows.length}</strong><small title={note}>{note}</small></span>
        <span className="master-stat-icon"><Icon size={18} /></span>
      </button>
    )}</div>
    <section className="master-directory" aria-label="Daftar referensi">
      <AdminSearchBar
        label="Cari kode atau nama referensi" placeholder="Cari kode atau nama..." value={search} onChange={event => setSearch(event.target.value)}
        onSearch={setSearch}
      >
        <AdminFilters fields={[{ name: "group", label: "Jenis referensi", value: String(tab),
        options: groups.map((g, i) => ({ value: String(i), label: `${g.label} (${g.rows.length})` })) }]}
        onApply={({ group }) => setTab(Number(group))} />
      </AdminSearchBar>
      <table className="master-table">
        <caption className="sr-only">Daftar {group.label}</caption>
        <thead><tr>{["Kode", "Nama Referensi", "Keterangan", "Digunakan UMKM", "Status", "Aksi"].map(label => <th key={label} scope="col">{label}</th>)}</tr></thead>
        <tbody>{rows.map(row => <tr key={row.id}>
          <td className="master-code">{row.code}</td>
          <th scope="row"><span className="master-name">{row.icon}{row.name}</span></th>
          <td className="master-description">{row.description || "—"}</td>
          <td className="master-count"><span>{row.count.toLocaleString("id-ID")}</span><small> UMKM</small></td>
          <td className="master-state"><span data-active={row.active}>{row.active ? "Aktif" : "Nonaktif"}</span></td>
          <td className="master-actions">{row.actions ?? "—"}</td>
        </tr>)}</tbody>
      </table>
      {!rows.length && <div className="master-empty">
        <p>{term ? "Tidak ada referensi yang cocok." : `Belum ada data ${group.label.toLowerCase()}.`}</p>
        {term && <button type="button" onClick={() => setSearch("")}>Hapus pencarian</button>}
      </div>}
      <footer><span role="status">Menampilkan {rows.length}{term ? ` dari ${group.rows.length}` : ""} entri {group.label}</span><span>{group.footer}</span></footer>
    </section>
  </div>
}
