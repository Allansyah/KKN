"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { CloudOff } from "lucide-react"
import { listDrafts } from "@/features/survei/offline/draft"
import { Button } from "@/components/ui/button"

/** Isian yang tersimpan di perangkat ini tetapi belum diterima server. */
export function LocalDrafts({ userId }: { userId: string }) {
  const [list, setList] = useState<{ id: string; name: string }[]>([])
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage hanya ada di browser
    setList(listDrafts(userId).map(({ id, draft }) => ({ id, name: draft.values.businessName || "Tanpa nama" })))
  }, [userId])
  if (!list.length) return null
  return (
    <div className="rounded-xl bg-amber-50 p-4 text-sm text-amber-950">
      <p className="flex items-center gap-2 font-semibold"><CloudOff className="size-4" />Ada isian di perangkat ini yang belum tersimpan di server</p>
      <p className="mt-1">{list.map((d) => d.name).join(", ")}</p>
      <Button asChild size="lg" variant="outline" className="mt-3"><Link href="/survei">Kirim dari mode survei</Link></Button>
    </div>
  )
}
