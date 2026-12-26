"use client"

import { useEffect, useRef, type ReactNode } from "react"

export function ScrollReveal({ className, children }: { className: string; children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!root.current || !("IntersectionObserver" in window)) return

    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.setAttribute("data-reveal", "visible")
          observer.unobserve(entry.target)
        }
      }
    })

    const targets = root.current.querySelectorAll<HTMLElement>("[data-reveal]")
    for (const target of targets) {
      // Konten pada layar pertama atau di atas posisi gulir yang dipulihkan tetap langsung terbaca.
      if (target.getBoundingClientRect().top >= window.innerHeight || !target.getClientRects().length) {
        target.dataset.reveal = "pending"
        observer.observe(target)
      }
    }
    return () => {
      observer.disconnect()
      for (const target of targets) target.dataset.reveal = ""
    }
  }, [children])

  return <div ref={root} className={className}>{children}</div>
}
