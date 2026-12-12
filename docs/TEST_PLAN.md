# Test Plan & Hasil Uji (Modul 11–14)

**Lingkungan uji yang sudah dijalankan:** PHP 8.3 (`php -S`) + MariaDB 10.11 pada Linux, data = `database/schema.sql` + `seed_user.php`.
Aplikasi ditargetkan PHP 8.4/Laragon 5; **ulangi uji ini di Laragon Anda** (perintah di bagian bawah) sebelum menandai LULUS di laporan resmi.
Bukti mentah sebelumnya: `docs/evidence/api_test_result.txt` (42 uji) dan `docs/evidence/ui_test_result.txt` (28 uji). Suite UI kini memiliki 29 skenario.

## A. Test case utama (ringkas, minimal 12)
| ID | Skenario | Expected | Actual | Status |
|---|---|---|---|---|
| TC-01 | Login valid (petugas) | 200, sesi + token CSRF, tanpa password_hash | sesuai (AUTH-04) | LULUS |
| TC-02 | Password salah | 401, pesan generik | sesuai (AUTH-02, UI-L1) | LULUS |
| TC-03 | Akses `bubu.php` tanpa login | 401; halaman terlindungi kembali ke login | sesuai (AUTH-01, UI-V3) | LULUS |
| TC-04 | Viewer DELETE/POST/PATCH (token CSRF valid) | 403, data tidak berubah | sesuai (RBAC-02..04) | LULUS |
| TC-05 | Tambah bubu valid lewat form UI | baris baru di tabel + pesan sukses | sesuai (UI-C1) | LULUS |
| TC-06 | Nama/kode/jadwal tidak valid | 422 + pesan per field + `aria-invalid` | sesuai (CRUD-C3/C4, UI-C3/C4) | LULUS |
| TC-07 | Kode duplikat | 422 field kode | sesuai (CRUD-C2, UI-C4) | LULUS |
| TC-08 | Edit bubu lewat UI | form terisi, perubahan tersimpan | sesuai (UI-U1/U2) | LULUS |
| TC-09 | Hapus bubu tanpa tangkapan / dengan tangkapan | 204 / 409 + pesan | sesuai (CRUD-D1/D3, UI-D1/D2) | LULUS |
| TC-10 | Search `amal`, filter Nonaktif, pagination | hasil sesuai, Prev/Next benar | sesuai (UI-S1/S2/P1/P2) | LULUS |
| TC-11 | Mutasi tanpa token CSRF / token palsu | 403, data tetap | sesuai (CSRF-01..03) | LULUS |
| TC-12 | SQL injection `' OR 1=1 --` & wildcard `%` pada `q` | 0 hasil, tidak error | sesuai (SEC-04/05) | LULUS |
| TC-13 | JSON rusak / method salah / id tidak valid | 400 / 405 / 400 | sesuai (API-02/07, CRUD-R5) | LULUS |
| TC-14 | Logout lalu pakai cookie lama | 204; cookie lama → 401 | sesuai (SES-02/03, UI-V2) | LULUS |
| TC-15 | Laporan periode kosong (2026-08) | 530 kg + "Belum ada catatan" | sesuai (UI-H6) | LULUS |
| TC-16 | Error konfigurasi (.env hilang) saat `display_errors=On` | JSON 500 generik, tanpa path/stack trace | sesuai (lihat SECURITY.md S3) | LULUS |

### A2. Setup otomatis lokal (diuji manual pada sandbox: MariaDB `root` tanpa password, tanpa `.env`)
| ID | Skenario | Expected | Actual | Status |
|---|---|---|---|---|
| TC-17 | Tanpa `.env`, database belum ada, login pertama | DB + tabel + akun demo dibuat otomatis, login 200 | sesuai (5 tabel, 4 bubu) | LULUS |
| TC-18 | Tabel terhapus / `users` kosong | pulih otomatis, login 200 | sesuai | LULUS |
| TC-19 | `.env` salah (host hosting / password salah) di localhost | fallback ke default Laragon, login 200; bila tetap gagal, UI menampilkan penyebab | sesuai | LULUS |
| TC-20 | Request non-lokal atau `APP_ENV=production` | tidak ada auto-setup, tidak ada detail error di respons | sesuai | LULUS |

## B. Belum diuji (perlu dijalankan sendiri di browser — jangan ditandai LULUS sebelum dikerjakan)
| ID | Skenario | Cara uji | Status |
|---|---|---|---|
| TC-B1 | Layout 320px / 768px / 1024px tanpa scroll horizontal, hamburger menu | DevTools → Device Toolbar | BELUM DIUJI |
| TC-B2 | Navigasi keyboard (Tab, Esc menutup menu, focus terlihat) | manual | BELUM DIUJI |
| TC-B3 | Peta Leaflet tampil + popup (butuh internet) | buka Dashboard/Pemantauan | BELUM DIUJI |
| TC-B4 | Ekspor Excel membuka dengan benar | klik "Ekspor Excel" | BELUM DIUJI |
| TC-B5 | Lighthouse (Performance/Accessibility/SEO) sebelum–sesudah | DevTools → Lighthouse, isi tabel di bawah | BELUM DIUJI |
| TC-B6 | Regression check pada URL deployment | ulangi TC-01…TC-15 di URL hosting | BELUM DIUJI |
| TC-B7 | `.htaccess` memblokir `/.env` & `/database/` di Apache | `curl -I http://localhost/pemweb_project/.env` → 403 | BELUM DIUJI (butuh Apache) |

### Tabel before–after Lighthouse (isi sendiri)
| Indikator | Awal | Tindakan perbaikan | Akhir | Bukti |
|---|---|---|---|---|
| Performance | … | … | … | screenshot |
| Accessibility | … | (sudah diterapkan: meta description, autocomplete, role=alert) | … | screenshot |
| SEO | … | meta description | … | screenshot |

## C. Cara mengulang di Laragon 5
```
php tests/api_test.php http://localhost/pemweb_project                         # 42 uji API
cd tests/e2e && npm install && set BASE=http://localhost/pemweb_project && node ui_test.mjs   # 29 uji UI (butuh Node.js)
```
> Uji UI menambah lalu menghapus data uji TRK-05/TRK-06; jalankan pada database development, bukan production.
