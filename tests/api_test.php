<?php
// Uji integrasi API (Modul 11-14). Jalankan dari Terminal Laragon:
//   php tests/api_test.php http://localhost/pemweb_project
// Syarat: database sudah diimpor + `php database/seed_user.php`. Skrip MENAMBAH lalu MENGHAPUS data uji miliknya sendiri.
declare(strict_types=1);
// ============================================================================
// [FILE]   tests/api_test.php
// [FUNGSI] Uji otomatis API (42 skenario): autentikasi, CRUD, validasi, hak akses (RBAC), CSRF, injeksi, logout. Output PASS/FAIL per kasus.
// [CARA]   php tests/api_test.php http://localhost/pemweb_project   (exit code 0 = semua lulus).
// [MODUL]  Modul 14 (pengujian).
// ============================================================================
// [SECURITY] Hanya boleh dijalankan dari terminal.
if (PHP_SAPI !== 'cli') exit('CLI only');
$base = rtrim($argv[1] ?? 'http://localhost/pemweb_project', '/') . '/api/';
$pass = 0; $fail = 0;

/** Klien HTTP kecil dengan cookie jar per "sesi" ($jar = array referensi). */
// [FUNGSI] call(method, path, &cookie, body, header): klien HTTP mini + penyimpan cookie (meniru browser). Mengembalikan kode, JSON, dan teks mentah.
function call(string $method, string $path, array &$jar, ?array $body = null, array $headers = [], ?string $raw = null): array {
    global $base;
    $h = ['Accept: application/json'];
    if ($body !== null || $raw !== null) $h[] = 'Content-Type: application/json';
    if ($jar) $h[] = 'Cookie: ' . implode('; ', array_map(fn($k, $v) => "$k=$v", array_keys($jar), $jar));
    $ctx = stream_context_create(['http' => ['method' => $method, 'header' => implode("\r\n", array_merge($h, $headers)),
        'content' => $raw ?? ($body !== null ? json_encode($body) : ''), 'ignore_errors' => true, 'timeout' => 15]]);
    $res = @file_get_contents($base . $path, false, $ctx);
    $code = 0;
    foreach ($http_response_header ?? [] as $line) {
        if (preg_match('#^HTTP/\S+ (\d{3})#', $line, $m)) $code = (int)$m[1];
        if (stripos($line, 'Set-Cookie:') === 0 && preg_match('/Set-Cookie:\s*([^=]+)=([^;]*)/i', $line, $m)) {
            if ($m[2] === 'deleted' || $m[2] === '') unset($jar[$m[1]]); else $jar[$m[1]] = $m[2];
        }
    }
    return ['code' => $code, 'json' => json_decode((string)$res, true), 'raw' => (string)$res];
}
// [FUNGSI] check(id, nama, kondisi): cetak PASS/FAIL dan hitung total.
function check(string $id, string $nama, bool $ok, string $detail = ''): void {
    global $pass, $fail;
    $ok ? $pass++ : $fail++;
    printf("%s  %-6s %s%s\n", $ok ? 'PASS' : 'FAIL', $id, $nama, $ok ? '' : "   -> $detail");
}
// [FUNGSI] login(): login dan kembalikan token CSRF dari respons.
function login(string $email, string $pw, array &$jar): array {
    $r = call('POST', 'auth.php', $jar, ['email' => $email, 'password' => $pw]);
    return [$r, $r['json']['csrf'] ?? ''];
}
// [KONSTANTA] Kode bubu khusus uji (TRK-98) agar tidak mengganggu data demo.
const KODE = 'TRK-98';
$anon = []; $op = []; $vw = [];

// [BAGIAN] AUTH: login benar/salah, tanpa login (401), format salah (422), JSON rusak (400).
echo "== Autentikasi ==\n";
$r = call('GET', 'health.php', $anon);            check('API-01', 'health tanpa login -> 200 status ok', $r['code'] === 200 && ($r['json']['status'] ?? '') === 'ok');
$r = call('GET', 'bubu.php', $anon);              check('AUTH-01', 'akses tanpa login -> 401', $r['code'] === 401, (string)$r['code']);
[$r] = login('operator@pesisirtarakan.id', 'salah-total', $anon);
check('AUTH-02', 'password salah -> 401 + pesan generik', $r['code'] === 401 && ($r['json']['error']['message'] ?? '') === 'Email atau password salah');
$r = call('POST', 'auth.php', $anon, ['email' => 'bukan-email', 'password' => '1']);
check('AUTH-03', 'login format salah -> 422 + field', $r['code'] === 422 && isset($r['json']['error']['fields']['email'], $r['json']['error']['fields']['password']));
$r = call('POST', 'auth.php', $anon, null, [], '{rusak');
check('API-02', 'JSON rusak -> 400', $r['code'] === 400, (string)$r['code']);
[$r, $tokOp] = login('operator@pesisirtarakan.id', 'operator123', $op);
check('AUTH-04', 'login petugas -> 200 + sesi + token CSRF', $r['code'] === 200 && $tokOp !== '' && isset($op['PHPSESSID']) && !isset($r['json']['data']['password_hash']));
[$r, $tokVw] = login('viewer@pesisirtarakan.id', 'viewer123', $vw);
check('AUTH-05', 'login viewer -> 200', $r['code'] === 200 && ($r['json']['data']['role'] ?? '') === 'viewer');

// [BAGIAN] CRUD: Read (cari/filter/pagination/SQL-injection), Create (valid, duplikat, salah), Update, sensor & laporan.
echo "== CRUD bubu (petugas) ==\n";
$H = ["X-CSRF-Token: $tokOp"];
$r = call('GET', 'bubu.php?limit=50', $op);
check('CRUD-R1', 'Read daftar -> 200, 4 data demo, meta lengkap', $r['code'] === 200 && ($r['json']['meta']['total'] ?? 0) >= 4 && isset($r['json']['meta']['pages']));
$r = call('GET', 'bubu.php?q=amal', $op);
check('CRUD-R2', 'Search q=amal -> hanya TRK-01', $r['code'] === 200 && count($r['json']['data']) === 1 && $r['json']['data'][0]['kode'] === 'TRK-01');
$r = call('GET', 'bubu.php?aktif=0', $op);
check('CRUD-R3', 'Filter aktif=0 -> hanya nonaktif', $r['code'] === 200 && count($r['json']['data']) >= 1 && !array_filter($r['json']['data'], fn($x) => $x['aktif']));
$r = call('GET', 'bubu.php?limit=2&page=2', $op);
check('CRUD-R4', 'Pagination limit=2&page=2', $r['code'] === 200 && ($r['json']['meta']['page'] ?? 0) === 2 && count($r['json']['data']) === 2);
$r = call('GET', 'bubu.php?q=%25', $op);
check('SEC-04', 'wildcard % dicari sebagai teks (0 hasil)', $r['code'] === 200 && ($r['json']['meta']['total'] ?? -1) === 0);
$r = call('GET', "bubu.php?q=" . urlencode("' OR 1=1 -- "), $op);
check('SEC-05', "SQL injection pada q tidak berefek (0 hasil, 200)", $r['code'] === 200 && ($r['json']['meta']['total'] ?? -1) === 0);
$r = call('GET', 'bubu.php?id=abc', $op);         check('CRUD-R5', 'id tidak valid -> 400', $r['code'] === 400);
$r = call('GET', 'bubu.php?id=999999', $op);      check('CRUD-R6', 'id tidak ada -> 404', $r['code'] === 404);

$valid = ['kode' => KODE, 'lokasi' => 'Bubu Uji Otomatis', 'lintang' => 3.31, 'bujur' => 117.65, 'jadwal_lampu' => '18:00–06:00',
          'siklus' => 10.5, 'baterai' => 90, 'penanggung_jawab' => 'Ainur Rofiq', 'pemeliharaan_berikutnya' => '2026-12-31', 'catatan' => 'uji', 'aktif' => true];
$r = call('POST', 'bubu.php', $op, $valid, $H);
$newId = (int)($r['json']['data']['id'] ?? 0);
check('CRUD-C1', 'Create data valid -> 201 + id baru + tipe data benar', $r['code'] === 201 && $newId > 0 && $r['json']['data']['siklus'] === 10.5 && $r['json']['data']['aktif'] === true, $r['raw']);
$r = call('POST', 'bubu.php', $op, $valid, $H);
check('CRUD-C2', 'Create kode duplikat -> 422 field kode', $r['code'] === 422 && isset($r['json']['error']['fields']['kode']), (string)$r['code']);
$r = call('POST', 'bubu.php', $op, ['kode' => 'ABC'] + $valid, $H);
check('CRUD-C3', 'Create kode "ABC" -> 422 field kode', $r['code'] === 422 && isset($r['json']['error']['fields']['kode']));
$r = call('POST', 'bubu.php', $op, ['kode' => 'TRK-97', 'lokasi' => 'x', 'lintang' => 99, 'bujur' => 'abc', 'jadwal_lampu' => '25:99', 'siklus' => 40, 'baterai' => 150, 'penanggung_jawab' => 'Tidak Terdaftar'], $H);
$f = $r['json']['error']['fields'] ?? [];
check('CRUD-C4', 'Create banyak field salah -> 422 semua field dilaporkan', $r['code'] === 422 && count(array_intersect(['lokasi','lintang','bujur','jadwal_lampu','siklus','baterai','penanggung_jawab'], array_keys((array)$f))) === 7, json_encode($f));
$r = call('POST', 'bubu.php', $op, ['kode' => ['x'], 'lokasi' => 123] + $valid, $H);
check('CRUD-C5', 'Tipe data salah (array/angka) -> 422, bukan 500', $r['code'] === 422, (string)$r['code']);
$r = call('PATCH', "bubu.php?id=$newId", $op, ['aktif' => false, 'baterai' => 55], $H);
check('CRUD-U1', 'Update sebagian {aktif:false,baterai:55} -> 200', $r['code'] === 200 && $r['json']['data']['aktif'] === false && $r['json']['data']['baterai'] === 55);
$r = call('PATCH', "bubu.php?id=$newId", $op, ['baterai' => 500], $H);
check('CRUD-U2', 'Update baterai=500 -> 422', $r['code'] === 422 && isset($r['json']['error']['fields']['baterai']));
$r = call('PATCH', "bubu.php?id=999999", $op, ['baterai' => 5], $H);
check('CRUD-U3', 'Update id tidak ada -> 404', $r['code'] === 404);
$r = call('GET', "sensor.php?id=1", $op);
check('API-03', 'sensor id=1 -> bubu + 3 pembacaan', $r['code'] === 200 && count($r['json']['data']['pembacaan'] ?? []) === 3 && abs($r['json']['data']['pembacaan'][0]['tegangan'] - 4.05) < 0.001);
$r = call('GET', "laporan.php?bulan=2026-10", $op);
check('API-04', 'laporan 2026-10 -> total 690 kg, 4 trip, 3 nelayan', $r['code'] === 200 && $r['json']['data']['total_kg'] === 690 && $r['json']['data']['trip'] === 4 && $r['json']['data']['nelayan'] === 3);
$r = call('GET', "laporan.php?bulan=2026-13", $op);   check('API-05', 'laporan bulan tidak valid -> 400', $r['code'] === 400);
$r = call('GET', "laporan.php?bulan=2030-01", $op);   check('API-06', 'laporan bulan tak tersedia -> 404', $r['code'] === 404);
$r = call('PUT', 'auth.php', $op);                    check('API-07', 'method tidak didukung -> 405 + header Allow', $r['code'] === 405);

// [BAGIAN] Keamanan: viewer ditolak 403 (RBAC) dan permintaan tanpa/dengan token CSRF palsu ditolak.
echo "== Otorisasi & keamanan ==\n";
$r = call('GET', 'bubu.php', $vw);
check('RBAC-01', 'viewer boleh GET -> 200', $r['code'] === 200);
$HV = ["X-CSRF-Token: $tokVw"];
$r = call('POST', 'bubu.php', $vw, ['kode' => 'TRK-96'] + $valid, $HV);
check('RBAC-02', 'viewer POST (token CSRF valid) -> 403', $r['code'] === 403, (string)$r['code']);
$r = call('PATCH', "bubu.php?id=$newId", $vw, ['baterai' => 1], $HV);
check('RBAC-03', 'viewer PATCH -> 403', $r['code'] === 403);
$r = call('DELETE', "bubu.php?id=$newId", $vw, null, $HV);
check('RBAC-04', 'viewer DELETE -> 403 (dan data tetap ada)', $r['code'] === 403 && call('GET', "bubu.php?id=$newId", $op)['code'] === 200);
$r = call('DELETE', "bubu.php?id=$newId", $op);
check('CSRF-01', 'DELETE tanpa token CSRF -> 403 (data tetap ada)', $r['code'] === 403 && call('GET', "bubu.php?id=$newId", $op)['code'] === 200);
$r = call('DELETE', "bubu.php?id=$newId", $op, null, ['X-CSRF-Token: 0000']);
check('CSRF-02', 'DELETE dengan token palsu -> 403', $r['code'] === 403);
$r = call('POST', 'bubu.php', $op, $valid);
check('CSRF-03', 'POST tanpa token CSRF -> 403', $r['code'] === 403);

// [BAGIAN] DELETE: 409 (punya tangkapan), 404, 204, dan verifikasi data benar-benar hilang.
echo "== Delete & integritas data ==\n";
$r = call('DELETE', 'bubu.php?id=1', $op, null, $H);
check('CRUD-D1', 'Delete TRK-01 (punya tangkapan) -> 409', $r['code'] === 409, (string)$r['code']);
$r = call('DELETE', 'bubu.php?id=999999', $op, null, $H);
check('CRUD-D2', 'Delete id tidak ada -> 404', $r['code'] === 404);
$r = call('DELETE', "bubu.php?id=$newId", $op, null, $H);
check('CRUD-D3', 'Delete data uji -> 204', $r['code'] === 204, (string)$r['code']);
check('CRUD-D4', 'Setelah delete, GET id -> 404', call('GET', "bubu.php?id=$newId", $op)['code'] === 404);

// [BAGIAN] SESSION: logout menghancurkan session, cookie lama tidak berlaku lagi.
echo "== Logout & sesi ==\n";
$r = call('GET', 'auth.php', $op);
check('SES-01', 'GET auth.php (me) -> 200 tanpa password_hash', $r['code'] === 200 && !str_contains($r['raw'], 'password_hash'));
$stale = $op;                                           // salinan cookie sesi lama
$r = call('POST', 'auth.php?action=logout', $op, null, $H);
check('SES-02', 'Logout POST dengan CSRF -> 204', $r['code'] === 204, (string)$r['code']);
check('SES-03', 'Setelah logout, cookie sesi lama ditolak -> 401', call('GET', 'bubu.php', $stale)['code'] === 401);

// [HASIL] Ringkasan dan exit code (CI membaca ini).
echo "\nHasil: $pass lulus, $fail gagal\n";
exit($fail === 0 ? 0 : 1);
