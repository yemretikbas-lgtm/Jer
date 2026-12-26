'use strict';
// JER ekranı: hangi etütlerin girdiği, rapor bilgileri, önceki çalışmalar ve son JER'in okunması. Rapor metni jer.js içindedir.
const JER_VARSAYILAN = { subeAd: 'Çisem ÖZCAN KARAPEÇE', subeUnvan: 'Deprem ve Risk Azaltma Şube Müdür V.', mudurAd: 'Mehmet Salih AVCI', mudurUnvan: 'İl Afet ve Acil Durum Müdürü' };
const JER_TARIH = ['afetTarihi', 'raporTarihi', 'olurTarih'], JER_METIN = ['aydes', 'olurSayi', ...Object.keys(JER_VARSAYILAN)];
let jerHavuz = [], jerUretiliyor = false, jerTum = [], jr = null, jerNo = 0, jerOkunan = null, jerOkumaNo = 0, jerKuyruk = Promise.resolve();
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
  if (x.id.startsWith('jer-koy/')) return { id: x.id.slice(0, 200), hane: metinKis(x.hane, 7), nufus: metinKis(x.nufus, 7), onceki: metinKis(x.onceki, 1000000) };
  if (!x.id.startsWith('jer/')) return null;
  const o = { id: x.id.slice(0, 200), dahil: Array.isArray(x.dahil) ? x.dahil.filter(a => typeof a === 'string') : [], haric: Array.isArray(x.haric) ? x.haric.filter(a => typeof a === 'string') : [], afet: Array.isArray(x.afet) ? x.afet.filter(a => AFET.includes(a)) : null, tc: x.tc !== false, uydu: x.uydu !== false };
  for (const a of JER_TARIH) o[a] = tarihDogru(x[a]);
  for (const a of JER_METIN) o[a] = metinKis(x[a], 200) || (x[a] === undefined ? JER_VARSAYILAN[a] || '' : '');
  return o;
}
const jerAyarId = (id,g) => 'jer/' + AFETLER.prefix(id) + g;
const jerYerId = (id,i,k) => 'jer-koy/' + AFETLER.prefix(id) + i + '/' + k;
const ortakAlan = ['afetTarihi','aydes','olurTarih','olurSayi'];
async function jerAc(grup, istenen=AFETLER.secim(), etutId='') {
  const tum = await etutleriBirlesik();
  jerHavuz = tum.filter(k=>jerGrup(k) && AFETLER.gecerli(k)).sort((a,b)=>a.koy.localeCompare(b.koy,'tr') || (a.olusturma||'').localeCompare(b.olusturma||''));
  const ids = new Set(jerHavuz.map(k=>k.dosyaId || ''));
  if (!ids.size) return toast('Önce ilçesi ve köyü veya mahallesi seçilmiş bir etüt gerekir.');
  if (istenen!=='*' && !ids.has(istenen)) return toast('Bu seçim için yeri belirlenmiş etüt yok. Ana ekrandan dosya seçimini değiştir.');
  AFETLER.secenekler($('jerDosya'),istenen,false,ids.has(''),d=>ids.has(d.id));
  if (!$('jerDialog').open) $('jerDialog').showModal();
  await jerGrupla(grup,etutId);
  const n=tum.filter(k=>(k.dosyaId||'')===$('jerDosya').value && (!jerGrup(k)||!AFETLER.gecerli(k))).length;
  if(n) toast(`${n} etüt yer veya dosya bilgisi eksik olduğu için listeye alınmadı.`);
}
function jerGrupla(grup,etutId) {
  const id=$('jerDosya').value, son=hafiza.al('jer-son'+AFETLER.prefix(id),'');
  jerTum=jerHavuz.filter(k=>(k.dosyaId||'')===id);
  const l=[...new Set(jerTum.map(jerGrup))].sort((a,b)=>jerGrupAd(a).localeCompare(jerGrupAd(b),'tr'));
  $('jerYer').replaceChildren(...l.map(g=>new Option(`${jerGrupAd(g)} (${jerTum.filter(k=>jerGrup(k)===g).length} etüt)`,g)));
  $('jerYer').value=l.includes(grup)?grup:l.includes(son)?son:l[0];
  return jerYukle(etutId);
}
async function jerYukle(etutId) {
  const no=++jerNo, grup=$('jerYer').value, dosyaId=$('jerDosya').value, dosya=AFETLER.bul(dosyaId);
  const etutler=jerTum.filter(k=>jerGrup(k)===grup), ilce=grup.split('/')[0];
  jr=null; jerOkumaDur(); $('jerSonuc').replaceChildren(); jerOkunan=null;
  $('jerYap').disabled=$('jerKml').disabled=$('jerBelge').disabled=true;
  $('jerEtutler').replaceChildren(); $('jerKoyler').replaceChildren(); $('jerSayilar').textContent='Yükleniyor…';
  await jerKuyruk;
  const id=jerAyarId(dosyaId,grup), d=jerCoz(await ayarOku(id) || {id}), yer={}, eski={};
  await Promise.all([...new Set(etutler.map(k=>k.koy))].map(async k=>{
    yer[k]=await jerKoyOku(ilce,k,dosyaId);
    if(dosyaId && !yer[k].onceki.trim()){
      const once=jerCoz(await ayarOku(jerYerId('',ilce,k)));
      if(once?.onceki.trim())eski[k]=once.onceki;
    }
  }));
  if(no!==jerNo) return;
  hafiza.yaz('jer-son'+AFETLER.prefix(dosyaId),grup);
  if(dosya) {
    for(const a of ortakAlan) d[a]=dosya[a];
    if(etutId) d.haric=d.haric.filter(x=>x!==etutId);
  } else if(etutId) d.dahil=[etutId];
  jr={d,ilce,etutler,yer,eski,dosyaId,dosya,grup};
  $('jerDosyaBilgi').textContent=dosya?'Afet tarihi, AYDES ve Olur bilgileri dosyadan gelir. Bu raporun afet türlerini aşağıdan seçebilirsin.':'Dosyasız etütler farklı olaylara ait olabilir. Yalnız aynı olaya ait etütleri seç. Ortak bilgileri kontrol et.';
  $('jerDosyaDuzenle').hidden=!dosya;
  for(const x of $('jerDialog').querySelectorAll('[data-jr]')){
    if(x.type==='checkbox') x.checked=d[x.dataset.jr];
    else {x.value=d[x.dataset.jr]; x.readOnly=!!dosya && ortakAlan.includes(x.dataset.jr);}
  }
  $('jerBelge').disabled=false; jerCiz();
}
async function jerKoyOku(ilce,koy,dosyaId) {
  const id=jerYerId(dosyaId,ilce,koy), x=jerCoz(await ayarOku(id));
  return x || {id,hane:'',nufus:String(window.NUFUS.yer[ilce]?.[koy] ?? ''),onceki:''};
}
const jerDahil = k => jr.dosyaId ? !jr.d.haric.includes(k.id) : jr.d.dahil.includes(k.id);
const jerSecili = () => jr.etutler.filter(jerDahil);
const jerKoyleri = () => [...new Set(jerSecili().map(k => k.koy))];
const jerAfetleri = () => jr.d.afet ?? jr.dosya?.turler ?? [...new Set(jerSecili().map(k => k.afet).filter(Boolean))];
const jerVeri = () => ({ ...jr.d, afet: jerAfetleri(), ilce: jr.ilce, etutler: jerSecili(), koyler: jerKoyleri(), yer: jr.yer, unvan: Object.fromEntries(window.EKIP.flatMap(g => g.kisiler.map(a => [a, g.meslek]))) });
function jerCiz() {
  $('jerEtutler').innerHTML = jr.etutler.map(k => `<label><input type="checkbox" data-jetut="${esc(k.id)}" ${jerDahil(k) ? 'checked' : ''}><span>${esc(k.binalar.map(JER.etiket).filter(Boolean).join(' · ') || 'İsimsiz etüt')}<span>${esc([JER.yerAd(k.koy), k.etutTarihi && gunYaz(k.etutTarihi), `${k.binalar.length} bina`, k._taslak && 'taslak'].filter(Boolean).join(' · '))}</span></span></label>`).join('');
  jerAfetCiz(); jerKoyCiz(); jerUyar();
}
function jerAfetCiz() { const l = jerAfetleri(); $('jerAfet').innerHTML = AFET.map(a => chip('jafet', a, l.includes(a))).join(''); }
function jerKoyCiz() {
  $('jerKoyler').innerHTML = jerKoyleri().map(koy => { const x = jr.yer[koy], t = window.NUFUS.yer[jr.ilce]?.[koy]; return `<div class="jer-koy" data-jkoy="${esc(koy)}"><h4>${esc(koy)}</h4>
    <div class="iki"><label>Hane sayısı<input inputmode="numeric" maxlength="7" autocomplete="off" data-jy="hane" value="${esc(x.hane)}"></label><label>Nüfus<input inputmode="numeric" maxlength="7" autocomplete="off" data-jy="nufus" value="${esc(x.nufus)}"></label></div>
    <p class="hint">${t === undefined ? 'TÜİK listesinde bu yerin nüfusu yok, elle gir.' : `TÜİK ${window.NUFUS.yil} nüfusu ${t}.`} Hane sayısı köy bazında yayımlanmıyor; girilen değer bu rapor için saklanır.</p>
    ${jr.eski[koy]&&!x.onceki.trim()?`<details><summary>Dosyasız kayıttaki önceki çalışmaları gör</summary>
    <p class="kaynak onceki-ornek">${esc(jr.eski[koy])}</p><button type="button" class="btn secondary wide" data-jkopya="${esc(koy)}">Bu metni dosyaya kopyala</button></details>`:''}
    <label>Önceki çalışmalar<textarea rows="7" data-jy="onceki" placeholder="Son JER'i yükle ya da buraya yaz">${esc(x.onceki)}</textarea></label></div>`; }).join('');
}
$('jerKoyler').addEventListener('click',ev=>{
  const k=ev.target.closest('button')?.dataset.jkopya;
  if(!k || !jr?.eski[k] || !jerKoyleri().includes(k))return;
  if(jr.yer[k].onceki.trim())return toast('Önceki çalışmalar alanı dolu. Mevcut metin korundu.');
  jr.yer[k].onceki=jr.eski[k];ayarYaz({...jr.yer[k]});jerKoyCiz();jerUyar();
});
function jerUyar() {
  const v=jerVeri(), l=JER.uyarilar(v), b=JER.duz(v), adet=v.etutler.length;
  const say=m=>m.reduce((a,x)=>a+x.konut,0);
  const satir=JER.KARAR.slice(0,4).map((k,i)=>{
    const m=b.filter(x=>x.karar===k);
    return m.length ? `<span>${['Nakil','KEP','Önlem','Jeolojik-jeoteknik etüt'][i]} · ${m.length} bina / ${say(m)} konut</span>` : '';
  }).join('');
  $('jerSayilar').innerHTML=`<strong>${adet} etüt · ${b.length} bina · ${say(b)} konut</strong>${satir}`;
  $('jerHepsi').textContent=adet===jr.etutler.length?'Seçimi kaldır':'Tümünü seç';
  $('jerUyari').innerHTML = l.length ? `<b>Kontrol et</b><ul>${l.map(x => `<li>${esc(x)}</li>`).join('')}</ul><p class="hint">Eksik bilgi raporda köşeli parantezle boş kalır, uydurulmaz.</p>` : '<p class="iyi">Eksik görünmüyor.</p>';
  $('jerKml').disabled=!adet; $('jerYap').disabled=!adet || jerUretiliyor;
}
const jerSakla = () => { ayarYaz(structuredClone(jr.d)); jerUyar(); };
$('jerDialog').addEventListener('input', ev => {
  const t = ev.target, a = t.dataset;
  if (!jr) return;
  if (a.jr) { if(jr.dosya && ortakAlan.includes(a.jr))return; jr.d[a.jr] = t.type === 'checkbox' ? t.checked : t.value; jerSakla(); }
  else if (a.jetut) { const alan=jr.dosyaId?'haric':'dahil', ekle=jr.dosyaId?!t.checked:t.checked;
    jr.d[alan]=jr.d[alan].filter(x=>x!==a.jetut); if(ekle)jr.d[alan].push(a.jetut); jerSakla(); jerAfetCiz(); jerKoyCiz(); }
  else if (a.jy) {
    if (a.jy !== 'onceki') t.value = t.value.replace(/\D/g, '');
    const x = jr.yer[t.closest('[data-jkoy]').dataset.jkoy]; x[a.jy] = t.value; ayarYaz({ ...x }); jerUyar();
  } else if (a.jo || a.jb) jerOkunanCiz(t);
});
$('jerAfet').addEventListener('click', ev => {
  const a = ev.target.closest('button')?.dataset.jafet; if (!a || !jr) return;
  const l = jerAfetleri(); jr.d.afet = l.includes(a) ? l.filter(x => x !== a) : AFET.filter(x => x === a || l.includes(x));
  jerSakla(); jerAfetCiz();
});
$('jerHepsi').onclick=()=>{
  if(!jr)return;
  const hepsi=jr.etutler.map(k=>k.id), sec=jerSecili().length!==hepsi.length;
  if(jr.dosyaId)jr.d.haric=sec?[]:hepsi; else jr.d.dahil=sec?hepsi:[];
  jerSakla(); jerCiz();
};
$('jerDosyaDuzenle').onclick=()=>{
  if(!jr?.dosya)return;
  const durum=jr;
  AFETLER.duzenle(jr.dosya,d=>{
    if(jr!==durum)return;
    jr.dosya=d;
    for(const a of ortakAlan)jr.d[a]=d[a];
    for(const x of $('jerDialog').querySelectorAll('[data-jr]')) if(ortakAlan.includes(x.dataset.jr))x.value=d[x.dataset.jr];
    $('jerDosya').selectedOptions[0].textContent=AFETLER.dosyaAdi(d);
    if(e)AFETLER.form(e);
    jerAfetCiz(); jerSakla();
  });
};
$('jerDosya').onchange=()=>jerGrupla().catch(jerHata);
$('jerYer').onchange = () => jerYukle().catch(jerHata);
const jerHata = x => { console.error(x); toast('JER ekranı açılamadı. Yeniden dene.'); };

// --- Son JER'in okunması ---
function jerOkumaDur() { jerOkumaNo++; $('jerOkuma').hidden = true; }
$('jerDialog').addEventListener('close', () => { if (!$('jerDialog').open) { ++jerNo; jr=null; jerOkumaDur(); } });
$('jerBelge').onchange = async ev => {
  const f = ev.target.files[0]; ev.target.value = '';
  if (!f || !jr) return;
  const pdf=/\.pdf$/i.test(f.name) || f.type==='application/pdf';
  const word=/\.docx?$/i.test(f.name) || ['application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document'].includes(f.type);
  if(!pdf&&!word)return toast('PDF, DOCX veya DOC dosyası seç.');
  if (f.size > 80 * 1024 * 1024) return toast('En fazla 80 MB boyutunda bir rapor seç.');
  const no = ++jerOkumaNo, durum = m => { if (no === jerOkumaNo) $('jerOkumaDurum').textContent = m; };
  let w = null, metin = '', tablo='', yeter = false, son = 0, sayfa = 0, toplam = 0;
  jerOkunan=null; $('jerSonuc').replaceChildren(); $('jerOkuma').hidden = false; $('jerYeter').hidden = true; durum('JER açılıyor…');
  $('jerYeter').onclick = () => { yeter = true; $('jerYeter').hidden = true; durum('Bitiriliyor…'); };
  try {
    if(word){
      durum('Word belgesinin metni okunuyor…');
      metin=await WORD_OKU.oku(f);
    } else toplam = await DILEKCE.sayfalar(f, 80, async (blob, yazi, n, hepsi) => {
      if (no !== jerOkumaNo) return false;
      sayfa = n; toplam = hepsi; durum(`${n}. sayfa okunuyor (${hepsi} sayfa)…`);
      const oku=async (g,parcali=false)=>{
        w ??= await DILEKCE.okuyucu(y=>{if(!yeter)durum(`${sayfa}. sayfa okunuyor (${toplam} sayfa), %${y}`);});
        return (await w.oku(g,parcali)).metin;
      };
      if(yazi===null)yazi=await oku(blob);
      if(n===1 && no===jerOkumaNo){
        const t=JER.kapak(yazi);
        if(!t.etut || !t.rapor)try {
          durum('Kapaktaki etüt ve rapor tarihleri okunuyor…');
          tablo=await oku(await DILEKCE.kapak(blob),true);
        } catch(x){console.warn('Kapak tarihi elle kontrol edilmeli',x);}
      }
      if (no !== jerOkumaNo) return false;
      metin += '\n' + yazi;
      // Sonuç bölümü ve devamındaki kararları da oku. Erken bitirilirse bilgi ekleme.
      const alindi = JER.BAS3.test(metin) && !!JER.oku(metin,tablo); $('jerYeter').hidden = !alindi || yeter;
      if (alindi && JER.BAS4.test(metin)) son ||= n;
      return !(yeter && alindi || son && n > son);
    });
    if (no !== jerOkumaNo) return;
    const r = JER.oku(metin,tablo,word);
    if (!r || !r.bolum.length) { $('jerYeter').hidden = true; return durum('Önceki Çalışmalar ile Afet Durumu başlıkları arasında metin bulunamadı. Taranmış bir Word belgesiyse PDF olarak yükle veya metni elle gir.'); }
    jerOkumaDur(); jerOkunanHazirla(r);
  } catch (x) { console.error(x); if (no === jerOkumaNo) { $('jerYeter').hidden = true; durum(word && /^(Bu |Belge|Word )/.test(x?.message || '')?x.message:'JER okunamadı. Belgeyi kontrol et veya başka bir biçimde kaydedip yeniden seç.'); } }
  finally { w?.kapat().catch?.(() => {}); }
};
const jerSade = s => String(s).toLocaleUpperCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/İ/g, 'I').replace(/[^A-Z]/g, '');
function jerOkunanHazirla(r) {
  const koyler = window.KOYLER[jr.ilce] || [], secili = jerKoyleri(), mah = $('jerYer').value.endsWith('/*');
  const aday = [...new Set([...secili, ...koyler.filter(k => JER.mahalleMi(k) === mah)])];
  const bolum=r.bolum.map(b=>{
    const uyan=b.ad ? aday.filter(k=>jerSade(JER.yerAd(k))===jerSade(b.ad)) :
      !r.cokYer && r.bolum.length===1 ? secili : [];
    return {...b,koy:uyan.length===1?uyan[0]:''};
  });
  // Rapordaki toplam sayı yalnız tek yer varsa o yere aittir.
  const tek=bolum.length===1 && !r.cokYer;
  for(const b of bolum) { b.nakil=tek?r.nakil:''; b.kep=tek?r.kep:''; b.ek=''; }
  jerOkunan={...r,bolum};
  const toplam=[r.nakil && `${r.nakil} nakil`,r.kep && `${r.kep} KEP`].filter(Boolean).join(' · ');
  const ipucu=!r.sonucVar?'Sonuç bölümü okunmadı. Kararlar boş bırakıldı.':
    (toplam?'Raporda okunan konut sayıları · '+toplam+'. ':'Nakil ve KEP için kesin sayı okunamadı. ')+(!tek?'Rapor toplamları mahallelere dağıtılmadı.':'');
  $('jerSonuc').innerHTML=`<div class="jer-okunan"><h4>Son JER’den okunan bilgiler</h4>
    <p class="hint">Tarihleri, sayıları ve yer eşleşmelerini kaynak belgeyle kontrol et. Boş bırakılan bilgi özete eklenmez.</p>
    <div class="iki"><label>Etüt başlangıcı<input type="date" data-jo="etut"></label><label>Bitiş (varsa)<input type="date" data-jo="etutSon"></label>
    <label>Rapor tarihi<input type="date" data-jo="rapor"></label><label>Olur tarihi<input type="date" data-jo="olurTarih"></label><label>Olur sayısı<input autocomplete="off" maxlength="60" data-jo="olurSayi"></label></div>
    <p id="jerTarihUyari" class="hint bad" role="status" hidden></p>
    <p class="hint karar-uyari">${esc(ipucu)}</p>
    ${r.dayanak.length?`<details><summary>Nakil ve KEP için okunan cümleler</summary>${r.dayanak.map(s=>`<p class="kaynak">${esc(s)}</p>`).join('')}</details>`:''}
    ${r.oneriler.length?`<h4>Önlem ve etüt kararları</h4><p class="hint">Yalnız ilgili kararı ait olduğu bölüme ekle. Koşulları ve varsa iptal bilgisini koru. Seçmediğin cümleler özete girmez.</p>
      ${r.oneriler.map((o,i)=>`<div class="karar-aday"><b>${esc(o.tur)}</b><p class="kaynak">${esc(o.metin)}</p><div class="row"><select aria-label="Kararın ait olduğu bölüm" data-ekyer="${i}">${tek?'':'<option value="">Bölüm seç</option>'}${bolum.map((b,j)=>`<option value="${j}">${esc(b.ad || b.koy || (j+1)+'. bölüm')}</option>`).join('')}</select><button type="button" class="btn secondary small" data-kararekle="${i}">Cümleyi ekle</button></div></div>`).join('')}`:''}
    ${bolum.map((b,i)=>`<div class="jer-koy" data-jbolum="${i}"><label>${esc(b.ad || 'Önceki çalışmalar')} · aktarılacağı yer<select data-jb="koy"><option value="">Aktarma</option>${aday.map(k=>`<option ${k===b.koy?'selected':''}>${esc(k)}</option>`).join('')}</select></label>
      <details><summary>Okunan önceki çalışmaları göster</summary><textarea rows="9" aria-label="Önceki çalışmalar" data-jb="metin">${esc(b.metin)}</textarea></details>
      <div class="iki"><label>Nakil (konut)<input inputmode="numeric" maxlength="5" data-jb="nakil" value="${esc(b.nakil)}"></label><label>KEP (konut)<input inputmode="numeric" maxlength="5" data-jb="kep" value="${esc(b.kep)}"></label></div>
      <details class="karar-detay"><summary>Ek karar metni (varsa)</summary><textarea rows="4" aria-label="Raporda yer alan ek karar" data-jb="ek" placeholder="Yalnız kaynakta bulunan karar metni"></textarea></details>
      <p class="hint">Sona eklenecek özet</p><p class="ozet"></p></div>`).join('')}
    <label class="onay-kutu"><input type="checkbox" id="jerDogrula"> Metni, kararları ve yerleri kaynak belgeyle karşılaştırdım.</label>
    <button type="button" class="btn primary wide" id="jerAktar" disabled>Önceki çalışmalara aktar</button>
    <button type="button" class="btn ghost wide" id="jerVazgec">Vazgeç</button></div>`;
  for(const x of $('jerSonuc').querySelectorAll('[data-jo]'))x.value=jerOkunan[x.dataset.jo];
  for(const btn of $('jerSonuc').querySelectorAll('[data-kararekle]'))btn.onclick=()=>{
    const i=btn.dataset.kararekle, j=$('jerSonuc').querySelector(`[data-ekyer="${i}"]`).value;
    if(j==='')return toast('Önce ilgili bölümü seç.');
    const b=bolum[j],metin=r.oneriler[i].metin;
    if(b.ek.includes(metin)||b.metin.includes(metin))return toast('Bu metin seçilen bölümde zaten var.');
    const kutu=$('jerSonuc').querySelector(`[data-jbolum="${j}"]`);
    const t=kutu.querySelector('[data-jb="ek"]'); t.value=[b.ek,metin].filter(Boolean).join('\n');
    kutu.querySelector('.karar-detay').open=true; jerOkunanCiz(t);
    toast((b.ad||b.koy||'İlgili bölüm')+' için özete eklendi.');
  };
  $('jerDogrula').onchange=()=>{$('jerAktar').disabled=!$('jerDogrula').checked;};
  $('jerAktar').onclick=()=>jerAktar().catch(jerHata);
  $('jerVazgec').onclick=()=>{jerOkunan=null;$('jerSonuc').replaceChildren();};
  jerOkunanCiz(); $('jerSonuc').scrollIntoView({block:'start'});
}
const jerCumle = b => {
  const s=JER.sonCumle(b.koy||b.ad||'',b.metin,jerOkunan,b);
  return b.metin.trim().replace(/\s+/g,' ').endsWith(s.replace(/\s+/g,' ')) ? '' : s;
};
function jerOkunanCiz(t) {
  if(!jerOkunan)return;
  if(t?.dataset.jo)jerOkunan[t.dataset.jo]=t.value;
  if(t?.dataset.jb){
    if(['nakil','kep'].includes(t.dataset.jb))t.value=t.value.replace(/\D/g,'');
    jerOkunan.bolum[t.closest('[data-jbolum]').dataset.jbolum][t.dataset.jb]=t.value;
  }
  const {etut,etutSon,rapor}=jerOkunan, mesaj=[];
  if(etutSon && (!etut || etut>etutSon))mesaj.push('Etüt başlangıç ve bitiş tarihlerini kontrol et.');
  if(rapor && (etutSon || etut)>rapor)mesaj.push('Etüt tarihi rapor tarihinden sonra görünüyor.');
  $('jerTarihUyari').hidden=!mesaj.length; $('jerTarihUyari').textContent=mesaj.join(' ');
  $('jerDogrula').checked=false;$('jerAktar').disabled=true;
  for(const x of $('jerSonuc').querySelectorAll('[data-jbolum]')){
    const b=jerOkunan.bolum[x.dataset.jbolum];
    x.querySelector('.ozet').textContent=!b.koy?'Bu bölüm aktarılmayacak.':jerCumle(b)||'Yalnız önceki çalışmalar metni aktarılacak.';
  }
}
async function jerAktar() {
  if(!jr||!jerOkunan||!$('jerDogrula').checked)return;
  if(jerOkunan.etutSon && (!jerOkunan.etut || jerOkunan.etutSon<jerOkunan.etut))return toast('Etüt başlangıç ve bitiş tarihlerini kontrol et.');
  const okunan=jerOkunan;
  const l = jerOkunan.bolum.filter(b => b.koy), ilce = jr.ilce, durum = jr;
  if (!l.length) return toast('Aktarılacak yeri seç.');
  if (new Set(l.map(b => b.koy)).size < l.length) return toast('İki bölüm aynı yere aktarılamaz.');
  if(l.some(b=>!b.metin.trim()&&!jerCumle(b)))return toast('Boş bölüm için “Aktarma” seç.');
  const eski = [];
  for (const b of l) { b.yer = durum.yer[b.koy] || await jerKoyOku(ilce, b.koy, durum.dosyaId); if (b.yer.onceki.trim()) eski.push(JER.yerAd(b.koy)); }
  if(jr!==durum||jerOkunan!==okunan)return;
  const yaz = () => {
    if (jr !== durum || jerOkunan!==okunan) return;
    // Şu an etüdü olmayan yerler de saklanır; oraya etüt açılınca hazır gelir.
    for (const b of l) { b.yer.onceki = [b.metin.trim(),jerCumle(b)].filter(Boolean).join('\n'); durum.yer[b.koy]=b.yer; ayarYaz({ ...b.yer }); }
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
const jerAd = uzanti => `JER_${(jr.ilce + '_' + $('jerYer').value.split('/')[1].replace('*', 'MAHALLELER')).replace(/[^\p{L}\d]+/gu, '_')}_${jr.dosyaId ? (jr.d.aydes || jr.d.afetTarihi).replace(/[^a-zA-Z0-9-]/g,'_')+'_'+jr.dosyaId.slice(3,11)+'_' : ''}${jr.d.raporTarihi || gun()}.${uzanti}`;
async function jerGorseller(k, d) {
  let eksik = 0, uydu = null; const fotolar = [];
  if (d.uydu) try {
    const cizim = haritaCizim(k);
    if (k.haritaGorsel?.gid) uydu = await CIZIM.birlestir(await gorselOku(k.haritaGorsel.gid), cizim);
    else {
      const once = k.uydu?.gid, g = await uyduRapor(k, k.binalar.map(b => JER.etiket(b)));
      uydu = g?.blob || null; if (!uydu) eksik++;
      // Yeni inen görüntü bir daha indirilmesin diye etüde de yazılır.
      if (k.uydu?.gid && k.uydu.gid !== once) for (const depo of ['taslak', 'etutler']) { const x = await islem(depo, 'readonly', s => s.get(k.id)); if (x) { (x.etut || x).uydu = k.uydu; await islem(depo, 'readwrite', s => s.put(x)); } }
    }
  } catch (x) { console.warn(x); eksik++; }
  for (const f of k.fotolar) try { fotolar.push({ bina: f.bina, yazi: f.yazi, blob: await jerKucult(await fotoGorsel(f.yazi ? { ...f, cizim: [...f.cizim, { tur: 'yazi', m: f.yazi.slice(0, 200), n: [[0, 1]] }] } : f), 1000) }); } catch (x) { console.warn(x); eksik++; }
  return { uydu, fotolar, eksik };
}
$('jerYap').onclick = async () => {
  if(!jr || jerUretiliyor || !jerSecili().length)return;
  const b = $('jerYap'), yazi = b.textContent, d = structuredClone(jerVeri()), ad=jerAd('docx'); jerUretiliyor=true; let n = 0;
  b.disabled = true; b.textContent = 'Hazırlanıyor…';
  try {
    d.logo = await fetch('./afad.jpg').then(r => r.ok ? r.blob() : null).catch(() => null);
    d.gorseller = k => jerGorseller(k, d);
    const r = await JER.word(d, () => { b.textContent = `${++n}/${d.etutler.length} etüt…`; });
    dosyaHazir(r.blob, ad, 'JER hazır', (r.eksik ? `${r.eksik} görüntü eklenemedi. ` : '') + 'İmzadan önce metni ve çizelgeleri kontrol et.');
  } catch (x) { console.error(x); toast('JER oluşturulamadı: ' + (x?.message || 'bilinmeyen hata')); }
  finally { jerUretiliyor=false; b.textContent=yazi; if(jr)jerUyar(); }
};
$('jerKml').onclick = () => { dosyaHazir(new Blob([JER.kml(jerVeri())], { type: 'application/vnd.google-earth.kml+xml' }), jerAd('kml'), 'Bina noktaları hazır', 'Noktalar yaklaşıktır, ölçü değildir.'); };

// --- Açılış düğmeleri ---
$('jerAcBtn').onclick = () => jerAc().catch(jerHata);
function ciktiCiz() {
  const jer = hafiza.al('cikti', 'etut') === 'jer';
  $('ciktiEtut').setAttribute('aria-pressed', !jer); $('ciktiJer').setAttribute('aria-pressed', jer);
  $('ciktiEtutKutu').hidden = jer; $('ciktiJerKutu').hidden = !jer;
  $('ciktiJerNot').textContent = !e.koy ? 'JER için önce Yer sekmesinden köyü veya mahalleyi seç.' : e.dosyaId ? `${AFETLER.bul(e.dosyaId)?.ad || 'Afet dosyası'} · ${jerGrupAd(jerGrup(e))}. Aynı dosyada bu gruba giren etütleri kontrol et.` : 'Bu etüt dosyasız. İlk açılışta yalnız bu etüt seçilir.';
}
const ciktiSec = v => { hafiza.yaz('cikti', v); ciktiCiz(); };
$('ciktiEtut').onclick = () => ciktiSec('etut'); $('ciktiJer').onclick = () => ciktiSec('jer');
$('jerFormBtn').onclick = async () => {
  if (!e?.koy) return toast('Önce Yer sekmesinden köyü veya mahalleyi seç.');
  const grup = jerGrup(e);
  try { await sureli(fotoKuyruk, 30000, 'Fotoğraf').catch(() => {}); await taslagiSakla(); await jerAc(grup,e.dosyaId||'',e.id); } catch (x) { jerHata(x); }
};
