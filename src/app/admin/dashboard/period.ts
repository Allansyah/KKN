const monthKey = new Intl.DateTimeFormat("sv-SE", { month: "2-digit", year: "numeric", timeZone: "Asia/Jakarta" })
const monthLabel = new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric", timeZone: "UTC" })

export function dashboardPeriod(value?: string, now = new Date()) {
  const current = monthKey.format(now)
  const [year, month] = current.split("-").map(Number)
  const previous = new Date(Date.UTC(year, month - 2, 1)).toISOString().slice(0, 7)
  const options = [current, previous].map(key => ({
    key, label: monthLabel.format(new Date(key + "-01T00:00:00Z")),
  }))
  options.push({ key: String(year), label: `Sepanjang ${year}` })
  const selected = options.find(option => option.key === value) ?? options[0]
  const annual = selected.key.length === 4
  const [y, m = 1] = selected.key.split("-").map(Number)
  // Awal bulan di WIB berada tujuh jam sebelum tengah malam UTC.
  const start = new Date(Date.UTC(y, m - 1, 1, -7))
  const end = new Date(Date.UTC(y, annual ? 12 : m, 1, -7))
  const count = annual ? 12 : 8
  const months = Array.from({ length: count }, (_, i) => {
    const date = new Date(Date.UTC(y, (annual ? 12 : m) - count + i, 1))
    return { key: date.toISOString().slice(0, 7), month: date.toLocaleString("id-ID", { month: "short", timeZone: "UTC" }) }
  })
  return { options, selected, start, end, months }
}

export const dashboardMonth = (date: Date) => monthKey.format(date)
