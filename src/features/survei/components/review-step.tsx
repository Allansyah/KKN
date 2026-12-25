"use client"

import { useWatch } from "react-hook-form"
import { AlertTriangle, CheckCircle2, Eye, Lock } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "cn"
import { rupiah, wilayah } from "@/lib/format"
import { BUSINESS_STATUS_LABEL, LEGAL_LABEL, ONLINE_READY_LABEL, PLATFORM_LABEL, keys } from "@/lib/labels"
import { berlaku, completeness, submitIssues, terjawab, type SurveyQ, type UmkmForm } from "@/features/umkm/umkm.schema"

/** Pratinjau: memperlihatkan bagian mana yang akan dilihat publik dan mana yang hanya internal. */
export function ReviewStep({ categories, scales, questions, goTo, survei = false }: {
  categories: { id: string; name: string }[]; scales: { id: string; name: string }[]; questions: SurveyQ[]; goTo: (step: string) => void; survei?: boolean
}) {
  const d = useWatch<UmkmForm>() as UmkmForm
  const issues = submitIssues(d, questions)
  const persen = completeness(d)
  const tambahan = questions.filter((q) => !q.systemKey && q.isActive !== false && berlaku(q, d.categoryId))
  const c = d.consents
  const baris: [string, string, boolean][] = [
    ["Nama usaha", d.businessName, c.PROFILE],
    ["Kategori", categories.find((k) => k.id === d.categoryId)?.name ?? "", c.PROFILE],
    ["Deskripsi", d.description, c.PROFILE],
    ["Status usaha", BUSINESS_STATUS_LABEL[d.businessStatus], c.PROFILE],
    ["Nama pemilik", d.ownerName, c.PROFILE && c.OWNER_NAME],
    ["Kontak pemilik", d.privatePhone, false],
    ["WhatsApp bisnis", d.whatsapp, c.PROFILE && c.WHATSAPP],
    ["Alamat dan titik peta", [d.address, d.latitude !== null ? `${d.latitude}, ${d.longitude}` : ""].filter(Boolean).join(" | "), c.PROFILE && c.LOCATION],
    ["Wilayah", wilayah(d.rw, d.rt), c.PROFILE],
    ["Status NIB", LEGAL_LABEL[d.nibStatus], false],
    ["Produk", d.products.map((p) => `${p.name || "(tanpa nama)"}${p.price ? ` (${rupiah(p.price)})` : ""}`).join(", "), c.PROFILE],
    ["Media sosial", keys(PLATFORM_LABEL).filter((p) => d.social[p]).map((p) => PLATFORM_LABEL[p]).join(", "), c.PROFILE && c.SOCIAL_LINKS],
    ["Foto usaha", `${d.images.filter((i) => i.imageType !== "BANNER").length} foto`, c.PROFILE && c.BUSINESS_PHOTO],
    ["Foto produk", `${d.products.reduce((n, p) => n + p.images.length, 0)} foto`, c.PROFILE && c.PRODUCT_PHOTO],
    ["Skala usaha", scales.find((k) => k.id === d.scaleId)?.name ?? "", false],
    ["Bisa dipasarkan online", d.onlineReady ? ONLINE_READY_LABEL[d.onlineReady] : "", false],
    ["Kendala dan harapan", [d.challenges, d.hopes].filter(Boolean).join(" | "), false],
    ...(tambahan.length ? [["Pertanyaan tambahan", `${tambahan.filter((q) => terjawab(d.answers?.[q.id])).length} dari ${tambahan.length} dijawab`, false] as [string, string, boolean]] : []),
  ]
  const belumLengkap = issues.length > 0
  const kekurangan = (
    <ul className="mt-2 flex flex-col">
      {issues.map((i) => (
        <li key={i.message}><Button type="button" variant="link" className="h-auto min-h-10 px-0 text-left whitespace-normal text-amber-950 underline" onClick={() => goTo(i.step)}>{i.message}</Button></li>
      ))}
    </ul>
  )
  if (survei) {
    const IkonStatus = belumLengkap ? AlertTriangle : CheckCircle2
    return (
      <div className="grid gap-4">
        <section className="flex items-start gap-2 rounded-xl border border-(--survey-border) bg-white p-4">
          <IkonStatus className={cn("mt-0.5 size-5 shrink-0", belumLengkap ? "text-(--survey-amber-deep)" : "text-(--survey-green)")} aria-hidden />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-baseline justify-between gap-x-2">
              <h3 className="text-sm font-semibold text-(--survey-navy)">{belumLengkap ? "Lengkapi sebelum dikirim" : "Siap dikirim"}</h3>
              <span className={cn("text-xs font-semibold tabular-nums", belumLengkap ? "text-(--survey-amber-deep)" : "text-(--survey-green)")} aria-label={`Kelengkapan data ${persen} persen`}>{persen}% terisi</span>
            </div>
            {belumLengkap ? kekurangan : <p className="mt-1 text-xs leading-[1.125rem] text-(--survey-muted)">Data wajib sudah lengkap. Siap dikirim untuk verifikasi.</p>}
          </div>
        </section>
        <section className="overflow-hidden rounded-xl border border-(--survey-border) bg-white">
          <div className="flex items-center justify-between gap-2 border-b border-(--survey-border) bg-(--survey-panel) px-4 py-2">
            <h3 className="text-sm font-semibold text-(--survey-navy)">Ringkasan Isian</h3>
            <span className="text-xs text-(--survey-muted)">Publik &amp; Internal</span>
          </div>
          <dl className="divide-y divide-(--survey-border)">
            {baris.map(([label, isi, publik]) => (
              <div key={label} className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4 px-4 py-2">
                <dt className="text-xs leading-[1.125rem] text-(--survey-muted)">{label}</dt>
                <dd className="col-start-1 mt-0.5 text-sm leading-5 break-words whitespace-pre-line">{isi || "Belum diisi"}</dd>
                <dd className={cn("col-start-2 row-span-2 row-start-1 rounded-full px-2.5 py-0.5 text-xs", publik ? "bg-(--survey-blue-soft) text-[#084d85]" : "bg-[#e9e7ed] text-(--survey-muted)")}>{publik ? "Publik" : "Internal"}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        <div className="flex justify-between text-sm"><span>Kelengkapan data</span><strong className="tabular-nums">{persen}%</strong></div>
        <progress className="mt-1 h-2 w-full accent-biru" value={persen} max={100} aria-label="Kelengkapan data" />
      </div>
      {issues.length ? (
        <div className="rounded-lg bg-amber-50 p-4 text-sm text-amber-950">
          <p className="flex items-center gap-2 font-semibold"><AlertTriangle className="size-4" />Lengkapi dulu sebelum dikirim</p>
          {kekurangan}
        </div>
      ) : (
        <p className="flex items-center gap-2 rounded-lg bg-emerald-50 p-4 text-sm text-emerald-900"><CheckCircle2 className="size-4" />Syarat minimum terpenuhi. Data siap dikirim untuk verifikasi.</p>
      )}
      <dl className="divide-y rounded-lg border bg-card">
        {baris.map(([label, isi, publik]) => (
          <div key={label} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-0.5 p-3 text-base sm:grid-cols-[11rem_minmax(0,1fr)_auto] sm:text-sm sm:gap-4">
            <dt className="text-sm text-muted-foreground">{label}</dt>
            <dd className="min-w-0 break-words whitespace-pre-line max-sm:order-1 max-sm:col-span-2">{isi || "Belum diisi"}</dd>
            <dd className="flex items-center gap-1 text-xs text-muted-foreground">{publik ? <><Eye className="size-3.5" />Publik</> : <><Lock className="size-3.5" />Internal</>}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
