"use client"

import { useState } from "react"
import { CheckCircle2, Eye, EyeOff } from "lucide-react"
import { hideAction, publishAction, reviewAction } from "@/features/verifikasi/verifikasi.actions"
import { ActionButton } from "@/components/admin/action-button"
import { DecisionDialog } from "./decision-dialog"
import { CheckRow } from "@/components/form/fields"

export function ReviewPanel({ id, revision, verification, publication, canVerify, canPublish, criteria, profileConsent }: {
  id: string; revision: number; verification: string; publication: string; canVerify: boolean; canPublish: boolean; criteria: string[]; profileConsent: boolean
}) {
  const [cek, setCek] = useState<string[]>([])
  const putuskan = (decision: "VERIFIED" | "REVISION" | "REJECTED") => (notes: string) => reviewAction(id, { decision, notes, revision })
  const pending = verification === "PENDING"
  return (
    <div className="flex flex-col gap-4">
      {pending && !canVerify && <p>Menunggu keputusan petugas verifikasi.</p>}
      {!pending && <p className="rounded-lg border bg-muted px-3 py-2 text-sm font-medium">
        {verification === "VERIFIED" ? publication === "PUBLISHED" ? "UMKM telah diverifikasi dan dipublikasikan." : "UMKM telah diverifikasi." : verification === "REVISION" ? "Permintaan revisi telah dikirim ke petugas." : "Pengajuan UMKM telah ditolak."}
      </p>}
      {canVerify && verification !== "DRAFT" && verification !== "REVISION" && (
        <div className="grid grid-cols-2 gap-2">
          {pending && <ActionButton size="lg" className="col-span-2 bg-[#296199] text-white hover:bg-[#002555]" action={putuskan("VERIFIED")} success="Data diverifikasi." note="Catatan (opsional)" confirm={{ title: "Setujui verifikasi", text: "Pastikan identitas, produk, foto, lokasi, dan persetujuan sudah diperiksa. Data belum tampil ke publik sampai dipublikasikan." }}><CheckCircle2 />Setujui verifikasi</ActionButton>}
          <DecisionDialog id={id} revision={revision} decision="REVISION" published={publication === "PUBLISHED"}>{pending ? "Minta revisi" : "Buka revisi"}</DecisionDialog>
          {pending && <DecisionDialog id={id} revision={revision} decision="REJECTED" published={false}>Tolak</DecisionDialog>}
        </div>
      )}
      {canPublish && verification === "VERIFIED" && publication !== "PUBLISHED" && (
        profileConsent ? (
          <div className="flex flex-col gap-2">
            <p className="text-sm font-semibold">Kriteria kurasi</p>
            {criteria.map((k) => <CheckRow key={k} label={k} checked={cek.includes(k)} onChange={(v) => setCek(v ? [...cek, k] : cek.filter((x) => x !== k))} />)}
            <ActionButton size="lg" className="mt-2 self-start" disabled={cek.length < criteria.length} action={() => publishAction(id, cek)} success="UMKM tampil di website publik."><Eye />Publikasikan</ActionButton>
          </div>
        ) : <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-950">Belum bisa dipublikasikan karena pemilik belum menyetujui profil usahanya ditampilkan.</p>
      )}
      {canPublish && publication === "PUBLISHED" && (
        <ActionButton size="lg" variant="outline" className="self-start" action={(n) => hideAction(id, n)} success="UMKM disembunyikan." note="Alasan menyembunyikan" confirm={{ title: "Sembunyikan", text: "UMKM dan produknya langsung hilang dari katalog dan peta publik." }}><EyeOff />Sembunyikan dari publik</ActionButton>
      )}
    </div>
  )
}
