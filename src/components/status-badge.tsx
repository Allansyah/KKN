import { Ban, CheckCircle2, Clock, Eye, EyeOff, FilePen, Minus, RotateCcw } from "lucide-react"
import { cn } from "cn"
import { PUBLICATION_LABEL, VERIFICATION_LABEL } from "@/lib/labels"

const V = {
  DRAFT: ["bg-muted text-muted-foreground", FilePen], PENDING: ["bg-amber-100 text-amber-900", Clock],
  REVISION: ["bg-orange-100 text-orange-900", RotateCcw], VERIFIED: ["bg-emerald-100 text-emerald-900", CheckCircle2],
  REJECTED: ["bg-red-100 text-red-900", Ban],
} as const
const P = {
  UNPUBLISHED: ["bg-muted text-muted-foreground", Minus], PUBLISHED: ["bg-primary text-primary-foreground", Eye], HIDDEN: ["bg-accent text-accent-foreground", EyeOff],
} as const
const dasar = "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold"

export function VerificationBadge({ status }: { status: keyof typeof V }) {
  const [warna, Ikon] = V[status]
  return <span className={cn(dasar, warna)}><Ikon className="size-3.5" aria-hidden />{VERIFICATION_LABEL[status]}</span>
}
export function PublicationBadge({ status }: { status: keyof typeof P }) {
  const [warna, Ikon] = P[status]
  return <span className={cn(dasar, warna)}><Ikon className="size-3.5" aria-hidden />{PUBLICATION_LABEL[status]}</span>
}
