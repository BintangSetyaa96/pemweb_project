<?php
// Opsional (CLI saja): php database/seed_user.php  -> membuat/menyegarkan akun DEMO dengan password_hash.
// Di Laragon ini sudah otomatis saat aplikasi pertama dibuka; gunakan skrip ini bila perlu mereset password akun demo.
declare(strict_types=1);
// ============================================================================
// [FILE]   database/seed_user.php
// [FUNGSI] (CLI) Membuat / mereset akun demo. Biasanya tak perlu dijalankan karena aplikasi sudah melakukannya otomatis di lokal.
// ============================================================================
// [SECURITY] Hanya boleh lewat terminal. Bila dibuka lewat browser -> 403 (mencegah orang lain mereset password).
if (PHP_SAPI !== 'cli') { http_response_code(403); exit('Skrip ini hanya boleh dijalankan lewat CLI.'); }   // jangan bisa dipicu dari web
// [IMPORT] Pakai pustaka yang sama dengan aplikasi.
require dirname(__DIR__) . '/api/lib/env.php';
require dirname(__DIR__) . '/api/lib/db.php';
loadEnvOrLocalDefaults(dirname(__DIR__) . '/.env');
// [SQL] Simpan akun demo (password di-hash).
seedDemoUsers(db());
foreach (demoAccounts() as [, $email, $pass, $role]) echo "Akun demo siap: {$email} / {$pass} ({$role})\n";
