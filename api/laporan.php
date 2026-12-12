<?php
declare(strict_types=1);
// ============================================================================
// [FILE]   api/laporan.php
// [FUNGSI] GET ?bulan=YYYY-MM -> ringkasan laporan tangkapan bulanan, seri grafik, dan log.
// [MODUL]  Modul 11.
// ============================================================================
require __DIR__ . '/bootstrap.php';
require __DIR__ . '/repo/laporan_repo.php';
// [SECURITY] Wajib login.
requireRole(ROLES_READ); allow(['GET']);
// [VALIDASI] Format bulan harus YYYY-MM dengan bulan 01-12 (400 bila salah).
$bulan = $_GET['bulan'] ?? '2026-10';
if (!is_string($bulan) || !preg_match('/^\d{4}-(0[1-9]|1[0-2])$/', $bulan)) fail(400, 'Format bulan harus YYYY-MM');
// [ALUR] Data kosong = bulan tidak tersedia -> 404.
$d = laporanData($bulan);
if (!$d) fail(404, 'Data bulan tersebut belum tersedia');
send(200, ['data' => $d]);
