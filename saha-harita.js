'use strict';
// Uydu görüntüsü ve üzerindeki işaretler. Kuzey yukarı; kırmızı alan bildirilen taraftır, ölçülmüş sınır değildir.
const SAHA = (() => {
  const S = 20037508.342789244, W = 1024, H = 768;
  const ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services/';
  const ESRI_ATIF = 'Esri, Maxar, Earthstar Geographics ve GIS kullanıcı topluluğu';
  const valid = q => !!q && Number.isFinite(q.enlem) && Math.abs(q.enlem) <= 85.05112878 && Number.isFinite(q.boylam) && Math.abs(q.boylam) <= 180;
  const nokta = q => valid(q) ? { enlem: q.enlem, boylam: q.boylam } : null;
  const bakis = v => typeof v === 'number' && Number.isFinite(v) ? ((v % 360) + 360) % 360 : null;
  // Kural 2: ekip binanın önünde durup binaya bakar; arkası baktığı yöndür. Daha eski kayıtlar kendi kuralıyla kalır.
  const ACI2 = { 'Arkasında': 0, 'Sağ arkasında': 45, 'Sağında': 90, 'Sağ önünde': 135, 'Önünde': 180, 'Sol önünde': 225, 'Solunda': 270, 'Sol arkasında': 315 };
  const ACI1 = { 'Önünde': 0, 'Sağ önünde': 45, 'Sağında': 90, 'Sağ arkasında': 135, 'Arkasında': 180, 'Sol arkasında': 225, 'Solunda': 270, 'Sol önünde': 315 };
  const azimut = (y, on, kural) => {
    const a = bakis(on), t = kural === 2 ? ACI2 : ACI1;
    return a === null || !Object.prototype.hasOwnProperty.call(t, y) ? null : (a + t[y]) % 360;
  };
  const mesafe = (a, b) => Math.hypot((a.enlem - b.enlem) * 110540, (a.boylam - b.boylam) * 111320 * Math.cos(a.enlem * Math.PI / 180));
  const ileri = (q, az, m) => ({ enlem: q.enlem + m * Math.cos(az * Math.PI / 180) / 110540, boylam: q.boylam + m * Math.sin(az * Math.PI / 180) / (111320 * Math.cos(q.enlem * Math.PI / 180)) });
  // Yaklaşık konumlar işaretlenmiş bina gibi sunulmaz. Her çıktıda aynı kaynak kullanılır.
  const binalar = k => (k?.binalar || []).map((b, i) => {
    const yon = bakis(b.bakisYon), ekip = nokta(b.cekim);
    let q = nokta(b.haritaKonum), kaynak = 'Haritada işaretlendi', tur = 'isaret';
    if (!q && ekip && yon !== null && b.bakisKural === 2) {
      q = ileri(ekip, yon, 12); tur = 'tahmin'; kaynak = 'Tahmini (GPS ve pusula, 12 m ileri)';
    } else if (!q && ekip) {
      q = ekip; tur = 'ekip'; kaynak = 'Ekibin GPS konumu';
    } else if (!q && k.binalar.length === 1 && valid(k.konum)) {
      q = nokta(k.konum); tur = 'etut';
      kaynak = 'Etüt noktası (' + (k.konum.elle ? k.konum.kaynak === 'elle' ? 'elle girildi' : 'haritadan' : 'GPS') + ')';
    } else if (!q) { tur = 'yok'; kaynak = 'Nokta yok'; }
    return { i: i + 1, q, ekip, yon, tur, kaynak, a: azimut(b.olayYon, yon, b.bakisKural) };
  });

  // Haritada parmakla çizilen kırmızı çizgiler [boylam, enlem] noktalarıdır, yakınlaştırınca yerinden oynamaz.
  const cizgiler = c => Array.isArray(c) ? c.filter(l => Array.isArray(l) && l.length > 1 && l.length <= 5000 && l.every(q => Array.isArray(q) && q.length === 2 && valid({ boylam: q[0], enlem: q[1] }))).slice(0, 200) : [];
  const cizgiSvg = (k, project) => cizgiler(k?.cizgiler).map(l => { const d = l.map((q, i) => (i ? 'L' : 'M') + project({ boylam: q[0], enlem: q[1] }).map(v => v.toFixed(1)).join(' ')).join(''); return `<path d="${d}" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#e01b1b" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`; }).join('');
  const kose = k => { const p = binalar(k).flatMap(b => [b.q, b.ekip]).filter(Boolean); if (!p.length && valid(k?.konum)) p.push(k.konum); return p.concat(cizgiler(k?.cizgiler).flat().map(q => ({ boylam: q[0], enlem: q[1] }))); };
  const merc = q => [S * q.boylam / 180, S * Math.log(Math.tan(Math.PI / 4 + q.enlem * Math.PI / 360)) / Math.PI];
  // Bütün binalar görüntüye sığacak kadar yakın; tek yerde yaklaşık 460 m genişlik.
  function plan(k) {
    const p = kose(k);
    if (!p.length) return null;
    const m = p.map(merc), xs = m.map(q => q[0]), ys = m.map(q => q[1]);
    const x = (Math.min(...xs) + Math.max(...xs)) / 2, y = (Math.min(...ys) + Math.max(...ys)) / 2;
    let z = 18;
    const mpp = () => 2 * S / (256 * 2 ** z);
    while (z > 10 && ((Math.max(...xs) - Math.min(...xs)) / mpp() > W - 260 || (Math.max(...ys) - Math.min(...ys)) / mpp() > H - 260)) z--;
    return { x, y, z };
  }
  const olcek = f => 2 * S / (256 * 2 ** f.z);
  const izdusum = f => q => { const [x, y] = merc(q); return [(x - f.x) / olcek(f) + W / 2, (f.y - y) / olcek(f) + H / 2]; };
  // Eldeki görüntü bütün noktaları kenardan pay bırakarak içeriyorsa yeniden indirilmez.
  function kapsar(g, k) {
    const f = plan(k);
    if (!f || !g?.gid) return false;
    const xy = izdusum(g), p = kose(k);
    return f.z >= g.z && p.every(q => { const [x, y] = xy(q); return x > 110 && x < W - 110 && y > 110 && y < H - 110; });
  }

  async function resim(url, ms = 15000) {
    const r = await fetch(url, { signal: AbortSignal.timeout(ms), credentials: 'omit' });
    if (!r.ok) throw Error('Görüntü alınamadı (' + r.status + ')');
    return createImageBitmap(await r.blob());
  }
  const blobYap = (c, kalite) => new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(Error('Görüntü oluşturulamadı')), 'image/jpeg', kalite));
  const karo = (katman, z, x, y) => ESRI + katman + '/MapServer/tile/' + z + '/' + y + '/' + x;
  // Kurum WMS'i raporda kullanım izniyle tanımlıysa o, değilse Esri uydu katmanı kullanılır.
  async function indir(k, ayar) {
    const f = plan(k);
    if (!f) return null;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    let kaynak = ESRI_ATIF;
    if (ayar?.provider === 'wms' && ayar.exportAllowed === true) {
      const u = new URL(ayar.url), m = olcek(f);
      for (const a of [...u.searchParams.keys()]) if (['service', 'version', 'request', 'srs', 'crs', 'bbox', 'width', 'height', 'format', 'layers', 'styles', 'transparent'].includes(a.toLowerCase())) u.searchParams.delete(a);
      for (const [a, v] of Object.entries({ SERVICE: 'WMS', VERSION: '1.1.1', REQUEST: 'GetMap', SRS: 'EPSG:3857', BBOX: [f.x - W * m / 2, f.y - H * m / 2, f.x + W * m / 2, f.y + H * m / 2].join(','), WIDTH: W, HEIGHT: H, FORMAT: 'image/jpeg', LAYERS: ayar.layer, STYLES: '', TRANSPARENT: 'FALSE' })) u.searchParams.set(a, v);
      g.drawImage(await resim(u.href), 0, 0, W, H); kaynak = ayar.credit;
    } else {
      const n = 2 ** f.z, sol = (f.x + S) / olcek(f) - W / 2, ust = (S - f.y) / olcek(f) - H / 2, isler = [];
      for (let y = Math.floor(ust / 256); y <= (ust + H) / 256; y++) for (let x = Math.floor(sol / 256); x <= (sol + W) / 256; x++) {
        const xx = ((x % n) + n) % n, yer = [Math.round(x * 256 - sol), Math.round(y * 256 - ust)];
        isler.push(Promise.all([resim(karo('World_Imagery', f.z, xx, y)), resim(karo('Reference/World_Transportation', f.z, xx, y)).catch(() => null)]).then(r => [yer, r]));
      }
      const hepsi = await Promise.all(isler);
      for (const kat of [0, 1]) for (const [yer, r] of hepsi) if (r[kat]) g.drawImage(r[kat], ...yer);
    }
    return { blob: await blobYap(c, .85), x: f.x, y: f.y, z: f.z, kaynak, zaman: new Date().toISOString() };
  }

  const isin = (x, y, yon) => `<path transform="translate(${x} ${y}) rotate(${yon})" d="M0 0L-22 -62Q0 -74 22 -62Z" fill="#1553ff" fill-opacity=".5"/>`;
  const ben = (x, y) => `<circle cx="${x}" cy="${y}" r="9" fill="#1553ff" stroke="#fff" stroke-width="4"/>`;
  const kare = (x, y, b, n) => `<rect x="${x - n / 2}" y="${y - n / 2}" width="${n}" height="${n}" rx="4" fill="${b.tur === 'isaret' ? '#0f4c3a' : '#925309'}" stroke="#fff" stroke-width="2"/><text x="${x}" y="${(y + n * .24).toFixed(1)}" text-anchor="middle" font-family="Arial" font-size="${Math.round(n * .65)}" font-weight="bold" fill="#fff">${b.i}</text>`;
  // Çizgiler numaraların altında kalır.
  function symbols(bs, project, cizgi = '', boy = 22) {
    let alt = '', orta = '', ust = '';
    const xy = q => project(q).map(v => +v.toFixed(1));
    for (const b of bs) {
      if (!b.q) continue;
      const [x, y] = xy(b.q);
      if (b.a !== null) alt += `<g transform="translate(${x} ${y}) rotate(${b.a})"><ellipse cy="-44" rx="36" ry="24" fill="#e22b29" fill-opacity=".45" stroke="#fff" stroke-width="5"/><ellipse cy="-44" rx="36" ry="24" fill="none" stroke="#e22b29" stroke-width="2.5"/></g>`;
      if (b.ekip) { const [u, v] = xy(b.ekip); if (b.yon !== null) orta += isin(u, v, b.yon); orta += ben(u, v); }
      ust += kare(x, y, b, boy);
    }
    return alt + orta + cizgi + ust;
  }
  // JER görüntüsünde binalarda yalnız numara durur; isimler köşedeki listede yazılır.
  const kacis = s => String(s).replace(/[<>&"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
  const EK = { isaret: '', tahmin: ' · Tahmini (12 m)', yok: ' · Nokta yok' };
  function liste(bs, adlar, dolu) {
    const sat = adlar.map((ad, i) => ad && bs[i] ? { b: bs[i], l: sar(ad + (EK[bs[i].tur] ?? ' · Yaklaşık nokta')) } : null).filter(Boolean);
    if (!sat.length) return { s: '', sol: false };
    const top = sat.reduce((a, x) => a + x.l.length, 0), o = Math.min(1, (H - 110) / (top * 27 + sat.length * 7 + 11));
    const w = (Math.max(...sat.flatMap(x => x.l.map(en))) + 62) * o, h = (top * 27 + sat.length * 7 + 11) * o;
    // Yeri sağ üst köşedir. Bina veya çizim listenin altında kalacaksa en az şeyi örten köşeye geçer.
    const yer = [[W - w - 10, 10], [10, 10], [W - w - 10, H - h - 32], [10, H - h - 76]];
    const ort = yer.map(([x, y]) => dolu.filter(([a, c]) => a > x - 18 && a < x + w + 18 && c > y - 18 && c < y + h + 18).length), n = ort.indexOf(Math.min(...ort)), [x, y] = yer[n];
    let v = 9, s = `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${o.toFixed(3)})"><rect width="${(w / o).toFixed(1)}" height="${(h / o).toFixed(1)}" rx="4" fill="#fff" fill-opacity=".93" stroke="#111"/>`;
    for (const { b, l } of sat) {
      s += kare(23, v + 14, b, 26) + l.map((t, i) => `<text x="46" y="${v + 21 + i * 27}" font-family="Times New Roman, Times, serif" font-size="23" font-weight="bold">${kacis(t)}</text>`).join('');
      v += l.length * 27 + 7;
    }
    return { s: s + '</g>', sol: n === 0 };
  }
  // Times New Roman kalın 23 punto için yaklaşık yazı genişliği.
  const en = s => [...s].reduce((a, c) => a + (c === ' ' ? 6 : /[\p{Lu}\d]/u.test(c) ? 17.5 : 11.5), 0);
  function sar(ad) {
    const l = []; for (const s of ad.split(' ')) { if (l.length && (l.at(-1) + ' ' + s).length <= 28) l[l.length - 1] += ' ' + s; else l.push(s); }
    return l;
  }
  // Görüntü üzerindeki işaretler: canlı ekranda ve raporda aynı çizim kullanılır.
  function svg(k, g, canli = null, adlar = null) {
    const xy = izdusum(g), cizgi = cizgiSvg(k, xy), bs = binalar(k).map(b => ({ ...b, a: cizgi ? null : b.a, ...(adlar ? { ekip: null } : {}) })), m = olcek(g) * Math.cos((2 * Math.atan(Math.exp(g.y * Math.PI / S)) - Math.PI / 2)), cubuk = [500, 200, 100, 50, 20].find(v => v / m < 220);
    let s = symbols(bs, xy, cizgi, adlar ? 26 : 22), sol = false;
    if (adlar) { const l = liste(bs, adlar, kose(k).map(xy)); s += l.s; sol = l.sol; }
    else if (!bs.some(b => b.ekip) && valid(k.konum)) s = ben(...xy(k.konum)) + s;
    if (canli?.q) { const [x, y] = xy(canli.q); s = (canli.yon === null ? '' : isin(x, y, canli.yon)) + ben(x, y) + s; }
    const yazi = `font-family="Arial" fill="#fff" stroke="#000" stroke-width="3" paint-order="stroke"`;
    s += `<g transform="translate(${sol ? 34 : W - 34} 20)"><path d="M0 0L-11 30L0 23L11 30Z" fill="#fff" stroke="#000" stroke-width="1.5"/><text y="50" text-anchor="middle" font-size="18" font-weight="bold" ${yazi}>K</text></g>`;
    s += `<path d="M20 ${H - 40}v8h${(cubuk / m).toFixed(0)}v-8" fill="none" stroke="#000" stroke-width="5"/><path d="M20 ${H - 40}v8h${(cubuk / m).toFixed(0)}v-8" fill="none" stroke="#fff" stroke-width="2.5"/><text x="26" y="${H - 42}" font-size="17" font-weight="bold" ${yazi}>${cubuk} m</text>`;
    const atif = String(g.kaynak).replace(/[<>&"]/g, '');
    s += `<rect y="${H - 22}" width="${W}" height="22" fill="#000" fill-opacity=".55"/><text x="${W - 8}" y="${H - 6}" text-anchor="end" font-family="Arial" font-size="14" fill="#fff">Görüntü: ${atif}</text>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${s}</svg>`;
  }
  async function raporGorsel(k, g, adlar = null) {
    const im = await createImageBitmap(g.blob), c = document.createElement('canvas'); c.width = W; c.height = H;
    const t = c.getContext('2d'); t.drawImage(im, 0, 0); im.close();
    const s = new Image(); s.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg(k, g, null, adlar)); await s.decode();
    t.drawImage(s, 0, 0, W, H);
    return blobYap(c, .88);
  }
  function googleUrl(q) { return valid(q) ? 'https://www.google.com/maps/@?api=1&map_action=map&center=' + encodeURIComponent(q.enlem + ',' + q.boylam) + '&zoom=19&basemap=satellite' : ''; }
  // Yedekten gelen kayıtta görüntü bilgisi denetlenir.
  const gecerli = g => !!g && [g.x, g.y].every(v => Number.isFinite(v) && Math.abs(v) <= S) && Number.isInteger(g.z) && g.z >= 10 && g.z <= 20;
  return { valid, nokta, bakis, azimut, mesafe, binalar, kapsar, indir, symbols, svg, raporGorsel, googleUrl, gecerli, cizgiler, cizgiSvg, boyut: [W, H], karo, ESRI_ATIF };
})();
