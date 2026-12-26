"use client"

import { cn } from "cn"
import { CheckField } from "@/components/form/fields"
import { ReviewStep } from "@/features/survei/components/review-step"
import { PertanyaanAdmin } from "@/features/survei/components/survey-questions"
import { IsianSistemField, type Skala } from "@/features/survei/components/system-field"
import { SISTEM } from "@/features/survei/form-fields"
import { CONSENT_TEXT, CONSENT_VERSION, keys } from "@/lib/labels"
import type { Langkah } from "@/features/survei/form-steps"
import type { SurveyQ } from "@/features/umkm/umkm.schema"

export function SurveyStepContent({ step, categories, scales, questions, goTo, survei = false }: {
  step: Langkah
  categories: { id: string; name: string }[]
  scales: Skala[]
  questions: SurveyQ[]
  goTo: (step: string) => void
  survei?: boolean
}) {
  return (
    <div className="flex flex-col gap-6">
      {step.questions.length > 0 && (
        <div data-survey-fields={survei ? "" : undefined} className={cn("grid gap-5", !survei && "sm:grid-cols-2")}>
          {step.questions.map((q) => {
            const label = q.required ? `${q.label} (wajib)` : q.label
            const penuh = !q.systemKey || SISTEM.get(q.systemKey)?.penuh
            return (
              <div key={q.id} className={cn("min-w-0", !survei && penuh && "sm:col-span-2")}>
                {q.systemKey
                  ? <IsianSistemField k={q.systemKey} label={label} hint={q.hint ?? undefined} categories={categories} scales={scales} />
                  : <PertanyaanAdmin q={q} />}
              </div>
            )
          })}
        </div>
      )}
      {step.questions.some((q) => !q.systemKey) && <p className="text-sm text-muted-foreground">Jawaban pertanyaan tambahan bersifat internal dan tidak ditampilkan ke publik.</p>}
      {step.akhir === "PERSETUJUAN" && (
        <div className="flex flex-col gap-3">
          <p className="mb-1">Bacakan satu per satu kepada pemilik. Centang hanya yang disetujui. Bagian yang tidak disetujui tidak akan tampil di website.</p>
          {keys(CONSENT_TEXT).map((c) => <CheckField key={c} name={`consents.${c}`} label={CONSENT_TEXT[c]} hint={c === "ADMIN_DATA" ? "Wajib sebelum data dikirim" : undefined} />)}
          <p className="text-sm text-muted-foreground">Tanggal dan nama petugas dicatat otomatis. Versi pernyataan {CONSENT_VERSION}.</p>
        </div>
      )}
      {step.akhir === "TINJAU" && <ReviewStep categories={categories} scales={scales} questions={questions} goTo={goTo} survei={survei} />}
    </div>
  )
}
