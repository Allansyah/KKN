"use client"

import { Button } from "@/components/ui/button"

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="m-auto flex max-w-md flex-col items-center gap-4 p-10 text-center">
      <h1 className="text-section font-extrabold text-navy">Halaman gagal dimuat</h1>
      <p className="text-muted-foreground">Periksa koneksi internet, lalu coba lagi. Bila tetap gagal, hubungi pengelola website.</p>
      <Button size="lg" onClick={reset}>Coba lagi</Button>
    </div>
  )
}
