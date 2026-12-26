"use client"

import { Accordion } from "radix-ui"
import { ChevronDown } from "lucide-react"

export function TentangFaq({ items }: {
  items: { qDesktop: string; qMobile: string; a: string }[]
}) {
  return <Accordion.Root type="multiple" className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start" aria-labelledby="tentang-faq-title">
    {items.map((item, index) => <Accordion.Item key={item.qDesktop} value={String(index)} className="tentang-faq-item">
      <Accordion.Header asChild>
        <h3><Accordion.Trigger className="tentang-faq-trigger">
          <span>
            <span className="home-wide-only">{item.qDesktop}</span>
            <span className="home-mobile-only">{item.qMobile}</span>
          </span>
          <ChevronDown size={18} className="tentang-faq-chevron" aria-hidden="true" />
        </Accordion.Trigger></h3>
      </Accordion.Header>
      <Accordion.Content className="tentang-faq-content">
        <div className="tentang-faq-answer"><p>{item.a}</p></div>
      </Accordion.Content>
    </Accordion.Item>)}
  </Accordion.Root>
}
