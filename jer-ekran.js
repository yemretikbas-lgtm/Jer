'use strict';
// JER ekranı: hangi etütlerin girdiği, rapor bilgileri, önceki çalışmalar ve son JER'in okunması. Rapor metni jer.js içindedir.
const JER_VARSAYILAN = { subeAd: 'Çisem ÖZCAN KARAPEÇE', subeUnvan: 'Deprem ve Risk Azaltma Şube Müdür V.', mudurAd: 'Mehmet Salih AVCI', mudurUnvan: 'İl Afet ve Acil Durum Müdürü' };
const JER_TARIH = ['afetTarihi', 'raporTarihi', 'olurTarih'], JER_METIN = ['aydes', 'olurSayi', ...Object.keys(JER_VARSAYILAN)];
let jerTum = [], jr = null, jerNo = 0, jerOkunan = null, jerPdfNo = 0, jerKuyruk = Promise.resolve();
const tarihDogru = t => typeof t === 'string' && /^\d{4}-\d\d-\d\d$/.test(t) ? t : '';
const metinKis = (v, n) => typeof v === 'string' ? v.slice(0, n) : '';
// Aynı ilçenin mahalleleri tek grup, her köy ayrı gruptur.
const jerGrup = k => !k.ilce || !k.koy ? '' : JER.mahalleMi(k.koy) ? k.ilce + '/*' : k.ilce + '/' + k.koy;
const jerGrupAd = g => { const [ilce, koy] = g.split('/'); return koy === '*' ? `${ilce} mahalleleri` : `${JER.yerAd(koy)} köyü, ${ilce}`; };
const ayarOku = id => islem('ayarlar', 'readonly', s => s.get(id));
const ayarYaz = x => jerKuyruk = jerKuyruk.catch(() => {}).then(() => islem('ayarlar', 'readwrite', s => s.put(x))).catch(x => { console.error(x); toast('JER bilgisi saklanamadı.'); });

// Kayıttan ve yedekten gelen rapor bilgisi aynı denetimden geçer.
function jerCoz(x) {
  if (typeof x?.id !== 'string') return null;
  if (x.id.startsWith('jer-koy/')) return { id: x.id.slice(0, 200), hane: metinKis(x.hane, 7), nufus: metinKis(x.nufus, 7), onceki: metinKis(x.onceki, 100000) };
  if (!x.id.startsWith('jer/')) return null;
  const o = { id: x.id.slice(0, 200), haric: Array.isArray(x.haric) ? x.haric.filter(a => typeof a === 'string') : [], afet: Array.isArray(x.afet) ? x.afet.filter(a => AFET.includes(a)) : null, tc: x.tc !== false, uydu: x.uydu !== false };
  for (const a of JER_TARIH) o[a] = tarihDogru(x[a]);
  for (const a of JER_METIN) o[a] = metinKis(x[a], 200) || (x[a] === undefined ? JER_VARSAYILAN[a] || '' : '');
  return o;
}
async function jerYedekAl(l) {
  if (!Array.isArray(l)) return;
  // Telefonda zaten girilmiş rapor bilgisi yedekle ezilmez.
  for (const x of l.map(jerCoz).filter(Boolean)) if (!await ayarOku(x.id)) await islem('ayarlar', 'readwrite', s => s.put(x));
}

async function jerAc(grup) {
  jerTum = (await etutleriBirlesik()).sort((a, b) => (a.koy + a.etutTarihi).localeCompare(b.koy + b.etutTarihi, 'tr'));
  const l = [...new Set(jerTum.map(jerGrup).filter(Boolean))].sort((a, b) => jerGrupAd(a).localeCompare(jerGrupAd(b), 'tr')), yersiz = jerTum.filter(k => !jerGrup(k)).length;
  if (!l.length) return toast('Önce köyü veya mahallesi seçilmiş bir etüt gerekir.');
  $('jerYer').replaceChildren(...l.map(g => new Option(`${jerGrupAd(g)} (${jerTum.filter(k => jerGrup(k) === g).length} etüt)`, g)));
  $('jerYer').value = l.includes(grup) ? grup : l.includes(hafiza.al('jer-son', '')) ? hafiza.al('jer-son', '') : l[0];
  if (!$('jerDialog').open) $('jerDialog').showModal();
  await jerYukle();
  if (yersiz) toast(`${yersiz} etütte köy seçilmemiş, JER listesine girmez.`);
}
async function jerYukle() {
  const no = ++jerNo, grup = $('jerYer').value, etutler = jerTum.filter(k => jerGrup(k) === grup), ilce = grup.split('/')[0];
  jerPdfDur(); $('jerSonuc').replaceChildren(); jerOkunan = null;
  await jerKuyruk;
  const d = jerCoz(await ayarOku('jer/' + grup) || { id: 'jer/' + grup }), yer = {};
  for (const koy of new Set(etutler.map(k => k.koy))) yer[koy] = await jerKoyOku(ilce, koy);
  if (no !== jerNo) return;
  hafiza.yaz('jer-son', grup);
  jr = { d, ilce, etutler, yer };
  for (const x of $('jerDialog').querySelectorAll('[data-jr]')) if (x.type === 'checkbox') x.checked = d[x.dataset.jr]; else x.value = d[x.dataset.jr];
  jerCiz();
}
async function jerKoyOku(ilce, koy) {
  const x = jerCoz(await ayarOku(`jer-koy/${ilce}/${koy}`));
  // TÜİK nüfusu yalnız ilk açılışta öneridir; elle değiştirilen değer korunur.
  return x || { id: `jer-koy/${ilce}/${koy}`, hane: '', nufus: String(window.NUFUS.yer[ilce]?.[koy] ?? ''), onceki: '' };
}
const jerSecili = () => jr.etutler.filter(k => !jr.d.haric.includes(k.id));
const jerKoyleri = () => [...new Set(jerSecili().map(k => k.koy))];
const jerAfetleri = () => jr.d.afet ?? [...new Set(jerSecili().map(k => k.afet).filter(Boolean))];
const jerVeri = () => ({ ...jr.d, afet: jerAfetleri(), ilce: jr.ilce, etutler: jerSecili(), koyler: jerKoyleri(), yer: jr.yer, unvan: Object.fromEntries(window.EKIP.flatMap(g => g.kisiler.map(a => [a, g.meslek]))) });
function jerCiz() {
  $('jerEtutler').innerHTML = jr.etutler.map(k => `<label><input type="checkbox" data-jetut="${esc(k.id)}" ${jr.d.haric.includes(k.id) ? '' : 'checked'}><span>${esc(k.binalar.flatMap(JER.sahipler)[0] || 'İsimsiz etüt')}<span>${esc([JER.yerAd(k.koy), k.etutTarihi && gunYaz(k.etutTarihi), `${k.binalar.length} bina`, k._taslak && 'taslak'].filter(Boolean).join(' · '))}</span></span></label>`).join('');
  jerAfetCiz(); jerKoyCiz(); jerUyar();
}
function jerAfetCiz() { const l = jerAfetleri(); $('jerAfet').innerHTML = AFET.map(a => chip('jafet', a, l.includes(a))).join(''); }
function jerKoyCiz() {
  $('jerKoyler').innerHTML = jerKoyleri().map(koy => { const x = jr.yer[koy], t = window.NUFUS.yer[jr.ilce]?.[koy]; return `<div class="jer-koy" data-jkoy="${esc(koy)}"><h4>${esc(koy)}</h4>
    <div class="iki"><label>Hane sayısı<input inputmode="numeric" maxlength="7" autocomplete="off" data-jy="hane" value="${esc(x.hane)}"></label><label>Nüfus<input inputmode="numeric" maxlength="7" autocomplete="off" data-jy="nufus" value="${esc(x.nufus)}"></label></div>
    <p class="hint">${t === undefined ? 'TÜİK listesinde bu yerin nüfusu yok, elle gir.' : `TÜİK ${window.NUFUS.yil} nüfusu ${t}.`} Hane sayısı köy bazında yayımlanmıyor; bir kez girince hatırlanır.</p>
    <label>Önceki çalışmalar<textarea rows="7" data-jy="onceki" placeholder="Son JER'i yükle ya da buraya yaz">${esc(x.onceki)}</textarea></label></div>`; }).join('');
}
function jerUyar() {
  const l = JER.uyarilar(jerVeri());
  $('jerUyari').innerHTML = l.length ? `<b>Kontrol et</b><ul>${l.map(x => `<li>${esc(x)}</li>`).join('')}</ul><p class="hint">Eksik bilgi raporda köşeli parantezle boş kalır, uydurulmaz.</p>` : '<p class="iyi">Eksik görünmüyor.</p>';
  $('jerYap').disabled = $('jerKml').disabled = !jerSecili().length;
}
const jerSakla = () => { ayarYaz(structuredClone(jr.d)); jerUyar(); };
$('jerDialog').addEventListener('input', ev => {
  const t = ev.target, a = t.dataset;
  if (!jr) return;
  if (a.jr) { jr.d[a.jr] = t.type === 'checkbox' ? t.checked : t.value; jerSakla(); }
  else if (a.jetut) { jr.d.haric = t.checked ? jr.d.haric.filter(x => x !== a.jetut) : [...jr.d.haric, a.jetut]; jerSakla(); jerAfetCiz(); jerKoyCiz(); }
  else if (a.jy) {
    if (a.jy !== 'onceki') t.value = t.value.replace(/\D/g, '');
    const x = jr.yer[t.closest('[data-jkoy]').dataset.jkoy]; x[a.jy] = t.value; ayarYaz({ ...x }); jerUyar();
  } else if (a.jo || a.jb) jerOkunanCiz(t);
});
$('jerAfet').addEventListener('click', ev => {
  const a = ev.target.closest('button')?.dataset.jafet; if (!a) return;
  const l = jerAfetleri(); jr.d.afet = l.includes(a) ? l.filter(x => x !== a) : AFET.filter(x => x === a || l.includes(x));
  jerSakla(); jerAfetCiz();
});
$('jerYer').onchange = () => jerYukle().catch(jerHata);
const jerHata = x => { console.error(x); toast('JER ekranı açılamadı. Yeniden dene.'); };

// --- Son JER'in okunması ---
function jerPdfDur() { jerPdfNo++; $('jerOkuma').hidden = true; }
$('jerDialog').addEventListener('close', () => { if (!$('jerDialog').open) jerPdfDur(); });
$('jerPdf').onchange = async ev => {
  const f = ev.target.files[0]; ev.target.value = '';
  if (!f || !jr) return;
  if (f.size > 80 * 1024 * 1024) return toast('80 MB altı PDF seç.');
  const no = ++jerPdfNo, durum = m => { if (no === jerPdfNo) $('jerOkumaDurum').textContent = m; };
  let w = null, metin = '', yeter = false, son = 0, sayfa = 0, toplam = 0;
  $('jerSonuc').replaceChildren(); $('jerOkuma').hidden = false; $('jerYeter').hidden = true; durum('JER açılıyor…');
  $('jerYeter').onclick = () => { yeter = true; $('jerYeter').hidden = true; durum('Bitiriliyor…'); };
  try {
    toplam = await DILEKCE.sayfalar(f, 80, async (blob, yazi, n, hepsi) => {
      if (no !== jerPdfNo) return false;
      sayfa = n; toplam = hepsi; durum(`${n}. sayfa okunuyor (${hepsi} sayfa)…`);
      if (yazi === null) { w ??= await DILEKCE.okuyucu(y => { if (!yeter) durum(`${n}. sayfa okunuyor (${hepsi} sayfa), %${y}`); }); yazi = (await w.oku(blob)).metin; }
      if (no !== jerPdfNo) return false;
      metin += '\n' + yazi;
      // Önceki çalışmalar bitince kalan sayfalar yalnız nakil ve KEP sayısı için okunur.
      const alindi = !!JER.oku(metin); $('jerYeter').hidden = !alindi || yeter;
      if (alindi && JER.BAS4.test(metin)) son ||= n;
      return !(yeter && alindi || son && n > son);
    });
    if (no !== jerPdfNo) return;
    const r = JER.oku(metin);
    if (!r || !r.bolum.length) { $('jerYeter').hidden = true; return durum('Bu PDF\'te "2. Önceki Çalışmalar" bölümü bulunamadı. Doğru dosya mı bak ya da metni aşağıya elle yaz.'); }
    jerPdfDur(); jerOkunanHazirla(r);
  } catch (x) { console.error(x); if (no === jerPdfNo) { $('jerYeter').hidden = true; durum('JER okunamadı. Dosyayı yeniden seç.'); } }
  finally { w?.kapat().catch?.(() => {}); }
};
const jerSade = s => String(s).toLocaleUpperCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/İ/g, 'I').replace(/[^A-Z]/g, '');
function jerOkunanHazirla(r) {
  const koyler = window.KOYLER[jr.ilce] || [], secili = jerKoyleri(), mah = $('jerYer').value.endsWith('/*');
  const aday = [...new Set([...secili, ...koyler.filter(k => JER.mahalleMi(k) === mah)])];
  const bolum = r.bolum.map((b, i) => ({ ...b, koy: !b.ad ? (r.bolum.length === 1 && secili.length === 1 ? secili[0] : '') : aday.find(k => jerSade(JER.yerAd(k)) === jerSade(b.ad)) || '' }));
  // Rapordaki toplam sayı yalnız tek yer varsa o yere aittir.
  const tek = bolum.length === 1;
  for (const b of bolum) { b.nakil = tek ? r.nakil : ''; b.kep = tek ? r.kep : ''; }
  jerOkunan = { etut: r.etut, rapor: r.rapor, olurTarih: r.olurTarih, olurSayi: r.olurSayi, bolum };
  $('jerSonuc').innerHTML = `<div class="jer-okunan"><h4>Son JER'den okunan</h4><p class="hint">Bunlar yüklediğin JER'in kendi bilgileridir. PDF'e bakıp kontrol et.</p>
    <div class="iki"><label>Etüt tarihi<input type="date" data-jo="etut"></label><label>Rapor tarihi<input type="date" data-jo="rapor"></label><label>Olur tarihi<input type="date" data-jo="olurTarih"></label><label>Olur sayısı<input inputmode="numeric" data-jo="olurSayi"></label></div>
    ${bolum.map((b, i) => `<div class="jer-koy" data-jbolum="${i}"><label>${esc(b.ad || 'Bölüm')}: aktarılacağı yer<select data-jb="koy"><option value="">Aktarma</option>${aday.map(k => `<option ${k === b.koy ? 'selected' : ''}>${esc(k)}</option>`).join('')}</select></label>
      <div class="iki"><label>Nakil (konut)<input inputmode="numeric" data-jb="nakil" value="${esc(b.nakil)}"></label><label>KEP (konut)<input inputmode="numeric" data-jb="kep" value="${esc(b.kep)}"></label></div>
      <p class="hint">Sona eklenecek cümle:</p><p class="ozet"></p>
      <details><summary>Okunan metni göster</summary><textarea rows="10" data-jb="metin">${esc(b.metin)}</textarea></details></div>`).join('')}
    <button type="button" class="btn primary wide" id="jerAktar">Önceki çalışmalara aktar</button><button type="button" class="btn ghost wide" id="jerVazgec">Vazgeç</button></div>`;
  for (const x of $('jerSonuc').querySelectorAll('[data-jo]')) x.value = jerOkunan[x.dataset.jo];
  $('jerAktar').onclick = jerAktar; $('jerVazgec').onclick = () => { jerOkunan = null; $('jerSonuc').replaceChildren(); };
  jerOkunanCiz(); $('jerSonuc').scrollIntoView({ block: 'start' });
}
const jerCumle = b => JER.sonCumle(b.koy || b.ad || '[yer]', b.metin, jerOkunan, b);
function jerOkunanCiz(t) {
  if (!jerOkunan) return;
  if (t?.dataset.jo) jerOkunan[t.dataset.jo] = t.value;
  if (t?.dataset.jb) { if (['nakil', 'kep'].includes(t.dataset.jb)) t.value = t.value.replace(/\D/g, ''); jerOkunan.bolum[t.closest('[data-jbolum]').dataset.jbolum][t.dataset.jb] = t.value; }
  for (const x of $('jerSonuc').querySelectorAll('[data-jbolum]')) x.querySelector('.ozet').textContent = jerCumle(jerOkunan.bolum[x.dataset.jbolum]);
}
async function jerAktar() {
  const l = jerOkunan.bolum.filter(b => b.koy), ilce = jr.ilce, durum = jr;
  if (!l.length) return toast('Aktarılacak yeri seç.');
  if (new Set(l.map(b => b.koy)).size < l.length) return toast('İki bölüm aynı yere aktarılamaz.');
  const eski = [];
  for (const b of l) { b.yer = durum.yer[b.koy] || await jerKoyOku(ilce, b.koy); if (b.yer.onceki.trim()) eski.push(JER.yerAd(b.koy)); }
  const yaz = () => {
    if (jr !== durum) return;
    // Şu an etüdü olmayan yerler de saklanır; oraya etüt açılınca hazır gelir.
    for (const b of l) { b.yer.onceki = b.metin.trim() + '\n' + jerCumle(b); ayarYaz({ ...b.yer }); }
    jerOkunan = null; $('jerSonuc').replaceChildren(); jerKoyCiz(); jerUyar(); toast(`${l.length} yerin önceki çalışmaları aktarıldı.`);
  };
  if (eski.length) onay(`${eski.join(', ')} için yazılı metnin yerine okunan metin geçsin mi?`, 'Değiştir', yaz); else yaz();
}

// --- Dosyalar ---
async function jerKucult(blob, en) {
  const im = await createImageBitmap(blob), o = Math.min(1, en / Math.max(im.width, im.height));
  if (o === 1) { im.close(); return blob; }
  const c = document.createElement('canvas'); c.width = Math.round(im.width * o); c.height = Math.round(im.height * o);
  c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); im.close();
  const b = await new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(Error('JPEG')), 'image/jpeg', .82)); c.width = c.height = 0;
  return b;
}
const jerAd = uzanti => `JER_${(jr.ilce + '_' + $('jerYer').value.split('/')[1].replace('*', 'MAHALLELER')).replace(/[^\p{L}\d]+/gu, '_')}_${jr.d.raporTarihi || gun()}.${uzanti}`;
async function jerGorseller(k, d) {
  let eksik = 0, uydu = null; const fotolar = [];
  if (d.uydu) try {
    const cizim = haritaCizim(k);
    if (k.haritaGorsel?.gid) uydu = await CIZIM.birlestir(await gorselOku(k.haritaGorsel.gid), cizim);
    else {
      const once = k.uydu?.gid, g = await uyduRapor(k, k.binalar.map(b => JER.sahipler(b).length ? `${JER.aitlik(b)} bina` : ''));
      uydu = g?.blob || null; if (!uydu) eksik++;
      // Yeni inen görüntü bir daha indirilmesin diye etüde de yazılır.
      if (k.uydu?.gid && k.uydu.gid !== once) for (const depo of ['taslak', 'etutler']) { const x = await islem(depo, 'readonly', s => s.get(k.id)); if (x) { (x.etut || x).uydu = k.uydu; await islem(depo, 'readwrite', s => s.put(x)); } }
    }
  } catch (x) { console.warn(x); eksik++; }
  for (const f of k.fotolar) try { fotolar.push({ bina: f.bina, yazi: f.yazi, blob: await jerKucult(await fotoGorsel(f.yazi ? { ...f, cizim: [...f.cizim, { tur: 'yazi', m: f.yazi.slice(0, 200), n: [[0, 1]] }] } : f), 1000) }); } catch (x) { console.warn(x); eksik++; }
  return { uydu, fotolar, eksik };
}
$('jerYap').onclick = async () => {
  const b = $('jerYap'), yazi = b.textContent, d = jerVeri(); let n = 0;
  b.disabled = true; b.textContent = 'Hazırlanıyor…';
  try {
    d.logo = await fetch('./afad.jpg').then(r => r.ok ? r.blob() : null).catch(() => null);
    d.gorseller = k => jerGorseller(k, d);
    const r = await JER.word(d, () => { b.textContent = `${++n}/${d.etutler.length} etüt…`; });
    dosyaHazir(r.blob, jerAd('docx'), 'JER hazır', (r.eksik ? `${r.eksik} görüntü eklenemedi. ` : '') + 'İmzadan önce metni ve çizelgeleri kontrol et.');
  } catch (x) { console.error(x); toast('JER oluşturulamadı: ' + (x?.message || 'bilinmeyen hata')); }
  finally { b.textContent = yazi; b.disabled = false; }
};
$('jerKml').onclick = () => { dosyaHazir(new Blob([JER.kml(jerVeri())], { type: 'application/vnd.google-earth.kml+xml' }), jerAd('kml'), 'Bina noktaları hazır', 'Noktalar yaklaşıktır, ölçü değildir.'); };

// --- Açılış düğmeleri ---
$('jerAcBtn').onclick = () => jerAc().catch(jerHata);
function ciktiCiz() {
  const jer = hafiza.al('cikti', 'etut') === 'jer';
  $('ciktiEtut').setAttribute('aria-pressed', !jer); $('ciktiJer').setAttribute('aria-pressed', jer);
  $('ciktiEtutKutu').hidden = jer; $('ciktiJerKutu').hidden = !jer;
  $('ciktiJerNot').textContent = !e.koy ? 'JER için önce Yer sekmesinden köyü veya mahalleyi seç.' : JER.mahalleMi(e.koy) ? `Bu etüt, ${e.ilce} ilçesinin diğer mahalleleriyle aynı JER'e girer.` : `Bu etüt, ${JER.yerAd(e.koy)} köyünün JER'ine girer.`;
}
const ciktiSec = v => { hafiza.yaz('cikti', v); ciktiCiz(); };
$('ciktiEtut').onclick = () => ciktiSec('etut'); $('ciktiJer').onclick = () => ciktiSec('jer');
$('jerFormBtn').onclick = async () => {
  if (!e?.koy) return toast('Önce Yer sekmesinden köyü veya mahalleyi seç.');
  const grup = jerGrup(e);
  try { await sureli(fotoKuyruk, 30000, 'Fotoğraf').catch(() => {}); await taslagiSakla(); await jerAc(grup); } catch (x) { jerHata(x); }
};
