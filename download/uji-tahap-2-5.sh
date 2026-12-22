#!/usr/bin/env bash
# Uji penerimaan TAHAP 2-5 (dijalankan saat dev server hidup di :3000).
set -u
cd /home/z/my-project
source <(grep -E '^(ADMIN_USERNAME|ADMIN_PASSWORD|SURVEYOR_USERNAME|SURVEYOR_PASSWORD)=' .env | sed 's/^/export /')
BASE=http://localhost:3000

masuk() { # $1 user, $2 pass, $3 cookiejar
  local csrf
  csrf=$(curl -s -c "$3" "$BASE/api/auth/csrf" | python3 -c 'import json,sys;print(json.load(sys.stdin)["csrfToken"])')
  curl -s -b "$3" -c "$3" -o /dev/null -X POST "$BASE/api/auth/callback/credentials" \
    -H "Content-Type: application/x-www-form-urlencoded" \
    --data-urlencode "csrfToken=$csrf" --data-urlencode "username=$1" \
    --data-urlencode "password=$2" --data-urlencode "redirect=false"
}

masuk "$SURVEYOR_USERNAME" "$SURVEYOR_PASSWORD" /tmp/cj_surv
masuk "$ADMIN_USERNAME" "$ADMIN_PASSWORD" /tmp/cj_admin

KAT=$(curl -s "$BASE/api/publik/kategori" | python3 -c 'import json,sys;print(json.load(sys.stdin)[0]["id"])')
RW=$(curl -s "$BASE/api/publik/rw" | python3 -c 'import json,sys;print(json.load(sys.stdin)[0]["id"])')

echo "== TAHAP 2: survei =="
TOTAL1=$(curl -s -b /tmp/cj_surv "$BASE/api/publik/statistik" | python3 -c 'import json,sys;print(json.load(sys.stdin)["totalUmkm"])')
cat > /tmp/umkm.json <<EOF
{"namaUsaha":"Uji Warung Tahap2","namaPemilik":"Tukang Uji","noWa":"0812 3456-7890","kategoriId":"$KAT","rwId":"$RW","rt":"01","alamat":"Jl. Uji Coba No. 1","deskripsi":"uji","jamBuka":"08.00-17.00","bisaAntar":true,"bisaAmbil":true,"skala":"MIKRO","latitude":-7.307,"longitude":112.785,"persetujuanPemilik":true,"produk":[{"nama":"Uji Kopi","harga":12000,"satuan":"gelas","unggulan":true,"tersedia":true,"urutan":0},{"nama":"Uji Teh","harga":4000,"satuan":"gelas","unggulan":false,"tersedia":true,"urutan":1}]}
EOF
RES=$(curl -s -b /tmp/cj_surv -X POST "$BASE/api/survei/umkm" -H "Content-Type: application/json" --data @/tmp/umkm.json)
ID=$(echo "$RES" | python3 -c 'import json,sys;print(json.load(sys.stdin)["id"])')
echo "input surveyor -> id=$ID (wa dibersihkan: $(python3 -c "import json;print(json.load(open('/tmp/umkm.json'))['noWa'])"))"

# survei kedua untuk uji hak antar surveyor
curl -s -b /tmp/cj_admin -X POST "$BASE/api/admin/akun" -H "Content-Type: application/json" \
  --data '{"nama":"Surveyor B","username":"surveyor2","password":"sandikuat123","role":"SURVEYOR"}' >/dev/null
masuk surveyor2 sandikuat123 /tmp/cj_surv2
PENY=$(curl -s -b /tmp/cj_surv "$BASE/api/publik/umkm/$ID" | python3 -c 'import json,sys;print("ada")')
echo "detail publik: $PENY"
sed 's/"skala":"MIKRO"/"skala":"KECIL"/' /tmp/umkm.json > /tmp/umkm-ubah.json
echo -n "surveyor B ubah data surveyor A: "
curl -s -o /tmp/r -w "status=%{http_code} " -b /tmp/cj_surv2 -X PUT "$BASE/api/survei/umkm/$ID" -H "Content-Type: application/json" --data @/tmp/umkm-ubah.json; cat /tmp/r; echo
echo -n "admin ubah data surveyor A: "
curl -s -o /tmp/r -w "status=%{http_code} " -b /tmp/cj_admin -X PUT "$BASE/api/survei/umkm/$ID" -H "Content-Type: application/json" --data @/tmp/umkm-ubah.json; cat /tmp/r; echo

echo "== TAHAP 3: publik =="
TOTAL2=$(curl -s "$BASE/api/publik/statistik" | python3 -c 'import json,sys;print(json.load(sys.stdin)["totalUmkm"])')
echo "total sebelum/sesudah input: $TOTAL1 -> $TOTAL2 (langsung muncul)"
curl -s -b /tmp/cj_admin -X PUT "$BASE/api/admin/umkm/$ID" -H "Content-Type: application/json" --data '{"aksi":"SEMBUNYIKAN"}' >/dev/null
HIDDEN=$(curl -s "$BASE/api/publik/umkm/$ID" -o /dev/null -w "%{http_code}")
curl -s -b /tmp/cj_admin -X PUT "$BASE/api/admin/umkm/$ID" -H "Content-Type: application/json" --data '{"aksi":"TAMPILKAN"}' >/dev/null
echo "semembunyikan -> detail publik status=$HIDDEN (harus 404)"

echo "== TAHAP 5: admin =="
curl -s -b /tmp/cj_admin "$BASE/api/admin/ringkasan" | python3 -m json.tool | head -8
echo -n "hapus kategori terpakai (harus ditolak): "
curl -s -b /tmp/cj_admin -X DELETE "$BASE/api/admin/kategori/$KAT" -w "status=%{http_code}" | head -c 120; echo
echo -n "nonaktifkan diri sendiri (harus ditolak): "
ADMID=$(curl -s -b /tmp/cj_admin "$BASE/api/admin/akun" | python3 -c "import json,sys;print([u['id'] for u in json.load(sys.stdin)['data'] if u['role']=='ADMIN'][0])")
curl -s -b /tmp/cj_admin -X PUT "$BASE/api/admin/akun/$ADMID" -H "Content-Type: application/json" --data '{"aktif":false}' -w " status=%{http_code}" | head -c 150; echo
echo -n "akun surveyor2 nonaktif lalu akses API (harus 401): "
S2ID=$(curl -s -b /tmp/cj_admin "$BASE/api/admin/akun" | python3 -c "import json,sys;print([u['id'] for u in json.load(sys.stdin)['data'] if u['username']=='surveyor2'][0])")
curl -s -b /tmp/cj_admin -X PUT "$BASE/api/admin/akun/$S2ID" -H "Content-Type: application/json" --data '{"aktif":false}' >/dev/null
curl -s -o /dev/null -w "status=%{http_code}\n" -b /tmp/cj_surv2 "$BASE/api/survei/data-saya"
curl -s -b /tmp/cj_admin -X PUT "$BASE/api/admin/akun/$S2ID" -H "Content-Type: application/json" --data '{"aktif":true}' >/dev/null
echo -n "log aktivitas: "
curl -s -b /tmp/cj_admin "$BASE/api/admin/log?aksi=TAMBAH" | python3 -c 'import json,sys;d=json.load(sys.stdin);print(d["total"],"baris; contoh:",d["data"][0]["ringkasan"] if d["data"] else "-")'
echo -n "surveyor akses log (harus 403): "
curl -s -o /dev/null -w "status=%{http_code}\n" -b /tmp/cj_surv "$BASE/api/admin/log"
