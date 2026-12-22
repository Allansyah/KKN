import Image from "next/image"
import Link from "next/link"
import { MessageCircle, Package } from "lucide-react"
import { Button } from "@/components/ui/button"
import { rupiah, waLink } from "@/lib/format"
import { AVAILABILITY_LABEL } from "@/lib/labels"
import type { PublicProduct } from "@/features/publik/publik.service"

/** `umkm` tidak ditampilkan bila kartu berada di halaman usahanya sendiri. */
export function ProductCard({ p, umkm, whatsapp }: { p: Omit<PublicProduct, "umkm">; umkm?: PublicProduct["umkm"]; whatsapp: string | null }) {
  return (
    <article className="flex h-full flex-col overflow-hidden rounded-xl bg-card ring-1 ring-border">
      <div className="relative aspect-4/3 bg-accent">
        {p.images[0] ? <Image src={p.images[0].url} alt={p.images[0].alt} fill sizes="(max-width: 640px) 50vw, 280px" className="object-cover" /> : <Package className="absolute inset-0 m-auto size-11 text-biru" strokeWidth={1.25} aria-hidden />}
      </div>
      <div className="flex flex-1 flex-col p-5 text-sm">
        <h3 className="text-lg leading-snug font-extrabold text-navy">{p.name}</h3>
        {umkm && <Link href={`/umkm/${umkm.slug}`} className="tautan self-start text-biru">{umkm.businessName}</Link>}
        {umkm?.category && <p className="text-muted-foreground">{umkm.category}</p>}
        {p.price !== null && <p className="mt-1 text-title font-semibold">{rupiah(p.price)}{p.priceUnit && <span className="text-sm font-normal text-muted-foreground"> / {p.priceUnit}</span>}</p>}
        {p.description && <p className="mt-1 line-clamp-3 text-muted-foreground">{p.description}</p>}
        {p.variants.length > 0 && <p className="mt-1 text-muted-foreground">Variasi: {p.variants.join(", ")}</p>}
        <p className="mt-2 text-sm text-muted-foreground">{[p.category, AVAILABILITY_LABEL[p.availability], p.acceptsPreorder && "bisa pre-order", p.acceptsCustomOrder && "terima pesanan khusus"].filter(Boolean).join(", ")}</p>
        {p.images.length > 1 && <ul className="mt-3 flex flex-wrap gap-1.5">{p.images.slice(1).map((i) => <li key={i.url}><a href={i.url} target="_blank" rel="noopener"><Image src={i.url} alt={i.alt} width={44} height={44} className="size-11 rounded-md object-cover" /></a></li>)}</ul>}
        <div className="mt-auto pt-4">
          {whatsapp ? <Button asChild variant="outline" className="h-11 w-full"><a href={waLink(whatsapp, p.name)} target="_blank" rel="noopener noreferrer"><MessageCircle />Tanya penjual</a></Button>
            : umkm && <Button asChild variant="outline" className="h-11 w-full"><Link href={`/umkm/${umkm.slug}`}>Lihat usaha</Link></Button>}
        </div>
      </div>
    </article>
  )
}
