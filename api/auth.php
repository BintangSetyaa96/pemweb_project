<?php
declare(strict_types=1);
// ============================================================================
// [FILE]   api/auth.php
// [FUNGSI] Endpoint autentikasi: login (POST), profil + token CSRF (GET), logout (POST ?action=logout atau DELETE).
// [MODUL]  Modul 12 (session, password_hash, logout aman).
// ============================================================================
// Autentikasi (Modul 12):
//   POST   auth.php                 -> login  {email,password}
//   GET    auth.php                 -> profil user login (+ token CSRF)
//   POST   auth.php?action=logout   -> logout (utama)      | DELETE auth.php -> logout (alias)
// [IMPORT] Muat bootstrap (error handler, session, helper).
require __DIR__ . '/bootstrap.php';

// [SECURITY] Logout tuntas: kosongkan $_SESSION, hapus cookie session di browser, lalu session_destroy().
function destroySession(): void {
    $_SESSION = [];
    if (ini_get('session.use_cookies')) {
        $p = session_get_cookie_params();
        setcookie(session_name(), '', ['expires' => time() - 42000, 'path' => $p['path'], 'domain' => $p['domain'],
            'secure' => (bool)$p['secure'], 'httponly' => (bool)$p['httponly'], 'samesite' => $p['samesite'] ?? 'Lax']);
    }
    session_destroy();
}

// [API] Hanya GET / POST / DELETE yang diizinkan.
$m = allow(['GET', 'POST', 'DELETE']);
// [API] GET = "siapa saya?": kembalikan user dari session + token CSRF (401 bila belum login).
if ($m === 'GET') { $u = requireAuth(); send(200, ['data' => $u, 'csrf' => csrfToken()]); }

// [SECURITY] Logout: bila ada sesi aktif wajib token CSRF; setelah itu session dihancurkan, balas 204.
if ($m === 'DELETE' || ($_GET['action'] ?? '') === 'logout') {
    if (!empty($_SESSION['user'])) requireCsrf();          // logout hanya sah dari halaman aplikasi
    destroySession();
    send(204);
}

// [ALUR] Selebihnya = LOGIN (POST JSON {email,password}).
$in = jsonBody();
// [VALIDASI] Rapikan email (trim, huruf kecil) dan cek format + panjang password.
$email = strtolower(trim((string)($in['email'] ?? '')));
$pass = (string)($in['password'] ?? '');
$errors = [];
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) $errors['email'] = 'Format email tidak valid.';
if (strlen($pass) < 6) $errors['password'] = 'Password minimal 6 karakter.';
if ($errors) fail(422, 'Data login tidak valid', $errors);
// [SQL] Cari user berdasarkan email (prepared statement).
$s = db()->prepare('SELECT id, nama, email, role, password_hash FROM users WHERE email = :e');
$s->execute(['e' => $email]);
$u = $s->fetch();
// [SECURITY] Pesan SAMA untuk email salah maupun password salah (tidak membocorkan email mana yang terdaftar). password_verify membandingkan dengan hash.
if (!$u || !password_verify($pass, $u['password_hash'])) fail(401, 'Email atau password salah');   // pesan generik
// [SECURITY] Ganti session-id saat login (mencegah session fixation).
session_regenerate_id(true);                                // cegah session fixation
// [SECURITY] Hash password tidak pernah dikirim ke browser.
unset($u['password_hash']);
$u['id'] = (int)$u['id'];
// [ALUR] Simpan identitas user di session dan buat token CSRF baru untuk sesi ini.
$_SESSION['user'] = $u;
$_SESSION['csrf'] = bin2hex(random_bytes(32));              // token CSRF baru untuk sesi baru
send(200, ['data' => $u, 'csrf' => $_SESSION['csrf']]);
