# Code Review (Modul 15)

Review ini adalah **self-review** hasil audit terhadap kriteria Modul 1–15. Modul 15 juga meminta *peer review* teman sejawat
(minimal 3 komentar actionable pada commit range): **bagian itu harus Anda kerjakan sendiri** dan buktinya ditautkan di bawah.

| # | Lokasi | Masalah | Dampak | Perbaikan | Status |
|---|---|---|---|---|---|
| 1 | `api/bubu.php`, `sensor.php` | `require` ke `repo/bubu_repo.php`, file bernama `rumpon_repo.php` | semua endpoint bubu/sensor 500 → CRUD mati | file diganti nama `bubu_repo.php` | selesai |
| 2 | `js/modules/api.js` | API palsu (localStorage); tidak memanggil PHP | UI tidak terhubung ke DB; auth bisa dilewati | ditulis ulang memakai `fetch` + CSRF + error terstruktur | selesai |
| 3 | `js/modules/validators.js`, `pages/manajemen.js` | masih memvalidasi `frekuensi` (tidak ada di form), `siklus` 10–3600 | submit "Tambah" selalu ditolak; tombol Edit crash | aturan diselaraskan dengan form (`jadwal_lampu`, `siklus` jam) | selesai |
| 4 | `api/repo/bubu_repo.php` | placeholder `:q` dipakai dua kali (native prepare) | pencarian error HY093 | `:q1`, `:q2` + escape wildcard | selesai |
| 5 | `database/schema.sql` vs UI | skema (`frekuensi`, tegangan DECIMAL(4,1)) tak sesuai UI (`jadwal_lampu`, tegangan 4,05 V) | data terpotong/field hilang | skema + data demo disamakan | selesai |
| 6 | `bootstrap.php` | exception handler dipasang setelah `loadEnv()` | kebocoran path/stack trace | urutan diperbaiki | selesai |
| 7 | `README.md` lama | klaim tidak sesuai kode (CSRF, `TEST_PLAN.md`, `config/auth.php`, Lighthouse 100) | dokumentasi menyesatkan | README ditulis ulang sesuai implementasi | selesai |
| 8 | `index2.html` | halaman bawaan InfinityFree ikut di repo | kotor, aset pihak ketiga | dihapus dari repo | selesai |
| 9 | `api/bubu.php` (lama) | validasi bercampur dengan routing | sulit dirawat | dipindah ke `api/lib/validate_bubu.php` (perilaku sama) | selesai (refactor) |

**Peer review teman sejawat:** _(isi tautan PR/screenshot + 3 komentar actionable dari teman Anda di sini)_
