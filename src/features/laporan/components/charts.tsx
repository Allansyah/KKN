"use client"

import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import type { Datum } from "@/features/laporan/laporan.service"

const BIRU = "var(--biru)"
const TEKS = { fontSize: 12, fill: "var(--muted-foreground)" }
const tip = { contentStyle: { borderRadius: 8, border: "1px solid var(--border)", fontSize: 13 }, cursor: { fill: "var(--secondary)" } }

/** Satu seri besaran, jadi satu warna; nilai ditulis di ujung batang. */
export function HBars({ data, label = "UMKM" }: { data: Datum[]; label?: string }) {
  if (!data.some((d) => d.total)) return <Kosong />
  return (
    <div style={{ height: data.length * 36 + 8 }} role="img" aria-label={data.map((d) => `${d.name}: ${d.total}`).join(", ")}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ left: 0, right: 36, top: 0, bottom: 0 }}>
          <XAxis type="number" hide allowDecimals={false} />
          <YAxis type="category" dataKey="name" width={150} tick={TEKS} tickLine={false} axisLine={false} interval={0} />
          <Tooltip {...tip} />
          <Bar dataKey="total" name={label} fill={BIRU} barSize={16} radius={[0, 4, 4, 0]} isAnimationActive={false}>
            <LabelList dataKey="total" position="right" fontSize={12} fill="var(--foreground)" />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

export function MonthBars({ data }: { data: Datum[] }) {
  if (!data.length) return <Kosong />
  const isi = data.map((d) => ({ ...d, name: new Intl.DateTimeFormat("id-ID", { month: "short", year: "2-digit", timeZone: "UTC" }).format(new Date(`${d.name}-01T00:00:00Z`)) }))
  return (
    <div className="h-64" role="img" aria-label={isi.map((d) => `${d.name}: ${d.total}`).join(", ")}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={isi} margin={{ left: -20, right: 8, top: 20, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--border)" />
          <XAxis dataKey="name" tick={TEKS} tickLine={false} axisLine={false} />
          <YAxis allowDecimals={false} tick={TEKS} tickLine={false} axisLine={false} />
          <Tooltip {...tip} />
          <Bar dataKey="total" name="UMKM didata" fill={BIRU} maxBarSize={36} radius={[4, 4, 0, 0]} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

const Kosong = () => <p className="py-8 text-center text-sm text-muted-foreground">Belum ada data.</p>
