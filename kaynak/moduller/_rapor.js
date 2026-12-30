// Rapor dışa aktarma: vektör SVG, PNG ve yazdırılabilir HTML (PDF tarayıcının yazdırma penceresinden).
const el=(tag,props={},...kids)=>{const e=Object.assign(document.createElement(tag),props);e.append(...kids);return e};
// XML'de yasak denetim karakterleri (bozuk kanal/dosya adında olabilir) atılır: SVG açılmaz hale gelmesin
const kac=t=>String(t??'').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]/g,'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const n2=v=>Number.isFinite(v)?+v.toFixed(2):0;
// Canvas 2D çağrılarını SVG'ye yazan bağlam (bu programın kullandığı alt küme). Renk haritaları gömülü resim olur.
function svgBaglam(w){
  const olcu=document.createElement('canvas').getContext('2d'),parca=[],tanim=[],yigin=[];
  let m=[1,0,0,1,0,0],yol='',kirp=null,sira=0;
  const c={fillStyle:'#000',strokeStyle:'#000',lineWidth:1,font:'10px sans-serif',textAlign:'start',textBaseline:'alphabetic',globalAlpha:1,imageSmoothingEnabled:true,plots:[]},kesik=[[]];
  const P=(x,y)=>`${n2(m[0]*x+m[2]*y+m[4])} ${n2(m[1]*x+m[3]*y+m[5])}`;
  const son=(...a)=>a.every(Number.isFinite);
  const boya=v=>v&&v.svgId?`url(#${v.svgId})`:kac(v);
  const ekle=s=>parca.push(kirp?`<g clip-path="url(#${kirp})">${s}</g>`:s);
  const dort=(x,y,W,h)=>`M${P(x,y)}L${P(x+W,y)}L${P(x+W,y+h)}L${P(x,y+h)}Z`;
  const cizgi=(d)=>ekle(`<path d="${d}" fill="none" stroke="${boya(c.strokeStyle)}" stroke-width="${n2(c.lineWidth)}" opacity="${c.globalAlpha}"${kesik[0].length?` stroke-dasharray="${kesik[0].join(' ')}"`:''} stroke-linejoin="round"/>`);
  const dolu=d=>ekle(`<path d="${d}" fill="${boya(c.fillStyle)}" opacity="${c.globalAlpha}"/>`);
  Object.assign(c,{
    save(){yigin.push({m:[...m],kirp,d:kesik[0],s:['fillStyle','strokeStyle','lineWidth','font','textAlign','textBaseline','globalAlpha'].map(k=>[k,c[k]])})},
    restore(){const q=yigin.pop();if(!q)return;m=q.m;kirp=q.kirp;kesik[0]=q.d;for(const[k,v]of q.s)c[k]=v},
    scale(x,y){m=[m[0]*x,m[1]*x,m[2]*y,m[3]*y,m[4],m[5]]},
    translate(x,y){m=[m[0],m[1],m[2],m[3],m[4]+m[0]*x+m[2]*y,m[5]+m[1]*x+m[3]*y]},
    rotate(a){const C=Math.cos(a),S_=Math.sin(a);m=[m[0]*C+m[2]*S_,m[1]*C+m[3]*S_,-m[0]*S_+m[2]*C,-m[1]*S_+m[3]*C,m[4],m[5]]},
    setTransform(a,b,cc,d,e,f){m=[a,b,cc,d,e,f]},
    beginPath(){yol=''},closePath(){yol+='Z'},
    moveTo(x,y){if(son(x,y))yol+=`M${P(x,y)}`},lineTo(x,y){if(son(x,y))yol+=`${yol?'L':'M'}${P(x,y)}`}, // tuval gibi: sonlu olmayan nokta yok sayılır
    rect(x,y,W,h){if(son(x,y,W,h))yol+=dort(x,y,W,h)},
    arc(x,y,r,a,b){if(!son(x,y,r))return;const k=24,bit=Math.min(b,a+2*Math.PI);for(let i=0;i<=k;i++){const t=a+(bit-a)*i/k;yol+=`${i?'L':'M'}${P(x+r*Math.cos(t),y+r*Math.sin(t))}`}},
    stroke(){if(yol)cizgi(yol)},fill(){if(yol)dolu(yol)},
    fillRect(x,y,W,h){if(son(x,y,W,h))dolu(dort(x,y,W,h))},strokeRect(x,y,W,h){if(son(x,y,W,h))cizgi(dort(x,y,W,h))},clearRect(){},
    clip(){const id=`k${++sira}`;tanim.push(`<clipPath id="${id}"><path d="${yol}"/></clipPath>`);kirp=id},
    setLineDash(a){kesik[0]=[...a]},
    measureText(t){olcu.font=c.font;return olcu.measureText(t)},
    fillText(t,x,y){if(!son(x,y))return;
      const boy=+(c.font.match(/(\d+(?:\.\d+)?)px/)?.[1]||12),a={center:'middle',right:'end',end:'end'}[c.textAlign]||'start',dy={top:.8,middle:.33,bottom:-.2}[c.textBaseline]||0;
      ekle(`<text transform="matrix(${m.map(n2).join(' ')})" x="${n2(x)}" y="${n2(y+dy*boy)}" font-size="${boy}" font-family="system-ui,sans-serif"${/^(600|700|bold)/.test(c.font)?' font-weight="600"':''} text-anchor="${a}" fill="${boya(c.fillStyle)}" opacity="${c.globalAlpha}">${kac(t)}</text>`)},
    strokeText(){},
    drawImage(im,x,y,W=im.width,h=im.height){ekle(`<image transform="matrix(${m.map(n2).join(' ')})" x="${n2(x)}" y="${n2(y)}" width="${n2(W)}" height="${n2(h)}" preserveAspectRatio="none" style="image-rendering:pixelated" href="${im.toDataURL()}"/>`)},
    createLinearGradient(x0,y0,x1,y1){const id=`g${++sira}`,dur=[],o={svgId:id,addColorStop(t,r){dur.push(`<stop offset="${t}" stop-color="${kac(r)}"/>`);o.yaz=()=>`<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}">${dur.join('')}</linearGradient>`}};grad.push(o);return o},
    getImageData(){return null},putImageData(){},
  });
  const grad=[];
  c.svg=(h,zemin)=>`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="100%" height="100%" fill="${kac(zemin)}"/><defs>${tanim.join('')}${grad.map(g=>g.yaz?.()||'').join('')}</defs>${parca.join('')}</svg>`;
  return c;
}
const zemin=()=>getComputedStyle(document.body).backgroundColor;
// ekrandaki çizimi aynı çizim işleviyle SVG bağlamına yeniden çizer
function svgCiz(id){
  const ekran=$(id),fn=R_[id];if(!fn||!ekran?.plots?.length&&!ekran?.aksiSerbest)return null;
  const W=ekran.clientWidth,H=ekran.clientHeight,ctx=svgBaglam(W),sahte={clientWidth:W,style:{},plots:[],getContext:()=>ctx};
  ctx.canvas=sahte;
  const k=['tab','fr','ft','table','cockRead','cockMap','X','w','h','top','res'],old=k.map(q=>S[q]),b=base,txt=$('fr').textContent,dis=$('gc').disabled,eo=[...$('eo2').children],q=$('quality').value;
  tgt={id,asil:true,canvas:sahte,h:H,win:{devicePixelRatio:1},z:Z[id]};quiet=true;$('quality').value='1';
  try{if(id==='freq')S.tab=KIND[id];fn()}finally{tgt=null;quiet=false;$('quality').value=q;k.forEach((n,i)=>S[n]=old[i]);base=b;$('fr').textContent=txt;$('gc').disabled=dis;$('eo2').replaceChildren(...eo)}
  const h=parseFloat(sahte.style.height)||H,t=globalThis.aksiGrafik?.baslik(id);
  const govde=ctx.svg(h,zemin());
  if(!t)return govde;
  return govde.replace(`height="${h}" viewBox="0 0 ${W} ${h}">`,`height="${h+24}" viewBox="0 -24 ${W} ${h+24}">`).replace('<rect width="100%" height="100%"',`<rect y="-24" width="100%" height="100%"`).replace('</svg>',`<text x="${W/2}" y="-7" text-anchor="middle" font-family="system-ui,sans-serif" font-size="14" font-weight="600" fill="${kac(css('--ink'))}">${kac(t)}</text></svg>`);
}
const SINIRLAR=()=>[
  'Bu rapor bir mühendislik inceleme aracının çıktısıdır; motor kabulü veya uçuşa elverişlilik kararına tek başına dayanak olmaz.',
  'Sonuçlar açılan dosyadaki birim, kalibrasyon ve zaman bilgisine dayanır; bunlar program tarafından doğrulanmaz.',
  'Ham veri rapora gömülmez; dosya adları yalnız kimlik içindir, içerik özeti (hash) alınmaz.',
  'Grafik çizimi ekran çözünürlüğündedir: yoğun veride her piksel sütununda en küçük ve en büyük değer gösterilir.',
  'Test Verisi, Karşılaştırma ve Performans bölümleri bu rapora dahil değildir.'];
function ayarListesi(){
  const o=[];for(const e of document.querySelectorAll('#baseControls input[id], #baseControls select[id], #plotPanel input[id], #plotPanel select[id], #extra input[id], #extra select[id], #advanced input[id], #advanced select[id], #advanced textarea[id], #modulBar [data-mk], #cockSpeed, #cockMax')){
    if(e.type==='file'||e.type==='color'||!e.getClientRects().length)continue;
    const l=e.closest('label'),ad=(l?.querySelector('span')?.textContent||[...(l?.childNodes||[])].find(n=>n.nodeType===3&&n.textContent.trim())?.textContent||e.id||e.dataset.mk).trim();
    const v=e.type==='checkbox'?e.checked?'açık':'kapalı':e.tagName==='SELECT'?e.selectedOptions[0]?.text??'':e.value;
    if(v!=='')o.push([ad,v]);
  }
  return o;
}
function bilgi(){
  const kanal=S.on.map(c=>[c.name,c.unit||'birim yok',`${f4(1/c.dt)} Hz`,c.group||'']);
  const dosya=[['Kayıt dosyası',S.demo?'örnek (sentetik) veri':S.fname+(S.file?` (${S.file.size} bayt)`:'')],...(compareData?[['Referans dosyası',compareData.name]]:[]),
    ['Analiz',S.cock?'Overview':$('analysisName').textContent],['Zaman aralığı',`${f4(S.sel[0])} – ${f4(S.sel[1])} s (kayıt ${f4(S.all[0])} – ${f4(S.all[1])} s)`],['Rapor zamanı',new Date().toLocaleString(LG==='en'?'en-GB':'tr-TR')]];
  const sinir=[...SINIRLAR(),...[...new Set(S.notes)],...($('grafikNot')?.textContent?[$('grafikNot').textContent]:[])];
  return{dosya,kanal,ayar:ayarListesi(),not:$('fr').textContent.trim(),sinir};
}
const tabloHtml=(bas,sat)=>`<table>${bas?`<tr>${bas.map(v=>`<th>${kac(v)}</th>`).join('')}</tr>`:''}${sat.map(r=>`<tr>${r.map(v=>`<td>${kac(v)}</td>`).join('')}</tr>`).join('')}</table>`;
const domTablo=e=>{const t=e?.querySelector?.('table')||e;if(!t||e.hidden)return'';const s=[...t.querySelectorAll('tr')].map(r=>[...r.children].map(c=>c.textContent));return s.length>1?tabloHtml(s[0],s.slice(1)):''};
function htmlRapor(){
  if(!S.on.length)fail('Önce bir dosya açıp kanal seçin.');
  const b=bilgi(),baslik='Titreşim analizi raporu',bol=(ad,ic)=>ic?`<h2>${kac(ad)}</h2>${ic}`:'';
  const g=[['Zaman grafiği',svgCiz('time')],['Analiz grafiği',svgCiz('freq')]].filter(q=>q[1]);
  const camp=S.cock&&S.cockMap&&$('cockCamp').width?`<img alt="Campbell" src="${$('cockCamp').toDataURL()}">`:'';
  const notlar=(globalThis.aksiGrafik?.al()?.[S.tab]?.not||[]).map(n=>[n.metin||'',n.tur==='h'?'':n.x,n.tur==='v'?'':n.y]);
  return`<!doctype html><html lang="${LG}"><head><meta charset="utf-8"><title>${kac(baslik)} – ${kac(S.fname)}</title><style>body{font:12px system-ui,sans-serif;margin:24px;color:#111;background:#fff}h1{font-size:18px}h2{font-size:14px;margin:18px 0 6px}table{border-collapse:collapse;max-width:100%}td,th{border:1px solid #bbb;padding:3px 7px;text-align:left;font-size:11px}svg,img{max-width:100%;height:auto}figure{margin:0;break-inside:avoid}pre{white-space:pre-wrap;font:inherit}@media print{body{margin:0}}</style></head><body><h1>${kac(baslik)}</h1>${tabloHtml(null,b.dosya)}${bol('Kanallar',tabloHtml(['Kanal','Birim','Örnekleme','Grup'],b.kanal))}${g.map(([ad,svg])=>bol(ad,`<figure>${svg}</figure>`)).join('')}${bol('Campbell (genel bakış)',camp)}${bol('Grafik altı açıklaması',b.not?`<pre>${kac(b.not)}</pre>`:'')}${bol('Grafik notları',notlar.length?tabloHtml(['Metin','x','y'],notlar):'')}${bol('Kanal istatistikleri',domTablo($('st')?.closest('table'))+($('statNot2')?.textContent?`<p>${kac($('statNot2').textContent)}</p>`:''))}${bol('Analiz tablosu',domTablo($('extraTable')))}${bol('Ayarlar',tabloHtml(['Ayar','Değer'],b.ayar))}${bol('Sınırlamalar ve uyarılar',`<ul>${b.sinir.map(t=>`<li>${kac(t)}</li>`).join('')}</ul>`)}</body></html>`;
}
// grafiğin PNG'si + altında dosya adları, ayarlar ve sınırlamalar
function pngRapor(){
  const c=$('freq').plots?.length||$('freq').aksiSerbest?$('freq'):$('time');if(!S.on.length||!c.width)fail('Önce bir dosya açıp kanal seçin.');
  const k=c.width/Math.max(1,c.clientWidth),W=c.clientWidth,b=bilgi(),g0=document.createElement('canvas').getContext('2d');g0.font='11px system-ui';
  const sar=t=>{const o=[];let q='';for(const s of String(t).split(' ')){if(q&&g0.measureText(q+' '+s).width>W-32){o.push(q);q=s}else q=q?q+' '+s:s}if(q)o.push(q);return o};
  const ust=[`${globalThis.aksiGrafik?.baslik(c.id)||(c.id==='time'?'Time history':$('analysisName').textContent)}`],
    alt=[...b.dosya.map(r=>r.join(': ')),`Kanallar: ${b.kanal.map(r=>`${r[0]} [${r[1]}]`).join(', ')}`,`Ayarlar: ${b.ayar.map(r=>r.join(' = ')).join(' · ')}`,...(b.not?[b.not]:[]),...b.sinir].flatMap(sar);
  const o=document.createElement('canvas'),th=30,ah=alt.length*15+16;o.width=c.width;o.height=c.height+Math.round((th+ah)*k);
  const g=o.getContext('2d');g.fillStyle=zemin();g.fillRect(0,0,o.width,o.height);g.drawImage(c,0,Math.round(th*k));g.scale(k,k);
  g.fillStyle=css('--ink');g.font='600 15px system-ui';g.fillText(ust[0],16,20);g.font='11px system-ui';alt.forEach((t,i)=>g.fillText(t,16,th+c.height/k+16+i*15));
  o.toBlob(q=>{if(q)save('_rapor','.png',q)},'image/png');
}
function yazdir(){
  let f=$('rprCerceve');f?.remove();f=el('iframe',{id:'rprCerceve'});f.style.cssText='position:fixed;left:-10000px;width:1000px;height:700px;border:0';
  f.onload=()=>{f.contentWindow.focus();f.contentWindow.print()};f.srcdoc=htmlRapor();document.body.append(f);
}
let pencere=null;
function ac(){
  if(!pencere){pencere=el('dialog',{id:'rprDlg'});pencere.style.cssText='background:#122033;color:#e6eef5;border:1px solid #35506a;border-radius:8px;width:min(620px,96vw)';document.body.append(pencere)}
  const durum=el('p',{className:'sub',id:'rprDurum'}),dugme=(id,ad,f)=>{const b=el('button',{type:'button',id,textContent:ad});b.onclick=()=>{durum.textContent='';try{f()}catch(e){durum.textContent=e.message}};return b};
  const svgKaydet=id=>()=>{const s=svgCiz(id);if(!s)fail('Bu grafik henüz hazır değil.');save(id==='time'?'_time':'_grafik','.svg',new Blob([s],{type:'image/svg+xml'}))};
  pencere.replaceChildren(el('h2',{textContent:'Rapor dışa aktar'}),el('p',{className:'sub',textContent:'Dosya adları, ayarlar, kanallar ve sınırlamalar rapora yazılır. PDF için yazdırma penceresinde “PDF olarak kaydet” seçin.'}),
    el('div',{className:'bar'},dugme('rprHtml','HTML raporu indir',()=>save('_rapor','.html',new Blob([htmlRapor()],{type:'text/html'}))),dugme('rprYazdir','Yazdır / PDF',yazdir),dugme('rprPng','PNG raporu',pngRapor)),
    el('div',{className:'bar'},dugme('rprSvg','Analiz grafiği SVG',svgKaydet('freq')),dugme('rprSvgT','Zaman grafiği SVG',svgKaydet('time'))),
    durum,el('div',{className:'bar'},dugme('rprKapat','Kapat',()=>pencere.close())));
  if(!pencere.open)pencere.showModal();
}
{const ref=$('railReport');if(ref?.parentElement){ref.textContent='▤ Rapor dışa aktar';ref.onclick=ac}}
globalThis.aksiRapor={ac,svgCiz,htmlRapor,bilgi};
