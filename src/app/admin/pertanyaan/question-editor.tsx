import { QuestionDialog, SystemFieldDialog } from "@/features/survei/components/question-dialog"
import { SISTEM } from "@/features/survei/form-fields"
import type { FormStepDef } from "@/features/survei/form-steps"
import type { SurveyQ } from "@/features/umkm/umkm.schema"

export type QuestionRow = Required<SurveyQ> & { _count: { answers: number } }

export function QuestionEditor({ question, stepId, categories, steps, children }: {
  question: QuestionRow
  stepId: string
  categories: { id: string; name: string }[]
  steps: FormStepDef[]
  children: React.ReactNode
}) {
  const system = question.systemKey && SISTEM.get(question.systemKey)
  const field = {
    id: question.id,
    label: question.label,
    hint: question.hint ?? "",
    required: question.required,
    isActive: question.isActive,
    stepId,
  }
  if (system) {
    return (
      <SystemFieldDialog
        steps={steps}
        value={field}
        bisaWajib={!!system.bisaWajib}
        bisaSembunyi={!system.kunci}
        dampak={system.dampak}
      >
        {children}
      </SystemFieldDialog>
    )
  }

  const { type, options, categoryIds, isActive } = question
  return (
    <QuestionDialog
      steps={steps}
      categories={categories}
      value={{ ...field, type, options, categoryIds, isActive }}
      terkunci={question._count.answers > 0}
    >
      {children}
    </QuestionDialog>
  )
}
