import type { Metadata, Viewport } from "next"
import { DaftarkanPWA } from "@/features/survei/components/pwa"

/** Halaman di sini statis dan tanpa data, supaya aman disimpan untuk offline. Datanya diambil lewat /api/survei. */
export const metadata: Metadata = {
  title: "Survei UMKM", robots: { index: false }, manifest: "/survei.webmanifest",
  appleWebApp: { capable: true, title: "Survei UMKM", statusBarStyle: "default" },
  icons: { icon: "/ikon/192.png", apple: "/ikon/apple-180.png" },
}
export const viewport: Viewport = { themeColor: "#084070", viewportFit: "cover" }

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}<DaftarkanPWA /></>
}
