<?php
declare(strict_types=1);
// ============================================================================
// [FILE]   api/repo/laporan_repo.php
// [FUNGSI] Akses data laporan bulanan: rekap per bulan (statistik_bulanan) + log tangkapan (JOIN ke tabel bubu).
// [MODUL]  Modul 10 & 11.
// ============================================================================
// Layer akses data laporan: seri bulanan (statistik_bulanan) + log tangkapan (JOIN bubu). Prepared statement.
// [FUNGSI] laporanData("YYYY-MM"): kembalikan ringkasan + seri grafik + log, atau array kosong bila bulan tidak ada.
function laporanData(string $bulan): array {
    $db = db();
    // [SQL] Seri rekap semua bulan untuk grafik tren.
    $seri = $db->query('SELECT bulan, kepadatan, total_kg FROM statistik_bulanan ORDER BY bulan')->fetchAll();
    // [ALUR] Cari posisi bulan yang diminta; tidak ada -> kosong (endpoint membalas 404).
    $idx = array_search($bulan, array_column($seri, 'bulan'), true);
    if ($idx === false) return [];
    // [SQL] JOIN tangkapan + bubu untuk bulan tersebut, terbaru dulu (prepared statement).
    $log = $db->prepare('SELECT t.tanggal, t.nelayan, t.kapal, r.kode, r.lokasi, t.jenis_ikan, t.berat_kg
                         FROM tangkapan t JOIN bubu r ON r.id = t.bubu_id
                         WHERE DATE_FORMAT(t.tanggal, "%Y-%m") = :b ORDER BY t.tanggal DESC');
    $log->execute(['b' => $bulan]);
    $log = array_map(fn($r) => ['berat_kg' => (float)$r['berat_kg']] + $r, $log->fetchAll());
    // [FUNGSI] Bulan sebelumnya, untuk perbandingan naik/turun di UI.
    $prev = $seri[$idx - 1] ?? null;
    // [API] Bentuk data yang dikirim ke frontend. total & kepadatan memakai rekap bulanan agar konsisten dengan grafik.
    return [
        'bulan' => $bulan,
        // Total & kepadatan memakai rekap bulanan (konsisten dengan grafik); log hanya rincian per trip
        'total_kg' => (int)$seri[$idx]['total_kg'],
        'total_sebelumnya' => $prev ? (int)$prev['total_kg'] : null,
        'kepadatan' => (int)$seri[$idx]['kepadatan'],
        'kepadatan_sebelumnya' => $prev ? (int)$prev['kepadatan'] : null,
        'trip' => count($log),
        'nelayan' => count(array_unique(array_column($log, 'nelayan'))),
        'seri' => array_map(fn($s) => ['bulan' => $s['bulan'], 'kepadatan' => (int)$s['kepadatan'], 'total_kg' => (int)$s['total_kg']], $seri),
        'log' => $log,
    ];
}
