import type { Stats } from "@/features/laporan/laporan.service"

const th = "px-3 py-2 font-semibold"
export function ProgressTable({ rows }: { rows: Stats["byEnumerator"] }) {
  if (!rows.length) return <p className="text-sm text-muted-foreground">Belum ada data.</p>
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-160 text-sm">
        <thead><tr className="border-b text-left text-muted-foreground">
          <th className={th}>Petugas</th>{["Total", "Draft", "Menunggu", "Revisi", "Terverifikasi", "Ditolak", "Rata-rata lengkap"].map((h) => <th key={h} className={`${th} text-right`}>{h}</th>)}
        </tr></thead>
        <tbody className="divide-y">
          {rows.map((p, i) => (
            <tr key={i}><td className="px-3 py-2 font-semibold">{p.name}</td>
              {[p.total, p.draft, p.pending, p.revision, p.verified, p.rejected, `${p.lengkap}%`].map((v, n) => <td key={n} className="px-3 py-2 text-right tabular-nums">{v}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
