// ============================================================================
// [FILE]   js/pages/login.js
// [FUNGSI] Logika halaman login (index.html): validasi form, kirim ke server, tampilkan error.
// [ALUR]   Submit -> validasi client -> api.login() -> server cek password & buat session -> pindah ke dashboard.html.
// [MODUL]  Modul 6 (validasi form) dan Modul 12 (autentikasi).
// ============================================================================
// Modul 6 & 12: form login tervalidasi -> POST api/auth.php (session cookie HttpOnly dari server)
// [IMPORT] Klien API dan kelas error khusus.
import { api, ApiError } from '../modules/api.js';

// [DOM] Ambil elemen-elemen form login dari index.html berdasarkan id.
const form = document.getElementById('loginForm');
const emailInput = document.getElementById('email');
const passInput = document.getElementById('password');
const toggleBtn = document.getElementById('togglePassword');
const alertBox = document.getElementById('loginAlert');
const submitBtn = document.getElementById('btnLogin');

// [EVENT] Tombol Tampilkan/Sembunyikan: tukar type input password <-> text.
if (toggleBtn) {
  toggleBtn.addEventListener('click', () => {
    const isPass = passInput.type === 'password';
    passInput.type = isPass ? 'text' : 'password';
    toggleBtn.textContent = isPass ? 'Sembunyikan' : 'Tampilkan';
  });
}

// [UI] Tampilkan pesan error pada kotak merah (role="alert" supaya dibacakan screen reader).
function showAlert(msg) {
  alertBox.textContent = msg;
  alertBox.classList.remove('hidden');
}

// [EVENT] Submit form login. preventDefault() mencegah reload halaman bawaan browser.
form?.addEventListener('submit', async (e) => {
  e.preventDefault();
  alertBox.classList.add('hidden');

  // [VALIDASI] Validasi sisi klien: format email & panjang password (server tetap memvalidasi ulang).
  const email = emailInput.value.trim();
  const password = passInput.value;

  // Validasi sisi klien (server tetap memvalidasi ulang)
  if (!/^\S+@\S+\.\S+$/.test(email)) { showAlert('Format email tidak valid.'); emailInput.focus(); return; }
  if (password.length < 6) { showAlert('Password minimal 6 karakter.'); passInput.focus(); return; }

  // [UI] Nonaktifkan tombol selama request berjalan (cegah klik ganda).
  submitBtn.disabled = true;
  try {
    // [API] POST api/auth.php. Sukses = server mengirim cookie session (HttpOnly) lalu pindah ke dashboard.
    await api.login({ email, password });
    window.location.href = 'dashboard.html';
  } catch (err) {
    // [ERROR] 401 = email/password salah. Error lain (server mati, dsb.) ditampilkan apa adanya.
    if (err instanceof ApiError && err.status === 401) {
      showAlert('Email atau password salah. Gunakan: operator@pesisirtarakan.id / operator123');
    } else {
      showAlert(err instanceof ApiError ? err.message : 'Terjadi kesalahan. Coba lagi.');
    }
  } finally {
    submitBtn.disabled = false;
  }
});
