'use strict';
// Görüntü üzerine olay çizimi. Çizgiler 0-1 arası oranla saklanır; asıl görüntü değişmez.
const CIZIM = (() => {
  const $ = id => document.getElementById(id);
  const TUR = ['alan', 'ok', 'cizgi', 'yazi'];
  const gecerli = c => Array.isArray(c) ? c.filter(x => TUR.includes(x?.tur) && Array.isArray(x.n) && x.n.length >= (x.tur === 'yazi' ? 1 : 2) && x.n.length <= 5000 && x.n.every(p => Array.isArray(p) && p.length === 2 && p.every(v => Number.isFinite(v) && v >= 0 && v <= 1)) && (x.tur !== 'yazi' || typeof x.m === 'string' && x.m.trim() && x.m.length <= 200)) : [];
  // Yazı kutusunun ölçüsü: uzun ad iki veya üç satıra bölünür, kutu görüntünün dışına taşmaz.
  function yaziKutu(g, w, h, c) {
    const b = Math.max(12, Math.max(w, h) / 32); g.font = `bold ${b}px "Times New Roman", Times, serif`;
    const satir = [];
    for (const s of c.m.split(/\s+/)) { const t = satir.length ? satir.at(-1) + ' ' + s : s; if (satir.length && g.measureText(t).width <= w * .42) satir[satir.length - 1] = t; else satir.push(s); }
    const kw = Math.max(...satir.map(s => g.measureText(s).width)) + b * .8, kh = satir.length * b * 1.18 + b * .5;
    return { b, satir, kw, kh, x: Math.min(Math.max(0, c.n[0][0] * w - kw / 2), Math.max(0, w - kw)), y: Math.min(Math.max(0, c.n[0][1] * h - kh / 2), Math.max(0, h - kh)) };
  }
  function ciz(g, w, h, cizimler) {
    const k = Math.max(3, Math.max(w, h) / 220);
    g.lineJoin = g.lineCap = 'round';
    for (const c of [...cizimler].sort((a, b) => (a.tur === 'yazi') - (b.tur === 'yazi'))) {
      if (c.tur === 'yazi') {
        const q = yaziKutu(g, w, h, c);
        g.fillStyle = '#fff'; g.fillRect(q.x, q.y, q.kw, q.kh); g.strokeStyle = '#111'; g.lineWidth = Math.max(1, k / 3); g.strokeRect(q.x, q.y, q.kw, q.kh);
        g.fillStyle = '#000'; g.textAlign = 'center'; g.textBaseline = 'middle';
        q.satir.forEach((s, i) => g.fillText(s, q.x + q.kw / 2, q.y + q.b * .25 + q.b * 1.18 * (i + .5)));
        continue;
      }
      const p = c.n.map(([x, y]) => [x * w, y * h]);
      const yol = () => {
        g.beginPath();
        if (c.tur === 'alan') { p.forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); g.closePath(); return; }
        if (c.tur === 'cizgi') { p.forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); return; }
        const [a, b] = [p[0], p.at(-1)], t = Math.atan2(b[1] - a[1], b[0] - a[0]), u = k * 5;
        g.moveTo(...a); g.lineTo(...b);
        for (const s of [-.5, .5]) { g.moveTo(...b); g.lineTo(b[0] - u * Math.cos(t + s), b[1] - u * Math.sin(t + s)); }
      };
      yol(); if (c.tur === 'alan') { g.fillStyle = '#e22b2947'; g.fill(); }
      g.strokeStyle = '#fff'; g.lineWidth = k * 1.9; g.stroke();
      yol(); g.strokeStyle = '#d91f1f'; g.lineWidth = k; g.stroke();
    }
  }
  async function birlestir(blob, cizimler) {
    const im = await createImageBitmap(blob), o = Math.min(1, 1800 / Math.max(im.width, im.height)), c = document.createElement('canvas');
    c.width = Math.round(im.width * o); c.height = Math.round(im.height * o);
    const g = c.getContext('2d'); g.drawImage(im, 0, 0, c.width, c.height); im.close();
    ciz(g, c.width, c.height, gecerli(cizimler));
    return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(Error('Görüntü')), 'image/jpeg', .88));
  }

  // Google Maps ekran görüntüsündeki mavi konum noktasını bulur. Sağ alttaki düğmenin noktası daha küçüktür.
  async function maviNokta(blob) {
    const im = await createImageBitmap(blob), w = 414, h = Math.round(im.height * w / im.width), c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, w, h); im.close();
    const d = g.getImageData(0, 0, w, h).data, mavi = i => d[i * 4] < 70 && d[i * 4 + 1] > 50 && d[i * 4 + 1] < 125 && d[i * 4 + 2] > 220, gorulen = new Uint8Array(w * h);
    let iyi = null;
    for (let i = 0; i < w * h; i++) {
      if (gorulen[i] || !mavi(i)) continue;
      const yigin = [i]; gorulen[i] = 1;
      let n = 0, x0 = w, x1 = 0, y0 = h, y1 = 0;
      while (yigin.length) {
        const j = yigin.pop(), x = j % w, y = (j - x) / w;
        n++; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
        for (const [q, v] of [[j - 1, x > 0], [j + 1, x < w - 1], [j - w, y > 0], [j + w, y < h - 1]]) if (v && !gorulen[q] && mavi(q)) { gorulen[q] = 1; yigin.push(q); }
      }
      const en = x1 - x0 + 1, boy = y1 - y0 + 1;
      // Dolu ve yuvarlak olmalı: dairenin kutuya oranı yaklaşık 0,78.
      if (en < 8 || en > 34 || Math.abs(en - boy) > 3 || n / (en * boy) < .68 || n / (en * boy) > .9) continue;
      if (!iyi || n > iyi.n) iyi = { n, x: (x0 + x1 + 1) / 2 / w, y: (y0 + y1 + 1) / 2 / h };
    }
    return iyi && { x: iyi.x, y: iyi.y, oran: h / w };
  }
  // Mavi noktanın yanına, afetin olduğu yöne yaklaşık alan çizer. Harita kuzeye dönük kabul edilir.
  function otoAlan(mavi, azimut) {
    const a = azimut * Math.PI / 180, r = .13, n = [];
    for (let i = 0; i < 28; i++) {
      const t = i / 28 * 2 * Math.PI, u = .075 * Math.cos(t), v = r + .05 * Math.sin(t);
      n.push([mavi.x + u * Math.cos(a) + v * Math.sin(a), mavi.y + (u * Math.sin(a) - v * Math.cos(a)) / mavi.oran].map(q => Math.min(1, Math.max(0, q))));
    }
    return [{ tur: 'alan', n }];
  }

  let im = null, liste = [], tur = 'alan', canli = null, bitince = null, tasinan = null, secili = null;
  const tuval = $('cizimTuval');
  function boya() {
    if (!im) return;
    const g = tuval.getContext('2d');
    g.drawImage(im, 0, 0, tuval.width, tuval.height);
    ciz(g, tuval.width, tuval.height, canli ? [...liste, canli] : liste);
    if (secili && tur === 'yazi') { const q = yaziKutu(g, tuval.width, tuval.height, secili); g.strokeStyle = '#1553ff'; g.lineWidth = 4; g.strokeRect(q.x - 3, q.y - 3, q.kw + 6, q.kh + 6); }
    $('cizimGeri').disabled = $('cizimSil').disabled = !liste.length;
    $('yaziArac').hidden = tur !== 'yazi'; $('yaziSil').hidden = !secili;
    for (const t of TUR) $('cizim-' + t).setAttribute('aria-pressed', t === tur);
    $('cizimIpucu').textContent = { alan: 'Olay alanının çevresini parmağınla dolaş; bırakınca kapanır.', ok: 'Akma veya düşme yönünde parmağını sürükle.', cizgi: 'Heyelan aynasını veya sınırını kırmızı kalemle çiz.', yazi: 'İsme dokun veya yazıp Ekle\'ye bas, sonra yazıyı parmağınla yerine taşı.' }[tur];
  }
  // o: { tur, adlar, foto: { bina, yazi, binalar } } yalnız fotoğrafta verilir.
  async function ac(blob, cizimler, f, o = {}) {
    im?.close(); im = await createImageBitmap(blob); bitince = f; canli = tasinan = secili = null; tur = o.tur || 'alan';
    $('cizimBaslik').textContent = o.foto ? 'Fotoğrafı işaretle' : 'Olayı çiz';
    $('yaziAdlar').replaceChildren(...(o.adlar || []).map(a => { const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.textContent = a; b.onclick = () => yaziEkle(a); return b; }));
    $('yaziMetin').value = ''; $('fotoBilgi').hidden = !o.foto;
    if (o.foto) { $('fotoBina').replaceChildren(...o.foto.binalar.map((a, i) => new Option(a, i))); $('fotoBina').value = o.foto.bina ?? 0; $('fotoYazi').value = o.foto.yazi || ''; }
    liste = structuredClone(gecerli(cizimler));
    const k = Math.min(1, 1600 / Math.max(im.width, im.height));
    tuval.width = Math.round(im.width * k); tuval.height = Math.round(im.height * k);
    $('cizimDialog').showModal(); boya();
  }
  function yaziEkle(m) {
    m = m.trim().slice(0, 200); if (!m) return;
    // Aynı yazı ikinci kez eklenmez, eklenmiş olan seçilir.
    secili = liste.find(x => x.tur === 'yazi' && x.m === m) || null; if (secili) return boya();
    // Yeni yazı ortaya gelir; üst üste binmesin diye her biri biraz aşağı konur.
    secili = { tur: 'yazi', m, n: [[.5, Math.min(.9, .2 + .1 * (liste.filter(x => x.tur === 'yazi').length % 8))]] }; liste.push(secili); boya();
  }
  const yaziBul = p => { const g = tuval.getContext('2d'), x = p[0] * tuval.width, y = p[1] * tuval.height, pay = tuval.width * .02; return liste.filter(c => c.tur === 'yazi').reverse().find(c => { const q = yaziKutu(g, tuval.width, tuval.height, c); return x > q.x - pay && x < q.x + q.kw + pay && y > q.y - pay && y < q.y + q.kh + pay; }); };
  const nokta = ev => { const r = tuval.getBoundingClientRect(), s = v => Math.min(1, Math.max(0, v)); return [s((ev.clientX - r.left) / r.width), s((ev.clientY - r.top) / r.height)]; };
  tuval.onpointerdown = ev => { if (canli) return; ev.preventDefault(); tuval.setPointerCapture(ev.pointerId); const p = nokta(ev);
    if (tur === 'yazi') { secili = yaziBul(p) || null; tasinan = secili && { id: ev.pointerId, dx: secili.n[0][0] - p[0], dy: secili.n[0][1] - p[1] }; boya(); return; }
    canli = { tur, n: [p, p], id: ev.pointerId }; };
  tuval.onpointermove = ev => {
    if (tasinan?.id === ev.pointerId) { const p = nokta(ev), s = v => Math.min(1, Math.max(0, v)); secili.n = [[s(p[0] + tasinan.dx), s(p[1] + tasinan.dy)]]; boya(); return; }
    if (canli?.id !== ev.pointerId) return;
    const p = nokta(ev), s = canli.n.at(-1);
    if (tur === 'ok') canli.n[1] = p;
    else if (Math.hypot(p[0] - s[0], p[1] - s[1]) > .004) canli.n.push(p);
    boya();
  };
  tuval.onpointerup = ev => {
    if (tasinan?.id === ev.pointerId) { tasinan = null; return; }
    if (canli?.id !== ev.pointerId) return;
    const { tur: t, n } = canli, xs = n.map(p => p[0]), ys = n.map(p => p[1]);
    canli = null;
    // Yanlışlıkla dokunma çizim sayılmaz.
    if (Math.max(...xs) - Math.min(...xs) + Math.max(...ys) - Math.min(...ys) > .03 && (t === 'ok' || t === 'cizgi' || n.length > 4)) liste.push({ tur: t, n });
    boya();
  };
  tuval.onpointercancel = () => { canli = tasinan = null; boya(); };
  for (const t of TUR) $('cizim-' + t).onclick = () => { tur = t; secili = null; boya(); };
  $('yaziForm').onsubmit = ev => { ev.preventDefault(); yaziEkle($('yaziMetin').value); $('yaziMetin').value = ''; $('yaziMetin').blur(); };
  $('yaziSil').onclick = () => { liste = liste.filter(x => x !== secili); secili = null; boya(); };
  $('cizimGeri').onclick = () => { liste.pop(); secili = null; boya(); };
  $('cizimSil').onclick = () => { liste = []; secili = null; boya(); };
  $('cizimBitti').onclick = () => { $('cizimDialog').close(); bitince?.(structuredClone(liste), { bina: +$('fotoBina').value || 0, yazi: $('fotoYazi').value.trim() }); };
  return { ac, birlestir, gecerli, maviNokta, otoAlan };
})();
