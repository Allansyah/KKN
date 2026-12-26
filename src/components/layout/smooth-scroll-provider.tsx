"use client"

import { useEffect, useRef, type ReactNode } from "react"
import { usePathname } from "next/navigation"
import Lenis from "lenis"
import "lenis/dist/lenis.css"

/**
 * Mengaktifkan smooth scrolling global menggunakan Lenis di root layout,
 * menghormati preferensi prefers-reduced-motion, dan menyelaraskan posisi
 * gulir ke atas secara bersih setiap kali rute navigasi berpindah.
 */
export function SmoothScrollProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const lenisRef = useRef<Lenis | null>(null)
  const prevPathRef = useRef(pathname)

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)")

    const startLenis = () => {
      if (lenisRef.current || media.matches) return
      lenisRef.current = new Lenis({
        duration: 1.1,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
        autoRaf: true,
        anchors: true,
        stopInertiaOnNavigate: true,
      })
    }

    const stopLenis = () => {
      if (!lenisRef.current) return
      lenisRef.current.destroy()
      lenisRef.current = null
    }

    const handleMotionChange = (event: MediaQueryListEvent) => {
      if (event.matches) stopLenis()
      else startLenis()
    }

    startLenis()
    media.addEventListener("change", handleMotionChange)

    return () => {
      media.removeEventListener("change", handleMotionChange)
      stopLenis()
    }
  }, [])

  useEffect(() => {
    if (prevPathRef.current === pathname) return
    prevPathRef.current = pathname

    const lenis = lenisRef.current
    const hash = window.location.hash
    if (hash) {
      const target = document.getElementById(decodeURIComponent(hash.slice(1)))
      if (target) {
        if (lenis) lenis.scrollTo(target, { immediate: true, force: true })
        else target.scrollIntoView()
        return
      }
    }

    if (lenis) {
      lenis.scrollTo(0, { immediate: true, force: true })
      lenis.resize()
    } else {
      window.scrollTo({ top: 0, left: 0, behavior: "auto" })
    }
  }, [pathname])

  return <>{children}</>
}
