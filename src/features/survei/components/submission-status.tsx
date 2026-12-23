"use client"

import { useEffect, useRef, useState } from "react"
import { AlertCircle, ArrowLeft, CircleCheck, Clock, CloudOff, Loader2, Plus, RefreshCw, Smartphone, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { tanggalJam } from "@/lib/format"

export type SubmissionResult =
  | { status: "sent"; name: string; submittedAt?: string | null }
  | { status: "failed"; name: string; message: string; offline: boolean; storage: "server" | "device" | "open" }

export function SubmissionStatus({ result, id, listHref, pending, onBack, onRetry, onQueue, canQueue }: {
  result: SubmissionResult; id: string; listHref: string; pending: boolean; canQueue: boolean
  onBack: () => void; onRetry: () => void; onQueue: () => boolean
}) {
  const heading = useRef<HTMLHeadingElement>(null)
  const [queueError, setQueueError] = useState(false)
  const sent = result.status === "sent"
  const StatusIcon = sent ? CircleCheck : result.offline ? CloudOff : AlertCircle

  useEffect(() => {
    window.scrollTo(0, 0)
    heading.current?.focus({ preventScroll: true })
  }, [])

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="survey-header sticky top-0 z-20 px-4 pt-[calc(1rem+env(safe-area-inset-top,0px))] pb-4">
        <div className="mx-auto flex max-w-md items-center gap-2">
          {sent ? (
            <Button asChild variant="ghost" size="icon-lg" className="size-11 text-white hover:bg-white/10 hover:text-white">
              <a href={listHref} aria-label="Kembali ke daftar survei"><X aria-hidden /></a>
            </Button>
          ) : (
            <Button type="button" variant="ghost" size="icon-lg" className="size-11 text-white hover:bg-white/10 hover:text-white" onClick={onBack} disabled={pending} aria-label="Kembali ke halaman tinjau"><ArrowLeft aria-hidden /></Button>
          )}
          <div className="min-w-0">
            <h1 className="truncate text-lg leading-6 font-semibold">{result.name}</h1>
            <p className="text-xs leading-[1.125rem] text-white/80">Status Pengiriman</p>
          </div>
        </div>
      </header>
      <div className="mx-auto flex w-full max-w-[30rem] flex-1 flex-col justify-center gap-4 px-4 pt-6 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))]">
        <section className="flex flex-col items-center gap-4 rounded-xl border border-(--survey-border) bg-white p-6 text-center">
          <div className={sent ? "flex size-16 items-center justify-center rounded-full bg-(--survey-green-soft) text-(--survey-green)" : "flex size-16 items-center justify-center rounded-full bg-(--survey-red-soft) text-(--survey-red)"}>
            <StatusIcon className="size-9" aria-hidden />
          </div>
          <div className="space-y-1">
            <h2 ref={heading} tabIndex={-1} className="text-[1.375rem] leading-7 font-semibold text-(--survey-navy) outline-none">
              {sent ? "Data UMKM Berhasil Dikirim" : "Pengiriman Data Gagal"}
            </h2>
            <p className="text-sm leading-5 text-(--survey-muted)">
              {sent ? `Data ${result.name} telah diterima server dan masuk ke antrean verifikasi admin kelurahan.` : result.message}
            </p>
          </div>
        </section>

        {sent ? (
          <>
            <section className="overflow-hidden rounded-xl border border-(--survey-border) bg-white">
              <div className="flex items-center justify-between gap-2 border-b border-(--survey-border) bg-(--survey-panel) px-4 py-2">
                <h3 className="text-sm font-semibold text-(--survey-navy)">Bukti Pengiriman</h3>
                <span className="rounded-full bg-(--survey-green-soft) px-2.5 py-0.5 text-xs font-semibold text-(--survey-green-deep)">Terkirim</span>
              </div>
              <dl className="divide-y divide-(--survey-border)">
                <Bukti label="Nomor referensi" isi={id} />
                <Bukti label="Waktu kirim" isi={result.submittedAt ? `${tanggalJam(result.submittedAt)} WIB` : "Tidak tercatat"} />
                <Bukti label="Status verifikasi" isi="Menunggu verifikasi" />
              </dl>
            </section>
            <div className="grid gap-2 pt-1">
              <Button asChild size="lg" className="h-12 bg-(--survey-action) hover:bg-(--survey-navy)"><a href={listHref}>Kembali ke Daftar Survei</a></Button>
              <Button asChild size="lg" variant="outline" className="survey-outline h-12"><a href="/survei/isi"><Plus aria-hidden />Tambah Data UMKM Baru</a></Button>
            </div>
          </>
        ) : (
          <>
            <section className="flex items-start gap-2 rounded-xl border border-[#b45309]/30 bg-[#fef3c7]/40 p-4 text-(--survey-amber-deep)">
              <Smartphone className="mt-0.5 size-5 shrink-0" aria-hidden />
              <div className="space-y-1">
                <h3 className="text-sm font-semibold">{result.storage === "server" ? "Draft sudah tersimpan di server" : result.storage === "device" ? "Data aman tersimpan di HP" : "Formulir masih terbuka"}</h3>
                <p className="text-xs leading-[1.125rem]">
                  {result.storage === "server" ? "Isian sudah disimpan. Coba kirim ulang untuk mendapatkan konfirmasi pengiriman."
                    : result.storage === "device" ? "Isian tetap tersedia di perangkat ini. Anda bisa mencoba kirim ulang."
                    : "Penyimpanan belum terkonfirmasi. Biarkan halaman terbuka agar isian tidak hilang."}
                </p>
              </div>
            </section>
            <div className="grid gap-2 pt-1">
              <Button type="button" size="lg" className="h-12 bg-(--survey-action) hover:bg-(--survey-navy)" onClick={() => { setQueueError(false); onRetry() }} disabled={pending}>
                {pending ? <Loader2 className="animate-spin" aria-hidden /> : <RefreshCw aria-hidden />}Coba Kirim Ulang
              </Button>
              {canQueue && (
                <Button type="button" size="lg" variant="outline" className="survey-outline h-12" onClick={() => setQueueError(!onQueue())} disabled={pending}>
                  <Clock aria-hidden />Simpan di Daftar Tertunda
                </Button>
              )}
              {queueError && <p role="alert" className="text-sm text-(--survey-red-deep)">Isian belum bisa disimpan di HP. Coba kirim ulang saat koneksi tersedia.</p>}
              <Button type="button" size="lg" variant="ghost" className="text-(--survey-navy)" onClick={onBack} disabled={pending}>Kembali ke Halaman Tinjau</Button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

function Bukti({ label, isi }: { label: string; isi: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 px-4 py-2">
      <dt className="shrink-0 text-xs text-(--survey-muted)">{label}</dt>
      <dd className="min-w-0 text-right text-sm font-semibold break-words tabular-nums">{isi}</dd>
    </div>
  )
}
