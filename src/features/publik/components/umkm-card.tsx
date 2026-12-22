import Image from "next/image"
import Link from "next/link"
import { cn } from "cn"
import { MapPin, Star, Store } from "lucide-react"
import type { PublicCard } from "@/features/publik/publik.service"

/** `lead`: kartu utama di beranda. `row`: foto di samping, untuk pendampingnya. */
export function UmkmCard({ u, shape = "card" }: { u: PublicCard; shape?: "card" | "lead" | "row" }) {
  const row = shape === "row"
  return (
    <article className={cn("group relative flex h-full overflow-hidden rounded-xl bg-card ring-1 ring-border focus-within:ring-2 focus-within:ring-ring hover:ring-biru", row ? "flex-col sm:flex-row" : "flex-col")}>
      <div className={cn("relative shrink-0 overflow-hidden bg-accent", row ? "aspect-3/2 sm:aspect-auto sm:w-2/5" : shape === "lead" ? "aspect-3/2 lg:aspect-auto lg:min-h-80 lg:flex-1" : "aspect-3/2")}>
        {u.images[0] ? <Image src={u.images[0].url} alt={u.images[0].alt} fill sizes={shape === "lead" ? "(max-width: 1024px) 100vw, 760px" : "(max-width: 640px) 100vw, 420px"} className="object-cover" /> : <Store className="absolute inset-0 m-auto size-12 text-biru" strokeWidth={1.25} aria-hidden />}
      </div>
      <div className={cn("flex min-w-0 flex-col p-5", shape !== "lead" && "flex-1", shape === "lead" && "sm:p-7")}>
        <h3 className={cn("font-extrabold text-navy", shape === "lead" ? "text-[clamp(1.5rem,2.6vw,2.25rem)] leading-tight" : "text-title")}><Link href={`/umkm/${u.slug}`} className="underline-offset-4 outline-none group-hover:underline after:absolute after:inset-0">{u.businessName}</Link></h3>
        {u.category && <p className="mt-1 text-muted-foreground">{u.category.name}</p>}
        {u.description && <p className={cn("mt-3 max-w-[60ch]", shape === "lead" ? "line-clamp-3" : "line-clamp-2")}>{u.description}</p>}
        {u.products.length > 0 && (
          <p className="mt-2 text-sm text-muted-foreground">
            Produk: {u.products.join(", ")}
            {u.productCount > u.products.length && `, dan ${u.productCount - u.products.length} lainnya`}
          </p>
        )}
        <div className="mt-auto flex flex-wrap items-center gap-x-5 gap-y-1 pt-5 text-sm text-muted-foreground">
          <span className="flex items-center gap-1.5"><MapPin className="size-4" aria-hidden />{u.rw ? `RW ${u.rw}` : "Medokan Semampir"}</span>
          {u.isFeatured && <span className="flex items-center gap-1.5 font-semibold text-biru"><Star className="size-4 fill-cyan text-cyan" aria-hidden />Unggulan</span>}
        </div>
      </div>
    </article>
  )
}

export const CardGrid = ({ items }: { items: PublicCard[] }) => <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{items.map((u) => <li key={u.id}><UmkmCard u={u} /></li>)}</ul>

/** Satu usaha tampil besar, sisanya mendampingi. Tetap utuh untuk satu sampai tiga usaha. */
export function FeaturedUmkm({ items: [utama, ...lain] }: { items: PublicCard[] }) {
  return (
    <ul className={cn("grid gap-6", lain.length > 0 && "lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]", lain.length > 1 && "lg:grid-rows-2")}>
      <li className={cn(lain.length > 1 && "lg:row-span-2")}><UmkmCard u={utama} shape="lead" /></li>
      {lain.map((u) => <li key={u.id}><UmkmCard u={u} shape={lain.length > 1 ? "row" : "lead"} /></li>)}
    </ul>
  )
}
