# Dokumentasi API (Modul 9–12, 15)

Base URL lokal: `http://localhost/pemweb_project/api/` · Format sukses `{data, meta?}` · Format gagal `{error:{code,message,fields}}`.
Autentikasi memakai **session cookie** (HttpOnly, SameSite=Lax). Request yang mengubah data (`POST/PATCH/PUT/DELETE`) wajib header
`X-CSRF-Token` (token diterima dari respons login / `GET auth.php`, field `csrf`). Dokumen ini sudah dicocokkan dengan hasil
`tests/api_test.php` (lihat `docs/evidence/api_test_result.txt`).

**Hak akses:** `viewer` = hanya GET · `petugas` & `admin` = GET + tambah/ubah/hapus. Anonim = 401. Role tidak cukup = 403.

| Method | Endpoint | Tujuan | Auth / Role | Request | Response sukses | Status |
|---|---|---|---|---|---|---|
| GET | `health.php` | cek layanan hidup | publik | – | `{status:"ok",time}` | 200 · 405 |
| POST | `auth.php` | login | publik | JSON `{email,password}` | `{data:{id,nama,email,role},csrf}` + cookie sesi | 200 · 401 salah login · 422 format · 400 JSON rusak · 415 |
| GET | `auth.php` | profil user login + token CSRF | login | – | `{data:user,csrf}` | 200 · 401 |
| POST | `auth.php?action=logout` | logout (hancurkan sesi + hapus cookie) | login + CSRF | – | (kosong) | 204 · 403 token salah |
| DELETE | `auth.php` | alias logout | login + CSRF | – | (kosong) | 204 · 403 |
| GET | `bubu.php` | daftar bubu (search/filter/pagination) | viewer+ | `q`, `aktif`=0/1, `page`, `limit`(≤50, default 5) | `{data:[bubu],meta:{page,limit,total,pages}}` | 200 · 400 · 401 |
| GET | `bubu.php?id=1` | detail bubu | viewer+ | `id` | `{data:bubu}` | 200 · 400 · 404 |
| POST | `bubu.php` | tambah bubu | petugas/admin + CSRF | JSON bubu (lihat bawah) | `{data:bubu}` | 201 · 403 · 415 · 422 (termasuk kode duplikat) |
| PATCH/PUT | `bubu.php?id=1` | ubah sebagian/seluruh field | petugas/admin + CSRF | field yang diubah, mis. `{"aktif":false}` | `{data:bubu}` | 200 · 400 · 403 · 404 · 422 |
| DELETE | `bubu.php?id=1` | hapus bubu | petugas/admin + CSRF | – | (kosong) | 204 · 403 · 404 · **409** jika masih punya data tangkapan |
| GET | `sensor.php?id=1` | bubu + 3 pembacaan sensor terakhir | viewer+ | `id` | `{data:{bubu,pembacaan:[...]}}` | 200 · 400 · 404 |
| GET | `laporan.php?bulan=2026-10` | ringkasan bulanan, seri 6 bulan, log tangkapan | viewer+ | `bulan` (YYYY-MM, default 2026-10) | `{data:{bulan,total_kg,total_sebelumnya,kepadatan,trip,nelayan,seri,log}}` | 200 · 400 · 404 |

Method lain → 405 (+ header `Allow`). Error server → 500 generik `{"error":{"code":500,"message":"Terjadi kesalahan pada server"}}`; detail hanya di log server.

## Skema body bubu (validasi server: `api/lib/validate_bubu.php`)
| Field | Aturan | Wajib saat POST |
|---|---|---|
| `kode` | `TRK-` + 2–3 digit, unik | ya |
| `lokasi` | teks 3–100 karakter | ya |
| `lintang` / `bujur` | angka −90…90 / −180…180 | ya |
| `penanggung_jawab` | salah satu: Febryano Putra, Reza Randika, Ainur Rofiq, Ahmad Fauzan | ya |
| `jadwal_lampu` | `HH:MM–HH:MM` (mis. `18:00–06:00`) | tidak (default 18:00–06:00) |
| `siklus` | durasi nyala LED 1–24 jam (boleh desimal, mis. 10.5) | tidak (default 11) |
| `baterai` | bilangan bulat 0–100 | tidak (default 100) |
| `pemeliharaan_berikutnya` | tanggal `YYYY-MM-DD` atau null | tidak |
| `catatan` | ≤ 500 karakter atau null | tidak |
| `aktif` | boolean `true/false` | tidak (default true) |

Contoh:
```http
POST /api/bubu.php            Content-Type: application/json     X-CSRF-Token: <csrf>
{"kode":"TRK-05","lokasi":"Bubu Tanjung Pasir","lintang":3.31,"bujur":117.65,"jadwal_lampu":"18:00–06:00","siklus":11,"baterai":100,"penanggung_jawab":"Ainur Rofiq","aktif":true}
→ 201 {"data":{"id":5,"kode":"TRK-05",...}}
→ 422 {"error":{"code":422,"message":"Data tidak valid","fields":{"kode":"Kode harus berformat TRK-01."}}}
```

## Test matrix CRUD (hasil aktual)
| Operasi | Data | Diharapkan | Aktual (2026-12, PHP 8.3 + MariaDB 10.11) |
|---|---|---|---|
| Create | valid | 201 + baris baru | **201** ✔ (CRUD-C1) |
| Create | kode `ABC` | 422 field kode | **422** ✔ (CRUD-C3) |
| Create | kode duplikat | 422 `Kode sudah digunakan` | **422** ✔ (CRUD-C2) |
| Create | banyak field salah | 422, semua field dilaporkan | **422** ✔ (CRUD-C4) |
| Read | `q=amal` | hanya TRK-01 | **1 data TRK-01** ✔ (CRUD-R2) |
| Update | `{aktif:false,baterai:55}` | 200, badge Nonaktif | **200** ✔ (CRUD-U1) |
| Update | baterai 500 | 422 | **422** ✔ (CRUD-U2) |
| Delete | id tidak ada | 404 | **404** ✔ (CRUD-D2) |
| Delete | TRK-01 (punya tangkapan) | 409 | **409** ✔ (CRUD-D1) |
| Delete | data uji sendiri | 204 | **204** ✔ (CRUD-D3) |
