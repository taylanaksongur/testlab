// Ortak grafik düzenleyici: başlık, eksen adları, sınırlar, lin/log, çizgi rengi/kalınlığı, ızgara, lejant, notlar.
// Ayar sekme başınadır (analiz sekmesi kimliği; zaman grafiği 'time') ve tarayıcıda saklanır. Veri değiştirilmez.
const ANAHTAR='aksiGrafik';
// tarayıcı deposundan veya proje dosyasından gelen ayar: yalnız bilinen alanlar, bilinen türlerle alınır (bozuk kayıt çizimi durdurmasın)
function temizle(t){
  const o={},metin=v=>typeof v==='string'||typeof v==='number'?String(v).slice(0,300):'',nesne=v=>v&&typeof v==='object'&&!Array.isArray(v);
  if(!nesne(t))return o;
  for(const[k,q]of Object.entries(t)){
    if(!/^[\w-]{1,40}$/.test(k)||k==='__proto__'||!nesne(q))continue;const y={};
    for(const a of['baslik','xl','yl','xmin','xmax','ymin','ymax','kalin','izgara','lejant'])if(metin(q[a]))y[a]=metin(q[a]);
    if(+q.ypanel>1)y.ypanel=Math.min(50,Math.round(+q.ypanel));for(const a of['xlog','ylog'])if(q[a]===true)y[a]=true;
    if(nesne(q.seri)){y.seri={};for(const[ad,v]of Object.entries(q.seri)){if(!ad.startsWith('s:')||!nesne(v))continue;const z={};if(/^#[0-9a-f]{6}$/i.test(v.renk))z.renk=v.renk;if(metin(v.ad))z.ad=metin(v.ad);if(z.renk||z.ad)y.seri[ad]=z}}
    if(Array.isArray(q.not))y.not=q.not.slice(0,200).filter(nesne).map(n=>({tur:['v','h','m'].includes(n.tur)?n.tur:'v',x:metin(n.x),y:metin(n.y),metin:metin(n.metin),panel:metin(n.panel)||1}));
    o[k]=y;
  }
  return o;
}
let T={};try{T=temizle(JSON.parse(localStorage[ANAHTAR]||'{}'))}catch{}
const sakla=()=>{try{localStorage[ANAHTAR]=JSON.stringify(T)}catch{say('Grafik ayarları bu tarayıcıda saklanamadı.',true)}};
const anahtar=id=>id==='time'?'time':id==='freq'?S.tab:null;
const ayar=id=>{const k=anahtar(id);return k&&T[k]||null};
// ayrı pencere/SVG çiziminde cv() her kimlik için aynı tuvali verir: kimlik tgt.id'den okunur
const hedefId=g=>g.canvas===(tgt?tgt.canvas:$('time'))?(tgt?(tgt.id==='time'?'time':tgt.id==='freq'?'freq':null):'time'):!tgt&&g.canvas===$('freq')?'freq':null;
const sayiYap=v=>{const t=String(v??'').trim().replace(',','.');return t!==''&&Number.isFinite(+t)?+t:NaN};
// zoomed() içinden: kullanıcı sınırı (log eksende doğrusal değer girilir)
function sinir(id,ax,[a,b],log){
  const q=id==='freq'&&ayar(id);if(!q)return[a,b];
  if(ax==='y'&&(cv(id)?.plots?.length||0)!==(q.ypanel||1)-1)return[a,b];
  const var_=v=>String(v??'').trim()!=='';if(!var_(q[ax+'min'])&&!var_(q[ax+'max']))return[a,b];
  const al=(v,d)=>{if(!var_(v))return d;const n=sayiYap(v);return log?n>0?Math.log10(n):NaN:n},lo=al(q[ax+'min'],a),hi=al(q[ax+'max'],b);
  if(hi>lo)return[lo,hi];uyar(id,`Elle girilen ${ax.toUpperCase()} sınırı uygulanamadı (log eksende 0 veya negatif, ya da en az ≥ en çok): eksen otomatik.`);return[a,b];
}
// grafiğin altındaki not satırına yazılır; yeni çizimde (canvas()) sıfırlanır
function uyar(id,t){const c=cv(id);if(c)(c.aksiNot??=new Set()).add(t)}
// frame() içinden
function cerceve(g){
  const id=hedefId(g);if(!id)return null;const q=ayar(id)||{},p=g.canvas.plots?.length||0;
  return{xl:q.xl||'',yl:(q.ypanel||1)-1===p?q.yl||'':'',izgara:q.izgara==='1'?true:q.izgara==='0'?false:undefined,xlog:!!g.canvas.aksiXlog};
}
// log x ekseni çentikleri (dönüştürülmüş koordinatta), 1-2-5
function logCentik(x,kat){
  const o=[],a=x[0]+Math.log10(kat),b=x[1]+Math.log10(kat),genis=b-a>3;
  for(let d=Math.floor(a);d<=b;d++)for(const m of genis?[1]:b-a<.7?[1,1.5,2,3,4,5,6,7,8,9]:[1,2,5]){const v=d+Math.log10(m);if(v>=a-1e-9&&v<=b+1e-9)o.push(v-Math.log10(kat))}
  return o.length>1?o:[x[0],x[1]];
}
function renk(id,i,def,ad){
  // ayar serinin özgün adına bağlıdır, sırasına değil: başka kanal seçilince eski ad veya renk ona geçmez
  ad=String(ad??i+1);const q=ayar(id)?.seri?.['s:'+ad],c=cv(id);
  if(c?.aksiSeri&&!c.aksiSeri.some(s=>s.ad===ad))c.aksiSeri.push({i,ad,renk:q?.renk||def});
  return q?.renk||def;
}
const seriAd=(id,i,ad)=>ayar(id)?.seri?.['s:'+ad]?.ad||ad;
const kalinlik=(id,def)=>{const v=sayiYap(ayar(id)?.kalin);return v>0?Math.min(10,v):null};
const logX=id=>!!ayar(id)?.xlog,logY=id=>!!ayar(id)?.ylog,kendiLejant=id=>!!ayar(id)?.lejant;
const baslik=id=>ayar(id)?.baslik||'';
function baslikYaz(id){
  const c=$(id);if(!c?.parentElement)return;const eid=id+'Baslik';let e=$(eid);
  if(!e){if(!baslik(id))return;e=document.createElement('p');e.id=eid;e.style.cssText='margin:4px 0;font:600 14px system-ui,sans-serif;text-align:center';c.parentElement.insertBefore(e,c)}
  e.textContent=baslik(id);e.hidden=!baslik(id);
}
// elle verilen ayarlar sessiz kalmasın: sınır, log eksende çizilemeyen değer ve not sayısı grafiğin altında yazar (rapora da girer)
function notYaz(){
  const c=$('freq');if(!c?.parentElement)return;let e=$('grafikNot');
  if(!e){e=document.createElement('p');e.id='grafikNot';e.className='sub';e.setAttribute('role','status');c.parentElement.insertBefore(e,c.nextSibling)}
  const q=ayar('freq')||{},o=[],ar=(a,b)=>`${a||'…'} – ${b||'…'}`,v=i=>$(i)?.value||'';
  if(c.plots?.length){
    const x=q.xmin||q.xmax?ar(q.xmin,q.xmax):v('xmin')||v('xmax')?ar(v('xmin'),v('xmax')):'',y=q.ymin||q.ymax?ar(q.ymin,q.ymax)+(q.ypanel>1?` (panel ${q.ypanel})`:''):v('ymin')||v('ymax')?ar(v('ymin'),v('ymax')):'';
    if(x||y)o.push(`Eksen sınırı elle girildi: ${[x&&'X '+x,y&&'Y '+y].filter(Boolean).join(', ')}. Sınır dışındaki veri görünmez.`);
    o.push(...c.aksiNot||[]);
    if(q.not?.length)o.push(`${q.not.length} kullanıcı notu/işareti var.`);
    if(o.length&&T[S.tab])o.push('Grafik düzenle ayarları bu sekmede, dosya değişse de kalır; “Bu grafiği sıfırla” ile kaldırılır.');
  }
  e.textContent=o.join(' ');e.hidden=!o.length;
}
// çizimden sonra: notlar/işaretler ve kullanıcının seçtiği konumda lejant
function ust(id){
  if(id!=='freq'&&id!=='time')return;if(!tgt){baslikYaz(id);if(id==='freq')notYaz()}
  const q=ayar(id),c=cv(id);if(!q||!c?.plots?.length)return;const g=c.getContext('2d');
  g.save();g.setTransform?.(c.width/(c.clientWidth||c.width),0,0,c.width/(c.clientWidth||c.width),0,0);g.font='12px system-ui,sans-serif';g.setLineDash([]);
  for(const n of q.not||[]){
    const P=c.plots[(n.panel||1)-1];if(!P)continue;
    let x=sayiYap(n.x),y=sayiYap(n.y);if(P.xlog)x=x>0?Math.log10(x):NaN;if(P.log===true)y=y>0?Math.log10(y):NaN;
    const px=P.l+(x-P.x[0])/(P.x[1]-P.x[0])*(P.r-P.l),py=P.t+P.h-(y-P.y[0])/(P.y[1]-P.y[0])*P.h;
    g.save();g.beginPath();g.rect(P.l,P.t,P.r-P.l,P.h);g.clip();g.strokeStyle=g.fillStyle=css('--ink');g.lineWidth=1;g.textAlign='left';g.textBaseline='bottom';
    if(n.tur==='v'&&px>=P.l&&px<=P.r){g.setLineDash([2,3]);g.beginPath();g.moveTo(px,P.t);g.lineTo(px,P.t+P.h);g.stroke();g.fillText(n.metin||'',px+4,P.t+P.h-4)}
    else if(n.tur==='h'&&py>=P.t&&py<=P.t+P.h){g.setLineDash([2,3]);g.beginPath();g.moveTo(P.l,py);g.lineTo(P.r,py);g.stroke();g.fillText(n.metin||'',P.l+6,py-3)}
    else if(n.tur==='m'&&Number.isFinite(px+py)){g.beginPath();g.arc(px,py,4,0,7);g.stroke();g.fillText(n.metin||'',px+7,py-4)}
    g.restore();
  }
  const l=c.aksiSeri||[];
  if(q.lejant&&q.lejant!=='yok'&&l.length){
    const P=c.plots[0],ads=l.map(s=>seriAd(id,s.i,s.ad)),w=Math.max(...ads.map(a=>g.measureText(a).width))+30,h=l.length*16+8,
      x=/sag/.test(q.lejant)?P.r-w-6:P.l+6,y=/ust/.test(q.lejant)?P.t+6:P.t+P.h-h-6;
    g.fillStyle=css('--zone');g.globalAlpha=.92;g.fillRect(x,y,w,h);g.globalAlpha=1;g.textAlign='left';g.textBaseline='middle';
    l.forEach((s,k)=>{g.fillStyle=s.renk;g.fillRect(x+6,y+10+k*16,12,3);g.fillStyle=css('--ink');g.fillText(ads[k],x+24,y+12+k*16)});
  }
  g.restore();
}
// ---- düzenleyici penceresi
const el=(tag,props={},...kids)=>{const e=Object.assign(document.createElement(tag),props);e.append(...kids);return e};
const L_AD=()=>[['','Grafiğin kendi lejantı'],['sagust','Sağ üst'],['solust','Sol üst'],['sagalt','Sağ alt'],['solalt','Sol alt'],['yok','Gösterme']];
let pencere=null;
function yenidenCiz(){controls();analyse();drawTime()}
// renk seçici yalnız #rrggbb alır: temadaki rgb()/light-dark() rengi tarayıcıya çözdürülür
function onaltilik(r){
  const e=document.createElement('i');e.style.color=r;document.body.append(e);const m=getComputedStyle(e).color.match(/\d+(\.\d+)?/g);e.remove();
  return /^#[0-9a-f]{6}$/i.test(r)?r:m?'#'+m.slice(0,3).map(v=>Math.round(+v).toString(16).padStart(2,'0')).join(''):'#47bbff';
}
function duzenle(id){
  const k=anahtar(id),q=JSON.parse(JSON.stringify(T[k]||{})),c=$(id),d=id==='time'?{lejant:true}:c?.aksiDestek||{};
  if(!pencere){pencere=el('dialog',{id:'grfDlg'});pencere.style.cssText='background:#122033;color:#e6eef5;border:1px solid #35506a;border-radius:8px;width:min(720px,96vw);max-height:92vh;overflow:auto';document.body.append(pencere)}
  const alan=(key,ad,opt={})=>{const i=el('input',{type:'text',value:q[key]??'',size:opt.size||10});i.dataset.g=key;i.disabled=!!opt.kapali;i.onchange=()=>q[key]=i.value.trim();return el('label',{},el('span',{textContent:ad}),i)};
  const sec=(key,ad,liste)=>{const s=el('select');s.dataset.g=key;s.replaceChildren(...liste.map(([v,a])=>new Option(a,v)));s.value=q[key]??'';s.onchange=()=>q[key]=s.value;return el('label',{},el('span',{textContent:ad}),s)};
  const kutu=(key,ad,acik)=>{const i=el('input',{type:'checkbox',checked:!!q[key]&&acik,disabled:!acik});i.dataset.g=key;i.onchange=()=>q[key]=i.checked;return el('label',{},i,el('span',{textContent:ad}))};
  const sira=(...k)=>el('div',{className:'bar'},...k);
  const seriKutu=el('div'),notKutu=el('div');
  const seriler=c?.aksiSeri||[];
  for(const s of seriler){
    const kim='s:'+s.ad;q.seri??={};const r=el('input',{type:'color',value:onaltilik(q.seri[kim]?.renk||s.renk)}),a=el('input',{type:'text',value:q.seri[kim]?.ad||'',placeholder:s.ad,size:28});
    r.onchange=()=>(q.seri[kim]??={}).renk=r.value;a.onchange=()=>(q.seri[kim]??={}).ad=a.value.trim();
    seriKutu.append(sira(el('span',{textContent:s.ad}),r,el('label',{},el('span',{textContent:'Lejant adı'}),a)));
  }
  if(!seriler.length)seriKutu.append(el('p',{className:'sub',textContent:'Bu grafikte rengi ayrı ayarlanabilen çizgi yok (renk haritası, çubuk veya kutu grafiği).'}));
  const notCiz=()=>{notKutu.replaceChildren(...(q.not||[]).map((n,i)=>{
    const tur=el('select');tur.replaceChildren(new Option('Dikey çizgi','v'),new Option('Yatay çizgi','h'),new Option('İşaret noktası','m'));tur.value=n.tur;tur.onchange=()=>n.tur=tur.value;
    const gir=(key,ad,size)=>{const e=el('input',{type:'text',value:n[key]??'',size});e.dataset.n=key;e.onchange=()=>n[key]=e.value.trim();return el('label',{},el('span',{textContent:ad}),e)};
    const sil=el('button',{type:'button',textContent:'Sil'});sil.onclick=()=>{q.not.splice(i,1);notCiz()};
    return sira(tur,gir('x','x',8),gir('y','y',8),gir('metin','Metin',18),gir('panel','Panel',2),sil)}))};
  notCiz();
  const ekle=el('button',{type:'button',id:'grfNot',textContent:'＋ Not / işaret ekle'});ekle.onclick=()=>{(q.not??=[]).push({tur:'v',x:'',y:'',metin:'',panel:1});notCiz()};
  const uygula=el('button',{type:'button',id:'grfUygula',textContent:'Uygula'}),sifirla=el('button',{type:'button',id:'grfSifirla',textContent:'Bu grafiği sıfırla'}),kapat=el('button',{type:'button',textContent:'Vazgeç'});
  const hata=el('p',{id:'grfHata'});hata.style.color='#ffb943';hata.setAttribute('role','alert');
  const denet=()=>{ // geçersiz giriş sessizce atılmaz
    const dolu=v=>String(v??'').trim()!=='',AD={xmin:'X en az',xmax:'X en çok',ymin:'Y en az',ymax:'Y en çok',kalin:'Çizgi kalınlığı (px)'};
    for(const k in AD)if(dolu(q[k])&&!Number.isFinite(sayiYap(q[k])))return`${AD[k]}: "${q[k]}" sayı değil.`;
    for(const e of['x','y']){const a=q[e+'min'],b=q[e+'max'];if(dolu(a)&&dolu(b)&&!(sayiYap(b)>sayiYap(a)))return`${e.toUpperCase()} ekseninde en az değer en çok değerden küçük olmalı.`;
      if(q[e+'log']&&[a,b].some(v=>dolu(v)&&!(sayiYap(v)>0)))return`Logaritmik ${e.toUpperCase()} ekseninde sınır sıfırdan büyük olmalı.`}
    if(dolu(q.kalin)&&!(sayiYap(q.kalin)>0))return'Çizgi kalınlığı sıfırdan büyük olmalı.';
    for(const[i,n]of(q.not||[]).entries()){const g=n.tur==='v'?['x']:n.tur==='h'?['y']:['x','y'];if(g.some(k=>!Number.isFinite(sayiYap(n[k]))))return`Not ${i+1}: ${g.join(', ')} için sayı gir.`}
    return'';
  };
  uygula.onclick=()=>{const h=denet();hata.textContent=h;if(h)return;for(const i of Object.keys(q))if(q[i]===''||q[i]===false)delete q[i];if(q.ypanel)q.ypanel=Math.max(1,Math.round(sayiYap(q.ypanel))||1);T[k]=q;sakla();pencere.close();yenidenCiz()};
  sifirla.onclick=()=>{delete T[k];sakla();pencere.close();baslikYaz(id);yenidenCiz()};kapat.onclick=()=>pencere.close();
  const zaman=id==='time';
  pencere.replaceChildren(el('h2',{textContent:'Grafik düzenle'}),el('p',{className:'sub',textContent:zaman?'Zaman grafiği. Sınırlar zaman aralığı seçimi ve yakınlaştırma ile ayarlanır; log eksen yoktur.':'Açık olan analiz sekmesinin grafiği. Boş bırakılan alan otomatiktir.'}),
    sira(alan('baslik','Başlık',{size:40})),sira(alan('xl','X ekseni adı',{size:24}),alan('yl','Y ekseni adı',{size:24})),
    sira(alan('xmin','X en az',{kapali:zaman}),alan('xmax','X en çok',{kapali:zaman}),alan('ymin','Y en az',{kapali:zaman}),alan('ymax','Y en çok',{kapali:zaman}),alan('ypanel','Y ayarı hangi panel',{size:2})),
    sira(kutu('xlog','Logaritmik X',!!d.xlog),kutu('ylog','Logaritmik Y',!!d.ylog)),
    ...(!zaman&&!(d.xlog&&d.ylog)?[el('p',{className:'sub',textContent:'Devre dışı log seçeneği: bu grafik türünde desteklenmiyor (FFT/PSD’de Y için “Logaritmik” kutusunu kullanın).'})]:[]),
    sira(alan('kalin','Çizgi kalınlığı (px)',{size:4}),sec('izgara','Izgara',[['','Genel ayar'],['1','Göster'],['0','Gizle']]),sec('lejant','Lejant',L_AD())),
    el('h3',{textContent:'Çizgiler'}),seriKutu,el('h3',{textContent:'Notlar ve işaretler'}),el('p',{className:'sub',textContent:'x ve y veri biriminde girilir (frekans ekseni kHz/CPM gösterilse de Hz).'}),notKutu,sira(ekle),hata,sira(uygula,sifirla,kapat));
  if(!pencere.open)pencere.showModal();
}
// düğmeler
for(const[once,id,ad]of[['plotSettings','freq','✎ Grafik düzenle'],['zp_time','time','✎']]){
  const ref=$(once);if(!ref?.parentElement)continue;const b=el('button',{type:'button',id:'grf_'+id,textContent:ad,title:'Grafik düzenle'});b.onclick=()=>duzenle(id);ref.parentElement.insertBefore(b,ref);
}
globalThis.aksiGrafik={sinir,cerceve,logCentik,renk,ad:seriAd,kalinlik,logX,logY,kendiLejant,baslik,ust,duzenle,
  al:()=>JSON.parse(JSON.stringify(T)),uyar,yukle:t=>{T=temizle(t);sakla();for(const id of['freq','time'])baslikYaz(id)}};
