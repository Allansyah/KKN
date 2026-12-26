import type { NextConfig } from "next";

const dev = process.env.NODE_ENV !== "production"

/**
 * Content Security Policy: hanya sumber yang memang dipakai. Peta dari tile.openstreetmap.org, foto dari Cloudinary.
 * 'unsafe-inline' masih dibutuhkan skrip bawaan Next.js tanpa nonce (halaman /survei dibuat statis agar bisa offline).
 * Saat `npm run dev`, eval dan websocket diizinkan untuk hot reload.
 */
const CSP = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://tile.openstreetmap.org https://res.cloudinary.com",
  "font-src 'self' data:",
  `connect-src 'self' https://tile.openstreetmap.org${dev ? " ws: wss:" : ""}`,
  "worker-src 'self'",
  "manifest-src 'self'",
  "frame-src 'none'",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ")

const nextConfig: NextConfig = {
  allowedDevOrigins: ["192.168.1.40"],
  // Data harus selalu terbaru dan dibaca per permintaan, jadi Cache Components tidak dipakai.
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  images: {
    remotePatterns: [{ protocol: "https", hostname: "res.cloudinary.com" }],
  },
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "Content-Security-Policy", value: CSP },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(self), geolocation=(self), microphone=()" },
        { key: "Strict-Transport-Security", value: "max-age=31536000" },
      ],
    }];
  },
};

export default nextConfig;
