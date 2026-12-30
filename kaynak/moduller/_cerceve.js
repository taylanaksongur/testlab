// Modül çerçevesi: sekme kaydı, denetimler, veri okuma, ortak çizim. API: kaynak/moduller/README.md
const durum=new Map(); // modül id -> {denetim değerleri}
globalThis.aksiDurum=durum; // proje kaydı okur/yazar
let kuruluImza='';
const kutu=document.createElement('div');kutu.className='bar extra';kutu.id='modulBar';kutu.hidden=true;
$('advanced').parentElement?.insertBefore(kutu,$('advanced').nextSibling); // ekransız sınamada üst öğe yoktur

const GRUPLAR={filtre:()=>'05 · FİLTRE VE PENCERE',istat:()=>'06 · İSTATİSTİK',frekans:()=>'07 · İLERİ FREKANS',zf:()=>'08 · ZAMAN-FREKANS VE DEVİR'};
const grupAdi=g=>GRUPLAR[g]?GRUPLAR[g]():g;

function menuKur(id){
  const d=MODUL.get(id).tanim(),root=$('analysisNav');
  let s=[...(root.children||[])].find(e=>e.dataset&&e.dataset.grup===d.grup);
  if(!s){s=document.createElement('details');s.className='nav-group';s.dataset.grup=d.grup;const h=document.createElement('summary');h.textContent=grupAdi(d.grup);const g=document.createElement('div');g.className='nav-grid';s.append(h,g);const no=parseInt(grupAdi(d.grup),10),sonra=[...(root.children||[])].find(e=>parseInt(grupAdi(e.dataset?.grup||''),10)>no);sonra&&root.insertBefore?root.insertBefore(s,sonra):root.append(s)} // gruplar numara sırasında
  const b=document.createElement('button');b.textContent=d.ad;b.dataset.nav=id;
  b.onclick=()=>{setCockMode(false);tab(id);controls();analyse()};s.children[1].append(b);
}

const kanalListesi=f=>S.ch.filter(c=>f==='hepsi'?true:f==='devir'?!!c.spd:!c.spd);
const sayi=t=>{const s=String(t??'').trim().replace(',','.');return/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(s)?+s:NaN};
// h.v: denetimlerin tipli değerleri
function degerler(d,q){
  const v={};
  for(const k of d.kontroller||[]){
    if(k.tur==='kanal'){
      const l=kanalListesi(k.filtre);let c=l.includes(q[k.id])?q[k.id]:null;
      if(!c&&k.tercih)c=l.find(x=>k.tercih.test(x.name))||null;
      if(!c){const sec=S.on.filter(x=>l.includes(x));c=sec[k.sira||0]||l.filter(x=>!sec.includes(x))[Math.max(0,(k.sira||0)-sec.length)]||l[0]||null}
      v[k.id]=c;
    }else if(k.tur==='checkbox')v[k.id]=q[k.id]??!!k.def;
    else if(k.tur==='number')v[k.id]=sayi(q[k.id]??k.def);
    else v[k.id]=q[k.id]??(typeof k.def==='function'?k.def(v):k.def)??k.secenekler?.[0]?.[0]??'';
  }
  return v;
}

function denetimKur(){
  const m=MODUL.get(S.tab);kutu.hidden=!m;$('baseControls').hidden=!!m;
  if(!m){kuruluImza='';return}
  const d=m.tanim();$('analysisGroup').textContent=grupAdi(d.grup);$('analysisName').textContent=d.ad;$('analysisDesc').textContent=d.aciklama||'';$('analysisBadge').textContent='ENGINEERING ANALYSIS';
  const q=durum.get(S.tab)||durum.set(S.tab,{}).get(S.tab),v=degerler(d,q);
  const imza=[S.tab,LG,...(d.kontroller||[]).map(k=>[k.id,k.goster?!!k.goster(v):1,k.tur==='kanal'?kanalListesi(k.filtre).map(c=>S.ch.indexOf(c)+c.name).join()+'>'+S.ch.indexOf(v[k.id]):typeof k.def==='function'?v[k.id]:''])].join('|');
  if(imza===kuruluImza)return;kuruluImza=imza;
  const out=[];
  for(const k of d.kontroller||[]){
    if(k.goster&&!k.goster(v))continue;
    const l=document.createElement('label'),s=document.createElement('span');s.textContent=k.etiket;let e;
    if(k.tur==='select'||k.tur==='kanal'){
      e=document.createElement('select');
      if(k.tur==='kanal'){e.replaceChildren(...kanalListesi(k.filtre).map(c=>new Option(c.name,S.ch.indexOf(c))));e.value=String(S.ch.indexOf(v[k.id]))}
      else{e.replaceChildren(...k.secenekler.map(([val,ad])=>new Option(ad,val)));e.value=v[k.id]}
    }else{
      e=document.createElement('input');
      if(k.tur==='checkbox'){e.type='checkbox';e.checked=v[k.id]}
      else{e.type='text';e.inputMode='decimal';e.size=8;e.value=q[k.id]??k.def??'';if(k.ipucu)e.placeholder=k.ipucu}
    }
    e.dataset.mk=k.id;
    e.onchange=()=>{q[k.id]=k.tur==='kanal'?S.ch[+e.value]:k.tur==='checkbox'?e.checked:e.value;Z.freq=null;controls();analyse()};
    l.append(s,e);if(k.birim){const u=document.createElement('span');u.textContent=k.birim;l.append(u)}out.push(l);
  }
  kutu.replaceChildren(...out);
}

// ---- ortak çizim
const RENK=i=>css('--c'+(i%8));
const sinirlar=(lo,hi,pay=.05)=>{if(!(hi>=lo))return[0,1];const d=(hi-lo)*pay||Math.abs(hi)*pay||1;return[lo-d,hi+d]};
function seriCiz(g,X,Y,s,xr,w){
  const n=s.x.length,px=[];let a=0,b=n;
  if(s.sirali!==false){let l=0,h=n;while(l<h){const m=(l+h)>>1;s.x[m]<xr[0]?l=m+1:h=m}a=Math.max(0,l-1);h=n;while(l<h){const m=(l+h)>>1;s.x[m]<=xr[1]?l=m+1:h=m}b=Math.min(n,l+1)}
  if(s.nokta){for(let i=a;i<b;i++)if(Number.isFinite(s.x[i])&&Number.isFinite(s.y[i]))g.fillRect(X(s.x[i])-2,Y(s.y[i])-2,4,4);return}
  if(s.sirali!==false&&b-a>=2*(w-L-R)){ // yoğun veri: her piksel sütununda min-maks çubuğu
    let c=null,lo,hi,oa,ob;const kal=globalThis.aksiGrafik?.kalinlik('freq',1.5)??(+$('lineWidth').value||1.5);
    const koy=()=>{if(c===null)return;let y1=Y(hi),y2=Y(lo);if(oa!==undefined){if(y1>ob)y1=ob;if(y2<oa)y2=oa}g.fillRect(c,y1-kal/2,Math.max(1,kal*.8),y2-y1+kal);oa=Y(hi);ob=Y(lo);c=null};
    for(let i=a;i<b;i++){const v=s.y[i];if(!Number.isFinite(v)||!Number.isFinite(s.x[i])){koy();oa=ob=undefined;continue}const x=Math.floor(X(s.x[i]));if(x!==c){koy();c=x;lo=hi=v}else{if(v<lo)lo=v;if(v>hi)hi=v}}koy();return;
  }
  g.beginPath();let pen=false;
  for(let i=a;i<b;i++){if(!Number.isFinite(s.x[i])||!Number.isFinite(s.y[i])){pen=false;continue}pen?g.lineTo(X(s.x[i]),Y(s.y[i])):g.moveTo(X(s.x[i]),Y(s.y[i]));pen=true}
  g.stroke();
}
const enYakin=(x,v)=>{let l=0,h=x.length-1;while(l<h){const m=(l+h)>>1;x[m]<v?l=m+1:h=m}return l&&Math.abs(x[l-1]-v)<=Math.abs(x[l]-v)?l-1:l};

function panelSinir(p){
  if(p.kutular){let lo=Infinity,hi=-Infinity;for(const k of p.kutular){lo=Math.min(lo,k.min);hi=Math.max(hi,k.max)}return[[0,p.kutular.length],p.ylim||sinirlar(lo,hi)]}
  if(p.isi){const h=p.isi;return[p.xlim||[h.x0,h.x1],[h.y0,h.y1]]}
  let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;
  for(const s of p.seriler){
    for(let i=0;i<s.y.length;i++){const y=s.y[i];if(!Number.isFinite(y))continue;const a=s.cubuk?s.x0[i]:s.x[i],b=s.cubuk?s.x1[i]:s.x[i];if(a<x0)x0=a;if(b>x1)x1=b;if(y<y0)y0=y;if(y>y1)y1=y}
    if(s.cubuk&&!p.tabanYok){y0=Math.min(y0,0);y1=Math.max(y1,0)}
  }
  if(!(x1>x0)){x0=Number.isFinite(x0)?x0-.5:0;x1=x0+1}
  return[p.xlim||[x0,x1],p.ylim||sinirlar(y0,y1)];
}

// grafik düzenleyicideki log eksen: yalnız çizgi panellerinde, veri dönüştürülerek
const cizgiPaneli=p=>!p.isi&&!p.kutular&&!p.xetiket&&(p.seriler||[]).every(s=>!s.cubuk&&!s.nokta&&s.sirali!==false);
function logPanel(p){
  const A=globalThis.aksiGrafik,xlog=!!A?.logX('freq'),ylog=!!A?.logY('freq')&&!p.ylog;
  if(!cizgiPaneli(p)||!xlog&&!ylog)return p;
  const l=v=>v>0?Math.log10(v):NaN,sin=(q,f)=>q&&q[1]>0?[q[0]>0?Math.log10(q[0]):f,Math.log10(q[1])]:undefined,ms=Math.min(...p.seriler.map(s=>{for(const v of s.x)if(v>0)return v;return Infinity}));
  let eksi=0;for(const s of p.seriler)for(let i=0;i<s.y.length;i++)if(Number.isFinite(s.x[i])&&Number.isFinite(s.y[i])&&(xlog&&!(s.x[i]>0)||ylog&&!(s.y[i]>0)))eksi++;
  return{...p,eksi,xlog,ylog:p.ylog||ylog,xlim:xlog?sin(p.xlim,Math.log10(ms)):p.xlim,ylim:ylog?sin(p.ylim):p.ylim,isaretler:xlog?(p.isaretler||[]).map(m=>({...m,x:l(m.x)})):p.isaretler,
    okuma:p.okuma&&((x,y)=>p.okuma(xlog?10**x:x,ylog?10**y:y)),seriler:p.seriler.map(s=>({...s,x:xlog?Float64Array.from(s.x,l):s.x,y:ylog?Float64Array.from(s.y,l):s.y}))};
}
function cizimYap(spec){
  register('freq',S.tab,()=>cizimYap(spec));
  if(!tgt&&$('freq').clientWidth<100)return;
  const cap=capLines(spec.cap||[],cv('freq').clientWidth),ch=cap.length*14,P=spec.paneller.map(logPanel),n=P.length;
  const lh=P.map(p=>laneH(p.h||(n>3?110:n>1?190:330),n)),ek=P.map(p=>p.xl||p.xetiket?52:28);
  const[g,w]=canvas('freq',ch+lh.reduce((a,b)=>a+b,0)+ek.reduce((a,b)=>a+b,0)+8);capDraw(g,cap);
  const A=globalThis.aksiGrafik,cz=P.some(cizgiPaneli),d=cv('freq').aksiDestek;if(d){d.xlog=d.ylog=cz;d.lejant=P.some(p=>p.seriler)}
  const renkOf=(s,i)=>{const c=s.renk?css(s.renk):RENK(i);return A?.renk('freq',i,c,s.ad)??c};
  let top=ch+22;const alanlar=[];
  P.forEach((p,k)=>{
    const h=lh[k],[ax,ay]=panelSinir(p);
    const xr=n===1?axisLimits('x',ax,!!p.xlog):zoomed('freq','x',ax,!!p.xlog),yr=n===1&&!p.isi?axisLimits('y',ay,!!p.ylog):zoomed('freq','y',ay,!!p.ylog);if(p.eksi)A?.uyar('freq',logEksik(p.eksi));
    cv('freq').aksiXlog=!!p.xlog;
    const[X,Y]=frame(g,w,top,h,xr,yr,p.ylog?true:false,p.xetiket?'':p.xl||'',p.yl||'');
    if(p.xetiket){g.fillStyle=css('--dim');g.textAlign='center';g.textBaseline='top';let son=-1e9;for(const[v,ad]of p.xetiket){const x=X(v);if(x<L||x>w-R||x-son<g.measureText(ad).width+8)continue;son=x;g.fillText(ad,x,top+h+6)}g.fillText(p.xl||'',(L+w-R)/2,top+h+24)}
    g.save();g.beginPath();g.rect(L,top,w-L-R,h);g.clip();
    if(p.isi){
      const q=p.isi,ny=q.satir.length,nx=q.satir[0].length,c=document.createElement('canvas');c.width=nx;c.height=ny;const cg=c.getContext('2d'),img=cg.createImageData(nx,ny);
      for(let r=0;r<ny;r++)for(let i=0;i<nx;i++){const v=q.satir[r][i];if(!Number.isFinite(v))continue;const rgb=vir((v-q.z0)/((q.z1-q.z0)||1)),o=4*((ny-1-r)*nx+i);img.data[o]=rgb[0];img.data[o+1]=rgb[1];img.data[o+2]=rgb[2];img.data[o+3]=255}
      cg.putImageData(img,0,0);g.imageSmoothingEnabled=false;g.drawImage(c,X(q.x0),Y(q.y1),X(q.x1)-X(q.x0),Y(q.y0)-Y(q.y1));
      if(q.koni){ // koni dışı taranır: q.koni(y) -> geçerli [x başı, x sonu]
        g.fillStyle='rgba(8,12,20,.62)';
        for(let r=0;r<ny;r++){const yy=q.y0+(r+.5)*(q.y1-q.y0)/ny,[a,b]=q.koni(yy),t=Y(q.y0+(r+1)*(q.y1-q.y0)/ny),hh=Y(q.y0+r*(q.y1-q.y0)/ny)-t+.6;
          const xa=X(Math.min(Math.max(a,q.x0),q.x1)),xb=X(Math.max(Math.min(b,q.x1),q.x0));
          if(b<=a)g.fillRect(X(q.x0),t,X(q.x1)-X(q.x0),hh);else{g.fillRect(X(q.x0),t,xa-X(q.x0),hh);g.fillRect(xb,t,X(q.x1)-xb,hh)}}
      }
    }else if(p.kutular){
      const bw=(w-L-R)/p.kutular.length;
      p.kutular.forEach((b,i)=>{const x=X(i+.5),d=Math.min(80,bw*.5)/2,renk=RENK(i);g.strokeStyle=renk;g.fillStyle=renk;g.lineWidth=1.5;
        g.beginPath();g.moveTo(x,Y(b.alt));g.lineTo(x,Y(b.q1));g.moveTo(x,Y(b.q3));g.lineTo(x,Y(b.ust));g.moveTo(x-d/2,Y(b.alt));g.lineTo(x+d/2,Y(b.alt));g.moveTo(x-d/2,Y(b.ust));g.lineTo(x+d/2,Y(b.ust));g.stroke();
        g.globalAlpha=.25;g.fillRect(x-d,Y(b.q3),2*d,Y(b.q1)-Y(b.q3));g.globalAlpha=1;g.strokeRect(x-d,Y(b.q3),2*d,Y(b.q1)-Y(b.q3));g.beginPath();g.moveTo(x-d,Y(b.q2));g.lineTo(x+d,Y(b.q2));g.lineWidth=3;g.stroke();g.lineWidth=1.5;
        for(const v of b.aykiri){g.beginPath();g.arc(x,Y(v),2.5,0,7);g.stroke()}
        g.fillStyle=css('--ink');g.textAlign='center';g.textBaseline='top';g.fillText(b.ad,x,top+4)});
    }else p.seriler.forEach((s,i)=>{
      const renk=renkOf(s,i);g.strokeStyle=renk;g.fillStyle=renk;g.lineWidth=A?.kalinlik('freq',1.5)??(+$('lineWidth').value||1.5);
      if(s.cubuk){const taban=p.tabanYok?top+h:Y(0);for(let j=0;j<s.y.length;j++){if(!Number.isFinite(s.y[j]))continue;const a=X(s.x0[j]),b=X(s.x1[j]),gap=b-a>4?1:0;g.globalAlpha=.8;g.fillRect(a+gap,Math.min(Y(s.y[j]),taban),Math.max(1,b-a-2*gap),Math.abs(taban-Y(s.y[j])));g.globalAlpha=1}}
      else seriCiz(g,X,Y,s,xr,w);
    });
    for(const m of p.isaretler||[]){if(!(m.x>=xr[0]&&m.x<=xr[1]))continue;g.strokeStyle='#ffbb65';g.fillStyle='#ffbb65';g.lineWidth=1;g.setLineDash([5,4]);g.beginPath();g.moveTo(X(m.x),top);g.lineTo(X(m.x),top+h);g.stroke();g.setLineDash([]);g.textAlign='left';g.textBaseline='top';g.fillText(m.ad,X(m.x)+4,top+4)}
    g.restore();
    if(p.isi){ // renk ölçeği
      const bx=w-R-180,by=top-14;for(let i=0;i<120;i++){const c=vir(i/119);g.fillStyle=`rgb(${c[0]|0},${c[1]|0},${c[2]|0})`;g.fillRect(bx+i,by,1.5,8)}
      g.fillStyle=css('--dim');g.textBaseline='middle';g.textAlign='right';g.fillText(f4(p.isi.z0),bx-4,by+4);g.textAlign='left';g.fillText(f4(p.isi.z1),bx+123,by+4);if(p.isi.zl){g.textAlign='right';g.fillText(p.isi.zl,bx-50,by+4)}
    }else if(p.seriler&&p.seriler.length>1&&!A?.kendiLejant('freq')){let x=w-R-6;g.textAlign='right';g.textBaseline='top';for(let i=p.seriler.length-1;i>=0;i--){const s=p.seriler[i];if(!s.ad)continue;const ad=A?.ad('freq',i,s.ad)??s.ad,tw=g.measureText(ad).width;g.fillStyle=css('--zone');g.fillRect(x-tw-20,top+2,tw+24,17);g.fillStyle=renkOf(s,i);g.fillText(ad,x,top+4);g.fillRect(x-tw-16,top+9,11,3);x-=tw+28}}
    alanlar.push({p,top,h,xr,yr});top+=h+ek[k];
  });
  S.fr=(px,py)=>{
    const a=alanlar.find(a=>py<=a.top+a.h+4)||alanlar.at(-1),{p,xr,yr}=a,x=xr[0]+(px-L)/(w-L-R)*(xr[1]-xr[0]);if(x<xr[0]||x>xr[1])return'';
    if(p.okuma)return p.okuma(x,yr[0]+(a.top+a.h-(py??a.top))/a.h*(yr[1]-yr[0]));
    if(p.kutular){const b=p.kutular[Math.floor(x)];return b?`${b.ad}: Q1 ${f4(b.q1)} · Q2 ${f4(b.q2)} · Q3 ${f4(b.q3)}`:''}
    const xb=p.xetiket?'':p.xl?.match(/\[([^\]]+)\]/)?.[1]; // eksen kHz/CPM gösterilse de okunan değer Hz'dir: birimi yaz
    return`${f4(p.xlog?10**x:x)}${xb?' '+xb:''}: `+p.seriler.map(s=>{if(!s.y.length)return'';let i;if(s.cubuk){i=s.x0.findIndex((v,j)=>x>=v&&x<s.x1[j]);if(i<0)return''}else{if(s.sirali===false)return'';i=enYakin(s.x,x)}return Number.isFinite(s.y[i])?`${s.ad?s.ad+': ':''}${f4(p.ylog&&!spec.paneller[alanlar.indexOf(a)].ylog?10**s.y[i]:s.y[i])}`:''}).filter(Boolean).join(' · ');
  };
}

function mesajCiz(t){
  register('freq',S.tab,()=>mesajCiz(t));if(!tgt&&$('freq').clientWidth<100)return;
  const l=capLines([t],cv('freq').clientWidth),[g]=canvas('freq',60+l.length*16);g.fillStyle=css('--warn');g.textAlign='left';g.textBaseline='top';l.forEach((s,i)=>g.fillText(s,L,30+i*16));
}

async function calistir(id,alive){
  const m=MODUL.get(id),d=m.tanim(),q=durum.get(id)||{},v=degerler(d,q),notlar=[];
  S.fr=null;S.table=null;$('gc').disabled=true;$('extraTable').hidden=true;$('extraNote').textContent='';
  let cizildi=false;
  const iptal={},h={
    v,sec:[...S.sel],kanallar:S.on.filter(c=>!c.spd),tumKanallar:S.ch,
    hata:t=>fail(t),
    ilerle:async p=>{if(!await alive(p))throw iptal;return true},
    // seçili aralığın örnekleri, kanal biriminde; sınır aşılırsa veya sonlu olmayan değer varsa hata
    oku:async(c,{enAz=2,enCok=2**22,sec=S.sel}={})=>{
      if(!c)fail('Kanal seçilmedi.');await need(c);let[a,b]=idx(c,sec);if(b-a===enCok+1)b--;const n=b-a; // aralığın iki ucu da dahildir: büyük kayıtta varsayılan seçim 2^21+1 örnektir
      if(n<enAz)fail(`${c.name}: seçimde ${n} örnek var, en az ${enAz} gerekir.`);
      if(n>enCok)fail(`${c.name}: seçimde ${n} örnek var; bu analiz en çok ${enCok} örnekle çalışır (${f4(enCok*c.dt)} s). Aralığı daraltın.`);
      const y=Float64Array.from(await read(c,a,b));for(let i=0;i<y.length;i++)if(!Number.isFinite(y[i]))fail(`${c.name}: seçimde geçersiz (sonlu olmayan) örnek var.`);
      if(!await alive(0))throw iptal;return{x:y,fs:1/c.dt,dt:c.dt,n,t0:c.t0+a*c.dt,birim:c.unit,ad:c.name};
    },
    grafik:spec=>{cizildi=true;cizimYap(spec)},
    csv:(head,rows)=>table(head,rows),
    tablo:(head,rows)=>renderExtraTable(head,rows),
    not:t=>notlar.push(t)
  };
  try{
    await d.ciz(h);
    if(!cizildi)mesajCiz(notlar.join(' ')||'Gösterilecek sonuç yok.');
    $('fr').textContent=$('extraNote').textContent=S.ft=notlar.join(' ');
  }catch(e){
    if(e===iptal)return;if(!await alive(1))return;
    S.table=null;$('gc').disabled=true;$('extraTable').hidden=true;S.fr=null;
    mesajCiz(e.message);$('fr').textContent=S.ft=e.message;
  }
}

// Sekme kaydı. tanim: her çağrıda güncel dilde tanım nesnesi döndüren işlev
globalThis.aksiModul=tanim=>{
  const{id}=tanim();if(MODUL.has(id)||document.querySelector?.(`[data-nav="${id}"]`))throw Error('modül id kullanımda: '+id);
  MODUL.set(id,{tanim,calis:alive=>calistir(id,alive)});TAG[id]='_'+id;menuKur(id);
};
globalThis.modulKontrol=denetimKur;
