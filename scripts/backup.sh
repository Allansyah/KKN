#!/usr/bin/env bash
# Backup database dan foto lokal ke folder backups/. Simpan salinannya juga di luar server.
set -euo pipefail
cd "$(dirname "$0")/.."
DATABASE_URL="${DATABASE_URL:-$(sed -n 's/^DATABASE_URL="\{0,1\}\([^"]*\)"\{0,1\}$/\1/p' .env)}"
PG_DUMP="${PG_DUMP:-pg_dump}"
mkdir -p backups
chmod 700 backups
nama="backups/umkm-$(date +%Y%m%d-%H%M%S)"
# Parameter ?schema= milik Prisma tidak dikenal pg_dump
"$PG_DUMP" --format=custom --no-owner --file="$nama.dump" "${DATABASE_URL%%\?*}"
[ -d uploads ] && tar -czf "$nama-foto.tar.gz" uploads
find backups -name 'umkm-*' -mtime +30 -delete
echo "Selesai: $nama.dump"
