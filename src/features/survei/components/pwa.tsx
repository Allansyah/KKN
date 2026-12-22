"use client"

import { useEffect, useState } from "react"
import { Download, Share } from "lucide-react"
import { Button } from "@/components/ui/button"

type AcaraPasang = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }

/** Daftarkan service worker khusus mode survei. Saat pengembangan justru dilepas agar berkas lama tidak terpakai. */
export function DaftarkanPWA() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return
    if (process.env.NODE_ENV !== "production") {
      void navigator.serviceWorker.getRegistration("/survei").then((r) => r?.unregister())
      return
    }
    navigator.serviceWorker.register("/sw.js", { scope: "/survei", updateViaCache: "none" }).catch((e) => console.error("Mode offline tidak aktif", e))
    void navigator.storage?.persist?.() // minta browser tidak menghapus draft dan foto saat memori penuh
  }, [])
  return null
}

/** Ajakan memasang aplikasi. Hilang bila sudah dibuka sebagai aplikasi. */
export function PasangAplikasi() {
  const [acara, setAcara] = useState<AcaraPasang | null>(null)
  const [ios, setIos] = useState(false)
  useEffect(() => {
    if (matchMedia("(display-mode: standalone)").matches) return
    // eslint-disable-next-line react-hooks/set-state-in-effect -- hanya diketahui di browser
    setIos(/iPad|iPhone|iPod/.test(navigator.userAgent))
    const siap = (e: Event) => { e.preventDefault(); setAcara(e as AcaraPasang) }
    const pasang = () => setAcara(null)
    window.addEventListener("beforeinstallprompt", siap)
    window.addEventListener("appinstalled", pasang)
    return () => { window.removeEventListener("beforeinstallprompt", siap); window.removeEventListener("appinstalled", pasang) }
  }, [])
  if (!acara && !ios) return null
  return (
    <section className="rounded-xl bg-secondary p-4">
      <h2 className="font-extrabold text-navy">Pasang di HP</h2>
      <p className="mt-1 text-sm text-muted-foreground">Dibuka seperti aplikasi dan tetap bisa dipakai saat sinyal hilang.</p>
      {acara ? <Button size="lg" className="mt-3" onClick={async () => { await acara.prompt(); await acara.userChoice; setAcara(null) }}><Download />Pasang aplikasi</Button>
        : <p className="mt-3 flex items-start gap-2 text-sm"><Share className="mt-0.5 size-4 shrink-0" aria-hidden />Di Safari, tekan tombol Bagikan, lalu pilih Tambah ke Layar Utama.</p>}
    </section>
  )
}
