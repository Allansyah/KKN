import { Search } from "lucide-react"
import { PageHeader } from "@/components/admin/page-header"
import { Empty, FilterSelect, Pagination, toOptions } from "@/components/list-tools"
import { Button } from "@/components/ui/button"
import { requireUser } from "@/lib/auth"
import { tanggalJam } from "@/lib/format"
import { AUDIT_LABEL } from "@/lib/labels"
import { prisma } from "@/lib/prisma"
import { flat, pageNo, type SearchParams } from "@/lib/search-params"

const PER = 50
const rincian = (m: unknown) => Object.entries((m ?? {}) as Record<string, unknown>).map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(", ") : String(v)}`).join("; ")

export default async function Page({ searchParams }: { searchParams: SearchParams }) {
  await requireUser("audit.view")
  const f = await flat(searchParams)
  const page = pageNo(f)
  const where = { action: f.action || undefined, userId: f.user || undefined }
  const [total, rows, users] = await Promise.all([
    prisma.auditLog.count({ where }),
    prisma.auditLog.findMany({ where, skip: (page - 1) * PER, take: PER, orderBy: { createdAt: "desc" }, include: { user: { select: { name: true } } } }),
    prisma.user.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ])
  return (
    <>
      <PageHeader title="Audit log" text="Untuk perubahan data, yang dicatat adalah nama kolomnya, bukan isinya." />
      <form className="mb-5 grid grid-cols-2 items-end gap-3 rounded-xl border bg-card p-4 md:grid-cols-[1fr_1fr_auto]">
        <FilterSelect name="action" label="Aktivitas" options={toOptions(AUDIT_LABEL)} filter={f} />
        <FilterSelect name="user" label="Pengguna" options={users.map((u) => ({ value: u.id, label: u.name }))} filter={f} />
        <Button type="submit" size="lg" className="max-md:col-span-full"><Search />Terapkan</Button>
      </form>
      {!rows.length ? <Empty title="Belum ada catatan" /> : (
        <ul className="divide-y rounded-xl border bg-card">
          {rows.map((l) => (
            <li key={l.id} className="grid gap-x-4 gap-y-1 p-3 text-sm md:grid-cols-[11rem_12rem_1fr]">
              <time className="text-muted-foreground">{tanggalJam(l.createdAt)}</time>
              <span className="font-semibold">{AUDIT_LABEL[l.action] ?? l.action}</span>
              <span className="min-w-0 break-words">{l.user?.name ?? (l.action === "LOGIN_FAILED" ? l.entityId : "Sistem")}{l.metadata ? <span className="text-muted-foreground"> · {rincian(l.metadata)}</span> : null}</span>
            </li>
          ))}
        </ul>
      )}
      <Pagination path="/admin/audit" filter={f} page={page} total={total} perPage={PER} />
    </>
  )
}
