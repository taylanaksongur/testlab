// Kullanım kılavuzu penceresi. Metin kilavuz.tr.md / kilavuz.en.md dosyalarından gelir (araclar/birlestir.cjs gömer).
{
const METIN=JSON.parse(document.getElementById('kilavuzSrc').textContent)[0],apps=document.getElementById('apps');
const YAZI={tr:{dugme:'Kullanım kılavuzu',ara:'Kılavuzda ara',yazdir:'Yazdır / PDF',kapat:'Kapat',icindekiler:'İçindekiler',yok:'Sonuç yok.',var:n=>`${n} bölüm bulundu.`},
  en:{dugme:'User guide',ara:'Search the guide',yazdir:'Print / PDF',kapat:'Close',icindekiler:'Contents',yok:'No results.',var:n=>`${n} sections found.`}};
const el=(t,p={},...c)=>{const e=Object.assign(document.createElement(t),p);e.append(...c);return e};
const kacir=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const ic=s=>kacir(s).replace(/\[\[(.+?)\]\]/g,'<b class="ui">$1</b>').replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/`([^`]+)`/g,'<code>$1</code>').replace(/\[([^\]]+)\]\(#([\w-]+)\)/g,'<a href="#kl-$2" data-git="$2">$1</a>');
// küçük bir Markdown alt kümesi: ##/###/#### başlık {#kimlik}, paragraf, - ve 1. listeleri, tablo
function ciz(md){
  const bolumler=[];let b,liste=null,tablo=null;
  for(const s of md.split('\n')){
    let m=s.match(/^(#{2,4}) (.+?) \{#([\w-]+)\}$/);
    if(m){const d=m[1].length,h=el('h'+d,{innerHTML:ic(m[2]),id:'kl-'+m[3],tabIndex:-1});b={d,id:m[3],h,e:el('section',{},h)};bolumler.push(b);liste=tablo=null;continue}
    if(!b)continue;
    if(m=s.match(/^(- |\d+\. )(.*)/)){const t=m[1]==='- '?'UL':'OL';if(liste?.tagName!==t)b.e.append(liste=el(t.toLowerCase()));liste.append(el('li',{innerHTML:ic(m[2])}));tablo=null;continue}
    if(s[0]==='|'){const h=!tablo;if(h)b.e.append(el('div',{className:'kl-kaydir'},tablo=el('table')));tablo.append(el('tr',{},...s.slice(1,-1).split('|').map(x=>el(h?'th':'td',{innerHTML:ic(x.trim())}))));liste=null;continue}
    liste=tablo=null;if(s.trim())b.e.append(el('p',{innerHTML:ic(s)}));
  }
  return bolumler;
}
const dugme=el('button',{type:'button',id:'kilavuzBtn'});dugme.setAttribute('aria-haspopup','dialog');
apps.insertBefore(dugme,document.getElementById('dilBar'));
document.head.append(el('style',{textContent:`#apps #kilavuzBtn{margin-left:14px;border-bottom:1px solid #49d2e4;border-radius:7px;color:#56e3ec;font-weight:700;align-self:center;margin-bottom:5px;padding:5px 14px}
#kilavuz{position:fixed;inset:0;z-index:3000;display:flex;flex-direction:column;background:#0b1622;color:#e6eff9;font:14px/1.55 system-ui,sans-serif}
html body>#kilavuz[hidden]{display:none!important}html body>#kilavuz#kilavuz:not([hidden]){display:flex!important}
#kilavuz .kl-ust{display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:10px 18px;border-bottom:1px solid #2b4054}
#kilavuz h1{font-size:18px;margin:0 auto 0 0}
#kilavuz input{background:#101b29;color:inherit;border:1px solid #3a536b;border-radius:6px;padding:6px 10px;width:min(280px,60vw)}
#kilavuz button{background:#17293a;color:inherit;border:1px solid #3a536b;border-radius:6px;padding:6px 12px}
#kilavuz .kl-govde{flex:1;display:flex;min-height:0}
#kilavuz nav{width:290px;flex:none;overflow:auto;padding:12px;border-right:1px solid #2b4054;font-size:13px}
#kilavuz nav a{display:block;color:#b9cddd;text-decoration:none;padding:2px 0}#kilavuz nav a:hover{color:#56e3ec}
#kilavuz nav .d2{font-weight:700;color:#e6eff9;margin-top:8px}#kilavuz nav .d3{padding-left:10px}#kilavuz nav .d4{padding-left:22px;font-size:12px}
#kilavuz article{flex:1;overflow:auto;padding:4px 24px 40px}#kilavuz section{max-width:860px}
#kilavuz h2{font-size:21px;margin:26px 0 8px;border-bottom:1px solid #2b4054;padding-bottom:4px}#kilavuz h3{font-size:16px;margin:20px 0 6px}#kilavuz h4{font-size:14px;margin:14px 0 4px;color:#56e3ec}
#kilavuz p{margin:6px 0}#kilavuz a{color:#56e3ec}#kilavuz b.ui{color:#ffd58a;font-weight:600}#kilavuz code{font-size:12px;overflow-wrap:anywhere}
#kilavuz .kl-kaydir{overflow-x:auto}#kilavuz table{border-collapse:collapse;margin:8px 0}#kilavuz th,#kilavuz td{border:1px solid #2b4054;padding:5px 9px;text-align:left;vertical-align:top;white-space:normal}
#kilavuz [hidden]{display:none!important}
@media(max-width:760px){#apps{flex-wrap:wrap}#apps #kilavuzBtn{margin-left:0}#kilavuz .kl-govde{flex-direction:column}#kilavuz nav{width:auto;max-height:28vh;border-right:0;border-bottom:1px solid #2b4054}}
@media print{body.kilavuz-acik>*:not(#kilavuz){display:none!important}
html:has(body.kilavuz-acik),body.kilavuz-acik{overflow:visible!important;height:auto!important;background:#fff!important}
html body>#kilavuz#kilavuz:not([hidden]){position:static;display:block!important;background:#fff;color:#000;font-size:11pt}
#kilavuz .kl-ust input,#kilavuz .kl-ust button,#kilavuz .kl-durum{display:none!important}#kilavuz .kl-govde{display:block}
#kilavuz nav{width:auto;overflow:visible;max-height:none;border:0;columns:2;break-after:page}#kilavuz nav a,#kilavuz nav .d2{color:#000}
#kilavuz article{overflow:visible;padding:0}#kilavuz section{max-width:none}
#kilavuz .kl-kaydir{overflow:visible}#kilavuz table{width:100%;font-size:9pt}#kilavuz th,#kilavuz td{overflow-wrap:anywhere;padding:3px 5px;background:#fff;color:#000}
#kilavuz h2,#kilavuz h3,#kilavuz h4{color:#000;break-after:avoid}#kilavuz a,#kilavuz b.ui{color:#000}#kilavuz th,#kilavuz td{border-color:#888}#kilavuz tr{break-inside:avoid}}`}));
const kok=el('div',{id:'kilavuz',hidden:true});kok.setAttribute('role','dialog');kok.setAttribute('aria-modal','true');kok.setAttribute('aria-labelledby','kl-baslik');document.body.append(kok);
let dil=null,onceki=null;
function kur(){
  const Y=YAZI[LG],B=ciz(METIN[LG]);dil=LG;kok.lang=LG;
  const ara=el('input',{type:'search',id:'kl-ara',placeholder:Y.ara,autocomplete:'off'});ara.setAttribute('aria-label',Y.ara);
  const durum=el('span',{className:'kl-durum'});durum.setAttribute('role','status');
  const yaz=el('button',{type:'button',id:'kl-yazdir',textContent:Y.yazdir}),kap=el('button',{type:'button',id:'kl-kapat',textContent:'✕ '+Y.kapat});
  const nav=el('nav',{},...B.map(b=>b.link=el('a',{href:'#kl-'+b.id,className:'d'+b.d,textContent:b.h.textContent})));nav.setAttribute('aria-label',Y.icindekiler);
  for(const b of B)b.link.dataset.git=b.id;
  const govde=el('article',{},...B.map(b=>b.e));
  kok.replaceChildren(el('div',{className:'kl-ust'},el('h1',{id:'kl-baslik',textContent:Y.dugme}),ara,durum,yaz,kap),el('div',{className:'kl-govde'},nav,govde));
  const suz=()=>{
    const kel=ara.value.toLocaleLowerCase(LG).split(/\s+/).filter(Boolean),ust=[];let n=0;
    for(const b of B){ust.length=b.d-2;const t=b.e.textContent.toLocaleLowerCase(LG),bas=[...ust.filter(Boolean).map(q=>q.h.textContent),b.h.textContent].join(' ').toLocaleLowerCase(LG);
      b.tut=!kel.length||kel.every(k=>t.includes(k)||bas.includes(k));
      // eşleşen bölümün üst başlıkları da görünür kalır
      if(b.tut&&kel.length){n++;for(const q of ust)if(q)q.tut=true}
      ust[b.d-2]=b}
    for(const b of B){b.e.hidden=b.link.hidden=!b.tut}
    durum.textContent=!kel.length?'':n?Y.var(n):Y.yok;
  };
  ara.oninput=suz;
  yaz.onclick=()=>{ara.value='';suz();print()};kap.onclick=kapat;
}
function ac(){onceki=document.activeElement;if(dil!==LG)kur();kok.hidden=false;document.body.classList.add('kilavuz-acik');kok.querySelector('#kl-ara').focus()}
function kapat(){kok.hidden=true;document.body.classList.remove('kilavuz-acik');onceki?.focus?.()}
kok.addEventListener('click',e=>{const a=e.target.closest('a[data-git]');if(!a)return;e.preventDefault();const h=kok.querySelector('#kl-'+a.dataset.git);if(h.closest('section').hidden){const s=kok.querySelector('#kl-ara');s.value='';s.oninput()}h.scrollIntoView();h.focus({preventScroll:true})});
kok.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();kapat()}
  else if(e.key==='Tab'){const f=[...kok.querySelectorAll('input,button,a[href]')].filter(x=>x.offsetParent),i=f.indexOf(document.activeElement),s=e.shiftKey?-1:1;if(f.length&&(i+s<0||i+s>=f.length)){e.preventDefault();f[s>0?0:f.length-1].focus()}}});
const dilUygula=()=>{dugme.textContent=YAZI[LG].dugme;if(!kok.hidden&&dil!==LG)kur()};
for(const id of['dilTr','dilEn'])document.getElementById(id).addEventListener('click',dilUygula);
dugme.onclick=ac;dilUygula();
}
