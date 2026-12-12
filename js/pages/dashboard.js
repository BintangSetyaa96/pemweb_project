// ============================================================================
// [FILE]   js/pages/dashboard.js
// [FUNGSI] Halaman Ringkasan: kartu statistik, peta sebaran bubu, daftar armada, dan peringatan baterai rendah.
// [ALUR]   mountShell (cek login) -> load() ambil data dari API -> render() isi kartu/peta/daftar.
// [MODUL]  Modul 5 (DOM) dan Modul 11 (Read dari API).
// ============================================================================
// [IMPORT] Klien API, layout, peta, dan helper DOM.
import { api } from '../modules/api.js';
import { mountShell } from '../modules/layout.js';
import { renderPeta } from '../modules/peta.js';
import { $, h, setState, badge, bar } from '../modules/utils.js';

// [SECURITY] Top-level await: halaman berhenti di sini dan pindah ke login bila belum login.
await mountShell();

// [FUNGSI] load(): ambil seluruh unit bubu (maks 50) dari GET api/bubu.php, tampilkan status memuat/error.
async function load() {
  // [UI] Pesan "memuat" selama menunggu server.
  setState('Memuat data unit bubu LACUBA dari REST API...');
  try {
    const { data } = await api.bubu.list({ limit: 50 });
    setState('');
    render(data);
  // [ERROR] Gagal? tampilkan pesan + tombol "Coba lagi" (memanggil load lagi).
  } catch (e) {
    setState(e.message, load);
  }
}

// [FUNGSI] render(list): mengisi seluruh isi halaman dari data bubu.
function render(list) {
  // [FUNGSI] Hitung ringkasan: unit aktif, rata-rata baterai unit aktif, dan unit baterai < 30% (perlu perhatian).
  const aktif = list.filter(r => r.aktif);
  const rata = aktif.length ? Math.round(aktif.reduce((s, r) => s + r.baterai, 0) / aktif.length) : 0;
  const rendah = list.filter(r => r.baterai < 30);

  // [DOM] Isi kartu statistik (teks dipasang via textContent = aman).
  $('#stat-aktif').textContent = `${aktif.length} / ${list.length}`;
  $('#stat-aktif-note').textContent = `${list.length ? Math.round(aktif.length / list.length * 100) : 0}% unit bubu beroperasi`;
  $('#stat-baterai').textContent = `${rata}%`;
  $('#stat-frek').textContent = aktif[0]?.jadwal_lampu ?? '18:00–06:00';
  $('#stat-frek-note').textContent = `${aktif.length} LED Underwater aktif (RTC DS3231)`;
  $('#stat-warn').textContent = `${rendah.length} alat`;
  $('#stat-warn-note').textContent = rendah.map(r => `${r.kode} · baterai ${r.baterai}%`).join(', ') || 'Semua baterai 18650 aman';
  $('#peta-note').textContent = `Pesisir Pulau Tarakan · ${list.length} titik bubu terdaftar`;

  // [UI] Gambar peta Leaflet dengan semua titik bubu.
  renderPeta($('#peta'), list);

  // [UI] Daftar armada: kode, lokasi, status, dan bar baterai tiap unit.
  $('#armada-count').textContent = `${list.length} unit bubu`;
  $('#armada').replaceChildren(...list.map(r => h('li', {},
    h('div', { class: 'row' }, h('div', {}, h('b', {}, r.kode), h('br'), h('small', {}, r.lokasi)), badge(r.aktif)),
    h('div', { class: 'row' }, h('div', { style: 'flex:1' }, bar(r.baterai)), h('small', {}, `${r.baterai}%`))
  )));

  // [UI] Banner peringatan hanya tampil bila ada baterai rendah.
  const p = $('#peringatan');
  p.hidden = !rendah.length;
  if (rendah.length) {
    p.replaceChildren(
      h('b', {}, `${rendah[0].kode} perlu penggantian/isi ulang baterai. `),
      `Baterai 18650 tersisa ${rendah[0].baterai}%. `,
      h('a', { href: 'manajemen.html' }, 'Buka Manajemen Alat')
    );
  }
}

// [ALUR] Mulai: muat data saat halaman dibuka.
load();