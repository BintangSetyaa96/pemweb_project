# Pesisir Tarakan Marine Monitor — Sistem Pemantauan & Manajemen Alat Pemanggil Ikan (LACUBA)

Proyek Individu · Pemrograman Web **26TJ453127** · Teknik Komputer, Universitas Borneo Tarakan · Semester 5 ·
Pengembang: **Muhammad Bintang Prasetya** · NPM: `2440304023`

## 1. Nama dan tujuan aplikasi
Aplikasi web full-stack untuk memantau dan mengelola unit **bubu LACUBA** (Lampu Celup Bawah Air: ESP32, RTC DS3231, Relay 3V, baterai 18650 ×4, LED Underwater)
di perairan pesisir Tarakan, Kalimantan Utara, serta merekap hasil tangkapan nelayan.

## 2. Masalah dan pengguna sasaran
Nelayan/petugas lapangan sulit mengetahui kondisi baterai, jadwal lampu, lokasi, dan jadwal servis banyak unit bubu, dan hasil tangkapan dicatat tidak terstruktur.
Pengguna: **petugas/operator** (kelola alat), **admin**, dan **viewer/pengamat** (hanya melihat). Kebutuhan nonfungsional: responsif (HP & desktop), aman (login, hak akses), mudah dipakai.

## 3. Fitur utama
- Login/logout berbasis session, 3 level akses (viewer read-only; petugas & admin penuh).
- **CRUD unit bubu** (tambah, lihat, ubah, hapus, aktivasi on/off) + **pencarian, filter status, pagination** + validasi client & server.
- Dashboard ringkasan + peta satelit Leaflet (Esri/OSM), pemantauan telemetri sensor per unit, riwayat pembacaan.
- Laporan tangkapan bulanan: grafik SVG, log nelayan, ekspor Excel. Tema terang/gelap, menu hamburger (mobile).

## 4. Arsitektur / teknologi
HTML5 semantik · CSS (custom properties, Grid/Flexbox, mobile-first) · JavaScript ES Modules (tanpa framework) · **PHP 8.4** (PDO, tanpa Composer/dependency) · MySQL/MariaDB · Leaflet 1.9.4 & xlsx-js-style 1.2.0 (CDN + SRI).
```
index.html dashboard.html pemantauan.html manajemen.html laporan.html   # halaman (Modul 2)
css/styles.css                                                          # tampilan responsif (Modul 3)
js/modules/  api utils theme layout peta chart validators               # modul ES6 bersama (Modul 4–7)
js/pages/    login dashboard pemantauan manajemen laporan               # 1 JS per halaman (Modul 5–7, 11)
api/         auth bubu sensor laporan health .php + bootstrap.php       # endpoint REST (Modul 9, 11, 12)
api/lib/     env db http validate_bubu                                  # konfigurasi, PDO, helper, validasi server
api/repo/    bubu_repo laporan_repo                                     # akses data, prepared statement (Modul 10)
database/    schema.sql  seed_user.php                                  # DDL + data demo + akun demo
docs/        api.md ERD.* TEST_PLAN.md SECURITY.md USER_GUIDE.md CODE_REVIEW.md RELEASE_NOTES.md evidence/
tests/       api_test.php  e2e/ (jsdom)                                 # pengujian (Modul 14)
```
Alur request: browser → `js/modules/api.js` (fetch + `X-CSRF-Token`) → `api/*.php` (bootstrap: session, error handler → cek role → validasi → repo) → PDO prepared statement → MySQL → JSON.

## 5. Persyaratan dan instalasi (Laragon 5 + PHP 8.4)
1. Laragon 5: *Menu → PHP → Version → 8.4.x*; **Start All** (Apache + MySQL). Cek `php -v`.
2. Salin proyek ke `C:\laragon\www\pemweb_project`.
3. Buka **http://localhost/pemweb_project/** (wajib lewat `http://`, bukan `file://`) lalu login. **Tidak ada langkah database manual**:
   saat dibuka dari komputer lokal, aplikasi otomatis membuat database `pemweb_obe`, mengimpor `database/schema.sql`, dan mengisi akun demo.
   Tanpa `.env`, dipakai pengaturan standar Laragon (`root`, tanpa password). Jika memakai `.env` hosting secara lokal, ubah `APP_ENV=local` agar fallback/setup Laragon dapat berjalan.

## 6. Konfigurasi environment
`.env` bersifat opsional di Laragon (default dipakai bila tidak ada) dan **wajib di hosting**. Jangan di-commit (sudah di `.gitignore`); contoh di `.env.example`:
`APP_ENV`, `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASS`. Di production isi sesuai hosting, pastikan tabel dan akun pengguna sudah dibuat, aktifkan ekstensi PHP `pdo_mysql` serta `mbstring`, dan gunakan HTTPS (cookie sesi otomatis `Secure`). Error PHP tidak pernah ditampilkan ke client; lihat log server.

## 7. Skema database
5 tabel: `users`, `bubu`, `pembacaan_sensor`, `tangkapan`, `statistik_bulanan` — lihat **[docs/ERD.md](docs/ERD.md)** (`docs/ERD.png`) dan `database/schema.sql`.

## 8. Dokumentasi API
Lengkap di **[docs/api.md](docs/api.md)** (method, endpoint, role, request, response, status code, test matrix). Ringkas: `auth.php`, `bubu.php` (CRUD), `sensor.php`, `laporan.php`, `health.php`.

## 9. Akun demo dan hak akses
| Email | Password | Role | Hak |
|---|---|---|---|
| operator@pesisirtarakan.id | operator123 | petugas | lihat + tambah/ubah/hapus |
| admin@pesisirtarakan.id | admin12345 | admin | lihat + tambah/ubah/hapus |
| viewer@pesisirtarakan.id | viewer123 | viewer | hanya lihat (mutasi → 403) |

Akun hanya untuk demo; ganti/hapus di production.

## 10. Testing, keamanan, deployment
- **Testing:** `php tests/api_test.php http://localhost/pemweb_project` (42 uji API) dan `tests/e2e` (29 uji UI) — hasil lama ada di `docs/evidence/`, rencana di [docs/TEST_PLAN.md](docs/TEST_PLAN.md). Uji browser manual (responsif, Lighthouse) masih berstatus *belum diuji* di dokumen tersebut.
- **Keamanan:** 8 temuan dengan bukti sebelum–sesudah, checklist OWASP, dan risiko residual di [docs/SECURITY.md](docs/SECURITY.md).
- **Deployment:** URL staging/production: `https://lacuba-trk.site.je/`
- **GitHub:** langkah menghubungkan proyek ke GitHub (push pertama, commit, branch, tag, CI) di [docs/GITHUB.md](docs/GITHUB.md). **Legenda tag komentar di kode:** [docs/KODE_TAG.md](docs/KODE_TAG.md).
- **CI:** `.github/workflows/ci.yml` (syntax check PHP 8.4 + JS).
- **Panduan pengguna:** [docs/USER_GUIDE.md](docs/USER_GUIDE.md) · **Review kode:** [docs/CODE_REVIEW.md](docs/CODE_REVIEW.md) · **Catatan rilis:** [docs/RELEASE_NOTES.md](docs/RELEASE_NOTES.md).

## 11. Kontributor
Proyek individu — Muhammad Bintang Prasetya (Teknik Komputer UBT). Dosen pengampu: Kharis Hudaiby Hanif, S.Pd., M.Kom.

## 12. AI Usage disclosure
Dalam pengerjaan proyek ini saya memakai Claude (Anthropic) sebagai alat bantu untuk audit kode, debugging, dan penyusunan dokumentasi. Setiap penggunaannya saya catat di [AI_USAGE_LOG.md](AI_USAGE_LOG.md). Hasil bantuan tersebut selalu saya periksa dan uji lewat skrip di `tests/`, sehingga saya dapat menjelaskan cara kerjanya.

## 13. Lisensi dan sumber aset
Kode proyek: hak cipta pengembang untuk keperluan akademik. Pihak ketiga: [Leaflet](https://leafletjs.com) (BSD-2), [xlsx-js-style](https://www.npmjs.com/package/xlsx-js-style) (Apache-2.0), citra satelit © Esri, peta © OpenStreetMap contributors, foto latar login dari Unsplash, logo/favicon milik pengembang.

## 14. Link
1. Localhost   : http://localhost/pemweb_project
2. Web         : https://lacuba-trk.site.je
3. Github      : https://github.com/BintangSetyaa96/pemweb_project