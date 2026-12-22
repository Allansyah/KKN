"use client"

import dynamic from "next/dynamic"

/** Peta hanya pelengkap: bila berkasnya gagal dimuat, sisa halaman (terutama formulir survei) harus tetap berfungsi. */
const PetaGagal = ({ className = "h-64" }: { className?: string }) => (
  <p className={`flex items-center justify-center bg-muted p-6 text-center text-sm text-muted-foreground ${className}`}>Peta tidak bisa dimuat karena koneksi terputus. Bagian lain tetap bisa dipakai.</p>
)

/** Leaflet membutuhkan window, jadi hanya dimuat di browser. */
export const LeafletMap = dynamic(() => import("./leaflet-map").catch(() => ({ default: PetaGagal })), {
  ssr: false,
  loading: () => <div className="flex h-full min-h-64 w-full items-center justify-center bg-muted text-sm text-muted-foreground">Memuat peta...</div>,
})
