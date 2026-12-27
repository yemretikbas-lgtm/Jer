// Dosyalardan biri değişince SURUM artırılmalı; telefonlar yeni sürümü o zaman indirir.
const ONEK = 'jer-notlari-';
const SURUM = ONEK + 'v0.13.0';
const DOSYALAR = ['./', './index.html', './stil.css', './koyler.js', './nufus.js', './ekip.js', './amb-verisi.js', './saha-harita.js', './rapor.js', './jer.js', './afad.jpg', './amb.js', './jszip.min.js', './word-oku.js', './dilekce.js', './cizim.js', './kaliplar.js', './afet.js', './uygulama.js', './jer-ekran.js', './manifest.webmanifest', './icon-192.png', './icon-512.png'];
// Dilekçe okuma dosyaları büyük ve seyrek değişir; sürüm değişince yeniden indirilmez. Değişirse OKUMA artırılmalı.
const OKUMA = 'jer-okuma-1';
const OKUMA_DOSYALAR = ['./okuma-tesseract.js', './okuma-isci.js', './okuma-cekirdek.js', './tur.traineddata.gz', './okuma-pdf.js', './okuma-pdf-isci.js', './jbig2.wasm', './openjpeg.wasm', './qcms_bg.wasm'];
async function okumaIndir() {
  const c = await caches.open(OKUMA);
  for (const d of OKUMA_DOSYALAR) if (!await c.match(d)) await c.add(d);
}
self.addEventListener('message', e => { if (e.data === 'okuma-indir') e.waitUntil(okumaIndir().catch(x => console.warn('Okuma dosyaları sonra indirilecek', x))); });

self.addEventListener('install', e => e.waitUntil(
  caches.open(SURUM).then(c => c.addAll(DOSYALAR.map(d => new Request(d, { cache: 'reload' })))).then(() => self.skipWaiting())
));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(k => Promise.all(k.filter(x => (x.startsWith(ONEK) && x !== SURUM) || (x.startsWith('jer-okuma-') && x !== OKUMA)).map(x => caches.delete(x)))).then(() => self.clients.claim())
));
// Önce cihazdaki kopya: zayıf çekimde de hemen açılır.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(SURUM).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || caches.open(OKUMA).then(c => c.match(e.request))).then(r => r || fetch(e.request)));
});
