import type { PublicCard } from "./publik.service"
import { BUSINESS_STATUS_LABEL } from "@/lib/labels"

export type Schedule = Pick<PublicCard, "openDays" | "openTime" | "closeTime" | "businessStatus">

const weekday = new Intl.DateTimeFormat("id-ID", { weekday: "long", timeZone: "Asia/Jakarta" })
const clock = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" })

export function localBusinessTime(now: Date) {
  return { today: weekday.format(now), yesterday: weekday.format(now.getTime() - 86_400_000), time: clock.format(now) }
}

export function openingStatus(shop: Schedule, now: Date) {
  const { openTime, closeTime, openDays, businessStatus } = shop
  let label: string = BUSINESS_STATUS_LABEL[businessStatus]
  if (businessStatus === "ACTIVE" && openTime && closeTime && openDays.length && openTime !== closeTime) {
    const { today, yesterday, time } = localBusinessTime(now)
    const scheduledToday = openDays.includes(today)
    const open = openTime < closeTime
      ? scheduledToday && time >= openTime && time < closeTime
      : (scheduledToday && time >= openTime) || (openDays.includes(yesterday) && time < closeTime)
    label = open ? "Buka" : "Tutup"
  }
  return label
}
