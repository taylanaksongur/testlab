// İki kayıt arasındaki fark: FFT, PSD, Campbell, şelale ve tepe değişim tablosu. Δ = incelenen − referans.
const G=()=>'11 · İKİ KAYIT FARKI'; // işlev: dil değişince yeniden okunur
// Hann pencereli, yarı bindirmeli güç ortalaması. amp: 0-tepe genlik, psd: tek taraflı
function spektrum(x,dt,N){
  const K=N/2+1,p=new Float64Array(K),re=new Float64Array(N),im=new Float64Array(N);let M=0,s1=0,s2=0;const w=Float64Array.from({length:N},(_,i)=>.5-.5*Math.cos(2*Math.PI*i/N));for(const v of w){s1+=v;s2+=v*v}
  for(let s=0;s+N<=x.length;s+=N/2){let m=0;for(let i=0;i<N;i++)m+=x[s+i];m/=N;for(let i=0;i<N;i++){re[i]=(x[s+i]-m)*w[i];im[i]=0}fft(re,im);for(let i=0;i<K;i++)p[i]+=re[i]**2+im[i]**2;M++}
  const ck=i=>i&&i<N/2?2:1;
  return{M,df:1/(N*dt),amp:Float64Array.from(p,(v,i)=>Math.sqrt(v/M)*ck(i)/s1),psd:Float64Array.from(p,(v,i)=>v/M*ck(i)*dt/s2)};
}
// olcu: 'fark' | 'yuzde' | 'db'; psd ise dB = 10log10. Referans taban altında yüzde ve dB geçersiz
function farkHesapla(a,b,olcu,psd,taban){return Float64Array.from(a,(v,i)=>{const r=b[i];if(!Number.isFinite(v+r))return NaN;if(olcu==='fark')return v-r;if(!(r>taban))return NaN;if(olcu==='yuzde')return 100*(v-r)/r;return v>0?(psd?10:20)*Math.log10(v/r):NaN})}
// Ortak ızgara: iki blok aynı süreyi kapsamalı (NB = NA·dtA/dtB ikinin kuvveti)
function ortakBlok(dtA,dtB,NA){const nb=NA*dtA/dtB,N=Math.round(nb);return Math.abs(nb-N)<1e-6*N&&N>=64&&(N&(N-1))===0?N:0}
function tepeler(y,df,enCok=20){let mx=0;for(let i=1;i<y.length;i++)mx=Math.max(mx,y[i]);const t=[];for(let i=2;i<y.length-1;i++)if(y[i]>y[i-1]&&y[i]>=y[i+1]&&y[i]>.01*mx)t.push(i);return t.sort((a,b)=>y[b]-y[a]).slice(0,enCok)}
function tepeDegisim(a,b,df){
  // listeye her kaydın en yüksek 20 tepesi girer; karşılığı öteki kaydın %1 üstündeki BÜTÜN tepelerinde aranır (ilk 20 dışında kalan tepe "yok" sayılmaz)
  const A=tepeler(a,df),B=tepeler(b,df),TA=tepeler(a,df,Infinity),TB=tepeler(b,df,Infinity),kul=new Set(),o=[],yakin=(l,i,al=()=>true)=>{let e;for(const j of l)if(al(j)&&Math.abs(i-j)<=2&&(e===undefined||Math.abs(i-j)<Math.abs(i-e)))e=j;return e};
  // tepesi olmayan tarafta frekans boş bırakılır; genlik aynı frekans çizgisinden okunur
  for(const i of A){const j=yakin(TB,i,j=>!kul.has(j));if(j!==undefined)kul.add(j);o.push({f:i*df,fr:j===undefined?NaN:j*df,a:a[i],b:b[j??i],durum:j!==undefined?'ikisi':'inc'})}
  for(const j of B){if(kul.has(j)||yakin(A,j)!==undefined)continue;const i=yakin(TA,j);o.push({f:i===undefined?NaN:i*df,fr:j*df,a:a[i??j],b:b[j],durum:i===undefined?'ref_':'ikisi'})}
  return o.sort((p,q)=>Math.abs(q.a-q.b)-Math.abs(p.a-p.b));
}
globalThis.aksiFark={kutula,spektrum,farkHesapla,ortakBlok,tepeler,tepeDegisim,renk:u=>renk(u)};

// sıfır merkezli mavi-nötr-kırmızı; u: -1..1
function renk(u){u=Math.max(-1,Math.min(1,u));const n=[236,238,242],m=u<0?[33,102,172]:[190,30,45],a=Math.abs(u);return n.map((v,i)=>Math.round(v+(m[i]-v)*a))}

const kayitlar=()=>compareData?.channels||[];
function ikinci(v){ // referans kanal
  if(v.kaynak==='ayni')return v.a;
  if(!compareData)fail('Referans kayıt açılmadı. “İkinci kayıt aç” veya “Demo referans” düğmesini kullanın.');
  const c=kayitlar()[+v['b'+anahtar()]];if(!c)fail('Referans kanal seçilmedi.');return c;
}
const anahtar=()=>compareData?compareData.name:'';
const secenekB=()=>kayitlar().map((c,i)=>[String(i),c.name]).filter(([i])=>!kayitlar()[+i].spd);
const devirB=()=>kayitlar().map((c,i)=>[String(i),c.name]).filter(([i])=>kayitlar()[+i].spd);
const esAd=(liste,ad)=>{const i=liste.find(q=>q[1]===ad);return i?i[0]:liste[0]?.[0]||''};
const ortakKontrol=()=>[
  {tur:'kanal',id:'a',etiket:'İncelenen kanal'},
  {tur:'select',id:'kaynak',etiket:'Referans',secenekler:[['dosya','İkinci kayıt'],['ayni','Aynı dosya, başka aralık']]},
  {tur:'select',id:'b'+anahtar(),etiket:'Referans kanal',secenekler:secenekB(),def:v=>esAd(secenekB(),v.a?.name),goster:v=>v.kaynak==='dosya'},
  {tur:'number',id:'bas',etiket:'Referans başlangıcı',birim:'s',def:'0'},
  {tur:'select',id:'n',etiket:'FFT bloğu (incelenen)',secenekler:['512','1024','2048','4096','8192','16384','32768','65536'].map(v=>[v,v]),def:'4096'},
  {tur:'number',id:'fm',etiket:'En yüksek frekans',birim:'Hz',def:'',ipucu:'oto'}];
const olcuKontrol=(yuzde=true)=>({tur:'select',id:'olcu',etiket:'Fark ölçüsü',secenekler:[['fark','Δ (incelenen − referans)'],...(yuzde?[['yuzde','Δ %']]:[]),['db','dB oranı']]});
const olcuBirim=(o,u,psd)=>o==='yuzde'?'%':o==='db'?'dB':psd?`(${u})²/Hz`:u;
// iki kanalın aynı süreli, aynı birimli örnekleri
async function oku2(h){
  const v=h.v,a=v.a;if(!a)h.hata('Kanal seçilmedi.');const b=ikinci(v);
  if(a.acc&&b.acc)setAcc(b,a.unit);if(a.unit!==b.unit)h.hata(`Birimler uyuşmuyor: ${a.unit||'yok'} / ${b.unit||'yok'}. Fark hesaplanmaz.`);
  if(!Number.isFinite(v.bas))h.hata('Referans başlangıcı geçersiz.');
  if(b.name!==a.name)h.not(`Farklı adlı kanallar karşılaştırılıyor: ${a.name} / ${b.name}.`);
  const x=await h.oku(a),sure=(x.n-1)*x.dt,t0=v.bas;if(t0<b.t0-b.dt/2||t0+sure>b.t0+(b.n-1)*b.dt+b.dt)h.hata(`Referans kayıtta ${f4(t0)} s'den başlayan ${f4(sure)} s yok. Aralığı daraltın veya başlangıcı değiştirin.`);
  if(v.kaynak==='ayni'&&Math.abs(t0-x.t0)<x.dt)h.hata('Referans aralığı incelenenle aynı; fark sıfır olur. Başka başlangıç seçin.');
  const y=await h.oku(b,{sec:[t0,t0+sure]});const NA=+v.n,NB=ortakBlok(x.dt,y.dt,NA);
  if(!NB)h.hata(`Örnekleme hızları (${f4(1/x.dt)} ve ${f4(1/y.dt)} Hz) ortak frekans ızgarası vermiyor (oranları ikinin kuvveti olmalı). Yeniden örnekleme yapılmaz.`);
  if(x.n<NA||y.n<NB)h.hata('Seçim FFT bloğundan kısa.');
  const fn=.5/Math.max(x.dt,y.dt),fm=Number.isNaN(v.fm)?fn:v.fm>0?Math.min(v.fm,fn):h.hata('En yüksek frekans pozitif olmalı.');
  return{a,b,x,y,NA,NB,fm,adB:v.kaynak==='ayni'?`${S.fname} @ ${f4(t0)} s`:`${compareData.name} @ ${f4(t0)} s`};
}
const tanimSatiri=q=>`İncelenen: ${S.fname} / ${q.a.name}, ${f4(q.x.t0)}–${f4(q.x.t0+(q.x.n-1)*q.x.dt)} s. Referans: ${q.adB} / ${q.b.name}. Aynı süre, Hann pencere. Δ = incelenen − referans; genlik spektrumu farkı, sinyallerin farkı değildir. Çalışma koşulu eşdeğerliğini kullanıcı doğrulamalıdır.`;

function cizgi(psd){return async h=>{
  const q=await oku2(h),v=h.v,A=spektrum(q.x.x,q.x.dt,q.NA),B=spektrum(q.y.x,q.y.dt,q.NB),K=Math.min(Math.floor(q.fm/A.df+1e-9)+1,A.amp.length,B.amp.length),al=s=>(psd?s.psd:s.amp).subarray(0,K),a=al(A),b=al(B),f=Array.from({length:K},(_,i)=>i*A.df);
  let mx=0;for(const x of b)mx=Math.max(mx,x);const d=farkHesapla(a,b,v.olcu,psd,(psd?1e-9:1e-4)*mx),birim=olcuBirim(v.olcu,q.a.unit,psd);
  h.grafik({cap:[tanimSatiri(q),`${psd?'PSD (tek taraflı)':'Genlik 0-tepe'}, güç ortalaması (${A.M}/${B.M} blok), Δf ${f4(A.df)} Hz.${v.olcu!=='fark'?' Referansı tabanın altında kalan çizgide oran tanımsızdır ve boş bırakılır.':''}`],
    paneller:[{xl:'Frekans [Hz]',xlim:[f[0],f[f.length-1]],yl:psd?`PSD [(${q.a.unit})²/Hz]`:`Genlik 0-tepe [${q.a.unit}]`,h:200,seriler:[{ad:'İncelenen',x:f,y:a,renk:'--c5'},{ad:'Referans',x:f,y:b,renk:'--c2'}]},{xl:'Frekans [Hz]',xlim:[f[0],f[f.length-1]],yl:`Fark [${birim}]`,h:200,seriler:[{x:f,y:d,renk:'--c0'}]}]});
  h.csv(['Frekans Hz','İncelenen','Referans',`Fark ${birim}`],f.map((x,i)=>[x,a[i],b[i],d[i]]));
  if(!psd){const t=tepeDegisim(A.amp.subarray(0,K),B.amp.subarray(0,K),A.df).map(r=>[r.f,r.fr,r.a,r.b,r.a-r.b,r.b>1e-4*mx?100*(r.a-r.b)/r.b:NaN,r.durum==='ikisi'?'İki kayıtta tepe':r.durum==='inc'?'Yalnız incelenende tepe':'Yalnız referansta tepe']);
    h.tablo(['İncelenen Hz','Referans Hz',`İncelenen ${q.a.unit}`,`Referans ${q.a.unit}`,`Δ ${q.a.unit}`,'Δ %','Durum'],t);h.not('Tepe tablosu: her kayıtta en yüksek 20 tepe (en büyüğün %1 üstü), ±2 çizgi içinde eşlenir.')}
}}
aksiModul(()=>({id:'farkfft',ad:'Fark FFT ve tepeler',grup:G(),aciklama:'İki kaydın genlik spektrumu farkı ve tepe değişim tablosu.',kontroller:[...ortakKontrol(),olcuKontrol()],ciz:cizgi(false)}));
aksiModul(()=>({id:'farkpsd',ad:'Fark PSD',grup:G(),aciklama:'İki kaydın PSD farkı.',kontroller:[...ortakKontrol(),olcuKontrol()],ciz:cizgi(true)}));

// blokları devir veya göreli zaman kutularında güç ortalamasıyla toplar
async function kutula(h,s,N,dt,rpm,lo,hi,n,K){
  const T=Array.from({length:n},()=>null),adim=N/2; // seçimin bütün blokları okunur
 
  for(let i=0,m=0;i+N<=s.n;i+=adim,m++){const t=s.t0+(i+N/2)*dt,z=rpm?rpm(t):t-s.t0;if(!(z>=lo&&z<=hi))continue;const sp=spektrum(s.x.subarray(i,i+N),dt,N),j=Math.min(n-1,Math.floor((z-lo)/(hi-lo)*n)),k=T[j]??={p:new Float64Array(K),m:0};for(let f=0;f<K;f++)k.p[f]+=sp.amp[f]**2;k.m++;if(m%64===0)await h.ilerle(i/s.n)}
  return T.map(k=>k&&k.p.map(p=>Math.sqrt(p/k.m)));
}
async function harita(h){
  const q=await oku2(h),v=h.v,devir=v.eksen==='r';let ra=null,rb=null,lo,hi;
  if(devir){const sa=v.sp,sb=v.kaynak==='ayni'?sa:kayitlar()[+v['spb'+anahtar()]];if(!sa||!sb?.spd)h.hata('Devir ekseni için iki kayıtta da devir kanalı gerekli.');
    const A=globalThis.aksiRotor;ra=await A.devirOku(h,sa);const eski=h.sec;h.sec=[q.y.t0,q.y.t0+(q.y.n-1)*q.y.dt];rb=await A.devirOku(h,sb);h.sec=eski;
    const sinir=(s,r)=>{let a=Infinity,b=-Infinity;for(let i=0;i<=400;i++){const z=r(s.t0+(s.n-1)*s.dt*i/400);if(z>0){a=Math.min(a,z);b=Math.max(b,z)}}return[a,b]},[a0,a1]=sinir(q.x,ra),[b0,b1]=sinir(q.y,rb);lo=Math.max(a0,b0);hi=Math.min(a1,b1);
    if(!(hi-lo>.05*hi))h.hata('İki kaydın ortak devir aralığı yok veya devir %5 altında değişiyor. Zaman eksenini seçin veya aralıkları değiştirin.');
  }else{lo=0;hi=(q.x.n-1)*q.x.dt}
  const df=1/(q.NA*q.x.dt),K=Math.min(Math.floor(q.fm/df+1e-9)+1,q.NA/2+1,q.NB/2+1),n=Math.max(2,Math.min(120,Math.floor((q.x.n-q.NA)/(q.NA/2))+1));
  const A=await kutula(h,q.x,q.NA,q.x.dt,ra,lo,hi,n,K),B=await kutula(h,q.y,q.NB,q.y.dt,rb,lo,hi,n,K);
  let mx=0;for(const s of B)if(s)for(const x of s)mx=Math.max(mx,x);
  const D=A.map((a,i)=>a&&B[i]?farkHesapla(a,B[i],v.olcu,false,1e-4*mx):null);if(!D.some(Boolean))h.hata('İki kayıtta eşleşen blok yok.');
  let z=0;const tum=[];for(const s of D)if(s)for(const x of s)if(Number.isFinite(x))tum.push(Math.abs(x));tum.sort((a,b)=>a-b);z=v.olcu==='fark'?tum.at(-1):tum[Math.floor(.995*(tum.length-1))];
  return{q,D,n,K,df,lo,hi,z:v.sinir>0?v.sinir:z||1,devir,birim:olcuBirim(v.olcu,q.a.unit,false)};
}
const haritaKontrol=()=>[...ortakKontrol(),olcuKontrol(),{tur:'select',id:'eksen',etiket:'Eşleştirme ekseni',secenekler:[['r','Devir'],['t','Seçim başından zaman']]},{tur:'kanal',id:'sp',etiket:'İncelenen devir kanalı',filtre:'devir',goster:v=>v.eksen==='r'},
  {tur:'select',id:'spb'+anahtar(),etiket:'Referans devir kanalı',secenekler:devirB(),def:v=>esAd(devirB(),v.sp?.name),goster:v=>v.eksen==='r'&&v.kaynak==='dosya'},{tur:'number',id:'sinir',etiket:'Renk sınırı ±',def:'',ipucu:'oto'}];
const haritaCap=m=>[tanimSatiri(m.q),`${m.devir?'Aynı devir kutusundaki bloklar eşlenir':'Seçim başından aynı süre eşlenir; aynı zaman aynı çalışma koşulu demek değildir'}. Genlik 0-tepe, güç ortalaması, Δf ${f4(m.df)} Hz. Renk: mavi azalma, nötr sıfır, kırmızı artış; boş: iki kayıttan birinde veri yok.`];
const haritaCsv=(h,m)=>h.csv([m.devir?'Devir rpm':'Zaman s','Frekans Hz',`Fark ${m.birim}`],m.D.flatMap((s,i)=>s?Array.from(s,(x,k)=>[m.lo+(i+.5)*(m.hi-m.lo)/m.n,k*m.df,x]):[]).filter(r=>Number.isFinite(r[2])).slice(0,1e6));

// sıfır merkezli harita ve çizgi şelalesi (modül çerçevesi sıralı renk ölçeği kullandığı için burada çizilir)
function farkCiz(m,cap,selale){
  register('freq',S.tab,()=>farkCiz(m,cap,selale));if(!tgt&&cv('freq').clientWidth<100)return;
  const lines=capLines(cap,cv('freq').clientWidth),top=lines.length*14+30,H=plotH(420,top+60),[g,w]=canvas('freq',top+H+50);capDraw(g,lines);
  const fmax=(m.K-1)*m.df,xr=axisLimits('x',[0,fmax]),d=(m.hi-m.lo)/m.n,yad=m.devir?'[rpm]':'[s]';
  let X,Y;
  if(!selale){[X,Y]=frame(g,w,top,H,xr,zoomed('freq','y',[m.lo,m.hi]),false,'Frekans [Hz]',m.devir?'Devir [rpm]':'Zaman [s]');
    const c=document.createElement('canvas');c.width=m.K;c.height=m.n;const cg=c.getContext('2d'),img=cg.createImageData(m.K,m.n);
    m.D.forEach((s,r)=>{if(!s)return;for(let i=0;i<m.K;i++){if(!Number.isFinite(s[i]))continue;const rgb=renk(s[i]/m.z);img.data.set([...rgb,255],4*((m.n-1-r)*m.K+i))}});cg.putImageData(img,0,0);
    g.save();g.beginPath();g.rect(L,top,w-L-R,H);g.clip();g.imageSmoothingEnabled=false;g.drawImage(c,X(-m.df/2),Y(m.hi),X(fmax+m.df/2)-X(-m.df/2),Y(m.lo)-Y(m.hi));g.restore();
  }else{[X]=frame(g,w,top,H,xr,[0,1],'yok','Frekans [Hz]',`Fark [${m.birim}], iz yüksekliği ±${f4(m.z)}`);
    const sec=m.D.map((s,i)=>s?i:-1).filter(i=>i>=0),adim=Math.max(1,Math.ceil(sec.length/30)),iz=sec.filter((_,k)=>k%adim===0),sc=H/(iz.length+2);
    g.save();g.beginPath();g.rect(L,top,w-L-R,H);g.clip();iz.forEach((i,k)=>{const s=m.D[i],base=top+H-(k+1)*sc,yy=v=>base-Math.max(-1,Math.min(1,v/m.z))*sc*1.4;
      g.strokeStyle=css('--line');g.beginPath();g.moveTo(L,base);g.lineTo(w-R,base);g.stroke();
      // piksel başına en büyük artış (kırmızı) ve azalış (mavi)
      let px=NaN,a=0,b=0;const koy=()=>{if(!Number.isFinite(px))return;if(a>0){g.fillStyle='rgb(220,80,80)';g.fillRect(px,yy(a),1,base-yy(a))}if(b<0){g.fillStyle='rgb(70,140,230)';g.fillRect(px,base,1,yy(b)-base)}a=b=0};
      for(let f=0;f<m.K;f++){const x=Math.floor(X(f*m.df));if(x!==px){koy();px=x}const v=s[f];if(Number.isFinite(v)){a=Math.max(a,v);b=Math.min(b,v)}}koy();
      g.fillStyle=css('--ink');g.textAlign='right';g.textBaseline='bottom';g.fillText(f4(m.lo+(i+.5)*d),L-4,base+5)});g.restore();g.fillStyle=css('--dim');g.textAlign='right';g.fillText(yad,L-4,top+12)}
  const bx=w-R-180,by=top-14;for(let i=0;i<120;i++){g.fillStyle=`rgb(${renk(i/59.5-1)})`;g.fillRect(bx+i,by,1.5,8)}
  g.fillStyle=css('--dim');g.textBaseline='middle';g.textAlign='right';g.fillText(f4(-m.z),bx-4,by+4);g.textAlign='left';g.fillText(`${f4(m.z)} ${m.birim}`,bx+123,by+4);
  S.fr=(px,py)=>{const f=xr[0]+(px-L)/(w-L-R)*(xr[1]-xr[0]);if(f<xr[0]||f>xr[1])return'';const k=Math.round(f/m.df);if(selale||py===undefined)return`${f4(k*m.df)} Hz`;const yr=zoomed('freq','y',[m.lo,m.hi]),z=yr[0]+(top+H-py)/H*(yr[1]-yr[0]),i=Math.floor((z-m.lo)/d),v=m.D[i]?.[k];return`${f4(z)} ${yad.slice(1,-1)}, ${f4(k*m.df)} Hz: ${Number.isFinite(v)?f4(v):'—'} ${m.birim}`};
}
const ozelCiz=selale=>async h=>{const m=await harita(h),cap=haritaCap(m);await h.ilerle(.99);h.grafik({paneller:[{xl:'',yl:'',seriler:[]}]});farkCiz(m,cap,selale);haritaCsv(h,m)};
aksiModul(()=>({id:'farkcamp',ad:'Fark Campbell',grup:G(),aciklama:'İki kaydın spektrum haritaları farkı, sıfır merkezli renk.',kontroller:haritaKontrol(),ciz:ozelCiz(false)}));
aksiModul(()=>({id:'farkwf',ad:'Fark şelale',grup:G(),aciklama:'Devir veya zaman dilimlerinde fark spektrumu izleri.',kontroller:haritaKontrol(),ciz:ozelCiz(true)}));
