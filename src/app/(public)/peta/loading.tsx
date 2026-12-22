import { Skeleton } from "@/components/ui/skeleton"

export default function Loading() {
  return (
    <div className="wadah grid gap-6 py-12 sm:grid-cols-2 lg:grid-cols-3" role="status" aria-label="Memuat">
      <Skeleton className="col-span-full h-24 w-full max-w-xl" />{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-72" />)}
    </div>
  )
}
