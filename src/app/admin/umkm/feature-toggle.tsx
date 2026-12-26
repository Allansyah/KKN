"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { Loader2, Star } from "lucide-react"
import { toast } from "sonner"
import { featureAction } from "@/features/verifikasi/verifikasi.actions"

export function FeatureToggle({
  id,
  name,
  initialFeatured,
  canFeature,
}: {
  id: string
  name: string
  initialFeatured: boolean
  canFeature: boolean
}) {
  const router = useRouter()
  const [featured, setFeatured] = useState(initialFeatured)
  const [pending, startTransition] = useTransition()

  function toggle() {
    if (!canFeature || pending) return
    const next = !featured
    setFeatured(next)
    startTransition(async () => {
      const res = await featureAction(id, next).catch(() => ({ ok: false as const, error: "Koneksi terputus. Coba lagi." }))
      if (!res.ok) {
        setFeatured(!next)
        toast.error(res.error)
        return
      }
      toast.success(next ? `${name} ditandai sebagai UMKM unggulan.` : `${name} dihapus dari UMKM unggulan.`)
      router.refresh()
    })
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={!canFeature || pending}
      aria-pressed={featured}
      aria-label={featured ? `Batalkan unggulan ${name}` : `Jadikan ${name} unggulan`}
      title={canFeature ? (featured ? "Batalkan unggulan" : "Jadikan unggulan") : (featured ? "UMKM unggulan" : "Bukan unggulan")}
      className={`umkm-star-btn ${featured ? "is-featured" : ""}`}
    >
      {pending ? (
        <Loader2 size={15} className="animate-spin" aria-hidden="true" />
      ) : (
        <Star size={15} fill={featured ? "currentColor" : "none"} aria-hidden="true" />
      )}
    </button>
  )
}
