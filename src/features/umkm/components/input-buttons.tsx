import Link from "next/link"
import { Monitor, Smartphone } from "lucide-react"
import { Button } from "@/components/ui/button"

/** Dua pintu mendata UMKM. Datanya sama: mode HP menyimpan draft di perangkat dan bisa offline. */
export function InputButtons() {
  return (
    <>
      <Button asChild size="lg" variant="outline"><Link href="/survei" prefetch={false} title="Tampilan khusus HP, tetap bisa dipakai saat sinyal hilang"><Smartphone />Input lewat HP</Link></Button>
      <Button asChild size="lg"><Link href="/admin/umkm/baru" prefetch={false} title="Formulir lengkap untuk layar lebar"><Monitor />Input di komputer</Link></Button>
    </>
  )
}
