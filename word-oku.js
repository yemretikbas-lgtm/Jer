'use strict';
// Eski JER'ler için yalnız ana belgenin metni. Gömülü nesneler, makrolar, bağlantılar ve resimler açılmaz.
const WORD_OKU = (() => {
  const hata = s => { throw new Error(s || 'Word belgesi okunamadı. Word’de .docx olarak yeniden kaydet.'); };
  const sinir = 16 * 1024 * 1024;
  const sifre = 'Bu Word dosyası korumalı. Şifresiz bir .docx kopyası seç.';
  const utf16 = new TextDecoder('utf-16le');
  function xmlMetni(xml) {
    if (/<!DOCTYPE|<!ENTITY/i.test(xml)) hata();
    const d = new DOMParser().parseFromString(xml,'application/xml');
    if (d.getElementsByTagName('parsererror').length || d.documentElement.localName!=='document') hata();
    const ns=d.documentElement.namespaceURI;
    if(!['http://schemas.openxmlformats.org/wordprocessingml/2006/main','http://purl.oclc.org/ooxml/wordprocessingml/main'].includes(ns))hata();
    const body=d.getElementsByTagNameNS(ns,'body')[0]; if(!body)hata();
    const satirlar=[];
    // Bir sözcük birden çok biçimli parçadan oluşabilmektedir. Araya boşluk ekleme.
    const yok=new Set(['del','moveFrom','pPr','rPr','instrText','delText','object','pict','drawing','txbxContent','altChunk']);
    function gez(el,parca) {
      if(el.namespaceURI!==ns || yok.has(el.localName))return;
      if(el.localName==='t'){if(parca)parca.push(el.textContent);return;}
      if(['tab','br','cr'].includes(el.localName)){if(parca)parca.push(el.localName==='tab'?' ':'\n');return;}
      if(el.localName==='noBreakHyphen'){if(parca)parca.push('-');return;}
      const p=el.localName==='p'?[]:parca;
      for(let c=el.firstElementChild;c;c=c.nextElementSibling)gez(c,p);
      if(p!==parca) {
        const metin=p.join('').trim();
        if(metin)satirlar.push(metin);
      }
    }
    gez(body,null);
    return satirlar.join('\n');
  }
  async function docx(veri) {
    const z=await JSZip.loadAsync(veri,{createFolders:false});
    const dosya=z.file('word/document.xml');
    if(!dosya)hata('Bu dosyanın içinde Word ana belgesi bulunamadı.');
    // Büyük fotoğrafları belleğe açma. Boyut sınırı yalnız ana XML için.
    const xml=await new Promise((ok,no)=>{
      const akis=dosya.internalStream('uint8array'), d=new TextDecoder('utf-8'), parcalar=[];
      let n=0;
      akis.on('data',v=>{
        n+=v.length;
        if(n>sinir){akis.pause();no(Error('Word ana metni çok büyük. Raporun ekler olmadan kaydedilmiş bir kopyasını seç.'));return;}
        parcalar.push(d.decode(v,{stream:true}));
      }).on('error',no).on('end',()=>ok(parcalar.join('')+d.decode())).resume();
    });
    return xmlMetni(xml);
  }

  // Word 97–2003 (.doc), OLE bileşik dosyasından yalnız WordDocument ve 0/1Table akışlarını oku.
  function doc(veri) {
    const gor=v=>new DataView(v.buffer,v.byteOffset,v.byteLength);
    const u16=(v,i)=>gor(v).getUint16(i,true), u32=(v,i)=>gor(v).getUint32(i,true);
    if(veri.length<512 || u16(veri,28)!==0xfffe || ![9,12].includes(u16(veri,30)) || u16(veri,32)!==6)hata();
    const blok=2**u16(veri,30), n=Math.floor(veri.length/blok)-1;
    const sektor=i=>{
      if(!Number.isInteger(i)||i<0||i>=n)hata();
      return veri.subarray(blok*(i+1),blok*(i+2));
    };
    const fat=[],fatSay=u32(veri,44);
    if(!fatSay || fatSay>n || fatSay>Math.ceil(n/(blok/4))+2)hata();
    const okuFat=(v,offset,son)=>{
      for(let j=offset;j<son && fat.length<fatSay;j+=4){
        const s=u32(v,j);
        if(s!==0xffffffff)fat.push(sektor(s));
      }
    };
    okuFat(veri,76,512);
    let sonraki=u32(veri,68);
    for(let i=0;i<Math.min(n,u32(veri,72)) && fat.length<fatSay;i++){
      const s=sektor(sonraki); okuFat(s,0,blok-4); sonraki=u32(s,blok-4);
    }
    if(fat.length!==fatSay)hata();
    const ileri=i=>u32(fat[Math.floor(4*i/blok)],(4*i)%blok);
    function zincir(id,boy,al=sektor,gec=ileri,adim=blok) {
      if(boy>veri.length || boy<0)hata();
      const gorulen=new Set(), dizi=[];
      let toplam=0;
      while(id!==0xfffffffe && (boy===null || toplam<boy)){
        if(gorulen.has(id)||toplam>=veri.length)hata();
        gorulen.add(id);
        const parca=al(id); if(parca.length!==adim)hata();
        dizi.push(parca); toplam+=adim; id=gec(id);
      }
      if(boy!==null && toplam<boy)hata();
      const r=new Uint8Array(boy??toplam);
      dizi.forEach((p,i)=>r.set(p.subarray(0,Math.min(adim,r.length-i*adim)),i*adim));
      return r;
    }
    const dizin=zincir(u32(veri,48),null), akislar=new Map();
    let kok;
    for(let i=0;i+128<=dizin.length;i+=128){
      const tip=dizin[i+66],uz=u16(dizin,i+64);
      if(![2,5].includes(tip)||uz<2||uz>64)continue;
      const ad=utf16.decode(dizin.subarray(i,i+uz-2)), kayit={bas:u32(dizin,i+116),boy:u32(dizin,i+120)};
      if(tip===5)kok=kayit; else if(!akislar.has(ad))akislar.set(ad,kayit);
    }
    if(akislar.has('EncryptedPackage')||akislar.has('EncryptionInfo'))hata(sifre);
    let mini,miniFat;
    function akis(ad) {
      const k=akislar.get(ad); if(!k||!k.boy)hata();
      if(k.boy>=u32(veri,56))return zincir(k.bas,k.boy);
      if(!kok)hata();
      mini??=zincir(kok.bas,kok.boy);
      miniFat??=zincir(u32(veri,60),u32(veri,64)*blok);
      return zincir(k.bas,k.boy,i=>mini.subarray(i*64,i*64+64),i=>u32(miniFat,i*4),64);
    }
    const w=akis('WordDocument');
    if(u16(w,0)!==0xa5ec || u16(w,2)<0xc1)hata();
    const flags=u16(w,10); if(flags & 0x8100)hata(sifre);
    const tab=akis(flags&0x0200?'1Table':'0Table'), nMetin=u32(w,76);
    if(!nMetin || nMetin>sinir)hata();
    // Yalnız güncel metin parçalarını sırayla çöz. Eski kayıt kalıntıları ve ek akışlar taranmaz.
    const fc=u32(w,418), uzun=u32(w,422);
    if(!uzun || fc+uzun>tab.length)hata();
    let p=fc;
    while(p<fc+uzun && tab[p]===1)p+=3+u16(tab,p+1);
    if(tab[p]!==2)hata();
    const boy=u32(tab,p+1), adet=(boy-4)/12; p+=5;
    if(!Number.isInteger(adet) || adet<=0 || adet>200000 || p+boy>fc+uzun || u32(tab,p)!==0)hata();
    const tekli=new TextDecoder('windows-1254'), metin=[];
    let son=0;
    for(let i=0;i<adet && son<nMetin;i++){
      const bitis=Math.min(u32(tab,p+(i+1)*4),nMetin), uzunluk=bitis-son;
      const konum=u32(tab,p+4*(adet+1)+8*i+2), tek=!!(konum&0x40000000);
      const bas=(konum&0x3fffffff)/(tek?2:1), bit=bas+uzunluk*(tek?1:2);
      if(!Number.isInteger(bas) || uzunluk<0 || bit>w.length)hata();
      metin.push((tek?tekli:utf16).decode(w.subarray(bas,bit)));son=bitis;
    }
    if(son!==nMetin)hata();
    let cikti='', gizli=0; const alan=[];
    for(const c of metin.join('')){
      if(c==='\x13'){alan.push(true);gizli++;continue;}
      if(c==='\x14'){if(alan.at(-1)){alan[alan.length-1]=false;gizli--;}continue;}
      if(c==='\x15'){if(alan.pop())gizli--;continue;}
      if(!gizli)cikti+=c;
    }
    return cikti.replace(/[\r\x07\x0b\x0c]/g,'\n').replace(/[\x00-\x08\x0e-\x1f]/g,'').replace(/\n+/g,'\n');
  }
  // Word'de görünen başlık numaraları otomatik liste olarak kaydedilmiş olabilir.
  function duzenle(s) {
    let onceki=false, alt=0;
    return s.normalize('NFC').replace(/\u00a0/g,' ').replace(/\u00ad/g,'').split(/\r?\n/).map(satir=>{
      const t=satir.trim(),ad=t.toLocaleUpperCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/^[\s.():\d-]+|[\s.():-]+$/g,'').replace(/\s/g,'');
      if(ad==='ONCEKICALISMALAR'){onceki=true;return '2. ÖNCEKİ ÇALIŞMALAR:';}
      if(ad==='AFETDURUMU'){onceki=false;return '3. AFET DURUMU:';}
      if(ad==='SONUCVEONERILER'||ad==='SONUCLARVEONERILER'){onceki=false;return '4. SONUÇ VE ÖNERİLER:';}
      if(onceki && /^[\p{L} .()'-]{2,40}\s+(?:Mahallesi|Köyü)\s*:?$/iu.test(t) && t.split(/\s+/).length<=5)return `2.${++alt}. ${t}`;
      return t;
    }).join('\n');
  }
  async function oku(dosya) {
    const v=new Uint8Array(await dosya.arrayBuffer());
    let s;
    if(v[0]===80 && v[1]===75) s=await docx(v);
    else if([208,207,17,224,161,177,26,225].every((b,i)=>v[i]===b))s=doc(v);
    else hata('Word biçimi tanınmadı. Belgeyi Word’de .docx olarak kaydedip tekrar seç.');
    if(!s.trim())hata('Belgede okunabilir metin yok. Sayfalar taranmışsa PDF olarak yükle.');
    return duzenle(s);
  }
  return {oku};
})();
