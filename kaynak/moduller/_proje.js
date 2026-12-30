// Proje kaydet / yükle (JSON): ayarlar, kanal seçimi, motor yapılandırması, sensör yerleşimi, grafik ayarları.
// Ham veri ASLA yazılmaz; yalnız dosya adı, boyutu ve kanal listesi yazılır ve yüklemede denetlenir.
const SURUM=1,TUR='aksi-titresim-proje';
const el=(tag,props={},...kids)=>{const e=Object.assign(document.createElement(tag),props);e.append(...kids);return e};
// kaydedilen denetimler: analiz alanındaki sabit denetimler (dosya seçiciler ve dosyaya bağlı yardımcılar hariç)
const denetimler=()=>[...document.querySelectorAll('#work input[id], #work select[id], #work textarea[id]')].filter(e=>e.type!=='file'&&e.type!=='button'&&!e.closest('#modulBar, #tdv, #trk, dialog')&&!['ra','rb','man1','man2'].includes(e.id));
const kanalMi=e=>e.tagName==='SELECT'&&/^\d+$/.test(e.value)&&S.ch[+e.value]?.name===e.selectedOptions[0]?.text;
// ivme birimi ekranda çevrilmiş olabilir: kayıt ve denetim dosyadaki birimle yapılır
const dosyaBirimi=c=>c.acc&&c.orig?c.orig[0]:c.unit;
const dosyaBilgisi=()=>({ad:S.fname,boyut:S.demo?null:S.file?.size??null,degistirme:S.demo?null:S.file?.lastModified??null,ornek:!!S.demo,
  kanallar:S.ch.map(c=>({ad:c.name,birim:dosyaBirimi(c),n:c.n,dt:c.dt}))});
// çok satırlı elle devir girişi ölçüm verisi olabilir: projeye yalnız tek sabit değer yazılır
const tekSayi=t=>/^\s*\d+([.,]\d+)?\s*$/.test(t)?t.trim():'';
function topla(){
  const ayarlar={};for(const e of denetimler()){ayarlar[e.id]=e.type==='checkbox'?{c:e.checked}:kanalMi(e)?{kanal:e.selectedOptions[0].text}:{v:e.value}}
  const moduller={};for(const[id,q]of globalThis.aksiDurum){const o={};for(const[k,v]of Object.entries(q))o[k]=v&&typeof v==='object'?{kanal:v.name}:v;moduller[id]=o}
  const atlanan=['man1','man2'].filter(id=>$(id).value.trim()&&!tekSayi($(id).value));
  return{tur:TUR,surum:SURUM,kayitZamani:new Date().toISOString(),dosya:dosyaBilgisi(),referansDosya:compareData?{ad:compareData.name}:null,
    secim:{kanallar:S.on.map(c=>c.name),sel:[...S.sel],view:[...S.view],sekme:S.tab,genelBakis:!!S.cock},
    ayarlar,elleDevir:{man1:tekSayi($('man1').value),man2:tekSayi($('man2').value),kaydedilmeyen:atlanan},moduller,
    motor:globalThis.aksiMotor?JSON.parse(JSON.stringify(globalThis.aksiMotor.durum)):null,
    sensor:{type:E.type,chosen:E.chosen,flip:E.flip,rpmHide:E.rpmHide,nm:E.nm,pts:JSON.parse(JSON.stringify(E.pts))},
    grafik:globalThis.aksiGrafik?.al()||{}};
}
// proje kaydındaki dosya ile açık dosya arasındaki farklar (boş liste: uyuşuyor)
function denetle(d){
  const o=[],w=d&&typeof d==='object'?d:{},kn=Array.isArray(w.kanallar)?w.kanallar.filter(k=>k&&typeof k==='object'):[];if(!S.ch.length)return['Açık dosya yok.'];
  if(w.ad!==S.fname)o.push(`Dosya adı farklı: projede "${w.ad}", açık olan "${S.fname}".`);
  if(w.boyut!=null&&S.file&&!S.demo&&w.boyut!==S.file.size)o.push(`Dosya boyutu farklı: projede ${w.boyut} bayt, açık olan ${S.file.size} bayt.`);
  else if(w.degistirme!=null&&S.file&&!S.demo&&w.degistirme!==S.file.lastModified)o.push('Dosyanın değiştirilme zamanı farklı (kopyalanmış veya yeniden yazılmış olabilir).');
  const var_=new Map(S.ch.map(c=>[c.name,c])),eksik=[],farkli=[];
  for(const k of kn){const c=var_.get(k.ad);if(!c)eksik.push(k.ad);else if(c.n!==k.n||Math.abs(c.dt-k.dt)>k.dt*1e-9||dosyaBirimi(c)!==k.birim)farkli.push(k.ad)}
  const fazla=S.ch.filter(c=>!kn.some(k=>k.ad===c.name)).map(c=>c.name);
  if(eksik.length)o.push(`Açık dosyada olmayan kanallar: ${eksik.join(', ')}`);
  if(farkli.length)o.push(`Örnek sayısı, örnekleme hızı veya birimi farklı kanallar: ${farkli.join(', ')}`);
  if(fazla.length)o.push(`Projede olmayan kanallar: ${fazla.join(', ')}`);
  return o;
}
const degistir=e=>{e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))};
const nesne=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
async function uygula(p){
  if(!p||p.tur!==TUR||!(p.surum<=SURUM)||!nesne(p.ayarlar)||!nesne(p.secim))fail('Bu dosya bir titreşim projesi değil veya daha yeni bir sürümle kaydedilmiş.');
  if(S.busy)fail('Kanal yükleniyor, biraz sonra yeniden dene.');
  const notlar=denetle(p.dosya);
  if(p.motor&&globalThis.aksiMotor){const m=globalThis.aksiMotor,h=(()=>{try{return m.dogrula(p.motor.cfg)}catch{return['Yapılandırma okunamadı.']}})();
    if(h.length)notlar.push(`Motor yapılandırması alınmadı: ${h.join(' ')}`);
    else{Object.assign(m.durum,{cfg:p.motor.cfg,acik:!!p.motor.acik,hz:['Hz','kHz','CPM'].includes(p.motor.hz)?p.motor.hz:'Hz'});try{localStorage.aksiMotor=JSON.stringify(m.durum)}catch{}
      if($('motorAc'))$('motorAc').checked=m.durum.acik;if($('hzBirim'))$('hzBirim').value=m.durum.hz}}
  if(p.sensor&&p.sensor.pts){for(const k of['fan','shaft','own'])E.pts[k]=noktaTemiz(p.sensor.pts[k]);
    if(['fan','shaft','own'].includes(p.sensor.type))E.type=p.sensor.type;E.chosen=!!p.sensor.chosen;E.flip=!!p.sensor.flip;E.rpmHide=!!p.sensor.rpmHide;if(p.sensor.nm>=9&&p.sensor.nm<=20)E.nm=p.sensor.nm;engSave();engShow()}
  globalThis.aksiGrafik?.yukle(p.grafik);
  const izinli=new Set(denetimler().map(e=>e.id)),kayip=[],ata=(id,q)=>{ // yalnız kaydedilen denetimler yazılır
    const e=$(id);if(!e||!nesne(q))return;if(!izinli.has(id)){kayip.push(id);return}
    if('c'in q){e.checked=!!q.c;return}
    if(e.tagName==='SELECT'){
      const o=[...e.options].find(o=>'kanal'in q?o.text===q.kanal:o.value===q.v);if(o)e.value=o.value;else if(q.v!=='')kayip.push('kanal'in q?q.kanal:`${id}=${q.v}`);
    }else e.value=['string','number'].includes(typeof q.v)?q.v:'';
  };
  for(const[id,q]of Object.entries(p.ayarlar))if(!nesne(q)||!('kanal'in q))ata(id,q);
  for(const id of['theme','au','plotColor','ov'])if(p.ayarlar[id]&&$(id))degistir($(id));
  if(p.elleDevir&&(p.elleDevir.man1||p.elleDevir.man2)){$('man1').value=p.elleDevir.man1||'';$('man2').value=p.elleDevir.man2||'';$('manApply').click()}
  if(p.elleDevir?.kaydedilmeyen?.length)notlar.push('Zamana göre girilen elle devir tablosu projeye yazılmaz (ölçüm verisi sayılır): yeniden yapıştırın.');
  const ch=S.ch;
  if(ch.length){
    const istenen=new Set(Array.isArray(p.secim.kanallar)?p.secim.kanallar:[]);
    for(const c of[...S.on])if(!istenen.has(c.name))await toggle(c,false);
    for(const c of ch)if(istenen.has(c.name)&&!S.on.includes(c)){await toggle(c,true);if(ch!==S.ch)return notlar}
  }
  controls();advancedControls();
  for(const[id,q]of Object.entries(p.ayarlar))if(nesne(q)&&'kanal'in q)ata(id,q);
  globalThis.aksiDurum.clear();
  for(const[id,q]of Object.entries(p.moduller||{})){if(!MODUL.has(id)||!nesne(q)){kayip.push(id);continue}const o={};for(const[k,v]of Object.entries(q)){
    if(v&&typeof v==='object'){const c=S.ch.find(c=>c.name===v.kanal);if(c)o[k]=c;else kayip.push(v.kanal)}else o[k]=v}globalThis.aksiDurum.set(id,o)}
  if(S.ch.length&&Array.isArray(p.secim.sel)){
    const kis=(q,d)=>{if(!Array.isArray(q)||!q.slice(0,2).every(Number.isFinite)||q.length<2)return d;const[a,b]=q,x=Math.max(S.all[0],a),y=Math.min(S.all[1],b);return y>x?[x,y]:d};
    const sel=kis(p.secim.sel,null);if(sel){S.sel=sel;if(sel[0]!==p.secim.sel[0]||sel[1]!==p.secim.sel[1])notlar.push('Zaman aralığı bu kaydın sınırlarına kırpıldı.')}else notlar.push('Projedeki zaman aralığı bu kayıtta yok.');
    S.view=kis(p.secim.view||S.all,[...S.all]);
  }
  if(kayip.length)notlar.push(`Uygulanamayan kanal veya seçenekler: ${[...new Set(kayip)].join(', ')}`);
  if(p.referansDosya&&compareData?.name!==p.referansDosya.ad)notlar.push(`Referans kaydı "${p.referansDosya.ad}" projeye gömülü değildir: yeniden açın.`);
  for(const c of S.ch)c.cache=null;S.F=null;cockCache=null;Z.freq=Z.cockCamp=null;
  const sekme=p.secim.sekme,dugme=document.querySelector(`[data-nav="${String(sekme).replace(/[^\w-]/g,'')}"]`)||[...document.querySelectorAll('[role=tab]')].find(b=>b.dataset.t===sekme);
  if(p.secim.genelBakis)$('overview').click();else dugme?.click();
  list();refresh();
  return notlar;
}
// ---- pencere
let pencere=null;
function ac(){
  if(!pencere){pencere=el('dialog',{id:'prjDlg'});pencere.style.cssText='background:#122033;color:#e6eef5;border:1px solid #35506a;border-radius:8px;width:min(680px,96vw);max-height:92vh;overflow:auto';document.body.append(pencere)}
  const sonuc=el('div',{id:'prjSonuc'}),yaz=l=>sonuc.replaceChildren(...l.map(t=>el('p',{className:'sub',textContent:t})));
  const kaydet=el('button',{type:'button',id:'prjKaydet',textContent:'Projeyi kaydet (JSON)'}),dosya=el('input',{type:'file',id:'prjDosya',accept:'.json,application/json'}),kapat=el('button',{type:'button',textContent:'Kapat'});
  kaydet.onclick=()=>{save('_proje','.json',JSON.stringify(topla(),null,1));yaz(['Proje dosyası indirildi. Ham veri içermez: analiz için veri dosyasını yeniden açmanız gerekir.'])};
  dosya.onchange=async()=>{const f=dosya.files[0];if(!f)return;try{if(f.size>2e6)fail('Bu dosya bir titreşim projesi değil veya daha yeni bir sürümle kaydedilmiş.');let j;try{j=JSON.parse(await f.text())}catch{fail('Bu dosya bir titreşim projesi değil veya daha yeni bir sürümle kaydedilmiş.')}
    yaz(['Proje uygulanıyor…']);const n=await uygula(j);yaz(n.length?['Proje uygulandı. Dikkat:',...n]:['Proje uygulandı. Dosya adı, boyutu ve kanal listesi uyuşuyor.'])}catch(e){yaz([e.message])}dosya.value=''};
  kapat.onclick=()=>pencere.close();
  pencere.replaceChildren(el('h2',{textContent:'Proje'}),el('p',{className:'sub',textContent:'Ayarlar, seçili kanallar ve zaman aralığı, motor yapılandırması, sensör yerleşimi ve grafik ayarları kaydedilir. Önce veri dosyasını açın, sonra projeyi yükleyin.'}),
    el('p',{className:'sub',textContent:'Test Verisi, Karşılaştırma ve Performans bölümlerinin ayarları bu projeye dahil değildir.'}),
    el('div',{className:'bar'},kaydet),el('div',{className:'bar'},el('label',{},el('span',{textContent:'Proje yükle'}),dosya)),sonuc,el('div',{className:'bar'},kapat));
  if(!pencere.open)pencere.showModal();
}
{const ref=$('railReport');if(ref?.parentElement){const b=el('button',{type:'button',id:'railProje',textContent:'▣ Proje kaydet / yükle'});b.onclick=ac;ref.parentElement.insertBefore(b,ref)}}
globalThis.aksiProje={topla,denetle,uygula,ac};
