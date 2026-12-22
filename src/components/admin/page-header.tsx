export function PageHeader({ title, text, children }: { title: string; text?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="mb-7 flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-[1.75rem] leading-tight font-extrabold tracking-tight text-navy">{title}</h1>
        {text && <div className="mt-1 text-sm text-muted-foreground">{text}</div>}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  )
}
export function Panel({ title, children, className = "" }: { title?: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`min-w-0 rounded-xl border bg-card p-4 sm:p-5 ${className}`}>
      {title && <h2 className="mb-4 text-lg font-extrabold text-navy">{title}</h2>}
      {children}
    </section>
  )
}
export function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return <div className="bg-card p-4"><dt className="text-sm text-muted-foreground">{label}</dt><dd className="mt-1 text-2xl font-extrabold">{value}</dd></div>
}
export function StatGrid({ children }: { children: React.ReactNode }) {
  return <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border sm:grid-cols-4">{children}</dl>
}
