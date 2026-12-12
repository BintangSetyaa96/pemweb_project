// ============================================================================
// [FILE]   js/modules/layout.js
// [FUNGSI] "Shell" halaman terlindungi: sidebar navigasi, topbar, tombol hamburger (mobile), tombol Keluar, footer.
// [ALUR]   mountShell() dipanggil di awal tiap halaman: cek login (api.me) -> bangun layout -> kembalikan data user.
// [MODUL]  Modul 3 (layout responsif), Modul 5 (DOM), Modul 12 (proteksi halaman).
// ============================================================================
// Shell halaman: sidebar + topbar + hamburger menu (mobile). Dipakai semua halaman setelah login.
// [IMPORT] Helper DOM, klien API, dan fungsi tema.
import { h, $ } from './utils.js';
import { api } from './api.js';
import { initTheme, toggleTheme } from './theme.js';

// [KONSTANTA] Menu sidebar: [file halaman, label, ikon].
const NAV = [
  ['dashboard.html', 'Ringkasan', '▦'],
  ['pemantauan.html', 'Pemantauan Alat', '◉'],
  ['manajemen.html', 'Manajemen Alat', '⚙'],
  ['laporan.html', 'Laporan Tangkapan', '▮'],
];

// [FUNGSI] mountShell(): membangun kerangka halaman dan mengembalikan objek user {id,nama,email,role}.
export async function mountShell() {
  initTheme();
  // [SECURITY] Proteksi halaman: bila belum login server membalas 401 dan api.js langsung mengarahkan ke index.html.
  const { data: user } = await api.me();           // 401 -> api.js mengarahkan ke login
  // [DOM] Ambil elemen <main id="content"> dari HTML halaman.
  const main = $('#content');
  main.classList.add('content');                    // padding & jarak antar kartu
  // [UI] Nama file halaman aktif, dipakai untuk menandai menu aktif (aria-current).
  const page = location.pathname.split('/').pop();

  // [UI] Sidebar: logo, wilayah operasi, menu navigasi, info user + tombol Keluar.
  // [EVENT] Tombol Keluar: api.logout() lalu pindah ke login (finally = tetap pindah walau request gagal).
  const sidebar = h('aside', { class: 'sidebar', id: 'sidebar', 'aria-label': 'Navigasi utama' },
    h('a', { class: 'brand', href: 'dashboard.html', 'aria-label': 'Beranda — Sistem Pemantauan Alat Pemanggil Ikan' },
      h('span', { class: 'brand-mark' }, h('img', { src: 'assets/logo.png', alt: '', width: 40, height: 40 })),
      h('span', { class: 'brand-text' }, h('strong', {}, 'Pemantauan Alat Pemanggil Ikan'), h('small', {}, 'Perairan Pesisir Tarakan'))),
    h('div', { class: 'region' }, h('small', {}, 'Wilayah operasi'), h('b', {}, 'Tarakan, Kalimantan Utara')),
    h('nav', {}, NAV.map(([href, label, icon]) =>
      h('a', { href, ...(page === href ? { 'aria-current': 'page' } : {}) }, h('span', { 'aria-hidden': 'true' }, icon), label))),
    h('div', { class: 'user' },
      h('b', {}, user.nama), h('small', {}, `Operator · ${user.role}`),
      h('button', { class: 'btn ghost small', type: 'button', onclick: async () => { try { await api.logout(); } finally { location.href = 'index.html'; } } }, 'Keluar')));

  // [UI] Lapisan gelap di belakang sidebar saat menu mobile terbuka.
  const overlay = h('div', { class: 'overlay', hidden: true });
  // [UI] Tombol hamburger (hanya tampil di layar kecil lewat CSS). aria-expanded memberi tahu status buka/tutup ke screen reader.
  const burger = h('button', { class: 'burger', type: 'button', 'aria-label': 'Buka menu', 'aria-controls': 'sidebar', 'aria-expanded': 'false' }, '☰');
  // [FUNGSI] setOpen(true/false): buka/tutup sidebar mobile sekaligus update ikon & atribut aksesibilitas.
  const setOpen = open => {
    sidebar.classList.toggle('open', open);
    overlay.hidden = !open;
    burger.setAttribute('aria-expanded', String(open));
    burger.textContent = open ? '✕' : '☰';
    burger.setAttribute('aria-label', open ? 'Tutup menu' : 'Buka menu');
  };
  // [EVENT] Klik hamburger/overlay, tombol Esc, atau layar melebar >= 64rem -> menu menutup.
  burger.addEventListener('click', () => setOpen(!sidebar.classList.contains('open')));
  overlay.addEventListener('click', () => setOpen(false));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') setOpen(false); });
  matchMedia('(min-width: 64rem)').addEventListener('change', e => e.matches && setOpen(false));

  // [UI] Topbar: hamburger, logo mobile, breadcrumb (judul dari data-title), lencana "Data demo", tombol Ganti tema.
  const topbar = h('header', { class: 'topbar' }, burger,
    h('a', { class: 'topbar-logo', href: 'dashboard.html', 'aria-label': 'Beranda' }, h('img', { src: 'assets/logo.png', alt: '', width: 32, height: 32 })),
    h('div', { class: 'crumb' }, 'Marine Monitor / ', h('b', {}, main.dataset.title ?? '')),
    h('span', { class: 'badge' }, 'Data demo'),
    h('button', { type: 'button', class: 'btn small', onclick: toggleTheme }, 'Ganti tema'));

  // [DOM] Susun ulang halaman: <main> asli dipindah ke dalam shell bersama sidebar, topbar, dan footer.
  const shell = h('div', { class: 'shell' });
  main.replaceWith(shell);
  shell.append(sidebar, overlay, h('div', { class: 'main-col' }, topbar, main,
    h('footer', { class: 'foot' }, 'Data demo. Bukan untuk navigasi pelayaran. © 2026 Teknik Komputer FT-UBT')));
  // [ALUR] Kembalikan user agar halaman (mis. manajemen.js) bisa menyesuaikan UI dengan role.
  return user;
}
