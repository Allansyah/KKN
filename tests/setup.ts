/** Semua uji memakai database terpisah berakhiran _test, tidak pernah database utama. */
import { execSync } from "child_process"
import { mkdtempSync } from "fs"
import { tmpdir } from "os"
import path from "path"

const url = new URL(process.env.DATABASE_URL!)
if (!url.pathname.endsWith("_test")) url.pathname += "_test"
process.env.DATABASE_URL = url.href
for (const k of ["CLOUDINARY_CLOUD_NAME", "CLOUDINARY_API_KEY", "CLOUDINARY_API_SECRET"]) delete process.env[k]
execSync("npx prisma migrate deploy", { stdio: "pipe" })
// Foto uji ditulis ke folder sementara, bukan uploads/ proyek.
process.chdir(mkdtempSync(path.join(tmpdir(), "umkm-uji-")))
