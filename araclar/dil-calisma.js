// Çalışma anında dil değiştirme: ekrandaki yazıları sözlükle çevirir, sonra dilYenile() yeniden çizer.
{const P=/*SOZLUK*/[];const T1={tr:new Map(),en:new Map()},T2={tr:[],en:[]},bel=new WeakMap();
const re=s=>new RegExp('^'+s.split(/(\$\{\d+\})/).map(x=>/^\$\{\d+\}$/.test(x)?'([^]*?)':x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('')+'$');
for(const[tr,en]of P)for(const[a,b,k]of[[tr,en,'en'],[en,tr,'tr']])if(/\$\{\d+\}/.test(a)){if(a.replace(/\$\{\d+\}/g,'').replace(/[^\p{L}]/gu,'').length>3)T2[k].push([re(a),[...a.matchAll(/\$\{(\d+)\}/g)].map(m=>m[1]),b,a.length])}else{const t=a.trim();if(!T1[k].has(t))T1[k].set(t,b.trim())}
for(const k in T2)T2[k].sort((a,b)=>b[3]-a[3]);
const tx=(s,k,d=0)=>{const t=s.trim();if(!t)return s;const w=v=>s.replace(t,()=>v);const o=T1[k].get(t);if(o!==undefined)return w(o);
  if(d<3&&s.includes(' · ')){const a=s.split(' · '),b=a.map(x=>tx(x,k,d+1));if(b.every((x,i)=>x!==a[i]))return b.join(' · ')}
  // yan yana eklenmiş cümleler
  if(!d)for(const m of s.matchAll(/[.!?](?= )/g)){const a=s.slice(0,m.index+1),c=s.slice(m.index+1),x=tx(a,k,1);if(x!==a)return x+tx(c,k)}
  if(d<3)for(const[r,ix,b]of T2[k]){const m=t.match(r)||s.match(r);if(m)return(m[0]===s&&s!==t?v=>v:w)(b.replace(/\$\{(\d+)\}/g,(_,i)=>tx(m[ix.indexOf(i)+1],k,d+1)))}
  if(d<3&&s.includes(' · '))return s.split(' · ').map(x=>tx(x,k,d+1)).join(' · ');
  return s};
const cev=(n,key,get,set,k)=>{const s=get();if(!s||!/\p{L}{2}/u.test(s))return;let b=bel.get(n);if(!b)bel.set(n,b={});const e=b[key];const y=e&&e[1]===s&&e[2]===k?e[0]:tx(s,k);if(y!==s){b[key]=[s,y,LG_];set(y)}};
let LG_=LG;
const gez=(D,k)=>{const w=D.createTreeWalker(D.documentElement,5,{acceptNode:n=>/^(SCRIPT|STYLE|IFRAME)$/.test(n.nodeName)||n.parentNode?.nodeName==='TEXTAREA'||n.id==='dilBar'?2:1});
  for(let n=w.currentNode;n;n=w.nextNode()){if(n.nodeType===3)cev(n,'t',()=>n.data,v=>n.data=v,k);else for(const a of['title','placeholder','aria-label','alt'])if(n.hasAttribute?.(a))cev(n,a,()=>n.getAttribute(a),v=>n.setAttribute(a,v),k)}
  for(const n of D.querySelectorAll?.('iframe')||[])if(n.title)cev(n,'title',()=>n.title,v=>n.title=v,k);
  D.documentElement.lang=k};
let no=0;const son=(k,n,b)=>{if(n!==no)return;if(globalThis.dilMesgul?.())return void setTimeout(son,250,k,n,true);if(b)gez(document,k);globalThis.dilYenile?.(s=>tx(s,k))};
globalThis.dilSec=k=>{const eski=LG_;LG=k;try{localStorage.aksiDil=k}catch{}for(const f of dilSabit)f();if(k!==eski){for(const D of[document,...(globalThis.dilPencereler?.()||[])])gez(D,k);LG_=k;son(k,++no)}};
if(LG==='en'){LG_='tr';gez(document,'en');LG_='en';setTimeout(son,0,'en',no)}else document.documentElement.lang='tr'}
