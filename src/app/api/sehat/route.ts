import { prisma } from "@/lib/prisma"

/**
 * Cek kesehatan untuk pemantau uptime (misalnya UptimeRobot): 200 bila server dan database hidup, 503 bila tidak.
 * Sengaja tidak memuat informasi apa pun selain status.
 */
export const dynamic = "force-dynamic"

export async function GET() {
  const mulai = Date.now()
  try {
    await prisma.$queryRaw`SELECT 1`
    return Response.json({ status: "ok", db: "ok", ms: Date.now() - mulai }, { headers: { "Cache-Control": "no-store" } })
  } catch {
    return Response.json({ status: "error", db: "down" }, { status: 503, headers: { "Cache-Control": "no-store" } })
  }
}
