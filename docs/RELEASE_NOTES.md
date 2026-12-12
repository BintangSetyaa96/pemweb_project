# Release Notes – v1.0.0-rc1 (perubahan Minggu 9–15)

| Minggu | Perubahan |
|---|---|
| 9 – Backend PHP | Struktur `api/` (bootstrap, lib, repo, endpoint), `.env` loader, `health.php`, format respons & status code konsisten, `declare(strict_types=1)` |
| 10 – Database | `schema.sql` 5 tabel + FK + index + data demo, ERD (`docs/ERD.*`), PDO + prepared statement, layer akses data |
| 11 – CRUD full-stack | UI → `api.js` (fetch) → `bubu.php` → MySQL; search/filter/pagination; error 422/404/409 ditampilkan di UI. **Perbaikan:** file repo salah nama, form tambah/edit ditolak validator lama, pencarian HY093 |
| 12 – Auth | login/logout berbasis session, `password_hash`, role `viewer/petugas/admin`, `requireRole()` (401/403), UI read-only untuk viewer |
| 13 – Security | CSRF token, error handling aman, guard seeder, `.htaccess`, escaping XSS, SRI (lihat `docs/SECURITY.md`) |
| 14 – Testing | `tests/api_test.php` (42 uji), `tests/e2e` (29 uji UI), `docs/TEST_PLAN.md`, CI lint PHP/JS (`.github/workflows/ci.yml`) |
| 15 – Finalisasi | README 13 bagian, API docs, user guide, code review, AI Usage Log |

**Perubahan perilaku yang perlu diketahui:** data kini dari MySQL (bukan localStorage); bubu yang punya tangkapan tidak bisa dihapus (409);
periode laporan tanpa log menampilkan "Belum ada catatan" (versi dummy lama menampilkan log Oktober); teks "Bubu Bubu" di judul Pemantauan diperbaiki.
