# Menghubungkan Proyek ke GitHub (Windows + Laragon)

Panduan ini untuk pertama kali: dari folder proyek di komputer sampai tampil di GitHub, lengkap dengan cara mengirim perubahan berikutnya.

## 0. Persiapan sekali saja
1. **Akun GitHub** → daftar di <https://github.com>.
2. **Pasang Git** → unduh dari <https://git-scm.com/download/win>, pasang dengan pengaturan bawaan. Laragon juga sudah menyertakan Git di *Terminal Laragon*.
3. Cek di terminal: `git --version`
4. Isi identitas (pakai email yang sama dengan akun GitHub):
   ```
   git config --global user.name  "Muhammad Bintang Prasetya"
   git config --global user.email "emailanda@contoh.com"
   git config --global init.defaultBranch main
   git config --global core.autocrlf true
   ```

## 1. Buat repository kosong di GitHub
1. GitHub → tombol **+** (kanan atas) → **New repository**.
2. *Repository name*: `pemweb_project` (atau nama lain). Pilih **Private** atau **Public** sesuai arahan dosen.
3. **Jangan** centang *Add a README*, *.gitignore*, atau *license* (proyek Anda sudah punya).
4. Klik **Create repository**. Salin URL-nya, bentuknya: `https://github.com/<username>/pemweb_project.git`

## 2. Cek dulu: rahasia tidak ikut terkirim
Di *Terminal Laragon*, masuk ke folder proyek:
```
cd C:\laragon\www\pemweb_project
type .gitignore
```
Pastikan ada baris `.env`. Itu yang mencegah password database terkirim ke GitHub.

## 3. Hubungkan dan kirim (push) pertama kali
```
git init
git add .
git status
```
Periksa daftar `git status`: **file `.env` TIDAK boleh muncul** (kalau muncul, jangan lanjut — periksa `.gitignore`). Lalu:
```
git commit -m "chore: inisialisasi proyek LACUBA"
git branch -M main
git remote add origin https://github.com/<username>/pemweb_project.git
git push -u origin main
```
Saat `git push`, GitHub meminta login:
- Jendela browser **Git Credential Manager** muncul → pilih *Sign in with your browser* → setujui. (Cara paling mudah.)
- Bila diminta *password*, GitHub **tidak menerima password akun**; buat **Personal Access Token**: GitHub → Settings → Developer settings → Personal access tokens → *Tokens (classic)* → Generate (centang `repo`). Tempel token sebagai password.

Muat ulang halaman repository di GitHub — semua file sudah tampil.

## 4. Alur kerja sehari-hari
```
git status                      # lihat file yang berubah
git add .                       # siapkan semua perubahan (atau: git add nama-file)
git commit -m "feat: tambah ..."  # simpan perubahan + pesan jelas
git push                        # kirim ke GitHub
```
**Format pesan commit** (disarankan): `jenis: ringkasan singkat`
| Jenis | Dipakai untuk |
|---|---|
| `feat:` | fitur baru |
| `fix:` | perbaikan bug |
| `docs:` | dokumentasi (README, docs/) |
| `test:` | pengujian |
| `refactor:` | merapikan kode tanpa mengubah perilaku |
| `chore:` | pekerjaan pendukung (konfigurasi, dsb.) |

Contoh: `fix: perbaiki validasi form tambah bubu`, `docs: lengkapi README`.

> **Penting (kejujuran riwayat):** buat commit secara bertahap sesuai pekerjaan yang benar-benar dilakukan. Jangan mengubah tanggal commit (backdate) — dosen dapat melihat riwayat commit dan AI Usage Log harus konsisten dengan kenyataan.

## 5. Branch dan Pull Request (disarankan untuk fitur besar)
```
git checkout -b feat/nama-fitur
# ... ubah kode, lalu:
git add . && git commit -m "feat: ..."
git push -u origin feat/nama-fitur
```
Buka GitHub → tombol **Compare & pull request** → tulis deskripsi → **Create pull request** → **Merge**. Kembali ke lokal: `git checkout main && git pull`.

## 6. Tag rilis (Modul 15)
```
git tag -a v1.0.0-rc1 -m "Release candidate 1"
git push origin v1.0.0-rc1
```
Di GitHub: *Releases* → *Draft a new release* → pilih tag → isi catatan (salin dari `docs/RELEASE_NOTES.md`).

## 7. Cek CI (GitHub Actions)
Setiap `push`, file `.github/workflows/ci.yml` memeriksa sintaks PHP & JS otomatis. Lihat hasilnya di tab **Actions** (centang hijau = lolos, silang merah = klik untuk melihat file/baris yang bermasalah).

## 8. Mengambil proyek di komputer lain
```
git clone https://github.com/<username>/pemweb_project.git
cd pemweb_project
```
Di Laragon: cukup buka `http://localhost/pemweb_project/` (database dibuat otomatis). Untuk hosting, buat `.env` sendiri (salin dari `.env.example`).

## 9. Masalah umum
| Pesan / gejala | Penyebab & solusi |
|---|---|
| `fatal: not a git repository` | belum `git init` atau salah folder → `cd` ke folder proyek |
| `remote origin already exists` | `git remote set-url origin <URL-baru>` |
| `failed to push some refs` / `rejected` | repo GitHub sudah berisi file lain → `git pull origin main --allow-unrelated-histories`, selesaikan konflik bila ada, lalu `git push` |
| `Authentication failed` | password akun ditolak → pakai Personal Access Token atau Credential Manager (langkah 3) |
| `dubious ownership` | `git config --global --add safe.directory C:/laragon/www/pemweb_project` |
| `LF will be replaced by CRLF` | hanya peringatan karena perbedaan baris Windows; aman diabaikan |
| `.env` muncul di `git status` | cek `.gitignore` berisi baris `.env`; bila sudah terlanjur ter-track: `git rm --cached .env` lalu commit |

### Bila `.env` terlanjur ter-push ke GitHub
Menghapusnya dari commit berikutnya **tidak cukup** (masih ada di riwayat). Lakukan:
1. **Segera ganti password database** di panel hosting (dan di `.env` lokal).
2. Hapus dari tracking: `git rm --cached .env`, commit, push.
3. Bila repo Public atau ragu, hapus repository lalu buat ulang dengan riwayat bersih.

## 10. Alternatif tanpa baris perintah
- **GitHub Desktop** (<https://desktop.github.com>): *File → Add local repository* → *Publish repository*. Pastikan `.env` tidak muncul di daftar *Changes*.
- **VS Code**: ikon *Source Control* → *Initialize Repository* → *Commit* → *Publish Branch*.
