import Link from "next/link"
import { Button } from "@/components/ui/button"

export default function NotFound() {
  return (
    <div className="m-auto flex max-w-md flex-col items-center gap-4 p-10 text-center">
      <h1 className="text-section font-extrabold text-navy">Halaman tidak ditemukan</h1>
      <p className="text-muted-foreground">Alamatnya salah, atau usaha ini sudah tidak dipublikasikan.</p>
      <Button asChild size="lg"><Link href="/umkm">Lihat katalog UMKM</Link></Button>
    </div>
  )
}
