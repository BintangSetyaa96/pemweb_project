<?php
declare(strict_types=1);
// ============================================================================
// [FILE]   api/lib/http.php
// [FUNGSI] Helper HTTP: kirim respons JSON, cek method, baca body JSON, autentikasi (401), otorisasi role (403), dan CSRF.
// [MODUL]  Modul 9 (REST), Modul 12 (auth & RBAC), Modul 13 (CSRF).
// ============================================================================
// Helper HTTP: response JSON konsisten {data} / {error:{code,message,fields}}
// [KONSTANTA] Matriks hak akses: ROLES_READ boleh melihat; ROLES_WRITE boleh tambah/ubah/hapus (viewer tidak).
const ROLES_READ  = ['viewer', 'petugas', 'admin'];   // boleh melihat data
const ROLES_WRITE = ['petugas', 'admin'];             // boleh tambah / ubah / hapus

// [FUNGSI] send(status, data): kirim kode HTTP + JSON lalu hentikan skrip (never = tidak pernah kembali).
function send(int $status, ?array $payload = null): never {
    http_response_code($status);
    if ($payload !== null) echo json_encode($payload, JSON_UNESCAPED_UNICODE);
    exit;
}
// [FUNGSI] fail(status, pesan, fields): respons error seragam {error:{code,message,fields}}.
function fail(int $status, string $message, array $fields = []): never {
    send($status, ['error' => ['code' => $status, 'message' => $message, 'fields' => (object)$fields]]);
}
// [FUNGSI] allow([methods]): tolak method yang tidak didukung dengan 405 + header Allow.
function allow(array $methods): string {
    $m = $_SERVER['REQUEST_METHOD'];
    if (!in_array($m, $methods, true)) { header('Allow: ' . implode(', ', $methods)); fail(405, 'Method tidak diizinkan'); }
    return $m;
}
// [FUNGSI] jsonBody(): wajibkan Content-Type JSON (415), parse body (400 bila rusak) dan kembalikan array.
function jsonBody(): array {                       // middleware kecil: cek Content-Type + parse JSON
    if (!str_contains($_SERVER['CONTENT_TYPE'] ?? '', 'application/json')) fail(415, 'Content-Type harus application/json');
    try { $d = json_decode(file_get_contents('php://input'), true, 512, JSON_THROW_ON_ERROR); }
    catch (JsonException) { fail(400, 'Format JSON tidak valid'); }
    if (!is_array($d)) fail(400, 'Body JSON harus berupa object');
    return $d;
}
// [SECURITY] AUTENTIKASI = "siapa kamu?" -> 401 bila belum login.
// Authentication: 401 bila belum login
function requireAuth(): array {
    if (empty($_SESSION['user'])) fail(401, 'Silakan login terlebih dahulu');
    return $_SESSION['user'];
}
// Authorization (RBAC): 401 bila belum login, 403 bila role tidak diizinkan. Dicek di SERVER, bukan hanya di UI.
// [SECURITY] OTORISASI (RBAC) = "boleh melakukan ini?" -> 403 bila role tidak diizinkan. Dicek di server, bukan sekadar menyembunyikan tombol.
function requireRole(array $roles): array {
    $user = requireAuth();
    if (!in_array($user['role'] ?? '', $roles, true)) fail(403, 'Akses ditolak: peran Anda tidak diizinkan melakukan aksi ini');
    return $user;
}
// Token CSRF per-session; dikirim client lewat header X-CSRF-Token pada request yang mengubah data
// [SECURITY] CSRF: token acak 64 hex per session; mencegah situs lain memerintah browser korban mengubah data.
function csrfToken(): string {
    if (empty($_SESSION['csrf'])) $_SESSION['csrf'] = bin2hex(random_bytes(32));
    return $_SESSION['csrf'];
}
// [SECURITY] Bandingkan token kiriman (header X-CSRF-Token) dengan token session memakai hash_equals (aman dari timing attack).
function requireCsrf(): void {
    $sent = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';
    $real = $_SESSION['csrf'] ?? '';
    if ($real === '' || !is_string($sent) || !hash_equals($real, $sent)) fail(403, 'Token CSRF tidak valid. Muat ulang halaman lalu coba lagi');
}
// [VALIDASI] Ambil ?id= dan pastikan bilangan bulat >= 1 (selain itu 400).
function idParam(): ?int {
    if (!isset($_GET['id'])) return null;
    $id = filter_var($_GET['id'], FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
    if ($id === false) fail(400, 'Parameter id tidak valid');
    return $id;
}
