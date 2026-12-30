// kaynak/titresim.html + test-data-grafik.html + karsilastirma.html + kaynak/dil*.json -> ldsf-goruntuleyici.html (TR/EN)
const fs=require('fs'),path=require('path'),acorn=require('acorn'),R=path.join(__dirname,'..')+'/';
const D=JSON.parse(fs.readFileSync(R+'kaynak/dil.json','utf8')),RT=fs.readFileSync(R+'araclar/dil-calisma.js','utf8');
D.karsilastirma=JSON.parse(fs.readFileSync(R+'kaynak/dil-karsilastirma.json','utf8'));
// kaynak/moduller/*.js: her biri ayrı bir işlev kapsamında (adlar çakışmaz), uygulama kodunun kapsamı içine eklenir (adı _ ile başlayanlar önce)
const MD=R+'kaynak/moduller/',moduller=(fs.existsSync(MD)?fs.readdirSync(MD):[]).filter(f=>f.endsWith('.js')).sort((a,b)=>(b[0]==='_')-(a[0]==='_')||(a<b?-1:1));
let modulKod='';
for(const f of moduller){const kod=fs.readFileSync(MD+f,'utf8'),dil=MD+f.slice(0,-3)+'.dil.json';
  if(/<\/script|<!--/i.test(kod))throw Error(f+': kodda </script veya <!-- olamaz');
  acorn.parse('(()=>{'+kod+'\n})()',{ecmaVersion:'latest'});modulKod+=`\n;(()=>{ // modül: ${f}\n${kod}\n})();`;
  if(fs.existsSync(dil))for(const[k,v]of Object.entries(JSON.parse(fs.readFileSync(dil,'utf8')))){
    if(k in D.titresim&&JSON.stringify(D.titresim[k])!==JSON.stringify(v))throw Error(`${f}: "${k}" sözlükte başka çeviriyle zaten var`);D.titresim[k]=v}
}
D.performans=JSON.parse(fs.readFileSync(R+'kaynak/dil-performans.json','utf8'));
const HARF=/[çğıöşüÇĞİÖŞÜ]/,coz=t=>t.replace(/&#(\d+);/g,(_,n)=>String.fromCharCode(n)).replace(/&quot;/g,'"').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&');
let hata=0;
function cevir(html,ad){
  const S=new Map(Object.entries(D[ad]).map(([k,v])=>[k,Array.isArray(v)?{en:v[0],tr:v[1]}:{en:v,tr:k}])),kul=new Set(),eksik=new Set();
  const js=c=>{
    const ast=acorn.parse(c,{ecmaVersion:'latest'}),ek=[];
    const q=s=>JSON.stringify(s).replace(/<\/(script)/gi,'<\\/$1'),bt=s=>s.replace(/\\/g,'\\\\').replace(/`/g,'\\`').replace(/\$\{/g,'\\${');
    const kids=n=>{const o=[];for(const k in n){const v=n[k];if(Array.isArray(v))v.forEach(x=>x&&typeof x.type==='string'&&o.push(x));else if(v&&typeof v.type==='string')o.push(v)}return o.sort((a,b)=>a.start-b.start)};
    const karsi=(n,p)=>p&&(p.type==='SwitchCase'&&p.test===n||p.type==='CallExpression'&&/^(includes|startsWith|endsWith|getItem|setItem|getElementById|querySelector(All)?|addEventListener)$/.test(p.callee.property?.name||p.callee.name||''));
    let cevrildi=0;
    const g=(n,p)=>{
      if(n.type==='Literal'&&typeof n.value==='string'){const e=S.get(n.value);if(e){kul.add(n.value);if(!karsi(n,p)&&(e.en!==e.tr)){cevrildi++;const y=`(LG==='en'?${q(e.en)}:${q(e.tr)})`;return p?.type==='Property'&&p.key===n&&!p.computed?`[${y}]`:y}if(karsi(n,p))console.log(ad,'atlandı (karşılaştırma):',n.value)}else if(HARF.test(n.value)&&n.value.length<4000)eksik.add(n.value);return c.slice(n.start,n.end)}
      if(n.type==='TemplateLiteral'){let k='';n.quasis.forEach((a,i)=>{k+=a.value.cooked;if(i<n.expressions.length)k+='${'+i+'}'});const e=S.get(k);if(e){kul.add(k);cevrildi++;const x=n.expressions.map(y=>g(y,n)),y=t=>'`'+t.split(/(\$\{\d+\})/).map(z=>{const m=z.match(/^\$\{(\d+)\}$/);return m?'${'+x[m[1]]+'}':bt(z)}).join('')+'`';return`(LG==='en'?${y(e.en)}:${y(e.tr)})`}if(HARF.test(k))eksek(k)}
      let o='',i=n.start;
      // bir kez hesaplanan metinli sabitler dil değişince yeniden kurulsun
      if(n.type==='VariableDeclaration'&&n.kind==='const'&&(p.type==='Program'||p.ust)){const y=[];let b='';for(const d of n.declarations){const o1=cevrildi,t=d.init?g(d.init,d):'';b+=(b?',':'')+c.slice(d.start,d.init?d.init.start:d.end)+t;if(cevrildi>o1&&/^(Array|Object)Expression$/.test(d.init.type)&&d.id.type==='Identifier')y.push(`${d.id.name}=${t}`)}return(y.length?'let ':'const ')+b+';'+(y.length?`dilSabit.push(()=>{${y.join(';')}});`:'')}
      for(const k of kids(n)){if(k.start<i)continue;if(n.type==='Program'&&k.type==='BlockStatement')k.ust=true;o+=c.slice(i,k.start)+g(k,n);i=k.end}
      return o+c.slice(i,n.end)};
    const eksek=k=>eksik.add(k);
    ast.start=0;ast.end=c.length;const y=g(ast,null);acorn.parse(y,{ecmaVersion:'latest'});return y};
  // html
  const parca=html.split(/(<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<!--[\s\S]*?-->)/);let ilk=true;
  const say=t=>{const e=S.get(t);if(e){kul.add(t);return e.tr}if(HARF.test(t))eksik.add(t);return t};
  let s=parca.map(b=>{
    if(/^<script/.test(b))return b.replace(/^(<script[^>]*>)([\s\S]*)(<\/script>)$/,(_,a,c,z)=>{let y=js(c);if(ilk){ilk=false;y="let LG='tr';try{LG=localStorage.aksiDil==='en'?'en':'tr'}catch{}const dilSabit=[];\n"+y}return a+y+z});
    if(/^<(style|!--)/.test(b))return b;
    return b.replace(/>([^<]+)(?=<)/g,(m,t)=>{const k=t.trim();return k?'>'+t.replace(k,()=>say(k)):m}).replace(/(\s(?:title|placeholder|aria-label|alt)=")([^"]*)"/g,(_,a,t)=>a+say(t)+'"').replace(/(\svalue=")(Custom reference)"/g,(_,a,t)=>a+say(t)+'"')}).join('');
  for(const k of S.keys())if(!kul.has(k)&&!/^(\$\{0\} [^$]{1,14}| \(oran \$\{0\}\))$/.test(k))console.log(ad,'sözlükte fazla:',k.slice(0,80));
  for(const k of eksik){hata++;console.log(ad,'ÇEVİRİSİ YOK:',k.slice(0,120))}
  const cift=[...S.values()].filter(e=>e.en!==e.tr).map(e=>[coz(e.tr),coz(e.en)]);
  return[s,'<script>\n'+RT.replace('/*SOZLUK*/[]',()=>JSON.stringify(cift).replace(/</g,'\\u003c'))+'</script>'];
}
const cekirdek=fs.readFileSync(R+'kaynak/titresim.html','utf8');
// uygulama kodu tek bir { } bloğudur; modüller o bloğun içine, örnek veri bölümünün önüne (aynı kapsama) eklenir
const YER='// ---- örnek veri';if(cekirdek.split(YER).length!==2)throw Error('titresim.html içinde "'+YER+'" işareti bulunamadı');
let[a,ra]=cevir(cekirdek.replace(YER,()=>modulKod+'\n'+YER),'titresim');
let t=fs.readFileSync(R+'test-data-grafik.html','utf8');const link='<a href="ldsf-goruntuleyici.html">Titreşim (LDSF) →</a>';
if(t.split(link).length!==2)throw Error('test-data-grafik.html içinde geri bağlantı bulunamadı');
let[b,rb]=cevir(t.replace(link,''),'testverisi');
let[k,rk]=cevir(fs.readFileSync(R+'karsilastirma.html','utf8'),'karsilastirma');
let[pf,rpf]=cevir(fs.readFileSync(R+'performans.html','utf8'),'performans');
const son=(s,x)=>{const i=s.lastIndexOf('</body>');return s.slice(0,i)+x+s.slice(i)};b=son(b,rb);k=son(k,rk);pf=son(pf,rpf);
const goml=(id,x)=>`<script type="application/json" id="${id}">${JSON.stringify(x).replace(/</g,'\\u003c')}</script>`;
const blok=`<!--TD-->${ra}
${goml('tdSrc',b)}
${goml('karSrc',k)}
${goml('perfSrc',pf)}
<script>
{const g=x=>document.getElementById(x),f=[null,g('tdFrame'),g('karFrame'),g('perfFrame')],src=[null,'tdSrc','karSrc','perfSrc'],sinif=['','td','kar','perf'],b=[g('appLdsf'),g('appTd'),g('appKar'),g('appPerf')],l={tr:g('dilTr'),en:g('dilEn')};
const tab=n=>{for(const s of sinif)if(s)document.body.classList.toggle(s,sinif[n]===s);b.forEach((e,i)=>e.setAttribute('aria-selected',i===n));if(n&&!f[n].srcdoc)f[n].srcdoc=JSON.parse(g(src[n]).textContent);
requestAnimationFrame(()=>(n?f[n].contentWindow:window)?.dispatchEvent(new Event('resize')))};
b.forEach((e,i)=>e.onclick=()=>tab(i));
const isaret=()=>{for(const k in l)l[k].setAttribute('aria-selected',LG===k)};
for(const x of f.slice(1))x.onload=()=>x.contentWindow.dilSec?.(LG);
for(const k in l)l[k].onclick=()=>{dilSec(k);for(const x of f.slice(1))x.contentWindow?.dilSec?.(k);isaret()};isaret()}
</script>
<!--/TD-->`;
// kullanım kılavuzu: metin TR/EN ayrı kaynakta (sözlük dışında); docs/KULLANIM-KILAVUZU.md Türkçe metinden üretilir
const KL=R+'kaynak/kilavuz/',kl=f=>fs.readFileSync(KL+f,'utf8').replace(/\r/g,''),kilavuz={tr:kl('kilavuz.tr.md'),en:kl('kilavuz.en.md')},klKod=kl('kilavuz.js');
if(/<\/script|<!--/i.test(klKod))throw Error('kilavuz.js: kodda </script veya <!-- olamaz');
acorn.parse(klKod,{ecmaVersion:'latest'});
a=a.replace('<!--TD-->','');a=son(a,blok+'\n'+goml('kilavuzSrc',[kilavuz])+'\n<script>\n'+klKod+'</script>\n');
const md=kilavuz.tr.replace(/^(#{2,4}) (.+?) \{#([\w-]+)\}$/gm,'<a id="$3"></a>\n$1 $2').replace(/\[\[(.+?)\]\]/g,'**$1**').split('\n').flatMap((s,i,a)=>s[0]==='|'&&a[i-1]?.[0]!=='|'?[...(a[i-1]?['']:[]),s,'|'+' --- |'.repeat(s.split('|').length-2)]:[s]).join('\n');
fs.writeFileSync(R+'docs/KULLANIM-KILAVUZU.md','<!-- Bu dosya elle düzenlenmez: kaynak/kilavuz/kilavuz.tr.md değiştirilip python3 birlestir.py çalıştırılır. -->\n# Kullanım kılavuzu\n\n'+md);
fs.writeFileSync(R+'ldsf-goruntuleyici.html',a);console.log('birleştirildi:',Buffer.byteLength(a),'bayt');if(hata){console.log(hata,'metnin çevirisi yok; kaynak/dil.json dosyasına ekle');process.exitCode=1}
