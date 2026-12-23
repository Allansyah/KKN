import type { Metadata, Viewport } from "next"
import { Instrument_Sans, Red_Hat_Display } from "next/font/google"
import { DaftarkanPWA } from "@/features/survei/components/pwa"
import "./survey.css"

const display = Red_Hat_Display({ subsets: ["latin"], variable: "--font-survey-heading" })
const body = Instrument_Sans({ subsets: ["latin"], variable: "--font-survey-body" })

/** Halaman di sini statis dan tanpa data, supaya aman disimpan untuk offline. Datanya diambil lewat /api/survei. */
export const metadata: Metadata = {
  title: "Survei UMKM", robots: { index: false }, manifest: "/survei.webmanifest",
  appleWebApp: { capable: true, title: "Survei UMKM", statusBarStyle: "default" },
  icons: { icon: "/ikon/192.png", apple: "/ikon/apple-180.png" },
}
export const viewport: Viewport = { themeColor: "#1B3B6F", viewportFit: "cover" }

export default function Layout({ children }: { children: React.ReactNode }) {
  return <div className={`survey-skin flex min-h-dvh flex-1 flex-col ${display.variable} ${body.variable}`}>{children}<DaftarkanPWA /></div>
}
