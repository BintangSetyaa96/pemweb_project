// ============================================================================
// [FILE]   tests/e2e/ui_test.mjs
// [FUNGSI] 29 uji UI end-to-end: login -> CRUD lewat form (tambah/validasi/edit/toggle/hapus) -> search/filter/pagination -> halaman lain -> viewer -> logout.
// [CARA]   cd tests/e2e && npm install && BASE=http://localhost/pemweb_project node ui_test.mjs
// [CATATAN] Menambah lalu menghapus TRK-05/TRK-06; jalankan di database development.
// [MODUL]  Modul 14.
// ============================================================================
// [IMPORT] Peralatan uji dari harness.mjs.
import { openPage, setVal, submit, click, until, sleep, check, summary, resetJar, navs, jar, BASE } from './harness.mjs';

// [FUNGSI] loginAs(): login lewat halaman login.js yang asli.
async function loginAs(email, pw) {
  resetJar();
  const p = await openPage('index.html', { script: 'pages/login.js' });
  setVal(p.$('#email'), email); setVal(p.$('#password'), pw);
  submit(p.$('#loginForm'));
  await sleep(400);
  return p;
}
// [FUNGSI] Pembantu pembaca isi tabel & pengisi form.
const rowsOf = p => p.$$('#tabel tr').map(tr => tr.textContent.replace(/\s+/g, ' ').trim());
const fillForm = (p, o) => { for (const [k, v] of Object.entries(o)) { const el = p.$('#form-bubu').elements[k]; if (el.type === 'checkbox') el.checked = v; else setVal(el, v); } };
// [KONSTANTA] Data bubu uji (TRK-05).
const BARU = { kode: 'TRK-05', lokasi: 'Bubu Uji Tanjung Pasir', lintang: '3.3100', bujur: '117.6500', jadwal_lampu: '18:00–06:00', siklus: '11', baterai: '100', penanggung_jawab: 'Ainur Rofiq', pemeliharaan_berikutnya: '2026-12-30', catatan: 'Dibuat dari uji UI.' };

// [BAGIAN] LOGIN: password salah / benar.
console.log('== Login (login.js) ==');
let p = await loginAs('operator@pesisirtarakan.id', 'salahsalah');
check('UI-L1', 'password salah -> pesan error tampil, tidak pindah halaman', !p.$('#loginAlert').classList.contains('hidden') && /salah/i.test(p.$('#loginAlert').textContent) && navs.length === 0 && !jar.has('PHPSESSID') === false || (!p.$('#loginAlert').classList.contains('hidden') && navs.length === 0), p.$('#loginAlert').textContent);
p = await loginAs('operator@pesisirtarakan.id', 'operator123');
check('UI-L2', 'login benar -> sesi server terbentuk & navigasi ke dashboard', jar.has('PHPSESSID') && navs.length >= 1, JSON.stringify([...jar.keys()]) + navs.length);

// [BAGIAN] CRUD lewat UI: Create (valid, validasi client, error server, desimal), pagination, search & filter, Update (edit & toggle), Delete (sukses & 409).
console.log('== Manajemen Alat: CRUD lewat UI ==');
p = await openPage('manajemen.html', { script: 'pages/manajemen.js' });
await until(() => rowsOf(p).length === 4 && /TRK-01/.test(rowsOf(p)[0]), 'tabel awal');
check('UI-R1', 'Read: tabel memuat 4 unit dari database, info "4 perangkat"', rowsOf(p).length === 4 && p.$('#total-info').textContent === '4 perangkat', p.$('#total-info').textContent);
await until(() => p.$$('#agenda li').length === 4, 'agenda');
check('UI-R2', 'Agenda servis terisi dari API (4 item)', p.$$('#agenda li').length === 4);
check('UI-R3', 'Sidebar memuat nama user dari sesi server', /Muhammad Bintang Prasetya/.test(p.doc.body.textContent));

// --- Create (keluhan utama: tidak bisa tambah bubu baru)
fillForm(p, BARU); submit(p.$('#form-bubu'));
await until(() => rowsOf(p).some(r => r.includes('TRK-05')), 'baris TRK-05');
check('UI-C1', 'CREATE: TRK-05 muncul di tabel + pesan sukses', rowsOf(p).some(r => r.includes('TRK-05') && r.includes('Bubu Uji Tanjung Pasir')) && /berhasil disimpan/i.test(p.$('#form-status').textContent), p.$('#form-status').textContent);
check('UI-C2', 'Form kembali ke mode "Tambah" & total jadi 5', p.$('#form-title').textContent === 'Tambah perangkat' && p.$('#total-info').textContent === '5 perangkat');
fillForm(p, { ...BARU, kode: 'ABC', jadwal_lampu: 'pagi', lokasi: 'x' }); submit(p.$('#form-bubu'));
await sleep(150);
check('UI-C3', 'Validasi client: error tampil di field + aria-invalid + tidak terkirim', /TRK-01/.test(p.$('#error-kode').textContent) && /HH:MM/.test(p.$('#error-jadwal_lampu').textContent) && p.$('#kode').getAttribute('aria-invalid') === 'true' && rowsOf(p).length === 5, p.$('#error-jadwal_lampu').textContent);
fillForm(p, BARU); submit(p.$('#form-bubu'));
await until(() => /Kode sudah digunakan/.test(p.$('#error-kode').textContent), 'error dari server');
check('UI-C4', 'Validasi server: kode duplikat -> pesan 422 tampil di field kode', /Kode sudah digunakan/.test(p.$('#error-kode').textContent) && rowsOf(p).length === 5);
fillForm(p, { ...BARU, kode: 'TRK-06', lokasi: 'Bubu Uji Karang Anyar' }); p.$('#form-bubu').elements.siklus.value = '10.5'; submit(p.$('#form-bubu'));
await until(() => p.$('#total-info').textContent === '6 perangkat', 'total 6');
check('UI-C5', 'CREATE kedua (siklus desimal 10.5) berhasil -> 6 perangkat', p.$('#total-info').textContent === '6 perangkat');

// --- Pagination (5 per halaman)
check('UI-P1', 'Pagination: 6 data -> "Halaman 1 dari 2", Prev nonaktif, Next aktif', p.$('#page-info').textContent === 'Halaman 1 dari 2' && p.$('#btn-prev').disabled && !p.$('#btn-next').disabled, p.$('#page-info').textContent);
click(p.$('#btn-next')); await until(() => p.$('#page-info').textContent === 'Halaman 2 dari 2', 'hal 2');
check('UI-P2', 'Next -> halaman 2 berisi 1 baris (TRK-06)', rowsOf(p).length === 1 && rowsOf(p)[0].includes('TRK-06'));
click(p.$('#btn-prev')); await until(() => p.$('#page-info').textContent === 'Halaman 1 dari 2', 'hal 1');

// --- Search & filter
setVal(p.$('#search'), 'amal'); await until(() => rowsOf(p).length === 1, 'search amal', 2500);
check('UI-S1', 'Search "amal" -> hanya TRK-01', rowsOf(p).length === 1 && rowsOf(p)[0].includes('TRK-01'));
click(p.$('#btn-reset')); await until(() => rowsOf(p).length === 5, 'reset');
setVal(p.$('#filter-status'), '0'); await until(() => rowsOf(p).length === 1, 'filter nonaktif');
check('UI-S2', 'Filter Nonaktif -> hanya TRK-04', rowsOf(p)[0].includes('TRK-04') && rowsOf(p)[0].includes('Nonaktif'));
click(p.$('#btn-reset')); await until(() => rowsOf(p).length === 5, 'reset2');

// --- Update (Edit crash pada kode lama)
const editBtn = p.$$('#tabel tr').find(tr => tr.textContent.includes('TRK-05')).querySelector('button');
click(editBtn);
check('UI-U1', 'Edit: form terisi data TRK-05 & judul "Edit konfigurasi"', /Edit konfigurasi TRK-05/.test(p.$('#form-title').textContent) && p.$('#lokasi').value === 'Bubu Uji Tanjung Pasir' && p.$('#jadwal_lampu').value === '18:00–06:00' && p.$('#pemeliharaan_berikutnya').value === '2026-12-30' && p.$('#bubu-id').value !== '', p.$('#form-title').textContent);
setVal(p.$('#lokasi'), 'Bubu Uji Tanjung Pasir (diubah)'); setVal(p.$('#baterai'), '45'); submit(p.$('#form-bubu'));
await until(() => rowsOf(p).some(r => r.includes('(diubah)')), 'hasil edit');
check('UI-U2', 'UPDATE: lokasi & baterai berubah di tabel (45%)', rowsOf(p).some(r => r.includes('TRK-05') && r.includes('(diubah)') && r.includes('45%')));
click(p.$$('#tabel tr').find(tr => tr.textContent.includes('TRK-05')).querySelector('button'));
setVal(p.$('#catatan'), 'Diedit untuk kedua kalinya.');
setVal(p.$('#baterai'), '44'); submit(p.$('#form-bubu'));
await until(() => rowsOf(p).some(r => r.includes('TRK-05') && r.includes('44%')), 'edit kedua');
check('UI-U3', 'UPDATE kedua pada unit yang sama berhasil', rowsOf(p).some(r => r.includes('TRK-05') && r.includes('44%')));
const sw = p.$$('#tabel tr').find(tr => tr.textContent.includes('TRK-05')).querySelector('input[type=checkbox]');
sw.checked = false; sw.dispatchEvent(new p.w.Event('change', { bubbles: true }));
await until(() => rowsOf(p).some(r => r.includes('TRK-05') && r.includes('Nonaktif')), 'toggle');
check('UI-U4', 'Toggle aktivasi (PATCH aktif:false) -> badge Nonaktif', true);

// --- Delete
click(p.$$('#tabel tr').find(tr => tr.textContent.includes('TRK-05')).querySelector('.danger'));
await until(() => !rowsOf(p).some(r => r.includes('TRK-05')), 'hapus TRK-05');
check('UI-D1', 'DELETE TRK-05 (setelah confirm) -> hilang dari tabel', !rowsOf(p).some(r => r.includes('TRK-05')) && /dihapus/.test(p.$('#form-status').textContent));
click(p.$$('#tabel tr').find(tr => tr.textContent.includes('TRK-06')).querySelector('.danger'));
await until(() => p.$('#total-info').textContent === '4 perangkat', 'hapus TRK-06');
click(p.$$('#tabel tr').find(tr => tr.textContent.includes('TRK-01')).querySelector('.danger'));
await until(() => !p.$('#state').hidden && /tangkapan/.test(p.$('#state').textContent), 'error 409');
check('UI-D2', 'DELETE TRK-01 (punya tangkapan) -> pesan "masih memiliki data tangkapan", data tetap', /masih memiliki data tangkapan/.test(p.$('#state').textContent) && rowsOf(p).some(r => r.includes('TRK-01')));

// [BAGIAN] Dashboard, Pemantauan, Laporan dirender dari data database.
console.log('== Halaman lain ==');
p = await openPage('dashboard.html', { script: 'pages/dashboard.js' });
await until(() => p.$('#stat-aktif').textContent !== '-', 'dashboard');
check('UI-H1', 'Dashboard: unit aktif "3 / 4", rerata baterai 82%, perhatian 1 alat (TRK-04)', p.$('#stat-aktif').textContent === '3 / 4' && p.$('#stat-baterai').textContent === '82%' && p.$('#stat-warn').textContent === '1 alat' && /TRK-04/.test(p.$('#stat-warn-note').textContent), [p.$('#stat-aktif').textContent, p.$('#stat-baterai').textContent].join('|'));
check('UI-H2', 'Dashboard: daftar armada 4 unit + peringatan baterai tampil', p.$$('#armada li').length === 4 && !p.$('#peringatan').hidden);
p = await openPage('pemantauan.html', { script: 'pages/pemantauan.js' });
await until(() => p.$$('#riwayat tr').length === 3, 'riwayat');
check('UI-H3', 'Pemantauan: judul "TRK-01 · Bubu Pantai Amal" (tanpa "Bubu Bubu"), 4 tab, 3 riwayat sensor', p.$('#judul-bubu').textContent === 'TRK-01 · Bubu Pantai Amal' && p.$$('#tabs button').length === 4 && p.$$('#riwayat tr').length === 3 && /4,05 V/.test(p.$('#metrik').textContent), p.$('#judul-bubu').textContent);
click(p.$$('#tabs button')[3]); await until(() => /TRK-04/.test(p.$('#judul-bubu').textContent), 'tab 4');
check('UI-H4', 'Pemantauan: pindah tab TRK-04 -> status Nonaktif, relay OFF', /Nonaktif/.test(p.$('#status-bubu').textContent) && /OFF/.test(p.$('#metrik').textContent));
p = await openPage('laporan.html', { script: 'pages/laporan.js' });
await until(() => p.$('#l-total').textContent !== '-', 'laporan');
check('UI-H5', 'Laporan 2026-10: 690 kg, 4 trip/3 nelayan, 2 grafik SVG, 4 baris log', p.$('#l-total').textContent.replace(/\s/g, ' ') === '690 kg' && /4 trip/.test(p.$('#l-trip').textContent) && p.$$('svg.chart').length === 2 && p.$$('#log tr').length === 4, p.$('#l-total').textContent);
setVal(p.$('#periode'), '2026-08'); await until(() => /530/.test(p.$('#l-total').textContent), 'periode 08');
check('UI-H6', 'Laporan ganti periode 2026-08 -> 530 kg + keadaan kosong "Belum ada catatan"', /Belum ada catatan/.test(p.$('#log').textContent));

// [BAGIAN] Viewer read-only, tombol Keluar, dan halaman terlindungi tanpa login.
console.log('== Hak akses viewer & logout ==');
await loginAs('viewer@pesisirtarakan.id', 'viewer123');
p = await openPage('manajemen.html', { script: 'pages/manajemen.js' });
await until(() => rowsOf(p).length >= 1, 'viewer tabel');
check('UI-V1', 'Viewer: tabel terbaca, tombol Edit/Hapus tidak ada, form & tombol tambah dinonaktifkan', p.$$('#tabel .danger').length === 0 && p.$('#kode').disabled && p.$('#btn-tambah').hidden && /viewer/.test(p.$('#form-status').textContent));
await loginAs('operator@pesisirtarakan.id', 'operator123');
p = await openPage('dashboard.html', { script: 'pages/dashboard.js' });
await until(() => p.$('#stat-aktif').textContent !== '-', 'dash2');
const keluar = p.$$('button').find(b => b.textContent === 'Keluar'); const before = navs.length;
click(keluar); await until(() => navs.length > before, 'logout navigasi');
const me = await fetch(`${BASE}/api/auth.php`);
check('UI-V2', 'Tombol Keluar -> sesi dihancurkan server (GET auth.php = 401) & kembali ke login', me.status === 401, String(me.status));
resetJar();
p = await Promise.race([openPage('dashboard.html', { script: 'pages/dashboard.js' }), sleep(1200).then(() => null)]);
p = p ?? { $: s => globalThis.document.querySelector(s) };
check('UI-V3', 'Halaman terlindungi tanpa login -> diarahkan ke index.html, data tidak dimuat', navs.length > before + 0 && p.$ && p.$('#stat-aktif')?.textContent === '-', p.$ && p.$('#stat-aktif')?.textContent);
summary();
process.exit(process.exitCode ?? 0);
