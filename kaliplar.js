// Saha notu için hazır kalıplar. Bu dosya herkese açık depoda durur: isim, tarih, sayı ve T.C. kimlik no yazılmaz.
// [a/b/c] dokunarak seçilen, [kaç] gibi tek kelime ise yazılan boşluktur.
window.KALIPLAR = [
  { ad: 'Konum', l: [
    'Konut, mahalle yolunun [üst/alt] kotunda, yola cepheli olarak konumlanmıştır.',
    'Konut, yamacın [topuk/orta/sırt] kısmında, arkasındaki şeve oldukça yakın konumda inşa edilmiştir.',
    'Konut, inşaat aşamasında oluşturulan kazı şevine yaklaşık [kaç] metre mesafede yer almaktadır.',
    'Konut arkasında yaklaşık [kaç] metre yüksekliğinde, dike yakın eğimli bir kazı şevi bulunmaktadır.',
    'Konutun yaklaşık [kaç] metre [altından/üstünden/yanından] [mahalle yolu/köy yolu/tali yol] geçmektedir.',
    'Konutun çevresi [çaylık arazi/bitki örtüsüyle kaplı yamaç/ağaçlık alan] ile çevrilidir.',
    'Yapının yalnızca [zemin/birinci/ikinci/üçüncü] katında ikamet edildiği, diğer katların inşaat hâlinde olduğu görülmüştür.',
    'Yapının daimi ikamet amacıyla kullanılmadığı belirlenmiştir.',
    'Yapının metruk durumda olduğu ve yapıda daimi ikamet bulunmadığı belirlenmiştir.'
  ] },
  { ad: 'Heyelan', l: [
    'Aşırı yağışlara bağlı olarak konutun [arka/ön/yan/alt] kısmındaki yamaçta heyelan meydana geldiği gözlemlenmiştir.',
    'Heyelan kütlesinin konutun [arka/ön/yan] kısmına kadar ulaştığı ve [erişim merdiveninin/istinat duvarının/avlu duvarının] yıkıldığı gözlemlenmiştir.',
    'Heyelan kütlesinin yapı yönünde ilerleyerek yapıya ulaştığı ve doğrudan etki ederek yapının [bir kısmının/tamamının] yıkılmasına neden olduğu gözlemlenmiştir.',
    'Konutun [arka/ön/yan] kısmında geniş bir alanı etkileyen heyelan meydana geldiği, yamaç boyunca aşağı kotlara doğru devam eden toprak hareketi ile belirgin bir heyelan aynası oluştuğu gözlemlenmiştir.',
    'Heyelan aynasının konutun [bahçesine/avlusuna/temeline] yaklaşık [kaç] metre mesafede olduğu ve hareketin geriye doğru ilerleme ihtimalinin bulunduğu değerlendirilmiştir.',
    'Kayma ve çamur akmasının birlikte geliştiği, çamurun konutun içine dolduğu görülmüştür.',
    'Konutun, heyelanın taç kısmına yakın konumda bulunduğu görülmüştür.',
    'Kazı sırasında stabilitesi bozulan şevde gerekli önlemlerin alınmadığı, aşırı yağışların da etkisiyle şevde heyelan meydana geldiği gözlemlenmiştir.',
    'Bölgede eski tarihli duraysızlık ve heyelan izleri bulunmakla birlikte güncel bir kütle hareketine rastlanılmamıştır.'
  ] },
  { ad: 'Toprak akması', l: [
    'Konutun [arka/ön/yan/alt] kısmındaki yamaçta yüzeysel toprak akması meydana geldiği gözlemlenmiştir.',
    'Arka kısımda bulunan çaylık araziden konuta doğru lokal ölçekte toprak akması meydana geldiği tespit edilmiştir.',
    'Konutun avlu betonunun altında yüzeysel toprak akması meydana geldiği gözlemlenmiştir.',
    'Kayan malzemenin konut ile şev arasındaki boşlukta biriktiği görülmüştür.',
    'İstinat yapısının [sona erdiği noktada/alt kotunda/üst kotunda] yüzeysel toprak akması meydana geldiği gözlemlenmiştir.',
    'Yolun [üst/alt] şevinde toprak akması meydana geldiği, yolun [kısmen kapandığı/tamamen kapandığı/ulaşıma açık olduğu] görülmüştür.',
    'Yolun üst şevinden yola doğru moloz akması meydana geldiği gözlemlenmiştir.',
    'Toprak akmasının, aşırı yağışlar sonucunda zeminin suya doygun hâle gelmesi ve yüzey sularının yamaç boyunca akışa geçmesiyle ilişkili olabileceği değerlendirilmektedir.'
  ] },
  { ad: 'Çatlak, istinat', l: [
    'Yamaçta yaklaşık [kaç] metre uzunluğunda ve [kaç] cm açıklığında gerilme çatlakları geliştiği gözlemlenmiştir.',
    'Heyelanın taç kısmında hat boyunca uzanan gerilme çatlakları geliştiği gözlemlenmiştir.',
    'Konutun [arka/ön/yan] kısmındaki [taş/briket/beton] istinat duvarının [bir kısmının/tamamının] yıkıldığı tespit edilmiştir.',
    '[Taş/Briket/Beton] istinat duvarının hasar gördüğü ve devrilme noktasına geldiği görülmüştür.',
    'Konut arkasındaki şevde herhangi bir destek yapısının (istinat vb.) bulunmadığı görülmüştür.',
    'Konutun [arka/ön/yan] kısmında bulunan [taş/betonarme] istinat duvarında herhangi bir yapısal hasara rastlanılmamıştır.',
    'Alanda arazi deformasyonu veya gerilme çatlağı gibi kütle hareketine işaret eden bir belirtiye rastlanılmamıştır.'
  ] },
  { ad: 'Kaya düşmesi', l: [
    'Yapının arkasındaki yüksek eğimli şevde kırıklı ve çatlaklı kaya birimleri ile bunları örten ayrışma toprağı bulunduğu görülmüştür.',
    'Yamaçtan kopan kaya parçalarının [konuta kadar ulaştığı/avluya ulaştığı/yola düştüğü/yamaçta kaldığı] görülmüştür.',
    'Kayan toprak ve kaya parçalarının istinat duvarını aşarak yapı ile şev arasındaki avluya ulaştığı görülmüştür.',
    'Düşen kaya bloklarının yaklaşık [ebat] boyutunda olduğu ölçülmüştür.',
    'Şev yüzeyindeki kaya birimlerinin ıslak olduğu ve yamaçta yüzey suyu akışı bulunduğu tespit edilmiştir.',
    'Yamaçta kaya tutucu ağ, drenaj sistemi veya destek elemanı gibi bir mühendislik önleminin bulunmadığı gözlemlenmiştir.',
    'Yamaçta düşme potansiyeli taşıyan, askıda kaya blokları bulunduğu gözlemlenmiştir.'
  ] },
  { ad: 'Su ve dere', l: [
    'Konuta yaklaşık [kaç] metre mesafede bir dere kolu bulunmaktadır.',
    'Şevin alt kotlarından geçen dere kolunun, akarsu aşındırması yoluyla şevin taban desteğini zayıflattığı değerlendirilmektedir.',
    'Dere kolunda aşırı yağışlara bağlı taşkın meydana geldiği ve suyun [konuta/avluya/yola/tarım arazisine] ulaştığı görülmüştür.',
    'Konutun [zemin/bodrum] katına su girdiği, su yüksekliğinin yaklaşık [kaç] cm olduğu [beyan edilmiştir/görülen izlerden anlaşılmıştır].',
    'Yamaçta yoğun yüzey suyu akışı bulunduğu görülmüştür.',
    'Mahalle yolundan gelen yağmur sularının kontrolsüz şekilde [konuta/araziye] ulaştığı görülmüştür.',
    'Yol güzergâhında bordür, parapet veya su tahliye hendeğinin bulunmadığı görülmüştür.',
    'Konut çevresinde yüzey suyu drenaj hattının bulunmadığı görülmüştür.'
  ] },
  { ad: 'Yapı hasarı', l: [
    'Yapının [iç/dış] duvarlarında yaklaşık [kaç] metre uzunluğunda ve [kaç] cm açıklığında çatlaklar görülmüştür.',
    'Yapının [pencere kenarlarında/köşe birleşimlerinde/kapı üstlerinde] düşey yönlü çatlaklar geliştiği görülmüştür.',
    'Ek yapının ana yapıdan yaklaşık [kaç] cm ayrıldığı görülmüştür.',
    'Yapının [arka/ön/sağ/sol] kısmında zemin oturması meydana geldiği görülmüştür.',
    'Avlu betonunda yer yer kırılma ve ayrılmalar meydana geldiği görülmüştür.',
    'Avlu betonundaki deformasyonların, yoğun yağışlara bağlı olarak dolgu zeminde meydana gelen oturmalardan kaynaklandığı değerlendirilmiştir.',
    'Yapının [ahır/depo/garaj/ek yapı] bölümünün yıkıldığı görülmüştür.',
    'Yapının taşıyıcı sisteminde gözle görülür bir hasara rastlanılmamıştır.',
    'Olay sebebiyle yapıda herhangi bir hasar saptanmamıştır.'
  ] },
  { ad: 'Değerlendirme', l: [
    'Olayın konuta olan mesafesi dikkate alındığında, mevcut durumda konutu etkiler nitelikte olmadığı değerlendirilmiştir.',
    'Meydana gelen olayın inceleme tarihi itibarıyla konutta herhangi bir yapısal hasara neden olmadığı görülmüştür.',
    'Alanın jeolojik, morfolojik ve topoğrafik özellikleri dikkate alındığında, özellikle yoğun yağış dönemlerinde kütlesel hareket gelişme potansiyelinin bulunduğu değerlendirilmiştir.',
    'Olayın ilerlemesi hâlinde konutun temel zemininin duraylılığını olumsuz etkileyebileceği değerlendirilmektedir.',
    'Yoğun yağışlarda zemin dayanımının azalması nedeniyle mevcut hareketin ilerlemesi veya yeni kütle hareketlerinin gelişmesi riski bulunmaktadır.',
    'Alanda yapılacak kazı çalışmalarının mevcut zemin dengesini bozarak kütle hareketini artırabileceği değerlendirilmektedir.',
    'Mevcut durumun can ve mal güvenliği açısından risk oluşturduğu değerlendirilmiştir.',
    'Kazı şevi oluşturulurken yapılan kontrolsüz müdahalenin yamacın duraylılığını olumsuz etkilediği değerlendirilmiştir.'
  ] },
  { ad: 'Öneri', l: [
    'Yüzey sularının kontrolsüz şekilde zemine sızmasını önlemek amacıyla gerekli drenaj ve su tahliye düzenlemelerinin [konut sahiplerince/ilgili kurumlarca/ilgili vatandaşlar ve kurumlarca] yapılması önerilmektedir.',
    'Toprak hareketinin ilerlemesini önlemek amacıyla konut sahiplerince şev düzenlemesi yapılması ve drenaj hatlarının oluşturulması gerekmektedir.',
    'Konut güvenliğine yönelik jeolojik-jeoteknik etüt çalışmalarının konut sahiplerince yaptırılması ve önerilecek mühendislik önlemlerinin uygulanması önem arz etmektedir.',
    'Yapıda daimi ikamete başlanmadan önce jeolojik-jeoteknik etüt çalışmalarının yaptırılması ve raporda önerilecek önlemlerin konut sahiplerince uygulanması gerekmektedir.',
    'Yol şevinde gerekli teknik incelemelerin ve önleyici tedbirlerin (istinat yapısı vb.) yoldan sorumlu ilgili idarece yapılması önerilmektedir.',
    'Dere yatağının ilgili kurumlarca incelenerek gerekli tedbirlerin alınması önerilmektedir.',
    'Yoldan gelebilecek suların konutta su baskınına neden olmaması için ilgili kişi ve kurumlarca gerekli tedbirlerin alınması önerilmektedir.',
    'Mevcut olayda ilerleme gözlenmesi durumunda Müdürlüğümüze bilgi verilmesi gerekmektedir.'
  ] }
];

window.KALIP = (() => {
  const BOSLUK = /\[([^\]\n]{1,120})\]/, hepsi = new RegExp(BOSLUK, 'g');
  const say = s => (String(s || '').match(hepsi) || []).length;
  const kac = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const hal = {}; // Bina değişince alan yeniden çizilir; açık sekme burada kalır.

  // kutu: boş div, t: yazının ekleneceği textarea, sekmeler: gösterilecek kalıp başlıkları
  function kur(kutu, t, ad, sekmeler) {
    const h = hal[ad] ??= { acik: false, sekme: sekmeler[0] }, gecmis = [];
    kutu.className = 'kalip';
    kutu.innerHTML = `<details ${h.acik ? 'open' : ''}><summary>Hazır kalıplar</summary><div class="chips" role="group" aria-label="Kalıp konusu">${sekmeler.map(s => `<button type="button" class="chip" data-konu="${kac(s)}">${kac(s)}</button>`).join('')}</div><div class="kalip-liste"></div></details><div class="kalip-bosluk" hidden></div>`;
    const liste = kutu.querySelector('.kalip-liste'), serit = kutu.querySelector('.kalip-bosluk');
    const cizListe = () => {
      for (const b of kutu.querySelectorAll('[data-konu]')) b.setAttribute('aria-pressed', b.dataset.konu === h.sekme);
      liste.innerHTML = KALIPLAR.find(k => k.ad === h.sekme).l.map((s, i) => `<button type="button" data-kalip="${i}">${kac(s).replace(hepsi, (_, x) => `<i>${x.replace(/\//g, ' / ')}</i>`)}</button>`).join('');
    };
    const cizSerit = () => {
      const m = t.value.match(BOSLUK), n = say(t.value);
      serit.hidden = !m && !gecmis.length;
      if (serit.hidden) { serit.innerHTML = ''; return; }
      const geri = gecmis.length ? '<button type="button" class="btn ghost small" data-kgeri>Geri al</button>' : '';
      if (!m) { serit.innerHTML = `<div class="row"><span role="status">Nota eklendi.</span>${geri}</div>`; return; }
      const once = t.value.slice(0, m.index).split(/[.!?]\s|\n/).at(-1).replace(/^(?=.{46}).*?(?=\S*\s.{0,45}$)\S*\s/, '… '), sonra = t.value.slice(m.index + m[0].length).split('\n')[0].replace(hepsi, '…').replace(/^(.{0,40})\s.*$/, '$1 …'), sec = m[1].split('/').map(s => s.trim()).filter(Boolean);
      serit.innerHTML = `<div class="row"><span role="status">${n} boşluk kaldı</span>${geri}</div><p>${kac(once)}<b>${kac(m[1].trim() && sec.length < 2 ? m[1] : '…')}</b>${kac(sonra)}</p>` +
        (sec.length > 1 ? `<div class="chips">${sec.map(s => `<button type="button" class="chip" data-ksec="${kac(s)}">${kac(s)}</button>`).join('')}</div>`
          : `<div class="kalip-yaz"><input aria-label="${kac(m[1].trim() || 'Boşluk')}" placeholder="${kac(m[1].trim() || 'Yaz')}" autocomplete="off" ${/^kaç$/.test(m[1]) ? 'inputmode="decimal"' : ''}><button type="button" class="btn primary" data-kyaz>Yaz</button></div>`);
    };
    const yaz = s => { gecmis.push(t.value); koy(s); };
    // Elle yazmış gibi haber verilir; kaydetme işini alanın kendi dinleyicisi yapar.
    let biz = false;
    const koy = s => { t.value = s; biz = true; t.dispatchEvent(new Event('input', { bubbles: true })); biz = false; t.scrollTop = t.scrollHeight; cizSerit(); };
    const doldur = s => { if (s.trim()) yaz(t.value.replace(BOSLUK, () => s.trim())); };
    t.addEventListener('input', () => { if (!biz) { gecmis.length = 0; cizSerit(); } });
    kutu.querySelector('details').ontoggle = ev => { h.acik = ev.target.open; };
    kutu.onclick = ev => {
      const b = ev.target.closest('button'); if (!b) return;
      ev.stopPropagation();
      if (b.dataset.konu) { h.sekme = b.dataset.konu; cizListe(); }
      else if (b.dataset.kalip) yaz(t.value + (t.value && !/\s$/.test(t.value) ? ' ' : '') + KALIPLAR.find(k => k.ad === h.sekme).l[b.dataset.kalip]);
      else if (b.dataset.ksec) doldur(b.dataset.ksec);
      else if ('kyaz' in b.dataset) doldur(serit.querySelector('input').value);
      else if ('kgeri' in b.dataset) koy(gecmis.pop());
    };
    kutu.onkeydown = ev => { if (ev.key === 'Enter' && ev.target.matches('.kalip-yaz input')) { ev.preventDefault(); doldur(ev.target.value); } };
    cizListe(); cizSerit();
    return { yenile() { gecmis.length = 0; cizSerit(); } };
  }
  return { kur, say };
})();
