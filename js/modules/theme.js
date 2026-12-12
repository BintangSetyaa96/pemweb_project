// ============================================================================
// [FILE]   js/modules/theme.js
// [FUNGSI] Tema terang/gelap. Pilihan disimpan di localStorage (data non-sensitif).
// [MODUL]  Modul 5 (Web Storage).
// ============================================================================
// Modul 5: preferensi tema di localStorage (data non-sensitif)
// [FUNGSI] initTheme(): baca tema tersimpan (default "light") dan pasang ke atribut data-theme di <html>; CSS bereaksi lewat atribut ini.
export function initTheme() {
  document.documentElement.dataset.theme = localStorage.getItem('theme') ?? 'light';
}
// [EVENT] toggleTheme(): dipanggil tombol "Ganti tema"; tukar light<->dark lalu simpan.
export function toggleTheme() {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  localStorage.setItem('theme', next);
}
