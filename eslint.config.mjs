import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Aturan arsitektur (lihat docs/DESKRIPSI-SISTEM.md bagian "Struktur folder").
  {
    files: ["src/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": ["error", {
        patterns: [
          { group: ["@/app/*"], message: "Folder app/ hanya untuk routing. Pindahkan kode yang dipakai bersama ke features/, components/, atau lib/." },
          { regex: "^\\.\\./(?!.*public/)", message: "Gunakan alias @/ (misalnya @/features/umkm/...), bukan ../" },
        ],
      }],
    },
  },
  {
    files: ["src/lib/**/*.{ts,tsx}", "src/components/ui/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": ["error", {
        patterns: [
          { regex: "^@/(features|components/(?!ui/))", message: "lib/ dan components/ui/ adalah lapisan dasar: tidak boleh bergantung pada fitur atau komponen di atasnya." },
          { group: ["@/app/*"], message: "Folder app/ hanya untuk routing." },
        ],
      }],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Folder di luar kode aplikasi:
    "skills/**",
    "upload/**",
    "download/**",
    "db/**",
    // Skill dan alat bantu AI, bukan kode aplikasi:
    ".agents/**",
    ".claude/**",
    ".hallmark/**",
    ".taste-skill/**",
  ]),
]);

export default eslintConfig;
