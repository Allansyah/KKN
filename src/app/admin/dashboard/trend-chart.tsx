"use client"

import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"

type Point = { key: string; month: string; verified: number; submitted: number }

export function TrendChart({ data }: { data: Point[] }) {
  return <div className="dash-plot">
    <ResponsiveContainer width="100%" height="100%" minWidth={0}>
      <LineChart data={data} margin={{ top: 16, right: 14, bottom: 0, left: -20 }}>
        <CartesianGrid vertical={false} stroke="#e9e7ed" />
        <XAxis dataKey="month" axisLine={false} tickLine={false} tickMargin={10} tick={{ fontSize: 11, fill: "#606472" }} />
        <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "#606472" }} />
        <Tooltip labelFormatter={(_, payload) => {
          const key = payload[0]?.payload.key
          return key && new Date(key + "-01T00:00:00Z").toLocaleString("id-ID", { month: "long", year: "numeric", timeZone: "UTC" })
        }} contentStyle={{ borderRadius: 12, fontSize: 12 }} />
        <Line type="monotone" dataKey="verified" name="Terverifikasi" stroke="#296199" strokeWidth={2.5} dot={false} isAnimationActive={false} />
        <Line type="monotone" dataKey="submitted" name="Survei Masuk" stroke="#b45309" strokeWidth={2} strokeDasharray="4 3" dot={false} isAnimationActive={false} />
      </LineChart>
    </ResponsiveContainer>
  </div>
}
