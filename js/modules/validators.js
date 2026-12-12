// ============================================================================
// [FILE]   js/modules/validators.js
// [FUNGSI] Validasi form bubu di sisi browser + penampil pesan error per kolom.
// [CATATAN] Server (api/lib/validate_bubu.php) memvalidasi ulang dengan aturan yang sama; validasi client hanya untuk kenyamanan.
// [MODUL]  Modul 6 (Form & validasi).
// ============================================================================
// Modul 6: validasi client-side (server tetap memvalidasi ulang di PHP)
// [KONSTANTA] Daftar penanggung jawab (isi dropdown). Harus sama dengan PENANGGUNG_JAWAB di validate_bubu.php.
export const PJ = ['Febryano Putra', 'Reza Randika', 'Ainur Rofiq', 'Ahmad Fauzan'];
// [VALIDASI] Pola jadwal timer HH:MM–HH:MM (jam 00-23, menit 00-59; tanda – atau -).
const JADWAL = /^([01]\d|2[0-3]):[0-5]\d\s*[–-]\s*([01]\d|2[0-3]):[0-5]\d$/;   // sama dengan aturan server
// [FUNGSI] validateBubu(FormData) -> objek error {namaField: pesan}. Objek kosong = data valid.
export function validateBubu(d) {
  // [STATE] Penampung pesan error.
  const e = {};
  // [FUNGSI] num(k): ubah isi kolom jadi angka; kosong/bukan angka -> NaN.
  const num = k => (String(d.get(k) ?? '').trim() === '' ? NaN : Number(d.get(k)));
  // [VALIDASI] Kode: format TRK- diikuti 2-3 digit (contoh TRK-05).
  if (!/^TRK-\d{2,3}$/.test(String(d.get('kode') ?? '').trim())) e.kode = 'Kode wajib berformat TRK-01.';
  // [VALIDASI] Lokasi: wajib, 3-100 karakter (sama dengan validasi server).
  const lokasi = String(d.get('lokasi') ?? '').trim();
  const panjangLokasi = Array.from(lokasi).length;
  if (!lokasi) e.lokasi = 'Nama lokasi wajib diisi.';
  else if (panjangLokasi < 3) e.lokasi = 'Nama lokasi minimal 3 karakter.';
  else if (panjangLokasi > 100) e.lokasi = 'Nama lokasi maksimal 100 karakter.';
  // [VALIDASI] Koordinat: lintang -90..90, bujur -180..180.
  const lat = num('lintang'), lng = num('bujur');
  if (Number.isNaN(lat)) e.lintang = 'Lintang wajib diisi.'; else if (lat < -90 || lat > 90) e.lintang = 'Lintang harus -90 sampai 90.';
  if (Number.isNaN(lng)) e.bujur = 'Bujur wajib diisi.'; else if (lng < -180 || lng > 180) e.bujur = 'Bujur harus -180 sampai 180.';
  // [FUNGSI] int(): cek bilangan bulat dalam rentang.
  const int = (k, min, max, nama) => { const v = num(k); if (!Number.isInteger(v) || v < min || v > max) e[k] = `${nama} harus bilangan bulat ${min}-${max}.`; };
  // [VALIDASI] Baterai: bilangan bulat 0-100 (%).
  int('baterai', 0, 100, 'Baterai');
  // [VALIDASI] Durasi nyala LED (siklus): 1-24 jam, boleh desimal (mis. 10.5).
  const jam = num('siklus');
  if (Number.isNaN(jam) || jam < 1 || jam > 24) e.siklus = 'Durasi nyala LED harus 1-24 jam.';
  // [VALIDASI] Jadwal timer RTC sesuai pola di atas.
  if (!JADWAL.test(String(d.get('jadwal_lampu') ?? '').trim())) e.jadwal_lampu = 'Format jadwal HH:MM–HH:MM, contoh 18:00–06:00.';
  // [VALIDASI] Penanggung jawab harus salah satu dari daftar PJ.
  if (!PJ.includes(d.get('penanggung_jawab'))) e.penanggung_jawab = 'Pilih penanggung jawab dari daftar.';
  // [VALIDASI] Catatan maksimal 500 karakter.
  if (Array.from(String(d.get('catatan') ?? '')).length > 500) e.catatan = 'Catatan maksimal 500 karakter.';
  // [ALUR] Dikembalikan ke manajemen.js; bila ada isi, form tidak dikirim.
  return e;
}
// [UI] showErrors(): tulis pesan di <small id="error-NAMA">, tandai aria-invalid, fokus ke kolom error pertama.
// Menampilkan error dekat field, aria-invalid, fokus ke field error pertama
export function showErrors(form, errors) {
  form.querySelectorAll('.error').forEach(el => (el.textContent = ''));
  form.querySelectorAll('[aria-invalid]').forEach(el => el.removeAttribute('aria-invalid'));
  for (const [f, msg] of Object.entries(errors)) {
    const err = form.querySelector(`#error-${f}`); if (err) err.textContent = msg;
    form.elements[f]?.setAttribute('aria-invalid', 'true');
  }
  const first = Object.keys(errors)[0];
  if (first) form.elements[first]?.focus();
}
