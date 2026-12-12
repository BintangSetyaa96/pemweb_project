<?php
declare(strict_types=1);
// ============================================================================
// [FILE]   api/repo/bubu_repo.php
// [FUNGSI] Lapisan akses data tabel `bubu` (Repository): satu-satunya tempat SQL untuk CRUD bubu.
// [SECURITY] Semua query memakai prepared statement (parameter terpisah dari SQL) -> kebal SQL injection.
// [MODUL]  Modul 10 & 11.
// ============================================================================
// Layer akses data: semua query memakai prepared statement.
// Nama kolom pada INSERT/UPDATE hanya berasal dari hasil validateBubu() (whitelist), bukan dari input mentah.
// [FUNGSI] Ubah tipe hasil database (semua string) menjadi tipe benar: int, float, bool.
function bubuCast(array $r): array {
    foreach (['id', 'baterai'] as $k) $r[$k] = (int)$r[$k];
    foreach (['lintang', 'bujur', 'siklus'] as $k) $r[$k] = (float)$r[$k];
    $r['aktif'] = (bool)$r['aktif'];
    return $r;
}
// [FUNGSI] [READ] bubuList(cari, aktif, halaman, limit): daftar + total untuk pagination.
function bubuList(string $q, ?int $aktif, int $page, int $limit): array {
    $where = []; $p = [];
    // [SQL] Pencarian di kode ATAU lokasi. Placeholder unik :q1/:q2 (PDO native tak boleh nama sama dua kali); % _ dari user di-escape.
    if ($q !== '') {
        // Placeholder harus unik (PDO native prepare tidak mengizinkan nama yang sama dua kali);
        // karakter wildcard LIKE (% _ \) dari user di-escape agar dicari sebagai teks biasa.
        $where[] = '(kode LIKE :q1 OR lokasi LIKE :q2)';
        $like = '%' . addcslashes($q, '%_\\') . '%';
        $p['q1'] = $like; $p['q2'] = $like;
    }
    // [SQL] Filter status aktif (1) / nonaktif (0).
    if ($aktif !== null) { $where[] = 'aktif = :aktif'; $p['aktif'] = $aktif; }
    $w = $where ? 'WHERE ' . implode(' AND ', $where) : '';
    // [SQL] Hitung total baris (untuk jumlah halaman) lalu ambil satu halaman memakai LIMIT/OFFSET (terikat sebagai integer).
    $c = db()->prepare("SELECT COUNT(*) FROM bubu {$w}"); $c->execute($p);
    $total = (int)$c->fetchColumn();
    $s = db()->prepare("SELECT * FROM bubu {$w} ORDER BY kode LIMIT :lim OFFSET :off");
    foreach ($p as $k => $v) $s->bindValue(":{$k}", $v);
    $s->bindValue(':lim', $limit, PDO::PARAM_INT);
    $s->bindValue(':off', ($page - 1) * $limit, PDO::PARAM_INT);
    $s->execute();
    return [array_map('bubuCast', $s->fetchAll()), $total];
}
// [FUNGSI] [READ] Ambil satu bubu berdasarkan id (null bila tidak ada).
function bubuFind(int $id): ?array {
    $s = db()->prepare('SELECT * FROM bubu WHERE id = :id'); $s->execute(['id' => $id]);
    $r = $s->fetch();
    return $r ? bubuCast($r) : null;
}
// [FUNGSI] [CREATE] INSERT. Nama kolom dari hasil validateBubu (whitelist), nilai lewat parameter.
function bubuCreate(array $d): array {
    $cols = array_keys($d);
    $sql = 'INSERT INTO bubu (' . implode(',', $cols) . ') VALUES (:' . implode(',:', $cols) . ')';
    db()->prepare($sql)->execute($d);
    return bubuFind((int)db()->lastInsertId());
}
// [FUNGSI] [UPDATE] UPDATE hanya kolom yang dikirim (PATCH/PUT).
function bubuUpdate(int $id, array $d): array {
    if ($d) {
        $set = implode(',', array_map(fn($c) => "{$c} = :{$c}", array_keys($d)));
        db()->prepare("UPDATE bubu SET {$set} WHERE id = :id")->execute($d + ['id' => $id]);
    }
    return bubuFind($id);
}
// [FUNGSI] [DELETE] Hapus bubu. FK RESTRICT pada tabel tangkapan bisa menolak (ditangani sebagai 409 di bubu.php).
function bubuDelete(int $id): void {
    db()->prepare('DELETE FROM bubu WHERE id = :id')->execute(['id' => $id]);
}
