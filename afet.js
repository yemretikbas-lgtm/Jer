'use strict';
// Bir afet dosyası bir ilçenin tek olayına aittir. AYDES sonradan girilebilir.
// Mevcut IndexedDB'deki ayarlar deposu kullanılır. Eski kayıtların anahtarları değişmez.
const AFETLER = (() => {
  let kayitlar = new Map(), secim = '*', duzenlenen = null, kayitSonra = null;
  const temiz = (v,n) => typeof v === 'string' ? v.trim().slice(0,n) : '';
  const kimlik = v => typeof v === 'string' && /^af-[a-zA-Z0-9-]{1,70}$/.test(v) ? v : '';
  const tarih = t => /^\d{4}-\d{2}-\d{2}$/.test(t || '') && Number.isFinite(Date.parse(t)) && new Date(t).toISOString().slice(0,10) === t ? t : '';
  const bul = id => kayitlar.get(id);
  const aktif = () => bul(secim);
  const prefix = id => kimlik(id) ? '@' + id + '/' : '';
  const dosyaAdi = d => [d.ilce, gunYaz(d.afetTarihi), d.ad || d.turler.join(', '), d.aydes && 'AYDES ' + d.aydes].filter(Boolean).join(' · ');
  const acikla = d => [d.ad && d.turler.join(', '), d.olurTarih && 'Olur ' + gunYaz(d.olurTarih), d.olurSayi && 'Sayı ' + d.olurSayi, !d.aydes && 'AYDES bekleniyor'].filter(Boolean).join(' · ');
  const sirali = () => [...kayitlar.values()].sort((a,b) => b.afetTarihi.localeCompare(a.afetTarihi) || dosyaAdi(a).localeCompare(dosyaAdi(b),'tr'));
  function coz(x) {
    const id = kimlik(x?.id), turler = AFET.filter(a => Array.isArray(x?.turler) && x.turler.includes(a));
    if (!id || !ILCELER.includes(x.ilce) || !tarih(x.afetTarihi) || !turler.length) return null;
    return {id, ad: temiz(x.ad,80), ilce:x.ilce, turler, afetTarihi:x.afetTarihi, aydes:temiz(x.aydes,60),
      olurTarih:tarih(x.olurTarih), olurSayi:temiz(x.olurSayi,60), guncelleme:temiz(x.guncelleme,40)};
  }
  async function yukle() {
    const l = await islem('ayarlar','readonly',s=>s.getAll(IDBKeyRange.bound('af-','af-\uffff')));
    kayitlar = new Map(l.map(coz).filter(Boolean).map(d=>[d.id,d]));
    const son = hafiza.al('aktif-afet','*');
    secim = son === '' || bul(son) ? son : '*';
  }
  function sec(id) {
    secim = id === '' || bul(id) ? id : '*'; hafiza.yaz('aktif-afet',secim);
    $('ilceFiltre').value = '*'; hafiza.yaz('ilce-filtre','*'); $('searchInput').value = '';
    return liste();
  }
  function secenekler(kutu, deger, tum, dosyasiz=true, filtre=()=>true) {
    const ops = tum ? [new Option('Tüm etütler','*')] : [];
    for (const d of sirali().filter(filtre)) ops.push(new Option(dosyaAdi(d),d.id));
    if (dosyasiz) ops.push(new Option('Dosyasız etütler',''));
    kutu.replaceChildren(...ops);
    kutu.value = ops.some(o=>o.value === deger) ? deger : ops[0]?.value || '';
  }
  function ana(tum) {
    const d = aktif(), l = secim === '*' ? tum : tum.filter(k=>(k.dosyaId || '') === secim);
    secenekler($('aktifAfet'),secim,true);
    $('aktifAciklama').textContent = d ? [acikla(d),'Yeni etütler bu dosyaya eklenir.'].filter(Boolean).join(' · ') :
      kayitlar.size ? 'Bir dosya seçene kadar yeni etütler dosyasız kaydedilir.' : 'Aynı afete ait etütleri ve rapor bilgilerini birlikte tutmak için dosya aç.';
    $('aktifIslem').hidden = !d;
    const n = d ? tum.filter(k=>!k.dosyaId && k.ilce === d.ilce).length : 0;
    $('afetBagla').textContent = n ? `Etüt bağla (${n})` : 'Etüt bağla';
    $('afetBagla').disabled = !n;
    $('binaSayilari').textContent = l.length ? `${l.reduce((t,k)=>t+k.binalar.length,0)} bina · ${l.reduce((t,k)=>t+konutTop(k),0)} konut` : '';
    $('ilceFiltre').hidden = $('ilceOzet').hidden = document.querySelector('label[for=ilceFiltre]').hidden = !!d;
    return l;
  }
  function form(k) {
    const d = bul(k.dosyaId), kutu = $('etutDosya');
    secenekler(kutu,k.dosyaId || '',false);
    if (k.dosyaId && !d) { kutu.add(new Option('Dosyası bulunamadı',k.dosyaId)); kutu.value=k.dosyaId; }
    $('etutDosyaBilgi').textContent = d ? [d.ilce, acikla(d), 'İlçe dosyadan gelir.'].filter(Boolean).join(' · ') :
      k.dosyaId ? 'Dosya bulunamadı. Etüdü uygun dosyaya bağla.' : 'Eski etütleri buradan bir dosyaya bağlayabilirsin.';
    $('ilceBtn').disabled = !!d;
  }
  function bagla(k,d) {
    k.dosyaId = d?.id || '';
    if (!d) return;
    k.ilce = d.ilce;
    if (!k.afet && d.turler.length === 1) k.afet = d.turler[0];
  }
  function gecerli(k) {
    if (!k.dosyaId) return true;
    const d = bul(k.dosyaId);
    return !!d && k.ilce === d.ilce;
  }
  function duzenle(d,sonra=null) {
    duzenlenen = d || null; kayitSonra = sonra;
    $('afetHata').textContent = '';
    $('afetBaslik').textContent = d ? 'Afet dosyasını düzenle' : 'Yeni afet dosyası';
    $('afetKaydet').textContent = d ? 'Değişiklikleri kaydet' : 'Kaydet ve etkinleştir';
    $('afetIlce').replaceChildren(new Option('İlçe seç',''),...ILCELER.map(i=>new Option(i,i)));
    $('afetIlce').disabled = !!d;
    $('afetIlce').value = d?.ilce || aktif()?.ilce || hafiza.al('ilce','');
    $('afetGun').value = d?.afetTarihi || '';
    $('afetOlur').value = d?.olurTarih || ''; $('afetSayi').value = d?.olurSayi || '';
    $('afetAydes').value = d?.aydes || ''; $('afetAd').value = d?.ad || '';
    $('afetSecim').innerHTML = AFET.map(a=>chip('tur',a,d?.turler.includes(a) || false)).join('');
    $('afetDialog').showModal();
    $('afetForm').querySelector('.jer-govde').scrollTop = 0;
  }
  function baslat() {
    $('aktifAfet').onchange = ev=>sec(ev.target.value).catch(taslakHata);
    $('afetYeni').onclick = ()=>duzenle();
    $('afetDuzenle').onclick = ()=>duzenle(aktif());
    $('afetSecim').onclick = ev=>{
      const b=ev.target.closest('[data-tur]'); if (b) b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')!=='true');
    };
    $('afetForm').onsubmit = async ev=>{
      ev.preventDefault();
      const uyar = msg => { $('afetHata').textContent = msg; $('afetHata').scrollIntoView({block:'nearest'}); };
      const turler = [...$('afetSecim').querySelectorAll('[aria-pressed=true]')].map(b=>b.dataset.tur);
      if (!turler.length) return uyar('En az bir afet türü seç.');
      const id = duzenlenen?.id || 'af-' + (crypto.randomUUID?.() || Date.now()+'-'+Math.random().toString(36).slice(2));
      const d = coz({id,ilce:duzenlenen?.ilce || $('afetIlce').value, turler, ad:$('afetAd').value, afetTarihi:$('afetGun').value,
        aydes:$('afetAydes').value, olurTarih:$('afetOlur').value, olurSayi:$('afetSayi').value, guncelleme:new Date().toISOString()});
      if (!d) return uyar('İlçe ve afet tarihini kontrol et.');
      const ayni = sirali().find(x=>x.id!==id && x.ilce===d.ilce && (d.aydes && d.aydes===x.aydes || dosyaAdi(x)===dosyaAdi(d)));
      if (ayni) return uyar(d.aydes ? 'Bu ilçede aynı AYDES numarasıyla kayıtlı bir dosya var.' : 'Aynı başlıklı dosya var. Ayrı bir olaysa ayırt edici bir ad ver.');
      const b = $('afetKaydet'), sonra=kayitSonra; b.disabled=true;
      try {
        await islem('ayarlar','readwrite',s=>s.put(d)); kayitlar.set(id,d); $('afetDialog').close();
        if (sonra) { await sonra(d); if (!e) await liste(); }
        else { await sec(id); toast('Afet dosyası etkin.'); }
      } catch(x) { console.error(x); uyar('Dosya kaydedilemedi. Cihaz depolamasını kontrol et.'); }
      finally { b.disabled=false; }
    };
    $('etutDosya').onchange = ev=>{
      const d=bul(ev.target.value);
      if (!e) return;
      if (d && e.ilce && e.ilce!==d.ilce && e.koy) { form(e); return toast('İlçe uyuşmuyor. Önce yer bilgisini kontrol et.'); }
      const k=e;
      const uygula=()=>{
        if (e!==k) return;
        bagla(k,d); form(k); cizOlay(); cizYer(); taslakYaz(true);
      };
      if (k.dosyaId) {
        form(k);
        onay(d ? `Bu etüt “${dosyaAdi(d)}” dosyasına taşınsın mı?` : 'Bu etüt dosyadan ayrılsın mı?',d?'Taşı':'Ayır',uygula);
      } else uygula();
    };
    $('afetBagla').onclick = async ()=>{
      const d=aktif(); if (!d) return;
      try {
        const l=(await etutleriBirlesik()).filter(k=>!k.dosyaId && k.ilce===d.ilce);
        $('baglaBilgi').textContent=dosyaAdi(d)+' • Yalnız bu olaya ait etütleri seç. Kayıt ve taslak birlikte bağlanır.';
        $('baglaList').innerHTML=l.map(k=>`<label><input type="checkbox" data-bag="${esc(k.id)}"><span>${esc([k.koy, kisiler(k)[0]?.ad].filter(Boolean).join(' · ') || 'İsimsiz etüt')}<span>${esc([k.afet, k.etutTarihi && gunYaz(k.etutTarihi), k._taslak && 'taslak'].filter(Boolean).join(' · '))}</span></span></label>`).join('');
        const ids=()=>[...$('baglaList').querySelectorAll('input:checked')].map(x=>x.dataset.bag);
        const btn=$('baglaYap');
        $('baglaList').onchange=()=>{const n=ids().length; btn.disabled=!n; btn.textContent=n ? `${n} etüdü bu dosyaya bağla` : 'Etüt seç';};
        $('baglaList').onchange();
        btn.onclick=async ()=>{
          btn.disabled=true;
          try {
            const secilen=ids(), zaman=new Date().toISOString();
            await islem(['etutler','taslak'],'readwrite',tx=>{
              for (const id of secilen) for (const ad of ['etutler','taslak']) {
                const s=tx.objectStore(ad), r=s.get(id);
                r.onsuccess=()=>{
                  const x=r.result; if (!x) return;
                  const k=ad==='taslak'?x.etut:x;
                  if (k.dosyaId || k.ilce && k.ilce!==d.ilce) { tx.abort(); return; }
                  bagla(k,d); k.guncelleme=zaman; s.put(x);
                };
              }
            });
            $('baglaDialog').close(); await liste(); toast(`${secilen.length} etüt bağlandı.`);
          } catch(x){console.error(x);$('baglaBilgi').textContent='Kayıt ve taslağın dosya veya ilçe bilgileri uyuşmuyor olabilir. Etüdü açıp kontrol et.';}
          finally{btn.disabled=false;}
        };
        $('baglaDialog').showModal();
      } catch(x){taslakHata(x);}
    };
  }
  return {baslat, sec, yukle, aktif, secim:()=>secim, bul, bagla, form, gecerli, ana, duzenle, secenekler, dosyaAdi, kimlik, coz, prefix, sirali};
})();
