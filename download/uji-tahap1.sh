#!/usr/bin/env bash
# Uji penerimaan TAHAP 1: login admin & surveyor, penolakan API admin, penolakan tanpa sesi.
# Kredensial dibaca dari .env, tidak pernah dicetak.
set -u
cd /home/z/my-project
source <(grep -E '^(ADMIN_USERNAME|ADMIN_PASSWORD|SURVEYOR_USERNAME|SURVEYOR_PASSWORD)=' .env | sed 's/^/export /')
BASE=http://localhost:3000

echo "== Halaman utama =="
curl -s -o /tmp/home.html -w "status=%{http_code}\n" "$BASE/"
grep -q "Medokan Semampir" /tmp/home.html && echo "judul: OK" || echo "judul: GAGAL"

masuk() { # $1 user, $2 pass, $3 cookiejar
  local csrf
  csrf=$(curl -s -c "$3" "$BASE/api/auth/csrf" | python3 -c 'import json,sys;print(json.load(sys.stdin)["csrfToken"])')
  curl -s -b "$3" -c "$3" -o /dev/null -w "%{http_code}" \
    -X POST "$BASE/api/auth/callback/credentials" \
    -H "Content-Type: application/x-www-form-urlencoded" \
    --data-urlencode "csrfToken=$csrf" \
    --data-urlencode "username=$1" \
    --data-urlencode "password=$2" \
    --data-urlencode "redirect=false"
}

sesi() { curl -s -b "$1" "$BASE/api/auth/session" | python3 -c 'import json,sys;d=json.load(sys.stdin);print(d.get("user",{}).get("role","TANPA_SESI"))'; }

echo "== Login admin =="
echo "callback=$(masuk "$ADMIN_USERNAME" "$ADMIN_PASSWORD" /tmp/cj_admin) role=$(sesi /tmp/cj_admin)"

echo "== Login surveyor =="
echo "callback=$(masuk "$SURVEYOR_USERNAME" "$SURVEYOR_PASSWORD" /tmp/cj_surv) role=$(sesi /tmp/cj_surv)"

echo "== API admin ringkasan =="
echo -n "tanpa sesi : "; curl -s -o /tmp/r0 -w "status=%{http_code}\n" "$BASE/api/admin/ringkasan"; cat /tmp/r0; echo
echo -n "surveyor   : "; curl -s -o /tmp/r1 -w "status=%{http_code}\n" -b /tmp/cj_surv "$BASE/api/admin/ringkasan"; cat /tmp/r1; echo
echo -n "admin      : "; curl -s -o /tmp/r2 -w "status=%{http_code}\n" -b /tmp/cj_admin "$BASE/api/admin/ringkasan"; cat /tmp/r2; echo

echo "== Login salah (rate limit 5x/15 menit) =="
for i in 1 2 3 4 5 6; do
  csrf=$(curl -s -c /tmp/cj_bad "$BASE/api/auth/csrf" | python3 -c 'import json,sys;print(json.load(sys.stdin)["csrfToken"])')
  code=$(curl -s -b /tmp/cj_bad -c /tmp/cj_bad -o /dev/null -w "%{http_code}" -X POST "$BASE/api/auth/callback/credentials" \
    -H "Content-Type: application/x-www-form-urlencoded" \
    --data-urlencode "csrfToken=$csrf" --data-urlencode "username=ninja" \
    --data-urlencode "password=salah$i" --data-urlencode "redirect=false")
  echo "percobaan $i: http=$code"
done
