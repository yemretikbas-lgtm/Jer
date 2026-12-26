'use strict';
// Jeolojik Etüt Raporu (JER): seçenekler, kalıp metinler, Word üretimi ve eski JER'in okunması. Ekranla ilgisi yoktur.
const JER = (() => {
  // --- Açılır kutulardaki seçenekler ---
  const KARAR = ['NAKİL', 'Kontrol Etütleri Programı', 'Önlem', 'Jeolojik-Jeoteknik Etüt', 'İlgili vatandaş tarafından şev düzenlemesi', 'Konuta etkili bir olay yok', 'Meydana gelen olay konuta etkili değil', 'Afet olayı gözlemlenmedi'];
  const SEC = {
    karar: ['Açıklama (karar)', KARAR],
    egim: ['Yamaç eğimi', ['Yüksek eğimli', 'Orta eğimli', 'Az eğimli']],
    yamac: ['Yamaçtaki yeri', ['Alt kotlarında', 'Orta kotlarında', 'Üst kotlarında', 'Sırt kesiminde', 'Düz alanda']],
    kazi: ['Bina alanı', ['Şev kazısıyla açılmış düzlük', 'Doğal zemin']],
    ulasim: ['Ulaşım', ['Mahalle yoluna cepheli', 'Köy yoluna cepheli', 'Tali yol', 'Patika yol', 'Merdiven']],
    etki: ['Olayın konuta etkisi', ['Malzeme konuta ulaşmış', 'Doğrudan etkisi yok', 'İlerlerse etkileyebilir']],
    hasar: ['Yapı hasarı', ['Hasarsız', 'Hasarlı']]
  };
  const OLAY = ['Heyelan', 'Yüzeysel toprak akması', 'Kaya düşmesi', 'Su baskını', 'Gerilme çatlağı', 'İstinat duvarı yıkılmış', 'Ulaşım yolu kapanmış'];
  const MULK = [['M', 'Mal sahibi'], ['H', 'Hissedar'], ['K', 'Kiracı']];
  const AMAC = [['K', 'Konut'], ['A', 'Ahır'], ['D', 'Depo'], ['M', 'Metruk'], ['R', 'Resmi'], ['S', 'Samanlık'], ['T', 'Ticarethane']];
  const yazi = (v, n = 4000) => typeof v === 'string' ? v.slice(0, n) : '';
  // Kayıttan veya yedekten gelen bilgi yalnız bilinen seçeneklerle kabul edilir.
  function bina(j) {
    const o = {};
    for (const [a, [, l]] of Object.entries(SEC)) o[a] = l.includes(j?.[a]) ? j[a] : '';
    o.olay = OLAY.filter(x => Array.isArray(j?.olay) && j.olay.includes(x));
    o.sahaNotu = typeof j?.sahaNotu === 'string' ? j.sahaNotu : ''; o.ekNot = typeof j?.ekNot === 'string' ? j.ekNot : '';
    o.hasarNot = yazi(j?.hasarNot, 4000); o.ada = yazi(j?.ada, 20); o.parsel = yazi(j?.parsel, 20);
    return o;
  }
  const kisi = p => ({ ad: yazi(p?.ad, 200), tc: yazi(p?.tc, 11), baba: yazi(p?.baba, 100), dogum: yazi(p?.dogum, 4), mulk: MULK.some(x => x[0] === p?.mulk) ? p.mulk : '', amac: AMAC.some(x => x[0] === p?.amac) ? p.amac : '', can: yazi(p?.can, 3) });

  // --- Yazım ---
  const buyuk = s => s.toLocaleUpperCase('tr-TR'), kucuk = s => s.toLocaleLowerCase('tr-TR');
  const baslik = s => kucuk(s).replace(/(^|[\s(.\-])(\p{L})/gu, (_, a, b) => a + buyuk(b));
  const OZEL = { 'Meltem Murtezaoğlu Özçavdar': 'Meltem MURTEZAOĞLU ÖZÇAVDAR' };
  // Soyadı büyük harfle yazılır; kullanıcının büyük yazdığı sözcüğe dokunulmaz.
  const adYaz = ad => { const s = String(ad || '').trim().split(/\s+/); if (OZEL[s.join(' ')]) return OZEL[s.join(' ')]; return s.map((x, i) => i === s.length - 1 && i ? buyuk(x) : s.length > 1 && x === buyuk(x) && i === 0 ? baslik(x) : x === kucuk(x) ? baslik(x) : x).join(' '); };
  const soyAyir = ad => { const s = adYaz(ad).split(' '); let i = s.length - 1; while (i > 1 && s[i - 1].length > 1 && s[i - 1] === buyuk(s[i - 1])) i--; return s.length > 1 ? [s.slice(0, i).join(' '), s.slice(i).join(' ')] : [s[0] || '', '']; };
  // Yönelme eki: ÖNDER'e, KILIÇ'a, RUMELİ'ye, CANCA'ya.
  const yonelme = ad => { const k = kucuk(ad), u = [...k].filter(c => 'aeıioöuü'.includes(c)).at(-1) || 'e'; return `${ad}'${'aeıioöuü'.includes(k.at(-1)) ? 'y' : ''}${'aıou'.includes(u) ? 'a' : 'e'}`; };
  const ve = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' ve ' + l.at(-1);
  const tarih = t => /^\d{4}-\d\d-\d\d$/.test(t || '') ? t.split('-').reverse().join('.') : '';
  const bos = (v, ad) => v || `[${ad}]`;
  const mahalleMi = koy => /MAHALLESİ/.test(koy);
  const yerAd = koy => baslik(String(koy || '').replace(/\(.*\)/, '').replace(/ (MAHALLESİ|KÖYÜ)\s*$/, '').trim());
  const yerler = koyler => { const m = koyler.every(mahalleMi); return ve(koyler.map(yerAd)) + (m ? koyler.length > 1 ? ' Mahallelerinde' : ' Mahallesinde' : koyler.length > 1 ? ' köylerinde' : ' köyünde'); };
  const binaKisi = b => b.katlar.flatMap(x => x.kisiler).filter(p => p.ad);
  const binaKonut = b => b.katlar.reduce((n, x) => n + x.konut, 0);
  const adListesi = l => [...new Set(l.map(p => adYaz(p.ad)))];
  const adlar = b => adListesi(binaKisi(b));
  const sahipler = b => adListesi(binaKisi(b).filter(p => ['M', 'H'].includes(p.mulk)));
  const unvan = p => MULK.find(([kod]) => kod === p.mulk)?.[1] || '';
  const kisiEtiket = p => adYaz(p.ad) + (unvan(p) ? ` (${kucuk(unvan(p))})` : '');
  // Malik, hissedar ve kiracı aynı binada yer alabilir. Mülkiyeti seçilmemiş kişi kiracıdan önce
  // gelir ve "ait" diye yazılır; uyarilar() bunun kontrol edilmesini ister.
  function aitlik(b) {
    const kisiler = binaKisi(b);
    for (const [kod, rol] of [['M',''], ['H','hissedar'], ['',''], ['K','kiracı']]) {
      const l = adListesi(kisiler.filter(p => (p.mulk || '') === kod));
      if (l.length) return kod === 'M' || !kod ? yonelme(ve(l)) + ' ait' :
        `${ve(l)} adlı ${l.length > 1 ? 'kişilerin' : 'kişinin'} ${rol} olduğu`;
    }
    return 'incelemeye konu olan';
  }
  const etiket = b => {
    const l = binaKisi(b);
    return adlar(b).length && !l.some(p => p.mulk && p.mulk !== 'M') ? `${aitlik(b)} bina` : ve([...new Set(l.map(kisiEtiket))]);
  };
  function kisiBilgi(b) {
    const l = binaKisi(b);
    const ilk = ['M','H','','K'].find(k => l.some(p => (p.mulk || '') === k));
    const ad = kod => ve(adListesi(l.filter(p => (p.mulk || '') === kod)));
    return [ilk !== 'H' && ad('H') && `Hissedar olarak ${ad('H')} kaydedilmiştir.`,
      ilk !== 'K' && ad('K') && `Kiracı olarak ${ad('K')} kaydedilmiştir.`,
      ilk !== '' && ad('') && `Mülkiyet bilgisi belirtilmeyen ilgili ${l.filter(p => !p.mulk).length > 1 ? 'kişiler' : 'kişi'}: ${ad('')}.`].filter(Boolean);
  }
  function katYazi(b) {
    const bodrum = b.katlar.some(x => x.no < 0), ust = b.katlar.filter(x => x.no > 0).length;
    return (bodrum ? 'bodrum+' : '') + 'zemin' + (ust ? '+' + ust : '') + ' katlı';
  }
  const olurYazi = d => `Afet ve Acil Durum Yönetimi Başkanlığının ${bos(tarih(d.olurTarih), 'olur tarihi')} tarih ve ${bos(d.olurSayi, 'olur sayısı')} sayılı "Genel Hayata Etkililik Oluru"`;
  const AMB = '7269 sayılı Kanunun 2. Maddesi gereği "Afete Maruz Bölge" kararı alınması ve afete maruz bölge içerisinde kalan alanda 7269 sayılı Kanunun 14. Maddesinin uygulanarak yeniden yapılaşmaya izin verilmemesi gerekmektedir.';

  // "3. Afet Durumu" altındaki bir bina. Seçilmeyen bilgi cümleye girmez, uydurulmaz.
  function binaMetni(b, d, bulgu = [], oneri = [], ortak = []) {
    const j = b.jer, ait = aitlik(b), say = `(1 bina-${binaKonut(b)} konut)`, p = [];
    const yer = j.yamac === 'Düz alanda' ? j.kazi.startsWith('Şev') ? '' : 'düz bir alanda' : j.yamac ? `${j.egim ? kucuk(j.egim) + ' ' : ''}bir yamacın ${kucuk(j.yamac)}` : j.egim ? `${kucuk(j.egim)} bir yamaçta` : '';
    const tip = { Betonarme: 'betonarme olarak', Yığma: 'yığma tipte', Ahşap: 'ahşap olarak' }[b.yapi] || (b.yapi ? kucuk(b.yapi) + ' olarak' : '');
    const yol = /cepheli/.test(j.ulasim) ? kucuk(j.ulasim) + ' şekilde' : '';
    p.push(`**${ait === 'incelemeye konu olan' ? 'İncelemeye konu olan' : ait}** ${say} yapı, ${[yer, j.kazi.startsWith('Şev') ? 'şev kazısı yapılarak açılan düzlük bir alanda' : '', yol, katYazi(b) + ' ve', tip || '[yapı cinsi]'].filter(Boolean).join(' ')} inşa edilmiştir.` +
      (j.ulasim && !yol ? ` Konuta ulaşım ${{ 'Tali yol': 'mahalle yolundan ayrılan tali yol ile', 'Patika yol': 'patika bir yol üzerinden', Merdiven: 'yoldan merdivenle' }[j.ulasim]} sağlanmaktadır.` : ''));
    p.push(...kisiBilgi(b));
    const YON = { 'Arkasında': 'arka kısmında', 'Önünde': 'ön kısmında', 'Sağında': 'sağ tarafında', 'Solunda': 'sol tarafında', 'Sağ arkasında': 'sağ arka kısmında', 'Sol arkasında': 'sol arka kısmında', 'Sağ önünde': 'sağ ön kısmında', 'Sol önünde': 'sol ön kısmında' };
    const ana = j.olay.filter(x => OLAY.indexOf(x) < 4).map(kucuk), yan = [j.olay.includes('Gerilme çatlağı') && 'gerilme çatlaklarının oluştuğu', j.olay.includes('İstinat duvarı yıkılmış') && 'istinat duvarının yıkıldığı', j.olay.includes('Ulaşım yolu kapanmış') && 'konuta ulaşım sağlayan yolun kapandığı'].filter(Boolean);
    const cumle = [ana.length && `${ve(ana)} meydana geldiği`, ...yan].filter(Boolean);
    // Bazı hazır gözlemler yönü ve olay türünü birlikte bildirir. Bir tek olay işaretliyse
    // ayrıntılı saha cümlesinin önüne aynı yönde ikinci bir kısa olay cümlesi koyma.
    const yon=YON[b.olayYon], ayrinti=kucuk(bulgu.join(' '));
    const ayniOlay=ana.length===1 && yan.length===0 && !j.etki && yon &&
      ['heyelan','yüzeysel toprak akması'].includes(ana[0]) &&
      ayrinti.includes(`konutun ${yon}ki yamaçta ${ana[0]} meydana geldiği gözlemlenmiştir`);
    if (cumle.length && !ayniOlay) p.push(`Yapılan incelemede, konutun ${YON[b.olayYon] || 'çevresinde'} ${ve(cumle)} tespit edilmiştir.` +
      ({ 'Malzeme konuta ulaşmış': ' Hareket eden malzemenin konuta kadar ulaştığı görülmüştür.', 'İlerlerse etkileyebilir': ' Meydana gelen olayın ilerlemesi hâlinde konutu etkileyebileceği değerlendirilmiştir.' }[j.etki] || ''));
    const hasarli = 'Yapıda hasar tespit edilmiştir.', aciklama = j.hasarNot.split(/\n+/).filter(s=>s.trim()).map(nokta);
    // Açıklama hasardan söz etmeyebilir; seçilen "Hasarlı" bilgisi her durumda yazılır.
    if (j.hasar === 'Hasarlı' && !aciklama.join(' ').includes(hasarli)) aciklama[0] = [hasarli, aciklama[0]].filter(Boolean).join(' ');
    if (aciklama.length) p.push(...aciklama);
    else if (j.hasar === 'Hasarsız') p.push('İnceleme tarihi itibarıyla yapıda olaya bağlı herhangi bir hasar gözlenmemiştir.');
    const ara=p.length;
    const izle = 'Olayın meydana geldiği yamacın topografik, morfolojik ve jeolojik yapısı dikkate alındığında';
    p.push(...({
      'NAKİL': [`Mevcut durum ve yapılan incelemeler dikkate alındığında, ${ait} binanın ${say} can ve mal güvenliğinin sağlanması amacıyla ${olurYazi(d)} kapsamında boşaltılarak güvenli bir alana **nakledilmesi** gerektiği kanaatine varılmıştır.`, `Olayın etki alanına göre sınırları belirlenen alan için ${AMB}`],
      'Kontrol Etütleri Programı': [`${izle}, konutun durumunun takip edilmesi gerektiği değerlendirilmiş olup bahsi geçen konutun Valiliğimizce (İl Afet ve Acil Durum Müdürlüğü) **Kontrol Etütleri Programı** kapsamında izlenmesi uygun görülmüştür.`],
      'Önlem': [`${izle}, konutun güvenliğine yönelik **önlem** alınması gerektiği kanaatine varılmıştır. Önlem çalışmalarının ${olurYazi(d)} kapsamında yaptırılması gerekmektedir.`],
      'Jeolojik-Jeoteknik Etüt': [`${izle}, alanda şev stabilite analizlerini içeren **jeolojik-jeoteknik etüt** çalışmalarının yaptırılarak önlem alınması veya nakil kararı verilmesi yönünde nihai değerlendirmenin yapılması uygun görülmüştür. Yapılacak çalışmaların ${olurYazi(d)} kapsamında yaptırılması gerekmektedir.`],
      'İlgili vatandaş tarafından şev düzenlemesi': ['İnceleme tarihi itibarıyla meydana gelen olayın konutta nakil gerektirecek ölçüde bir etkisi bulunmamaktadır. Olayın ilerlemesini önlemek amacıyla konut sahiplerince arazide şev düzenlemesi yapılması ve gerekli su drenaj hatlarının yaptırılması gerekmektedir.'],
      'Konuta etkili bir olay yok': ['İnceleme tarihi itibarıyla konutu etkileyen bir afet olayı bulunmadığı kanaatine varılmıştır.'],
      'Meydana gelen olay konuta etkili değil': ['İnceleme tarihi itibarıyla meydana gelen olayın konut üzerinde doğrudan bir etkisinin bulunmadığı kanaatine varılmıştır.'],
      'Afet olayı gözlemlenmedi': ['İnceleme tarihi itibarıyla konutun bulunduğu alanda herhangi bir doğal afet olayına rastlanılmamıştır.']
    }[j.karar] || ['[Bu bina için karar seçilmemiş.]']));
    const bilinen=new Set();
    for(const s of [...ortak,...p])KALIP.tek(s.replace(/\*\*/g,''),bilinen);
    const temiz=l=>l.map(s=>KALIP.tek(s,bilinen)).filter(Boolean);
    return [...p.slice(0,ara),...temiz(bulgu),...p.slice(ara),...temiz(oneri)];
  }
  function binaParagraflari(b,i,d,ortak) {
    const {hasar,saha,oneri}=ortak.binalar[i];
    const bol=s=>s.split(/\n+/).filter(Boolean);
    const j={...b.jer,hasarNot:hasar};
    if(b.jer.hasarNot.trim() && !hasar && j.hasar!=='Hasarlı') j.hasar='';
    return binaMetni({...b,jer:j},d,bol(saha),bol(oneri),[ortak.not,ortak.ek]);
  }
  const nokta = s => { const t = s.trim(); return /[.!?…]$/.test(t) ? t : t + '.'; };

  // d.etutler: rapora girecek etütler. Bina, konut ve karar toplamları buradan hesaplanır.
  function duz(d) {
    const l = [], sayac = {};
    for (const k of d.etutler) k.binalar.forEach((b, i) => {
      const ek1 = ['NAKİL', 'Kontrol Etütleri Programı', 'Önlem', 'Jeolojik-Jeoteknik Etüt'].includes(b.jer.karar);
      l.push({ k, b, i, koy: k.koy, konut: binaKonut(b), karar: b.jer.karar, no: ek1 ? sayac[k.koy] = (sayac[k.koy] || 0) + 1 : null });
    });
    return l;
  }
  const topla = (l, ...kararlar) => { const x = l.filter(y => kararlar.includes(y.karar)); return { bina: x.length, konut: x.reduce((n, y) => n + y.konut, 0), l: x }; };
  function sonuc(d, l) {
    const koyler = d.koyler, yer = `${baslik(d.ilce)} ilçesi ${yerler(koyler)}`, afet = kucuk(ve(d.afet)) || '[afet türü]', p = [];
    const n = topla(l, 'NAKİL'), kep = topla(l, 'Kontrol Etütleri Programı'), on = topla(l, 'Önlem'), jeo = topla(l, 'Jeolojik-Jeoteknik Etüt'), sev = topla(l, 'İlgili vatandaş tarafından şev düzenlemesi'), yok = topla(l, ...KARAR.slice(5));
    const olur = olurYazi(d), say = x => `${x.bina} bina${x.bina ? `nın (${x.konut} konut)` : ''}`;
    const giris = `Rize ili ${yer} meydana gelen ${afet} olayları ${d.olurTarih || d.olurSayi || n.bina || kep.bina || on.bina || jeo.bina ? olur + ' kapsamında' : '7269 sayılı Kanun çerçevesinde'} incelenmiş olup aşağıdaki sonuçlara ulaşılmıştır.`;
    p.push(`${yer} meydana gelen olaylar ile ilgili ${d.etutler.length} lokasyonda ${say(topla(l, ...KARAR, ''))} durumu incelenmiştir.`);
    if (n.bina) p.push(`Meydana gelen olaylar neticesinde toplam ${n.bina} bina ${n.konut} konutun can ve mal güvenliği açısından boşaltılarak ${olur} kapsamında nakledilmesine karar verilmiştir.`, `Nakline karar verilen konutlar ile ilgili hak sahipliği işlemlerinin aynı olur kapsamında yapılması gerekmektedir.`,
      'Nakil kararı verilen binalar rapor eki haritada (EK-2) işaretlenmiş ve olayın etki alanına göre afete maruz saha sınırları tespit edilmiştir. Tespit edilen alanlar için 7269/1051 sayılı Kanunun 2. Maddesi uyarınca Afete Maruz Bölge (Yapı ve İkamete Yasaklanmış Afet Bölgesi) kararı alınması gerekmektedir.', 'Afete maruz bölge içinde kalan alanda 7269 sayılı Kanunun 14. Maddesi gereği yeniden yapılaşmaya izin verilmemesi gerekmektedir.');
    if (kep.bina) p.push(`Meydana gelen olaylar sebebiyle ${say(kep)} ${olur} kapsamında Kontrol Etütleri Programında izlenmesi uygun görülmüştür.`);
    if (on.bina) p.push(`${say(on)} güvenliğine yönelik önlem alınması ve önlem çalışmalarının ${olur} kapsamında yaptırılması gerekmektedir.`);
    if (jeo.bina) p.push(`${say(jeo)} önlem yönünden değerlendirilmesi amacıyla olayın geliştiği alanda jeolojik-jeoteknik çalışmaların ${olur} kapsamında yaptırılarak nihai kararın verilmesi gerektiği kanaatine varılmıştır.`);
    if (sev.bina) p.push(`${say(sev)} bulunduğu alanda ilgili vatandaşlarca şev düzenlemesi yapılması ve yüzey sularının drenajının sağlanması gerekmektedir.`);
    if (yok.bina) p.push(`${say(yok)} inceleme tarihi itibarıyla meydana gelen olaylardan etkilenmediği değerlendirilmiştir.`);
    if (l.some(x => x.no)) p.push(`${ve([n.bina && 'Nakil', kep.bina && 'KEP', (on.bina || jeo.bina) && 'Önlem'].filter(Boolean))} önerilen yapılara ilişkin isim listesi EK-1'de verilmiştir.`);
    return { giris, p };
  }

  // Rapor çıkmadan önce gösterilen eksikler ve tarih uyuşmazlıkları.
  function uyarilar(d) {
    const x = [], l = duz(d), n = f => l.filter(f).length;
    if (!d.etutler.length) return ['Etüt seçilmedi.'];
    const olurlu = l.some(y => y.no);
    if (n(y => !y.karar)) x.push(`${n(y => !y.karar)} binada karar seçilmemiş.`);
    if (n(y => !binaKisi(y.b).length)) x.push(`${n(y => !binaKisi(y.b).length)} binada kişi adı yok.`);
    const belirsiz=n(y=>binaKisi(y.b).some(p=>!p.mulk));
    if (belirsiz) x.push(`${belirsiz} binada mülkiyeti seçilmemiş kişi var. Malik değilse kişi penceresinden düzelt; metinde “ait” diye geçebilir.`);
    const kiraci=n(y=>y.no && !sahipler(y.b).length && binaKisi(y.b).some(p=>p.mulk==='K'));
    if (kiraci) x.push(`EK-1’de ${kiraci} binada kiracı kaydı var, malik veya hissedar kaydı yok.`);
    if (!d.afet.length) x.push('Afet türü seçilmemiş.');
    else if (d.etutler.some(k=>k.afet && !d.afet.includes(k.afet))) x.push('Bazı etütlerin afet türü raporda seçili değil.');
    if (n(y => !y.b.yapi)) x.push(`${n(y => !y.b.yapi)} binada yapı cinsi yok.`);
    if (n(y => y.no && !(y.b.jer.ada && y.b.jer.parsel))) x.push(`EK-1'e girecek ${n(y => y.no && !(y.b.jer.ada && y.b.jer.parsel))} binanın ada/parseli yok.`);
    const celiski = n(y => KARAR.indexOf(y.karar) > 4 && y.b.jer.etki === 'Malzeme konuta ulaşmış' || y.karar === 'Afet olayı gözlemlenmedi' && y.b.jer.olay.length);
    if (celiski) x.push(`${celiski} binada karar ile seçilen olay veya etki birbirini tutmuyor.`);
    const noktasiz = d.etutler.reduce((t, k) => t + SAHA.binalar(k).filter(b => !b.q).length, 0);
    if (noktasiz) x.push(`${noktasiz} binanın yeri haritada işaretlenmemiş; uydu görüntüsünde adı çıkmaz.`);
    const noktalar=d.etutler.flatMap(k=>SAHA.binalar(k));
    const tahmin=noktalar.filter(p=>p.tur==='tahmin').length;
    if(tahmin) x.push(`${tahmin} bina noktası ekip konumundan bakış yönünde 12 m ileride tahmin edildi. Haritadan doğrula.`);
    const ekip=noktalar.filter(p=>['ekip','etut'].includes(p.tur)).length;
    if(ekip) x.push(`${ekip} bina için yalnız ekip veya etüt noktası var. Haritadan doğrula.`);
    const tc = new Map(), kisiler = l.flatMap(y => binaKisi(y.b)).filter(p => p.tc);
    for (const p of kisiler) tc.set(p.tc, (tc.get(p.tc) || new Set()).add(adYaz(p.ad)));
    for (const s of tc.values()) if (s.size > 1) x.push(`${ve([...s])} için aynı T.C. kimlik no girilmiş.`);
    for (const koy of d.koyler) { const y = d.yer[koy]; if (+y?.hane && +y.nufus && +y.hane >= +y.nufus) x.push(`${yerAd(koy)}: hane sayısı (${y.hane}) nüfustan (${y.nufus}) küçük olmalı.`); if (/\[(etüt tarihi|rapor tarihi|olur tarihi|olur sayısı|kaçıncı| )\]/.test(y?.onceki || '')) x.push(`${yerAd(koy)}: önceki çalışmalarda [ ] ile boş kalan yer var.`); }
    const bosluk = d.etutler.reduce((t, k) => t + [k.not, k.ekNot, ...k.binalar.flatMap(b => [b.jer.hasarNot, b.jer.sahaNotu, b.jer.ekNot])].reduce((m, s) => m + KALIP.say(s), 0), 0);
    if (bosluk) x.push(`Saha notlarında doldurulmamış ${bosluk} boşluk var.`);
    if (!d.afetTarihi) x.push('Afetin tarihi girilmemiş.');
    if (!d.raporTarihi) x.push('Rapor tarihi girilmemiş.');
    if (!d.aydes) x.push('AYDES olay no girilmemiş.');
    if (olurlu && !(d.olurTarih && d.olurSayi)) x.push('Genel Hayata Etkililik Oluru\'nun tarihi veya sayısı eksik.');
    // Olur, etkilenen sayısı belirlendikten sonra alınabilir. Tarih sırasını yalnız afet, etüt ve rapor için denetle.
    const et = d.etutler.map(k => k.etutTarihi).filter(Boolean).sort();
    if (d.afetTarihi && et[0] && et[0] < d.afetTarihi) x.push(`Etüt tarihi (${tarih(et[0])}) afet tarihinden (${tarih(d.afetTarihi)}) önce.`);
    if (d.raporTarihi && et.length && et.at(-1) > d.raporTarihi) x.push(`Etüt tarihi (${tarih(et.at(-1))}) rapor tarihinden (${tarih(d.raporTarihi)}) sonra.`);
    for (const koy of d.koyler) if (!d.yer[koy]?.onceki?.trim()) x.push(`${yerAd(koy)}: önceki çalışmalar boş.`);
    if (d.etutler.some(k=>k._taslak)) x.push('Seçilenler arasında taslak etüt var.');
    if (!d.etutler.some(k => k.ekip.length)) x.push('Etüt ekibi seçilmemiş.');
    return x;
  }

  // GRS80, ITRF96 3 derecelik dilim, dilim orta meridyeni 42 (JER haritalarındaki 42-3).
  function tm42(enlem, boylam) {
    const a = 6378137, f = 1 / 298.257222101, e2 = f * (2 - f), r = Math.PI / 180, F = enlem * r, L = (boylam - 42) * r;
    const N = a / Math.sqrt(1 - e2 * Math.sin(F) ** 2), T = Math.tan(F) ** 2, C = e2 / (1 - e2) * Math.cos(F) ** 2, A = L * Math.cos(F);
    const M = a * ((1 - e2 / 4 - 3 * e2 ** 2 / 64 - 5 * e2 ** 3 / 256) * F - (3 * e2 / 8 + 3 * e2 ** 2 / 32 + 45 * e2 ** 3 / 1024) * Math.sin(2 * F) + (15 * e2 ** 2 / 256 + 45 * e2 ** 3 / 1024) * Math.sin(4 * F) - 35 * e2 ** 3 / 3072 * Math.sin(6 * F));
    return { y: 500000 + N * (A + (1 - T + C) * A ** 3 / 6 + (5 - 18 * T + T * T + 72 * C - 58 * e2 / (1 - e2)) * A ** 5 / 120), x: M + N * Math.tan(F) * (A * A / 2 + (5 - T + 9 * C + 4 * C * C) * A ** 4 / 24 + (61 - 58 * T + T * T) * A ** 6 / 720) };
  }

  // --- Word ---
  const { zip, xe, boyut } = RAPOR.arac;
  const kos = (s, o = {}) => String(s).split(/(\*\*.+?\*\*)/).filter(Boolean).map(t => { const k = /^\*\*.+\*\*$/.test(t); return `<w:r><w:rPr>${o.kalin || k ? '<w:b/>' : ''}${o.egik ? '<w:i/>' : ''}${o.alti ? '<w:u w:val="single"/>' : ''}${o.boy ? `<w:sz w:val="${o.boy}"/><w:szCs w:val="${o.boy}"/>` : ''}</w:rPr>` + (k ? t.slice(2, -2) : t).split('\n').map((v, i) => (i ? '<w:br/>' : '') + `<w:t xml:space="preserve">${xe(v)}</w:t>`).join('') + '</w:r>'; }).join('');
  const P = (s, o = {}) => `<w:p><w:pPr>${o.birlikte ? '<w:keepNext/>' : ''}${o.madde ? '<w:ind w:left="0" w:firstLine="709"/>' : ''}<w:spacing w:before="${o.once ?? 0}" w:after="${o.sonra ?? 100}"/>${!o.madde && o.girinti ? '<w:ind w:firstLine="709"/>' : ''}<w:jc w:val="${o.hiza || 'both'}"/></w:pPr>${kos((o.madde ? '➢ ' : '') + s, o)}</w:p>`;
  const birlikte = x => x.replace(/<w:pPr>(?!<w:keepNext\/>)/g, '<w:pPr><w:keepNext/>');
  const G = s => P(s, { girinti: true });
  const B = s => P(s, { kalin: true, alti: true, girinti: true, birlikte: true, once: 200 });
  const hucre = (v, w, o = {}) => `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/>${o.genis ? `<w:gridSpan w:val="${o.genis}"/>` : ''}${o.dikey ? '<w:textDirection w:val="btLr"/>' : ''}<w:vAlign w:val="center"/></w:tcPr>${o.ham || P(v, { hiza: o.hiza || 'left', kalin: o.kalin, boy: o.boy || 20, sonra: 0 })}</w:tc>`;
  const tablo = (gen, satirlar, o = {}) => `<w:tbl><w:tblPr><w:tblW w:w="${gen.reduce((a, b) => a + b)}" w:type="dxa"/><w:jc w:val="center"/>${o.cizgisiz ? '' : `<w:tblBorders>${['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(x => `<w:${x} w:val="single" w:sz="4" w:space="0" w:color="000000"/>`).join('')}</w:tblBorders>`}<w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="60" w:type="dxa"/><w:right w:w="60" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${gen.map(g => `<w:gridCol w:w="${g}"/>`).join('')}</w:tblGrid>${satirlar.join('')}</w:tbl>`;
  const satir = (h, o = {}) => `<w:tr><w:trPr><w:cantSplit/>${o.yuk ? `<w:trHeight w:val="${o.yuk}"/>` : ''}${o.baslik ? '<w:tblHeader/>' : ''}</w:trPr>${h.join('')}</w:tr>`;

  // d.gorseller(k) -> { uydu: Blob|null, fotolar: [{ blob, bina, yazi }] } her etüt için sırası gelince çağrılır.
  async function word(d, ilerleme) {
    const f = {}, iliski = [], g = [], l = duz(d), koyler = d.koyler, mah = koyler.every(mahalleMi);
    let gn = 0;
    async function resim(blob, enX, enY) {
      const no = ++gn, [w, h] = await boyut(blob), o = Math.min(enX / w, enY / h), cx = Math.round(w * o), cy = Math.round(h * o);
      f[`word/media/image${no}.jpg`] = new Uint8Array(await blob.arrayBuffer());
      iliski.push(`<Relationship Id="rG${no}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/image${no}.jpg"/>`);
      return `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${no}" name="Görsel ${no}"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="${no}" name="Görsel ${no}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rG${no}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`;
    }
    const orta = (ham, birlikte) => `<w:p><w:pPr>${birlikte ? '<w:keepNext/>' : ''}<w:spacing w:before="60" w:after="40"/><w:jc w:val="center"/></w:pPr>${ham}</w:p>`;
    // İkişer fotoğraf, kırpılmadan aynı yükseklikte yan yana gelir.
    async function fotolar(liste) {
      const EN = 6050000, ARA = 40000;
      for (let i = 0; i < liste.length; i += 2) {
        const cift = liste.slice(i, i + 2), oran = [];
        for (const x of cift) { const [w, h] = await boyut(x.blob); oran.push(w / h); }
        const boy = Math.min((EN - ARA) / oran.reduce((a, b) => a + b), cift.length === 1 ? 2600000 : 2400000), r = [];
        for (const x of cift) r.push(await resim(x.blob, EN, boy));
        g.push(orta(r.join('<w:r><w:rPr><w:sz w:val="8"/></w:rPr><w:t xml:space="preserve"> </w:t></w:r>')));
      }
    }

    // 1. sayfa
    const antet = ['T.C.', 'RİZE VALİLİĞİ', 'İl Afet ve Acil Durum Müdürlüğü'].map(s => P(s, { hiza: 'center', kalin: true, sonra: 0 })).join('') + P('JEOLOJİK ETÜT RAPORU', { hiza: 'center', kalin: true, once: 160, sonra: 120 });
    // Sağdaki boş hücre, başlık sayfaya ortalansın diye ve ikinci logo eklenebilsin diye durur.
    g.push(tablo([2000, 5638, 2000], [satir([hucre('', 2000, { ham: d.logo ? orta(await resim(d.logo, 1150000, 700000)) : P('') }), hucre('', 5638, { ham: antet }), hucre('', 2000)])], { cizgisiz: true }), P('', { sonra: 40 }));
    const et = d.etutler.map(k => k.etutTarihi).filter(Boolean).sort(), aralik = et.length ? tarih(et[0]) + (et.at(-1) !== et[0] ? '-' + tarih(et.at(-1)) : '') : '-';
    const belde = [...new Set(koyler.map(k => k.match(/\((.+)\)/)?.[1]).filter(Boolean))];
    const say = a => koyler.length === 1 ? d.yer[koyler[0]]?.[a] || '-' : koyler.map(k => d.yer[k]?.[a] ? `${yerAd(k)}: ${d.yer[k][a]}` : '').filter(Boolean).join('\n') || '-';
    const sol = [['İLİ', 'RİZE'], ['İLÇE', d.ilce], ...(mah ? [['BELDE', belde.join(', ') || '-']] : []), [mah ? 'MAHALLE' : 'KÖY', koyler.map(k => buyuk(yerAd(k))).join(', ')], [mah ? 'MAHALLE HANE' : 'GENEL HANE', say('hane')], [mah ? 'MAHALLE NÜFUS' : 'GENEL NÜFUS', say('nufus')]];
    const sag = [['AFETİN TÜRÜ', buyuk(d.afet.join(', ')) || '-'], ['AFETİN TARİHİ', tarih(d.afetTarihi) || '-'], ['ETÜT TARİHİ', aralik], ['RAPOR TARİHİ', tarih(d.raporTarihi) || '-'], ['AYDES OLAY NO', d.aydes || '-']];
    const G4 = [1900, 2919, 2100, 2719];
    g.push(tablo(G4, [satir([hucre('YERLEŞİM YERİ BİLGİLERİ', 4819, { genis: 2, kalin: true, hiza: 'center' }), hucre('RAPOR BİLGİLERİ', 4819, { genis: 2, kalin: true, hiza: 'center' })]),
      ...Array.from({ length: Math.max(sol.length, sag.length) }, (_, i) => satir([...(sol[i] || ['', '']), ...(sag[i] || ['', ''])].map((v, j) => hucre(v, G4[j], { kalin: j % 2 === 0, boy: 22 }))))]));
    g.push(B('1. AMAÇ VE KAPSAM:'));
    const olurlu = d.olurTarih || d.olurSayi || l.some(x => x.no), yer = `${baslik(d.ilce)} ilçesi ${yerler(koyler)}`;
    const tek = l.length === 1 ? aitlik(l[0].b) : '';
    g.push(G(tek ? `Rize ili ${yer} ${tek} konutun, ${olurlu ? olurYazi(d) + ' kapsamında' : '7269 sayılı Afetler Kanunu çerçevesinde'} mahallinde incelenmesi.` : `Rize ili ${yer} meydana gelen ${kucuk(ve(d.afet)) || '[afet türü]'} olaylarının ${olurlu ? olurYazi(d) + ' kapsamında' : '7269 sayılı Afetler Kanunu çerçevesinde'} incelenmesi.`));
    g.push(B('2. ÖNCEKİ ÇALIŞMALAR:'));
    koyler.forEach((k, i) => {
      if (koyler.length > 1) g.push(P(`2.${i + 1}. ${yerAd(k)}${mah ? ' Mahallesi' : ' Köyü'}`, { kalin: true, egik: true, girinti: true, birlikte: true, once: 120 }));
      const o = d.yer[k]?.onceki?.trim();
      for (const s of o ? o.split(/\n+/) : ['[Önceki çalışmalar girilmemiş.]']) if (s.trim()) g.push(G(s.trim()));
    });
    g.push(B('3. AFET DURUMU:'));
    let no = 0, eksik = 0, sonKoy = null;
    for (const k of d.etutler) {
      ilerleme?.(k);
      if (koyler.length > 1 && k.koy !== sonKoy) g.push(P(yerAd(k.koy) + (mah ? ' Mahallesi' : ' Köyü'), { kalin: true, egik: true, alti: true, birlikte: true, once: 160 }));
      sonKoy = k.koy;
      const r = await d.gorseller(k); eksik += r.eksik || 0;
      const satirlar = s => String(s || '').split(/\n+/).map(x => x.trim()).filter(Boolean);
      const cok = k.binalar.length > 1, ortak = RAPOR.notlar(k);
      if (cok && (ortak.not || ortak.ek)) {
        g.push(P(`${d.etutler.indexOf(k) + 1}. inceleme alanı (${k.binalar.length} bina)`, { kalin: true, birlikte: true, once: 140 }));
        for (const s of satirlar(ortak.not)) g.push(G(s));
      }
      for (const [i, b] of k.binalar.entries()) {
        binaParagraflari(b,i,d,ortak).forEach((s,n)=>g.push(G((n?'':`**3.${++no}.** `)+s)));
        await fotolar(r.fotolar.filter(x => (x.bina ?? 0) === i));
        if (!i && r.uydu) g.push(orta(await resim(r.uydu, 4560000, 3420000)));
      }
      if (cok && ortak.ek) {
        g.push(P('İnceleme alanına ilişkin ortak öneriler', { kalin: true, birlikte: true }));
        for (const s of satirlar(ortak.ek)) g.push(G(s));
      }
    }
    // Özet çizelge
    g.push(P('İNCELENEN BİNA BİLGİLERİNE AİT ÖZET ÇİZELGE', { hiza: 'center', kalin: true, birlikte: true, once: 200 }));
    const G5 = [700, 3100, 1500, 2700, 1638]; let sira = 0;
    g.push(tablo(G5, [satir(['Sıra No', 'Adı Soyadı', 'Baba Adı', 'Açıklama', 'Konum'].map((v, i) => hucre(v, G5[i], { kalin: true, hiza: 'center' })), { baslik: true }),
      ...l.flatMap(x => (binaKisi(x.b).length ? binaKisi(x.b) : [{ ad: '' }]).map(p => satir([String(++sira), p.ad ? kisiEtiket(p) : '[isim girilmemiş]', p.baba ? adYaz(p.baba) : '', x.karar || '[seçilmemiş]', yerAd(x.koy) + (mahalleMi(x.koy) ? ' Mah.' : '')].map((v, i) => hucre(v, G5[i], { hiza: i === 1 ? 'left' : 'center' })))))]));
    g.push(B('4. SONUÇ VE ÖNERİLER:'));
    const s = sonuc(d, l); g.push(G(s.giris)); for (const m of s.p) g.push(P(m, { madde: true }));
    // İmza ve onay: ekip ve onay tablosu sayfa sonunda bölünmez, sığmazsa birlikte sonraki sayfaya geçer.
    const im = [];
    const ekip = [...new Set(d.etutler.flatMap(k => k.ekip))];
    im.push(P('', { sonra: 300 }));
    for (let i = 0; i < ekip.length; i += 3) { const x = ekip.slice(i, i + 3), uz = x.map(a => Math.max(16, adYaz(a).length)), top = uz.reduce((a, b) => a + b), gw = uz.map(u => Math.floor(9638 * u / top)); im.push(tablo(gw, [satir(x.map((a, n) => hucre(`\n\n${adYaz(a)}\n${(d.unvan[a] || '').replace(/ mühendisi$/i, ' Müh.')}`, gw[n], { hiza: 'center', boy: 20 })))], { cizgisiz: true })); }
    im.push(P('', { sonra: 300 }));
    const G0 = [1700, 4238, 1850, 1850], yil = (d.raporTarihi || '').slice(0, 4) || '20..';
    im.push(tablo(G0, [satir([hucre('T.C.\nRİZE VALİLİĞİ\nİL AFET VE ACİL DURUM MÜDÜRLÜĞÜ', 9638, { genis: 4, hiza: 'center', boy: 22 })]),
      satir(['', 'ADI SOYADI – ÜNVANI', 'TARİH', 'İMZA'].map((v, i) => hucre(v, G0[i], { hiza: 'center', boy: 22 }))),
      satir(['İNCELEME ve TASVİP', `${bos(d.subeAd, 'şube müdürü')}\n${d.subeUnvan || ''}`, `.../.../${yil}`, ''].map((v, i) => hucre(v, G0[i], { hiza: 'center', boy: 22 })), { yuk: 1100 }),
      satir([hucre(`\nTASDİK OLUNUR\n\n.../.../${yil}\n\n\n${bos(d.mudurAd, 'il müdürü')}\n${d.mudurUnvan || ''}`, 9638, { genis: 4, hiza: 'center', boy: 22 })])]));
    const son = im.length - 1;
    g.push(...im.map((x, i) => i < son ? birlikte(x) : x.replace(/<w:tr>.*?<\/w:tr>/gs, (t, yer) => x.indexOf('<w:tr>', yer + 1) < 0 ? t : birlikte(t))));
    const kenar = 'w:header="500" w:footer="500" w:gutter="0"/><w:pgNumType/>';
    const ref = '<w:footerReference w:type="default" r:id="rAlt"/>';
    const dikey = `<w:sectPr>${ref}<w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" ${kenar}</w:sectPr>`;
    const yatay = `<w:sectPr>${ref}<w:pgSz w:w="16838" w:h="11906" w:orient="landscape"/><w:pgMar w:top="850" w:right="700" w:bottom="850" w:left="700" ${kenar}</w:sectPr>`;
    // EK-1 ve bina noktaları
    const ek = l.filter(x => x.no);
    if (ek.length) {
      g.push(`<w:p><w:pPr>${dikey}</w:pPr></w:p>`);
      const G1 = [500, 500, 520, 960, 900, 1000, 560, 560, 620, 1190, 1300, 1350, 1000, 620, 700, 700, 520, 950, 988];
      const H1 = ['SIRA NO', 'BİNA NO', 'KAT ADEDİ', 'YAPIYA AİT AÇIKLAMALAR', 'HASARA AİT AÇIKLAMALAR', 'YAPI KOORDİNATLARI ADA-PARSEL BİLGİLERİ', 'HARİTADAKİ NUMARASI', 'KAT-KAPI NO', 'KAT TİPİ: BODRUM (B) ZEMİN (Z) DİĞER (D)', 'T.C. KİMLİK NO', 'ADI', 'SOYADI', 'BABA ADI', 'DOĞUM YILI', 'MÜLKİYET DURUMU: HİSSELİ (H) KİRACI (K) MAL SAHİBİ (M)', 'KULLANIM AMACI: AHIR (A) DEPO (D) KONUT (K) METRUK (M) RESMİ (R) SAMANLIK (S) TİCARETHANE (T)', 'CAN KAYBI SAYISI', 'DEĞERLENDİRME NAKİL-ÖNLEM', 'AÇIKLAMALAR'];
      const KISA = { 'NAKİL': 'NAKİL', 'Kontrol Etütleri Programı': 'KEP', 'Önlem': 'ÖNLEM', 'Jeolojik-Jeoteknik Etüt': 'ÖNLEM' };
      koyler.filter(k => ek.some(x => x.koy === k)).forEach((koy, n) => {
        if (n) g.push('<w:p><w:r><w:br w:type="page"/></w:r></w:p>');
        const tur = [...new Set(ek.filter(x => x.koy === koy).map(x => KISA[x.karar]))];
        g.push(P(`EK-1: ${tur.join('/')} ÖNERİLEN YAPILARA İLİŞKİN İSİM LİSTESİ`, { kalin: true, sonra: 0 }), P(`İLİ: RİZE\nİLÇESİ: ${d.ilce}\n${mahalleMi(koy) ? 'MAHALLESİ' : 'KÖYÜ'}: ${buyuk(yerAd(koy))}`, { kalin: true, hiza: 'left' }));
        let sn = 0;
        const sat = ek.filter(x => x.koy === koy).flatMap(x => {
          const kk = x.b.katlar.flatMap(kat => kat.kisiler.filter(p => p.ad).map(p => ({ p, kat })));
          return (kk.length ? kk : [{ p: { ad: '[isim girilmemiş]' }, kat: null }]).map(({ p, kat }) => {
            const [ad, soy] = p.ad.startsWith('[') ? [p.ad, ''] : soyAyir(p.ad);
            return satir([++sn, x.no, x.b.katlar.length, x.b.yapi || '', x.b.jer.hasar, x.b.jer.ada || x.b.jer.parsel ? `${x.b.jer.ada || '-'}/${x.b.jer.parsel || '-'}` : '', x.no, '', kat ? kat.no < 0 ? 'B' : kat.no ? 'D' : 'Z' : '', d.tc ? p.tc || '' : '', ad, soy, p.baba ? adYaz(p.baba) : '', p.dogum || '', p.mulk || '', p.amac || '', p.can || '-', KISA[x.karar], x.karar === 'Jeolojik-Jeoteknik Etüt' ? 'Jeolojik-jeoteknik etüt' : ''].map((v, i) => hucre(String(v), G1[i], { hiza: 'center', boy: 16 })));
          });
        });
        g.push(tablo(G1, [satir(H1.map((v, i) => hucre(v, G1[i], { dikey: ![9, 10, 11, 12].includes(i), kalin: true, hiza: 'center', boy: 14 })), { baslik: true, yuk: 2700 }), ...sat]));
      });
      g.push('<w:p><w:r><w:br w:type="page"/></w:r></w:p>', P('EK-2: HARİTA İÇİN BİNA NOKTALARI (YAKLAŞIK)', { kalin: true }), P('Harita, harita mühendisi tarafından 1/1000 ölçekli hâlihazır üzerine çizilecektir. Noktaların kaynağı tabloda belirtilmiştir. Yaklaşık konumlar ölçü yerine geçmez.'));
      const G2 = [900, 4700, 2300, 2000, 2000, 2600];
      g.push(tablo(G2, [satir(['No', 'İlgili kişiler', 'Yer', 'Y (ITRF96 42-3)', 'X (ITRF96 42-3)', 'Kaynak'].map((v, i) => hucre(v, G2[i], { kalin: true, hiza: 'center' })), { baslik: true }), ...ek.map(x => {
        const q = SAHA.binalar(x.k)[x.i].q, t = q && tm42(q.enlem, q.boylam);
        return satir([String(x.no), binaKisi(x.b).map(kisiEtiket).join(', '), yerAd(x.koy), t ? t.y.toFixed(1) : '-', t ? t.x.toFixed(1) : '-', SAHA.binalar(x.k)[x.i].kaynak].map((v, i) => hucre(v, G2[i], { hiza: i === 1 ? 'left' : 'center' })));
      })]));
    }
    const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"', X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', T = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/', C = 'application/vnd.openxmlformats-officedocument.wordprocessingml.';
    f['word/document.xml'] = `${X}<w:document ${NS}><w:body>${g.join('')}<w:p/>${ek.length ? yatay : dikey}</w:body></w:document>`;
    f['word/styles.xml'] = `${X}<w:styles ${NS}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:eastAsia="Times New Roman" w:cs="Times New Roman"/><w:sz w:val="24"/><w:szCs w:val="24"/><w:lang w:val="tr-TR"/></w:rPr></w:rPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style></w:styles>`;
    f['word/footer1.xml'] = `${X}<w:ftr ${NS}><w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> PAGE </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:t>1</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r></w:p></w:ftr>`;
    f['word/_rels/document.xml.rels'] = `${X}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rS" Type="${T}styles" Target="styles.xml"/><Relationship Id="rAlt" Type="${T}footer" Target="footer1.xml"/>${iliski.join('')}</Relationships>`;
    f['_rels/.rels'] = `${X}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="r1" Type="${T}officeDocument" Target="word/document.xml"/></Relationships>`;
    f['[Content_Types].xml'] = `${X}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="jpg" ContentType="image/jpeg"/><Override PartName="/word/document.xml" ContentType="${C}document.main+xml"/><Override PartName="/word/styles.xml" ContentType="${C}styles+xml"/><Override PartName="/word/footer1.xml" ContentType="${C}footer+xml"/></Types>`;
    return { blob: zip(f), eksik };
  }
  function kml(d) {
    const l = duz(d), nk = q => q.map(p => p.map(v => v.toFixed(7)).join(',') + ',0').join(' ');
    return '<?xml version="1.0" encoding="UTF-8"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>JER bina noktaları (yaklaşık)</name><Style id="c"><LineStyle><color>ff0000ff</color><width>3</width></LineStyle></Style>' +
      l.map(x => { const q = SAHA.binalar(x.k)[x.i].q; return q ? `<Placemark><name>${xe(`${x.no ? x.no + '. ' : ''}${binaKisi(x.b).map(kisiEtiket).join(', ') || 'Bina'}`)}</name><description>${xe(`${yerAd(x.koy)} - ${x.karar || 'karar yok'} · ${SAHA.binalar(x.k)[x.i].kaynak}`)}</description><Point><coordinates>${q.boylam.toFixed(7)},${q.enlem.toFixed(7)},0</coordinates></Point></Placemark>` : ''; }).join('') +
      d.etutler.flatMap(k => k.cizgiler || []).map(c => `<Placemark><name>Ekibin çizimi (yaklaşık)</name><styleUrl>#c</styleUrl><LineString><coordinates>${nk(c)}</coordinates></LineString></Placemark>`).join('') + '</Document></kml>';
  }

  // --- Eski JER'in metninden önceki çalışmaları alma ---
  const BAS2 = /^\W*2\s*[.,]?\s*[ÖO]NCEK[İI]\s+[ÇC]ALI[ŞS]MALAR/im, BAS3 = /^\W*3\s*[.,]?\s*AFET\s+DURUMU/im, BAS4 = /^\W*4\s*[.,]?\s*SONU[ÇC]\s+VE\s+[ÖO]NER/im;
  // Paraf ve imzadan çıkan anlamsız kısa satırlar atılır, satırlar paragrafta birleştirilir.
  function paragraflar(t) {
    const p = [];
    let acik = false;
    for (const s of t.split('\n').map(x => x.trim())) {
      if (!s) { acik = false; continue; }
      const kelime = s.match(/\p{L}{4,}/gu) || [], sayisal = /\d{2}\.\d{2}\.\d{4}|\d{3,}/.test(s);
      if (!kelime.some(k => /[aeıioöuü]/i.test(k) && k.slice(1) !== buyuk(k.slice(1))) && !sayisal && !/^\W*2\s*[.,]\s*\d/.test(s)) continue;
      if (/^\d{1,3}$/.test(s)) continue;
      const devam = p.length && (acik || /^["'’‘“”]*\s?\p{Ll}/u.test(s) || !/[.:!?)"”]$/.test(p.at(-1))) && !/^\W*2\s*[.,]\s*\d/.test(s) && !/^\W*2\s*[.,]\s*\d+\s*[.,]?.{0,40}$/.test(p.at(-1));
      if (devam) p[p.length - 1] = p.at(-1).replace(/-$/, '') + (/-$/.test(p.at(-1)) ? '' : ' ') + s; else p.push(s);
      acik = true;
    }
    return p.map(s => s.replace(/ {2,}/g, ' ').replace(/[“”]/g, '"').replace(/[’‘]/g, "'"));
  }
  const TARIH=String.raw`(\d{1,2})\s*[.,/]\s*(\d{1,2})\s*[.,/]\s*(\d{4})(?!\d)`;
  function iso(m) {
    if(!m)return '';
    const t=`${m[3]}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`;
    return Number.isFinite(Date.parse(t)) && new Date(t).toISOString().slice(0,10)===t ? t : '';
  }
  function kapak(metin) {
    const bas=buyuk(metin || '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ');
    const bul=ad=>bas.match(new RegExp(ad+String.raw`\s*TARIH[I]?[ I|:;.,—–-]{0,12}`+TARIH));
    const m=bul('ETUT'), etut=iso(m), rapor=iso(bul('RAPOR(?: AR)?'));
    const aralik=etut && bas.slice(m.index+m[0].length).match(new RegExp(String.raw`^\s*[-–—]\s*`+TARIH));
    const bitis=iso(aralik);
    return {etut,etutSon:bitis>etut?bitis:'',rapor};
  }
  // Metni yalnız sonuç bölümünde ve cümle sınırları içinde tara. Bir konut sayısı iki
  // karara atanmaz. Koşullu, olumsuz ya da birbiriyle çelişen ifadeleri sayıya çevirme.
  function kararOku(son) {
    const parcalar=son.replace(/^\s*4\s*[.,]?\s*SONU[ÇC]\s+VE\s+[ÖO]NER[İI]LER\s*[:.]?/i,'')
      .split(/\n\s*(?:[>➢•►●▪]|[-–]\s+)|[➢•►]|(?<=[.!?])(?<!\d\.)\s+(?=[^\d]|\d{1,4}\s+(?:bina|konut))/u)
      .map(s=>s.replace(/\s+/g,' ').replace(/^[>:\s]+/,'').trim()).filter(Boolean);
    const adet={nakil:new Map(),kep:new Map()}, oneriler=[], dayanak=[];
    for(const asıl of parcalar){
      const s=kucuk(asıl).replace(/i\u0307/g,'i');
      if(/(?<!\p{L})ek\s*[-–]?\s*1\b|isim listesi|hak sahipli[ğg]i|rapor eki harita/u.test(s))continue;
      const jeo=/jeo(?:lojik\s*[-–/ ]\s*(?:ve\s+)?jeo)?teknik|jeolojik\s+(?:etü[tde]|çalışma)|şev stabilite analizi/.test(s);
      const onlem=/önlem|istinat (?:duvar|yapı)|şev (?:düzenle|ıslah)|drenaj (?:sistem|hatt|kanal)|koruma duvar/.test(s);
      const oner=/öneril|uygun görül|uygun bulun|gerekm|gerekti|karar[ıi]? veril|yaptırıl|alınması|yapılması|değerlendirilme|kanaatine varıl|iptal edil|vazgeçil|gerek görül/.test(s);
      if((jeo||onlem) && oner && !oneriler.some(o=>o.metin===asıl)){
        oneriler.push({tur:jeo?'Jeolojik-jeoteknik etüt':'Önlem',metin:asıl});
      }
      const kararlar=[...s.matchAll(/nakled[\p{L}]*|nakli(?:ne|nin|ni)?(?!\p{L})|nakil(?:leri|lerine)?(?!\p{L})|kontrol\s+et[üu](?:t|d)[\p{L}]*|(?<!\p{L})k\.?\s*e\.?\s*p(?:['’][\p{L}]+)?(?!\p{L})/gu)];
      if(!kararlar.length)continue;
      if(!dayanak.includes(asıl))dayanak.push(asıl);
      if(!oner || /görülme|bulunma|yok(?:tur)?\b|gerekme(?!ktedir)|gerektirme|verilme(?:di|miş|mesi)|yer olmadığı|uygun bulunma|önerilmem|uygun değerlendirilmeme|verilmem|nakledilmem|olmadı|değil|iptal|vazgeç|ya da|veya|halinde|hâlinde|durumunda|takdirde|önerilme(?:miş|di)|nakledilme(?:di|miş)|gerektiğinde|karar verilerek değerlendiril|nihai karar/.test(s))continue;
      let sonIndex=0;
      for(const m of kararlar) {
        const kesit=s.slice(sonIndex,m.index); sonIndex=m.index+m[0].length;
        const sayilar=[...kesit.matchAll(/(?<![\p{L}\d./,-])(\d{1,5})\s*(?:ayrı\s+|adet\s+)?konut[\p{L}]*/gu)];
        if(sayilar.length!==1)continue;
        const sayi=sayilar[0][1];
        if(!+sayi)continue;
        adet[m[0].startsWith('nak')?'nakil':'kep'].set(s.slice(0,m.index),sayi);
      }
    }
    const tek=x=>x.size===1?[...x.values()][0]:'';
    return {nakil:tek(adet.nakil),kep:tek(adet.kep),oneriler,dayanak};
  }
  function oku(metin,tablo='',word=false) {
    const a = metin.match(BAS2), b = metin.match(BAS3), c = metin.match(BAS4);
    if (!a || !b || b.index < a.index) return null;
    const ham=metin.slice(a.index+a[0].length,b.index).replace(/^\s*[:.]?\s*/,'');
    const p=word ? ham.split(/\n+/).map(s=>s.trim()).filter(Boolean) : paragraflar(ham), bolum=[];
    for (const s of p) { const m = s.match(/^\W*2\s*[.,]\s*\d+\s*[.,]?\s*(.{2,40}?)\s*(Mahalles[İiI]|Mah\.?|K[öo]y[üu])?\s*:?$/i); if (m) bolum.push({ ad: m[1].trim(), p: [] }); else { if (!bolum.length) bolum.push({ ad: '', p: [] }); bolum.at(-1).p.push(s); } }
    const bas=metin.slice(0,a.index), son=c && c.index>b.index ? metin.slice(c.index).split(/^\s*(?:TASD[İI]K OLUNUR|[İI]NCELEME [Vv][Ee] TASV[İI]P|EK\s*[-–]?\s*1\s*[:.])/im)[0] : '';
    const dis=(bas+' '+son).replace(/\s+/g,' ');
    const cokYer=bolum.length>1 || /mahallelerinde|köylerinde|mahalleleri ve|köyleri ve/.test(kucuk(bas));
    const olurlar=new Map();
    const oRe=new RegExp(TARIH+String.raw`\s*tarih(?:li)?\s*ve\s*(\d{5,10})\s*say[ıi]l[ıi]\s*["“”'’]?\s*Genel\s+Hayata\s+Etkili(?:lik|\s+Afet\s+B[öo]lgesi)\s+Olur`,'gi');
    for(const m of dis.matchAll(oRe)){
      const t=iso(m); if(!t)continue;
      const ad=/afet bölgesi/i.test(m[0])?'Genel Hayata Etkili Afet Bölgesi Oluru':'Genel Hayata Etkililik Oluru';
      const k=t+'|'+m[4]; if(!olurlar.has(k))olurlar.set(k,{olurTarih:t,olurSayi:m[4],olurAd:ad});
    }
    const olur=olurlar.size===1?[...olurlar.values()][0]:{olurTarih:'',olurSayi:'',olurAd:''};
    const ilk=kapak(bas), ek=kapak(tablo), tarihler={etut:ilk.etut||ek.etut,rapor:ilk.rapor||ek.rapor,etutSon:ilk.etutSon||(!ilk.etut||ilk.etut===ek.etut?ek.etutSon:'')};
    return {bolum:bolum.map(x=>({ad:x.ad,metin:x.p.join('\n')})),...tarihler,...olur,cokYer,sonucVar:!!son,...kararOku(son)};
  }
  const SIRA = ['birinci', 'ikinci', 'üçüncü', 'dördüncü', 'beşinci', 'altıncı', 'yedinci', 'sekizinci', 'dokuzuncu', 'onuncu', 'on birinci', 'on ikinci', 'on üçüncü', 'on dördüncü', 'on beşinci'];
  // Bir önceki etüdün kaçıncı olduğu metinde yazıyorsa yeni sıra ondan bulunur.
  function sira(metin) {
    const k = kucuk(metin);
    let n = /\bilk (etüt|inceleme)/.test(k) ? 1 : 0;
    SIRA.forEach((s, i) => { if (new RegExp(`(^|[^\\p{L}])${s} etüt`, 'u').test(k)) n = Math.max(n, i + 1); });
    return n ? SIRA[n] || '' : '';
  }
  // Boş değer bilinmeyen bilgidir. Özeti yalnız doğrulanan alanlarla kur.
  function sonCumle(koy,onceki,r,sayi) {
    const x=[],p=[],n=String(sayi.nakil??'').trim(),kep=String(sayi.kep??'').trim();
    const say=v=>/^\d{1,5}$/.test(v) && Number(v)>0;
    const s=sira(onceki), yer=koy && koy!=='[yer]' ? yerler([koy])+' ' : '';
    const gun=tarih(r.etut),bitis=tarih(r.etutSon),rapor=tarih(r.rapor);
    if(gun) {
      const zaman=bitis && bitis!==gun ? `${gun}–${bitis} tarihleri arasında` : `${gun} tarihinde`;
      p.push(`${yer}${s?s+' ':''}etüt ${zaman} yapılmış`+(rapor?` olup ${rapor} tarihli jeolojik etüt raporu hazırlanmıştır.`:'tır.'));
    } else if(rapor)p.push(`${yer}${rapor} tarihli jeolojik etüt raporu düzenlenmiştir.`);
    if(say(n))x.push(`${n} konutun nakledilmesi`);
    if(say(kep))x.push(`${kep} konutun ${say(n)?'ise ':''}Kontrol Etütleri Programında izlenmesi`);
    if(x.length) {
      const olur=r.olurTarih && r.olurSayi ? `${tarih(r.olurTarih)} tarih ve ${r.olurSayi} sayılı ${r.olurAd||'Olur'} kapsamında ` : '';
      p.push(`${rapor?'Bahsi geçen raporda':'Raporda'} ${olur}${ve(x)} uygun görülmüştür.`);
    }
    if(sayi.ek?.trim())p.push(sayi.ek.trim());
    return p.join(' ');
  }
  return { KARAR, SEC, OLAY, MULK, AMAC, BAS3, BAS4, bina, kisi, adYaz, yonelme, adlar, sahipler, aitlik, etiket, mahalleMi, yerAd, tarih, binaMetni, binaParagraflari, uyarilar, word, kml, tm42, kapak, oku, sira, sonCumle, duz };
})();
