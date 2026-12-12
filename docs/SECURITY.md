# Security Review & Remediation (Modul 13)

Acuan: OWASP Top 10:2025. Semua uji dilakukan pada instalasi lokal milik sendiri (data demo). Bukti sebelum–sesudah dari eksekusi nyata
(versi lama = kode asli yang hanya diperbaiki nama file `bubu_repo.php` agar dapat berjalan).

## Tabel temuan
| ID | Risiko (OWASP) | Severity | Bukti SEBELUM | Perbaikan | Bukti SESUDAH | Retest |
|---|---|---|---|---|---|---|
| S1 | A01 Broken Access Control | Tinggi | Akun role `viewer` memanggil `DELETE /api/bubu.php?id=4` → **HTTP 204** (data terhapus). Tidak ada pengecekan role sama sekali. | `requireRole()` di `api/lib/http.php`; `bubu.php`: GET = viewer/petugas/admin, mutasi = petugas/admin | viewer DELETE → **403** "Akses ditolak…", data tetap | LULUS (RBAC-02..04) |
| S2 | A01 / A06 Insecure Design — CSRF | Sedang | `POST /api/bubu.php` hanya dengan cookie sesi (tanpa token) → **HTTP 201**. README lama mengklaim ada CSRF, kode tidak ada. | Token acak per sesi (`random_bytes`), dikirim header `X-CSRF-Token`, dicek `hash_equals()`; cookie `SameSite=Lax` | tanpa token → **403** "Token CSRF tidak valid"; token palsu → 403 | LULUS (CSRF-01..03) |
| S3 | A10 Mishandling Exceptional Conditions / A02 Misconfiguration | Sedang | `.env` hilang + `display_errors=On` → respons berisi **path server & stack trace** (`Fatal error: Uncaught RuntimeException … /home/…/env.php:5`). Handler error baru terpasang *setelah* `loadEnv()`. | `bootstrap.php`: `display_errors=0` dipaksa, handler dipasang sebelum `loadEnv()` | `{"error":{"code":500,"message":"Terjadi kesalahan pada server"}}` | LULUS |
| S4 | A02 Misconfiguration — skrip admin via web | Sedang | `GET /database/seed_user.php` lewat browser **menjalankan seeder** (mereset password akun demo). `.env` & `*.sql` juga bisa diunduh di Apache tanpa aturan. | Guard `PHP_SAPI !== 'cli'` (403); `.htaccess` memblokir `.env`, `*.sql`, `*.md`, folder `database/ tests/ docs/` | seeder via web → **403** "hanya boleh dijalankan lewat CLI" | seeder: LULUS; `.htaccess`: **belum diuji di Apache** (TC-B7) |
| S5 | A07 Authentication Failures | Tinggi | `js/modules/api.js` lama = data dummy di localStorage: `me()` selalu mengembalikan user, `login.js` punya kredensial *hard-coded* di JavaScript → halaman terlindungi bisa dibuka tanpa login. | Semua autentikasi dipindah ke server (session + `password_verify`); klien hanya memanggil API; 401 → redirect login | tanpa login: `GET auth.php` → 401 dan dashboard tidak memuat data (UI-V3) | LULUS |
| S6 | A05 Injection — Stored XSS | Sedang | `peta.js` memasukkan `lokasi`/`kode` ke string HTML popup Leaflet. `lokasi` berasal dari input user (server menerima karakter apa pun 3–100 char). | fungsi `esc()` (`utils.js`) dipakai di popup & fallback ekspor `.xls`; sisa UI memakai DOM API/`textContent` | `<img src=x onerror=…>` ditampilkan sebagai teks | LULUS (review kode; popup butuh browser — TC-B3) |
| S7 | A03 Supply Chain | Rendah | Leaflet (unpkg) & xlsx-js-style (jsDelivr) dimuat tanpa Subresource Integrity | atribut `integrity` (sha256 dihitung dari paket npm resmi `leaflet@1.9.4`, `xlsx-js-style@1.2.0`) + versi dipin | browser menolak file yang hash-nya berbeda | LULUS (hash diverifikasi); uji di browser TC-B3/B4 |
| S8 | A05 Injection — SQL | – | Query sudah prepared statement. Namun `LIKE :q … :q` (placeholder ganda) membuat pencarian error `HY093`; wildcard `%`/`_` tak di-escape | placeholder unik `:q1/:q2` + `addcslashes` | `q=' OR 1=1 --` → 0 hasil; `q=%` → 0 hasil | LULUS (SEC-04/05) |

## Checklist OWASP singkat
| Area | Status | Catatan |
|---|---|---|
| Prepared statement untuk semua input | ✔ | semua query di `api/repo/*` & `auth.php`; nama kolom dinamis hanya dari whitelist `validateBubu()` |
| Validasi server-side | ✔ | `api/lib/validate_bubu.php`, 422 per field |
| Output escaping | ✔ | DOM API/`textContent`; `esc()` untuk string HTML |
| Password hashing | ✔ | `password_hash` / `password_verify`; hash tidak pernah dikirim ke client |
| Session | ✔ | HttpOnly, SameSite=Lax, Secure otomatis di HTTPS, `use_strict_mode`, `session_regenerate_id` saat login, logout menghapus cookie, idle timeout 2 jam |
| Access control di server | ✔ | 401 / 403 (RBAC) |
| CSRF | ✔ | token per sesi |
| Secret di repository | ✔ | `.env` di `.gitignore`; hanya `.env.example` dikirim |
| Error handling produksi | ✔ | pesan generik, detail ke log |
| Dependency | ✔ | tanpa Composer/npm di runtime (nol dependency PHP); CDN dipin + SRI |
| Header keamanan | ◐ | `nosniff`, `X-Frame-Options`, `Referrer-Policy`, `no-store` di API; **CSP belum** |

## Fitur khusus development lokal (dinonaktifkan di production/hosting)
Setup database otomatis, fallback ke default Laragon, dan field `debug` pada error 500 **hanya aktif bila `APP_ENV` bukan `production` dan request datang dari localhost/127.0.0.1/*.test** (`isLocalRequest()`, `autoSetupAllowed()` di `api/lib/env.php`). Di hosting: set `APP_ENV=production` pada `.env` agar fitur ini mati sepenuhnya. Diuji pada TC-20.

## Risiko residual (belum diperbaiki)
1. Tidak ada pembatasan percobaan login (brute-force). Mitigasi lanjutan: rate limit per IP/email.
2. Login belum diproteksi CSRF (tidak ada sesi sebelum login); risiko rendah karena SameSite=Lax.
3. Belum ada Content-Security-Policy (peta/gambar memakai CDN eksternal: unpkg, Esri, OSM, Unsplash).
4. Pada hosting, **wajib** `APP_ENV=production`; jika lupa, host non-lokal tetap tidak mendapat auto-setup/debug karena dicek per-request, tetapi kebijakan production sebaiknya eksplisit.
5. Akun demo publik (`operator123`, dll.). **Ganti password / hapus akun demo di production** setelah demo.
6. Berkas `.env` produksi sempat berada di arsip proyek yang dibagikan; jika arsip itu pernah diunggah/dibagikan, **ganti password database hosting**.
