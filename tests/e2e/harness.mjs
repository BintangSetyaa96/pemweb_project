// ============================================================================
// [FILE]   tests/e2e/harness.mjs
// [FUNGSI] Peralatan uji UI tanpa browser: menjalankan JS halaman asli di jsdom (DOM tiruan) dengan fetch ke server PHP nyata + cookie jar.
// [MODUL]  Modul 14.
// ============================================================================
// Harness E2E tanpa browser: menjalankan JS halaman asli di jsdom, fetch -> server PHP nyata -> MariaDB.
import { JSDOM, VirtualConsole } from 'jsdom';
import { readFileSync, cpSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

// Pakai: BASE=http://localhost/pemweb_project node ui_test.mjs   (jalankan dulu `npm install` di folder ini)
// [KONFIGURASI] Alamat server yang diuji (env BASE).
export const BASE = (process.env.BASE ?? 'http://localhost/pemweb_project').replace(/\/$/, '');
export const APP = process.env.APPDIR ?? path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
// Salinan js/ ke folder sementara + package.json type=module agar Node memuatnya sebagai ES Module
// [FUNGSI] Salin js/ ke folder sementara + package.json type=module agar Node memuatnya sebagai ES Module.
const tmp = path.join(os.tmpdir(), 'pemweb-e2e-' + process.pid);
rmSync(tmp, { recursive: true, force: true }); mkdirSync(tmp, { recursive: true });
cpSync(path.join(APP, 'js'), path.join(tmp, 'js'), { recursive: true });
writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}');
export const JS = process.env.JSDIR ?? path.join(tmp, 'js');
process.on('exit', () => rmSync(tmp, { recursive: true, force: true }));

// Cookie jar sederhana (meniru browser) + fetch global
// [FUNGSI] Cookie jar sederhana (meniru cookie session browser) dan pembungkus fetch global.
export const jar = new Map();
export function resetJar() { jar.clear(); }
const nativeFetch = globalThis.fetch;
globalThis.fetch = async (url, init = {}) => {
  const headers = new Headers(init.headers ?? {});
  if (jar.size) headers.set('Cookie', [...jar].map(([k, v]) => `${k}=${v}`).join('; '));
  const res = await nativeFetch(url, { ...init, headers, redirect: 'manual' });
  for (const sc of res.headers.getSetCookie?.() ?? []) {
    const [kv] = sc.split(';'); const i = kv.indexOf('=');
    const k = kv.slice(0, i), v = kv.slice(i + 1);
    if (/expires=Thu, 01 Jan 1970/i.test(sc) || v === 'deleted' || v === '') jar.delete(k); else jar.set(k, v);
  }
  return res;
};

export const sleep = ms => new Promise(r => setTimeout(r, ms));
// [FUNGSI] until(): tunggu hingga kondisi terpenuhi (menunggu render async).
export async function until(fn, label = '', timeout = 4000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) { try { const v = await fn(); if (v) return v; } catch {} await sleep(25); }
  throw new Error('timeout menunggu: ' + label);
}

let n = 0;
export const navs = [];   // percobaan navigasi (jsdom tidak benar-benar pindah halaman)
// [FUNGSI] openPage(file, {script}): buka HTML di jsdom lalu jalankan skrip halaman (js/pages/*.js).
export async function openPage(file, { script, extraGlobals = {} } = {}) {
  const html = readFileSync(path.join(APP, file), 'utf8');
  const vc = new VirtualConsole();
  vc.on('jsdomError', e => { if (/navigation/i.test(e.message)) navs.push(file); });
  const dom = new JSDOM(html, { url: `${BASE}/${file}`, pretendToBeVisual: true, virtualConsole: vc });
  const w = dom.window;
  w.Element.prototype.scrollIntoView = () => {};
  Object.assign(globalThis, {
    window: w, document: w.document, location: w.location, localStorage: w.localStorage,
    FormData: w.FormData, HTMLElement: w.HTMLElement, Event: w.Event,
    matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
    confirm: () => true, ...extraGlobals,
  });
  w.matchMedia = globalThis.matchMedia;
  if (script) await import(`${JS}/${script}?run=${++n}`);
  return { dom, w, doc: w.document, $: s => w.document.querySelector(s), $$: s => [...w.document.querySelectorAll(s)] };
}
// [FUNGSI] Pembantu interaksi: isi kolom, submit form, klik.
export function setVal(el, v) { el.value = v; el.dispatchEvent(new el.ownerDocument.defaultView.Event('input', { bubbles: true })); el.dispatchEvent(new el.ownerDocument.defaultView.Event('change', { bubbles: true })); }
export function submit(form) { form.dispatchEvent(new form.ownerDocument.defaultView.Event('submit', { bubbles: true, cancelable: true })); }
export function click(el) { el.dispatchEvent(new el.ownerDocument.defaultView.MouseEvent('click', { bubbles: true, cancelable: true })); }

let pass = 0, fail = 0;
// [FUNGSI] check(): cetak PASS/FAIL.
export function check(id, nama, ok, detail = '') { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${id.padEnd(7)} ${nama}${ok ? '' : '   -> ' + detail}`); }
export const summary = () => { console.log(`\nHasil: ${pass} lulus, ${fail} gagal`); process.exitCode = fail ? 1 : 0; };
