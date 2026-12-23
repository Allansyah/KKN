"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import type { UseFormReturn } from "react-hook-form"
import { toast } from "sonner"
import { uuid } from "@/lib/format"
import { draftLock, draftPrefix, dropDraft, KirimGagal, putUmkm, readDraft, tukarFoto, uploadPending, writeDraft, type LocalDraft } from "@/features/survei/offline/draft"
import { fotoJawaban, umkmSchema, type UmkmForm } from "@/features/umkm/umkm.schema"

export type SyncStatus = "idle" | "dirty" | "saving" | "saved" | "offline" | "invalid" | "conflict" | "error" | "login"

/**
 * Sinkronisasi formulir ke server.
 * - Setiap perubahan langsung disalin ke localStorage, lalu dikirim ke server bila autosave aktif.
 * - Status "saved" hanya muncul setelah server menjawab berhasil.
 * - Foto baru disimpan dulu di perangkat, lalu diunggah sebelum isiannya dikirim.
 * - ID data dibuat di perangkat dan clientKey ikut disimpan, jadi kiriman ulang tidak menggandakan data.
 */
export function useDraftSync({ id, userId, revision, lastClientKey, form, autosave }: {
  id: string; userId: string; revision: number; lastClientKey: string | null; form: UseFormReturn<UmkmForm>; autosave: boolean
}) {
  const storageKey = draftPrefix(userId) + id
  const [status, setStatus] = useState<SyncStatus>("idle")
  const [message, setMessage] = useState("")
  const [savedAt, setSavedAt] = useState<Date | null>(null)
  const [localOk, setLocalOk] = useState(true)

  const base = useRef(revision)
  const clientKey = useRef("")
  const version = useRef(0)
  const running = useRef<Promise<SyncStatus> | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const conflict = useRef(false)

  const writeLocal = useCallback((submit?: boolean) => {
    try {
      writeDraft(userId, id, { values: form.getValues(), baseRevision: base.current, clientKey: clientKey.current, at: Date.now(), submit })
      setLocalOk(true)
      return true
    } catch {
      setLocalOk(false)
      return false
    }
  }, [form, id, userId])

  const send = useCallback(async (force: boolean): Promise<SyncStatus> => {
    const berakhir = (st: SyncStatus, pesan = "") => {
      conflict.current = st === "conflict"
      setStatus(st)
      setMessage(pesan)
      return st
    }
    clearTimeout(timer.current)
    timer.current = undefined
    const cek = umkmSchema.safeParse(form.getValues())
    if (!cek.success) return berakhir("invalid", cek.error.issues[0].message)
    setStatus("saving")
    try {
      await uploadPending(form.getValues(), (lama, baru) => {
        const v = form.getValues()
        const tukar = <T extends { key: string; url: string }>(daftar: T[]) => daftar.map((i) => (i.key === lama ? { ...i, ...baru } : i))
        if (v.images.some((i) => i.key === lama)) form.setValue("images", tukar(v.images))
        v.products.forEach((p, n) => { if (p.images.some((i) => i.key === lama)) form.setValue(`products.${n}.images`, tukar(p.images)) })
        if (fotoJawaban(v.answers).some((i) => i.key === lama)) form.setValue("answers", tukarFoto(v, lama, baru).answers)
      })
      // Penggantian foto di atas ikut memicu autosave; yang dikirim di bawah sudah memuatnya.
      clearTimeout(timer.current)
      timer.current = undefined
      setStatus("saving")
      const snapshot = version.current
      const parsed = umkmSchema.safeParse(form.getValues())
      if (!parsed.success) return berakhir("invalid", parsed.error.issues[0].message)
      const { revision: baru } = await putUmkm(id, parsed.data, force ? null : base.current, clientKey.current)
      base.current = baru
      conflict.current = false
      if (version.current !== snapshot) {
        writeLocal()
        setStatus("dirty")
        return "dirty"
      }
      try { localStorage.removeItem(storageKey) } catch { /* penyimpanan diblokir browser */ }
      setSavedAt(new Date())
      return berakhir("saved")
    } catch (e) {
      const h = e instanceof KirimGagal ? e.hasil : { status: "error" as const, message: "Terjadi kesalahan saat menyimpan." }
      return berakhir(h.status, h.message)
    }
  }, [form, id, storageKey, writeLocal])

  /** Simpan sekarang; antre bila masih ada penyimpanan yang berjalan. */
  const save = useCallback(async (force = false): Promise<SyncStatus> => {
    while (running.current) await running.current
    const p = send(force)
    running.current = p
    try {
      return await p
    } finally {
      running.current = null
    }
  }, [send])

  const changed = useCallback(() => {
    version.current++
    writeLocal()
    if (conflict.current) return
    setStatus((s) => (s === "offline" || s === "login" ? s : "dirty"))
    if (!autosave) return
    clearTimeout(timer.current)
    timer.current = setTimeout(() => void save(), 1500)
  }, [autosave, save, writeLocal])

  // Pulihkan salinan lokal yang belum sempat terkirim.
  useEffect(() => {
    clientKey.current ||= uuid()
    const d: LocalDraft | null = readDraft(userId, id)
    if (d) {
      clientKey.current = d.clientKey
      form.reset(d.values)
      if (d.baseRevision === revision || d.clientKey === lastClientKey) {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- sumbernya localStorage, hanya ada di browser
        changed()
        toast.info(d.submit ? "Pengiriman otomatis dibatalkan karena isian dibuka lagi. Tekan Kirim verifikasi bila sudah selesai." : "Isian yang belum terkirim dari perangkat ini dipulihkan.")
      } else {
        conflict.current = true
        setStatus("conflict")
      }
    }
    const unsub = form.subscribe({ formState: { values: true }, callback: ({ name }) => { if (name) changed() } })
    // Selama formulir terbuka, daftar survei tidak boleh ikut mengirim isian yang sama.
    let lepas = () => {}
    void navigator.locks?.request(draftLock(id), () => new Promise<void>((r) => { lepas = r }))
    return () => {
      unsub()
      lepas()
      if (timer.current) void save()
    }
    // Hanya saat pertama dibuka.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Halaman ditinggal (pindah aplikasi, tab ditutup, layar mati): kirim yang tertunda sekarang juga,
  // tanpa menunggu jeda autosave. Salinan di perangkat sudah tersimpan di setiap ketikan.
  useEffect(() => {
    if (!autosave) return
    const tinggal = () => {
      if (document.visibilityState !== "hidden" || !timer.current) return
      clearTimeout(timer.current)
      void save()
    }
    document.addEventListener("visibilitychange", tinggal)
    return () => document.removeEventListener("visibilitychange", tinggal)
  }, [autosave, save])

  // Peringatan browser hanya bila isian benar-benar bisa hilang: penyimpanan perangkat ditolak,
  // sedang mengirim, atau data terkirim yang perubahannya hanya tersimpan setelah menekan Simpan.
  useEffect(() => {
    const rawan = status === "saving" || (status === "dirty" && (!autosave || !localOk)) || (!localOk && (status === "offline" || status === "error"))
    if (!rawan) return
    const tahan = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = "" }
    window.addEventListener("beforeunload", tahan)
    return () => window.removeEventListener("beforeunload", tahan)
  }, [status, autosave, localOk])

  // Coba kirim ulang begitu koneksi kembali.
  useEffect(() => {
    if (status !== "offline") return
    const ulang = () => void save()
    window.addEventListener("online", ulang)
    const t = setInterval(ulang, 20_000)
    return () => { window.removeEventListener("online", ulang); clearInterval(t) }
  }, [status, save])

  /** Buang salinan lokal dan pakai data server. */
  const discardLocal = useCallback(() => {
    void dropDraft(userId, id).catch(() => {}).finally(() => location.reload())
  }, [id, userId])

  /** Titipkan pengiriman verifikasi; daftar survei menuntaskannya begitu ada internet. */
  const queueSubmit = useCallback(() => {
    clearTimeout(timer.current)
    timer.current = undefined
    return writeLocal(true)
  }, [writeLocal])

  return { status, message, savedAt, localOk, save, changed, discardLocal, queueSubmit, preserveDraft: writeLocal }
}
