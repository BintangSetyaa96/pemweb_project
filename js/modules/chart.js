// ============================================================================
// [FILE]   js/modules/chart.js
// [FUNGSI] Membuat grafik garis/batang sederhana sebagai SVG murni (tanpa library).
// [MODUL]  Modul 5 (DOM). Dipakai halaman Laporan.
// ============================================================================
// Grafik garis/batang sederhana berbasis SVG (Modul 5: render DOM aman)
import { svg, fmt } from './utils.js';
// [FUNGSI] chart(wadah, "line"|"bar", label[], nilai[], deskripsi): menggambar grafik ke dalam elemen wadah.
export function chart(container, type, labels, values, label) {
  // [KONSTANTA] Ukuran kanvas SVG (W x H) dan margin kiri/bawah/atas/kanan.
  const W = 400, H = 200, L = 34, B = 24, T = 20, R = 10;
  // [FUNGSI] Nilai maksimum sumbu Y (dibulatkan ke atas, ditambah ruang 15%).
  const max = Math.ceil(Math.max(...values) * 1.15 / 10) * 10;
  // [FUNGSI] Konversi indeks data -> posisi X; y() konversi nilai -> posisi Y (sumbu SVG terbalik).
  const x = i => L + ((W - L - R) / labels.length) * (i + .5);
  const y = v => T + (H - T - B) * (1 - v / max);
  // [FUNGSI] t(): pembuat teks SVG memakai textContent (aman).
  const t = (txt, a) => Object.assign(svg('text', a), { textContent: txt });
  // [UI] Elemen <svg> dengan role="img" + aria-label sebagai deskripsi untuk screen reader.
  const s = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'chart', role: 'img', 'aria-label': label });
  // [UI] Garis bantu horizontal di 0%, 50%, 100% tinggi + angka sumbu Y.
  [0, .5, 1].forEach(f => {
    const v = max * f;
    s.append(svg('line', { class: 'grid', x1: L, x2: W - R, y1: y(v), y2: y(v) }), t(fmt(v), { x: L - 16, y: y(v) + 3 }));
  });
  // [UI] Grafik garis: polyline yang menghubungkan titik.
  if (type === 'line') s.append(svg('polyline', { class: 'ln', points: values.map((v, i) => `${x(i)},${y(v)}`).join(' ') }));
  // [UI] Gambar tiap data: batang (bar) atau titik (line) + angka + label bulan. Batang terakhir diberi class "last" (disorot).
  values.forEach((v, i) => {
    if (type === 'bar') s.append(svg('rect', { class: 'bar-r' + (i === values.length - 1 ? ' last' : ''), x: x(i) - 14, y: y(v), width: 28, height: y(0) - y(v), rx: 3 }));
    else s.append(svg('circle', { cx: x(i), cy: y(v), r: 3, fill: 'var(--brand)' }));
    s.append(t(fmt(v), { x: x(i), y: y(v) - 5 }), t(labels[i], { x: x(i), y: H - 8 }));
  });
  // [DOM] Ganti isi wadah dengan grafik baru (otomatis menghapus grafik lama).
  container.replaceChildren(s);
}
