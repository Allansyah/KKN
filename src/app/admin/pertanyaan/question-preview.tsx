"use client"

import { useState } from "react"
import dynamic from "next/dynamic"
import { Eye } from "lucide-react"
import { FormProvider, useForm, useWatch } from "react-hook-form"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { NativeSelect } from "@/components/ui/native-select"
import type { Skala } from "@/features/survei/components/system-field"
import { langkahUntuk, susunLangkah, type FormStepDef } from "@/features/survei/form-steps"
import { EMPTY_UMKM, type SurveyQ, type UmkmForm } from "@/features/umkm/umkm.schema"

const StepContent = dynamic(() => import("@/features/survei/components/survey-step-content").then((m) => m.SurveyStepContent), {
  loading: () => <p role="status">Memuat isian formulir…</p>,
})

type Props = { questions: SurveyQ[]; steps: FormStepDef[]; categories: { id: string; name: string }[]; scales: Skala[] }

export function QuestionPreview(props: Props) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <button type="button" className="qst-btn-outline">
          <Eye size={16} aria-hidden="true" />
          <span>Pratinjau Formulir</span>
        </button>
      </DialogTrigger>
      <DialogContent className="flex max-h-[90dvh] flex-col sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Pratinjau Formulir</DialogTitle>
          <DialogDescription>Lihat isian yang diterima petugas sesuai bagian dan kategori usaha.</DialogDescription>
        </DialogHeader>
        <PreviewFields {...props} />
      </DialogContent>
    </Dialog>
  )
}

function PreviewFields({ questions, steps, categories, scales }: Props) {
  const form = useForm<UmkmForm>({ defaultValues: EMPTY_UMKM })
  const category = useWatch({ control: form.control, name: "categoryId" })
  const available = susunLangkah(steps, questions, category)
  const [stepId, setStepId] = useState("")
  const step = available.find((s) => s.id === stepId) ?? available[0]
  return (
    <FormProvider {...form}>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1 text-sm font-semibold">
          Kategori usaha
          <NativeSelect value={category} onChange={(e) => form.setValue("categoryId", e.target.value)}>
            <option value="">Belum dipilih</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </NativeSelect>
        </label>
        <label className="grid gap-1 text-sm font-semibold">
          Bagian formulir
          <NativeSelect value={step.id} onChange={(e) => setStepId(e.target.value)}>
            {available.map((s, i) => (
              <option key={s.id} value={s.id}>
                {i + 1}. {s.name}
              </option>
            ))}
          </NativeSelect>
        </label>
      </div>
      <div key={step.id} className="min-h-0 overflow-y-auto rounded-xl border bg-white p-4">
        <h2 className="mb-3 font-bold text-navy">{step.name}</h2>
        <fieldset disabled={!step.akhir || step.akhir === "PERSETUJUAN"} className="min-w-0">
          <StepContent
            step={step}
            questions={questions}
            categories={categories}
            scales={scales}
            goTo={(key) => setStepId(available[langkahUntuk(available, key)].id)}
          />
        </fieldset>
      </div>
    </FormProvider>
  )
}
