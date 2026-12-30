// Rotor dinamiği: full spectrum, full spectrum şelale, mil merkez hattı, Nyquist, kritik devir adayları, açılmış Bode, 1X/2X orbit
const G=()=>'10 · MOTOR VE ROTOR'; // işlev: dil değişince yeniden okunur
const yerBirimi=c=>!c.acc&&/^(µm|μm|um|mm|mil|mils|µin|uin|in|m)(\s*(pk|p-p|pp))?$/i.test(String(c.unit||'').trim());
const probIste=(h,a,b)=>{if(!a||!b||a===b)h.hata('İki farklı yer değiştirme probu kanalı seçin.');for(const c of[a,b])if(!yerBirimi(c))h.hata(`${c.name}: birimi ${c.unit||'yok'}; bu grafik yer değiştirme (µm, mm, mil) ölçen prob ister. İvme veya hız sensörü mil konumu vermez.`);if(a.unit!==b.unit)h.hata('X ve Y probları aynı birimde olmalı.')};
// eşzamanlı iki kanal
async function cift(h,a,b,enAz){
  if(Math.abs(a.dt-b.dt)>a.dt*1e-9)h.hata('Kanalların örnekleme hızları aynı olmalı.');
  const x=await h.oku(a,{enAz}),y=await h.oku(b,{enAz});
  const k=Math.round((y.t0-x.t0)/x.dt);if(Math.abs(y.t0-x.t0-k*x.dt)>x.dt*1e-3)h.hata('Kanalların zaman eksenleri eşzamanlı değil.');
  const i0=Math.max(0,k),j0=Math.max(0,-k),n=Math.min(x.n-i0,y.n-j0);if(n<enAz)h.hata('Eşzamanlı veri yetersiz.');
  return{x:x.x.subarray(i0,i0+n),y:y.x.subarray(j0,j0+n),n,dt:x.dt,t0:x.t0+i0*x.dt};
}
// Devir kanalından zamana göre rpm (doğrusal ara değer)
async function devirOku(h,c){
  if(!c)h.hata('Devir kanalı seçilmedi.');const q=await h.oku(c,{sec:[h.sec[0]-2*c.dt,h.sec[1]+2*c.dt],enCok:2**23});
  return t=>{const i=(t-q.t0)/q.dt;if(!(i>=-1&&i<=q.n))return NaN;const j=Math.max(0,Math.min(q.n-2,Math.floor(i))),u=Math.min(1,Math.max(0,i-j));return Math.abs((q.x[j]+(q.x[j+1]-q.x[j])*u)*c.spd)};
}
// 1PPR kenarları ve titreşim: senkron order satırları
async function tachVeri(h,kanallar,tach,v){
  if(!tach)h.hata('1PPR keyphasor kanalı seçin.');if(kanallar.includes(tach))h.hata('Keyphasor kanalı titreşim kanalından farklı olmalı.');
  const t=await h.oku(tach,{enCok:2**23}),edges=tachEdges(t.x,t.t0,t.dt,v.esik,v.hist);
  if(edges.length<3)h.hata('Yeterli keyphasor darbesi yok. Eşik ve histerezisi denetleyin.');
  const s=[];for(const c of kanallar)s.push(await h.oku(c,{enCok:2**22}));return{edges,s};
}
const senkron=(s,edges,eo,devir)=>synchronousCalc(s.x,s.t0,s.dt,edges,eo,devir);
const tachKontrol=()=>[{tur:'kanal',id:'tach',etiket:'Keyphasor (1PPR)',filtre:'hepsi',tercih:/key|phas|tach|1ppr|1\/rev/i},{tur:'number',id:'esik',etiket:'Yükselen eşik',def:'2.5'},{tur:'number',id:'hist',etiket:'Histerezis',def:'0.5'}];
const devirBlok=()=>({tur:'select',id:'devir',etiket:'Devir/blok',secenekler:[['1','1'],['4','4'],['8','8'],['16','16']],def:'4'});
const yonler=()=>[{tur:'select',id:'prob',etiket:'Y probunun yeri (bakış yönünden)',secenekler:[['ccw','X probundan 90° saat yönü tersinde'],['cw','X probundan 90° saat yönünde']]},
  {tur:'select',id:'donus',etiket:'Mil dönüş yönü (aynı bakıştan)',secenekler:[['ccw','Saat yönü tersi'],['cw','Saat yönü']]}];

// z = x ± jy; + frekans: saat yönü tersine dönen bileşen. İleri (mil ile aynı yön) frekanslar pozitif olacak biçimde işaretlenir.
function tamSpektrum(x,y,dt,N,prob,donus,a=0,b=x.length){
  const w=Float64Array.from({length:N},(_,i)=>.5-.5*Math.cos(2*Math.PI*i/N)),p=new Float64Array(N),re=new Float64Array(N),im=new Float64Array(N),sy=prob==='cw'?-1:1,sd=donus==='cw'?-1:1;let M=0;
  for(let s=a;s+N<=b;s+=N/2){let mx=0,my=0;for(let i=0;i<N;i++){mx+=x[s+i];my+=y[s+i]}mx/=N;my/=N;for(let i=0;i<N;i++){re[i]=(x[s+i]-mx)*w[i];im[i]=sy*(y[s+i]-my)*w[i]}fft(re,im);for(let i=0;i<N;i++)p[i]+=re[i]**2+im[i]**2;M++}
  const f=new Float64Array(N-1),g=new Float64Array(N-1),sw=N/2,df=1/(N*dt);
  for(let j=0;j<N-1;j++){const k=j-N/2+1,i=((k*sd)%N+N)%N;f[j]=k*df;g[j]=Math.sqrt(p[i]/M)/sw}
  return{f,g,df,M};
}
const fazAc=p=>{const o=new Float64Array(p.length);let on=NaN,ek=0;for(let i=0;i<p.length;i++){const v=p[i];if(!Number.isFinite(v)){o[i]=NaN;continue}if(Number.isFinite(on))ek-=360*Math.round((v-on)/360);on=v;o[i]=v+ek}return o};
// Orbit: x(θ)=Σ rx cos kθ − qx sin kθ. İleri/geri dairesel yarıçaplar (saat yönü tersi +)
function orbitYon(X,Y,sy){const u=[X.r-sy*Y.q,X.q+sy*Y.r],v=[X.r+sy*Y.q,-X.q+sy*Y.r];return{arti:Math.hypot(...u)/2,eksi:Math.hypot(...v)/2}}
// Kritik devir adayları: rows [{rpm,amp,phase?}] devire göre kutulanır, belirginliği yeterli tepeler aranır
function adaylar(rows,oran=.2,fazSinir=45,kutu=120){
  const s=rows.filter(r=>Number.isFinite(r.rpm+r.amp)).sort((a,b)=>a.rpm-b.rpm);if(s.length<8)return{egri:[],aday:[]};
  const lo=s[0].rpm,hi=s.at(-1).rpm;if(!(hi-lo>.05*hi))return{egri:[],aday:[],dar:true};
  const n=Math.max(8,Math.min(kutu,Math.floor(s.length/3))),d=(hi-lo)/n,B=Array.from({length:n},()=>[0,0,0,0,0]);
  for(const r of s){const q=B[Math.min(n-1,Math.floor((r.rpm-lo)/d))];q[0]+=r.rpm;q[1]+=r.amp;if(Number.isFinite(r.phase)){q[2]+=Math.cos(r.phase*Math.PI/180);q[3]+=Math.sin(r.phase*Math.PI/180);q[4]++}}
  const egri=B.map((q,i)=>{const m=s.filter(r=>Math.min(n-1,Math.floor((r.rpm-lo)/d))===i).length;return m?{rpm:q[0]/m,amp:q[1]/m,phase:q[4]?Math.atan2(q[3],q[2])*180/Math.PI:NaN}:null}).filter(Boolean);
  const A=egri.map(q=>q.amp),mx=Math.max(...A),F=fazAc(egri.map(q=>q.phase)),aday=[];
  for(let i=1;i<A.length-1;i++){
    if(!(A[i]>A[i-1]&&A[i]>=A[i+1]))continue;
    let sol=A[i],sag=A[i];for(let j=i-1;j>=0&&A[j]<=A[i];j--)sol=Math.min(sol,A[j]);for(let j=i+1;j<A.length&&A[j]<=A[i];j++)sag=Math.min(sag,A[j]);
    if(!(A[i]-Math.max(sol,sag)>=oran*mx))continue;
    const h=A[i]/Math.SQRT2,kes=adim=>{for(let j=i;j+adim>=0&&j+adim<A.length;j+=adim)if(A[j+adim]<h){const u=(A[j]-h)/(A[j]-A[j+adim]);return{rpm:egri[j].rpm+u*(egri[j+adim].rpm-egri[j].rpm),faz:F[j]+u*(F[j+adim]-F[j])}}return null};
    const a=kes(-1),b=kes(1),dfaz=a&&b?Math.abs(b.faz-a.faz):NaN;
    aday.push({rpm:egri[i].rpm,amp:A[i],n1:a?a.rpm:NaN,n2:b?b.rpm:NaN,q:a&&b?egri[i].rpm/(b.rpm-a.rpm):NaN,dfaz,durum:!Number.isFinite(dfaz)?'yok':dfaz>=fazSinir?'uyumlu':'zayif'});
  }
  return{egri,aday};
}
globalThis.aksiRotor={tamSpektrum,fazAc,orbitYon,adaylar,yerBirimi};

const genelFreq=()=>[{tur:'select',id:'n',etiket:'FFT bloğu',secenekler:['512','1024','2048','4096','8192','16384','32768'].map(v=>[v,v]),def:'4096'},{tur:'number',id:'fm',etiket:'En yüksek |f|',birim:'Hz',def:'',ipucu:'oto'}];
const probKontrol=()=>[{tur:'kanal',id:'x',etiket:'X probu',sira:0},{tur:'kanal',id:'y',etiket:'Y probu',sira:1},...yonler()];
const fmSec=(v,dt)=>Number.isNaN(v.fm)?.5/dt:v.fm>0?Math.min(v.fm,.5/dt):fail('En yüksek frekans pozitif olmalı.');

aksiModul(()=>({id:'fullspec',ad:'Full spectrum',grup:G(),aciklama:'X-Y yer değiştirme problarından ileri ve geri dönen bileşenler.',
  kontroller:[...probKontrol(),...genelFreq()],
  async ciz(h){const v=h.v;probIste(h,v.x,v.y);const N=+v.n,q=await cift(h,v.x,v.y,N),r=tamSpektrum(q.x,q.y,q.dt,N,v.prob,v.donus),fm=fmSec(v,q.dt);
    h.grafik({cap:[`Dönen vektör genliği (dairesel bileşenin yarıçapı, 0-tepe). Pozitif frekans: ileri dönüş (mil ile aynı yön); negatif: geri. Hann pencere, ${r.M} blok güç ortalaması, Δf ${f4(r.df)} Hz. ${v.x.name} (X), ${v.y.name} (Y).`],
      paneller:[{xl:'İşaretli frekans [Hz]',yl:`Genlik [${v.x.unit}]`,xlim:[-fm,fm],seriler:[{x:r.f,y:r.g}],isaretler:[{x:0,ad:'0'}]}]});
    h.csv(['İşaretli frekans Hz',`Genlik ${v.x.unit}`],Array.from(r.f,(f,i)=>[f,r.g[i]]));
    h.not('Sonuç, seçtiğiniz prob yerleşimi ve dönüş yönü doğruysa geçerlidir.');
  }}));

aksiModul(()=>({id:'fullwf',ad:'Full spectrum şelale',grup:G(),aciklama:'Full spectrumun zaman veya devirle değişimi.',
  kontroller:[...probKontrol(),...genelFreq(),{tur:'select',id:'eksen',etiket:'Dikey eksen',secenekler:[['t','Zaman'],['r','Devir']]},{tur:'kanal',id:'sp',etiket:'Devir kanalı',filtre:'devir',goster:v=>v.eksen==='r'}],
  async ciz(h){const v=h.v;probIste(h,v.x,v.y);const N=+v.n,q=await cift(h,v.x,v.y,N),fm=fmSec(v,q.dt),M=Math.floor((q.n-N)/(N/2))+1,hop=N/2*q.dt;
    const rpm=v.eksen==='r'?await devirOku(h,v.sp):null,K=Math.min(N/2-1,Math.floor(fm*N*q.dt)),df=1/(N*q.dt),an=m=>q.t0+(m*N/2+N/2)*q.dt;let y0,y1,n,yer;
    // bütün bloklar okunur; satır sayısından çok blok varsa aynı satıra düşenlerin güç ortalaması alınır
    if(rpm){let lo=Infinity,hi=-Infinity,ok=0;for(let m=0;m<M;m++){const r=rpm(an(m));if(Number.isFinite(r)){ok++;lo=Math.min(lo,r);hi=Math.max(hi,r)}}if(!ok)h.hata('Seçilen aralıkta devir verisi yok.');if(!(hi-lo>.05*hi))h.hata('Devir %5 altında değişiyor; devir ekseni anlamsız. Zaman eksenini seçin.');
      n=Math.max(4,Math.min(100,Math.floor(ok/2)));y0=lo;y1=hi;yer=m=>{const r=rpm(an(m));return Number.isFinite(r)?Math.min(n-1,Math.floor((r-lo)/(hi-lo)*n)):-1}}
    else{n=Math.min(400,M);y0=an(0)-hop/2;y1=an(M-1)+hop/2;yer=m=>Math.floor(m*n/M)}
    const T=Array.from({length:n},()=>({p:null,m:0}));
    for(let m=0;m<M;m++){if(m%64===0)await h.ilerle(m/M);const i=yer(m);if(i<0)continue;const s=m*N/2,g=tamSpektrum(q.x,q.y,q.dt,N,v.prob,v.donus,s,s+N).g,z=T[i];z.p??=new Float64Array(2*K+1);for(let k=0;k<=2*K;k++)z.p[k]+=g[N/2-1-K+k]**2;z.m++}
    const satir=T.map(z=>z.m?z.p.map(p=>Math.sqrt(p/z.m)):new Float64Array(2*K+1).fill(NaN));
    let z1=0;for(const s of satir)for(const a of s)if(a>z1)z1=a;
    h.grafik({cap:[`Dönen vektör genliği (0-tepe). Pozitif frekans: ileri dönüş; negatif: geri. Hann, ${N} örnek blok. ${rpm?'Aynı devir kutusuna düşen bloklar güç ortalamasıdır; boş satır: o devirde blok yok.':M>n?`${M} blok ${n} satıra güç ortalamasıyla toplandı.`:'Her satır bir blok.'}`],
      paneller:[{xl:'İşaretli frekans [Hz]',yl:rpm?'Devir [rpm]':'Zaman [s]',h:380,isi:{x0:-(K+.5)*df,x1:(K+.5)*df,y0,y1,satir,z0:0,z1:z1||1,zl:v.x.unit}}]});
    h.csv([rpm?'Devir rpm':'Zaman s','İşaretli frekans Hz',`Genlik ${v.x.unit}`],satir.flatMap((s,r)=>Array.from(s,(a,i)=>[y0+(r+.5)*(y1-y0)/satir.length,(i-K)*df,a])).filter(q=>Number.isFinite(q[2])).slice(0,1e6));
  }}));

const esit=(xs,ys,H=420)=>{ // eşit ölçekli eksen sınırları (çizim anındaki panel boyutuna göre)
  let a=Infinity,b=-Infinity,c=Infinity,d=-Infinity;for(const x of xs)if(Number.isFinite(x)){a=Math.min(a,x);b=Math.max(b,x)}for(const y of ys)if(Number.isFinite(y)){c=Math.min(c,y);d=Math.max(d,y)}
  const sinir=()=>{const W=cv('freq').clientWidth-L-R,Y=laneH(H,1),o=Math.max((b-a)/W,(d-c)/Y)*1.12||1,mx=(a+b)/2,my=(c+d)/2;return[[mx-o*W/2,mx+o*W/2],[my-o*Y/2,my+o*Y/2]]};
  return{h:H,get xlim(){return sinir()[0]},get ylim(){return sinir()[1]}};
};
const panel=(eq,o)=>Object.defineProperties(o,Object.getOwnPropertyDescriptors(eq));

aksiModul(()=>({id:'sclmerkez',ad:'Mil merkez hattı',grup:G(),aciklama:'Yaklaşım problarının DC (ortalama) konumundan mil merkezinin hareketi.',
  kontroller:[{tur:'kanal',id:'x',etiket:'X probu',sira:0},{tur:'kanal',id:'y',etiket:'Y probu',sira:1},{tur:'checkbox',id:'dc',etiket:'Kanallar DC konum içeriyor (AC kuplaj yok)'},{tur:'number',id:'blok',etiket:'Ortalama süresi',birim:'s',def:'0.5'},{tur:'number',id:'bosluk',etiket:'Yatak boşluğu yarıçapı (isteğe bağlı)',def:''},{tur:'kanal',id:'sp',etiket:'Devir kanalı',filtre:'devir'}],
  async ciz(h){const v=h.v;probIste(h,v.x,v.y);if(!v.dc)h.hata('Mil merkez hattı yalnız DC konum ölçümünden çizilir. Kanallar AC kuplajlı değilse kutuyu işaretleyin.');
    if(!(v.blok>0))h.hata('Ortalama süresi pozitif olmalı.');const q=await cift(h,v.x,v.y,8),B=Math.max(1,Math.round(v.blok/q.dt)),n=Math.floor(q.n/B);if(n<2)h.hata('Seçim en az iki ortalama süresi kadar olmalı.');if(n>20000)h.hata('Nokta sayısı çok büyük; ortalama süresini artırın.');
    let mx=0,my=0,sx=0,sy=0;for(let i=0;i<q.n;i++){mx+=q.x[i];my+=q.y[i]}mx/=q.n;my/=q.n;for(let i=0;i<q.n;i++){sx+=(q.x[i]-mx)**2;sy+=(q.y[i]-my)**2}sx=Math.sqrt(sx/q.n);sy=Math.sqrt(sy/q.n);
    if(Math.abs(mx)<.02*sx&&Math.abs(my)<.02*sy)h.hata('Sinyallerde DC bileşen görünmüyor (ortalama sıfıra yakın); kanallar AC kuplajlı olabilir. Merkez hattı çizilmedi.');
    const rpm=v.sp?await devirOku(h,v.sp):null,p=Array.from({length:n},(_,k)=>{let a=0,b=0;for(let i=k*B;i<(k+1)*B;i++){a+=q.x[i];b+=q.y[i]}const t=q.t0+(k+.5)*B*q.dt;return{t,x:a/B,y:b/B,rpm:rpm?rpm(t):NaN}});
    const x0=p[0].x,y0=p[0].y,X=p.map(r=>r.x-x0),Y=p.map(r=>r.y-y0),seriler=[{ad:'Merkez hattı',x:X,y:Y,sirali:false},{ad:'Başlangıç',x:[0],y:[0],nokta:true,renk:'--c2'},{ad:'Son',x:[X.at(-1)],y:[Y.at(-1)],nokta:true,renk:'--c5'}];
    const px=[...X],py=[...Y];if(v.bosluk>0){const a=Array.from({length:181},(_,i)=>i*Math.PI/90),cx=a.map(t=>v.bosluk*Math.cos(t)),cy=a.map(t=>v.bosluk*Math.sin(t)+v.bosluk);seriler.push({ad:'Boşluk çemberi (başlangıç altta)',x:cx,y:cy,sirali:false,renk:'--c4'});px.push(...cx);py.push(...cy)}
    h.grafik({cap:[`İlk ${f4(v.blok)} s ortalamasına göre konum (eşit ölçek). Her nokta ${f4(v.blok)} s ortalama. Prob eksenleri X-Y olarak çizilir; yerçekimi yönüne döndürülmez. ${v.bosluk>0?'Boşluk çemberi, başlangıç konumunu çemberin en altı varsayar.':''}`],paneller:[panel(esit(px,py),{xl:`X konumu [${v.x.unit}]`,yl:`Y konumu [${v.y.unit}]`,seriler})]});
    const bas=['Zaman s','Devir rpm',`X ${v.x.unit}`,`Y ${v.y.unit}`],satir=p.map((r,i)=>[r.t,r.rpm,X[i],Y[i]]);h.csv(bas,satir);
  }}));

aksiModul(()=>({id:'bodeac',ad:'Bode (açılmış faz)',grup:G(),aciklama:'Keyphasor referanslı order genliği ve açılmış fazı; hızlanma ve yavaşlama ayrı.',
  kontroller:[{tur:'kanal',id:'c',etiket:'Kanal'},...tachKontrol(),{tur:'number',id:'eo',etiket:'EO',def:'1'},devirBlok(),{tur:'number',id:'egim',etiket:'Kararlı sayılan devir eğimi',birim:'rpm/s',def:'20'},{tur:'number',id:'taban',etiket:'Faz için en düşük genlik (en büyüğün %)',def:'5'}],
  async ciz(h){const v=h.v;if(!v.c)h.hata('Kanal seçilmedi.');const{edges,s}=await tachVeri(h,[v.c],v.tach,v),r=senkron(s[0],edges,v.eo,+v.devir);if(r.rows.length<3)h.hata('Yeterli geçerli devir bloğu yok.');
    const mx=Math.max(...r.rows.map(q=>q.amp)),faz=fazAc(r.rows.map(q=>q.amp>=v.taban/100*mx?q.phase:NaN)),yon=egimSinifla(r.rows.map(q=>q.t),r.rows.map(q=>q.rpm),v.egim);
    const grup=[[1,'Hızlanma','--c0'],[-1,'Yavaşlama','--c1'],[0,'Kararlı','--c2']].filter(g=>yon.includes(g[0]));
    const seri=al=>grup.map(([k,ad,renk])=>{const i=r.rows.map((_,i)=>i).filter(i=>yon[i]===k).sort((a,b)=>r.rows[a].rpm-r.rows[b].rpm);return{ad,renk,x:i.map(j=>r.rows[j].rpm),y:i.map(j=>al(j)),nokta:true}});
    h.grafik({cap:[`EO ${f4(v.eo)}, ${v.devir} devirlik bloklar. Faz: keyphasor kenarına göre kosinüs fazı (pozitif: önde); zaman sırasında açılmıştır. Genliği eşik altında kalan noktada faz gösterilmez. Keyphasor gecikmesi düzeltilmez.`],
      paneller:[{yl:`Genlik 0-tepe [${v.c.unit}]`,xl:'Devir [rpm]',h:200,seriler:seri(j=>r.rows[j].amp)},{yl:'Faz (açılmış) [°]',xl:'Devir [rpm]',h:200,seriler:seri(j=>faz[j])}]});
    const bas=['Zaman s','Devir rpm',`Genlik 0-pk ${v.c.unit}`,'Faz deg','Açılmış faz deg','Sınıf'],satir=r.rows.map((q,i)=>[q.t,q.rpm,q.amp,q.phase,faz[i],yon[i]>0?'Hızlanma':yon[i]<0?'Yavaşlama':'Kararlı']);h.csv(bas,satir);h.tablo(bas,satir);
    if(r.invalid)h.not(`${r.invalid} geçersiz blok atlandı.`);
  }}));

aksiModul(()=>({id:'nyquist',ad:'Nyquist',grup:G(),aciklama:'Senkron order cevabının veya kuvvet girişli FRF’nin kompleks düzlemde izi.',
  kontroller:[{tur:'select',id:'kaynak',etiket:'Kaynak',secenekler:[['sync','Senkron order (keyphasor)'],['frf','FRF H1 (kuvvet girişi)']]},{tur:'kanal',id:'c',etiket:'Cevap kanalı'},
    ...tachKontrol().map(k=>({...k,goster:v=>v.kaynak==='sync'})),{tur:'number',id:'eo',etiket:'EO',def:'1',goster:v=>v.kaynak==='sync'},{...devirBlok(),goster:v=>v.kaynak==='sync'},
    {tur:'kanal',id:'f',etiket:'Kuvvet kanalı (N)',filtre:'hepsi',tercih:/force|kuvvet/i,goster:v=>v.kaynak==='frf'},{tur:'number',id:'lo',etiket:'Alt frekans',birim:'Hz',def:'10',goster:v=>v.kaynak==='frf'},{tur:'number',id:'hi',etiket:'Üst frekans',birim:'Hz',def:'1000',goster:v=>v.kaynak==='frf'},{tur:'number',id:'coh',etiket:'En düşük koherans',def:'0.8',goster:v=>v.kaynak==='frf'}],
  async ciz(h){const v=h.v;if(!v.c)h.hata('Kanal seçilmedi.');let p,birim,renkAd,cap;
    if(v.kaynak==='sync'){const{edges,s}=await tachVeri(h,[v.c],v.tach,v),r=senkron(s[0],edges,v.eo,+v.devir);p=r.rows.map(q=>({z:q.rpm,re:q.r,im:q.q}));birim=v.c.unit;renkAd='rpm';cap=`EO ${f4(v.eo)} senkron cevabı (0-tepe), keyphasor referanslı; ${v.devir} devirlik bloklar.`}
    else{if(!v.f||!/^(N|newton|lbf)$/i.test(v.f.unit))h.hata('N veya lbf biriminde kuvvet kanalı gerekli.');if(v.f===v.c)h.hata('Kuvvet ve cevap için iki farklı kanal seçin.');if(!(v.lo>=0&&v.hi>v.lo&&v.coh>=0&&v.coh<=1))h.hata('Frekans aralığı veya koherans sınırı geçersiz.');
      const q=await cift(h,v.f,v.c,4096),N=Math.min(8192,2**Math.floor(Math.log2(q.n/4))),fs=1/q.dt;if(N<256)h.hata('FRF için seçim kısa.');const z=frf(q.x,q.y,N);p=[];for(let i=1;i<z.re.length;i++){const f=i*fs/N;if(f>=v.lo&&f<=v.hi&&z.coh[i]>=v.coh)p.push({z:f,re:z.re[i],im:z.im[i]})}
      birim=`${v.c.unit}/${v.f.unit}`;renkAd='Hz';cap=`H1 = Gxy/Gxx, Hann, ${z.M} blok, Δf ${f4(fs/N)} Hz; koheransı ${f4(v.coh)} altındaki çizgiler gösterilmez.`}
    if(p.length<2)h.hata('Gösterilecek yeterli nokta yok (eşik, aralık veya koherans sınırını denetleyin).');
    const z0=Math.min(...p.map(q=>q.z)),z1=Math.max(...p.map(q=>q.z)),n=z1>z0?5:1,seriler=[{ad:'',x:p.map(q=>q.re),y:p.map(q=>q.im),sirali:false,renk:'--line'}];
    for(let k=0;k<n;k++){const s=p.filter(q=>Math.min(n-1,Math.floor((q.z-z0)/((z1-z0)||1)*n))===k);if(s.length)seriler.push({ad:`${f4(z0+k*(z1-z0)/n)}–${f4(z0+(k+1)*(z1-z0)/n)} ${renkAd}`,x:s.map(q=>q.re),y:s.map(q=>q.im),nokta:true,renk:'--c'+k})}
    h.grafik({cap:[cap+' Eşit ölçek; renk devir veya frekans dilimidir.'],paneller:[panel(esit([0,...p.map(q=>q.re)],[0,...p.map(q=>q.im)]),{xl:`Gerçek [${birim}]`,yl:`Sanal [${birim}]`,seriler})]});
    h.csv([renkAd,`Gerçek ${birim}`,`Sanal ${birim}`],p.map(q=>[q.z,q.re,q.im]));
  }}));

aksiModul(()=>({id:'kritik',ad:'Kritik devir adayları',grup:G(),aciklama:'Order genliğinin devire göre tepeleri. Sonuçlar adaydır; kesin kritik hız veya arıza tanısı değildir.',
  kontroller:[{tur:'kanal',id:'c',etiket:'Kanal'},{tur:'select',id:'ref',etiket:'Devir referansı',secenekler:[['rpm','Devir kanalı (faz yok)'],['tach','Keyphasor (fazlı)']]},{tur:'kanal',id:'sp',etiket:'Devir kanalı',filtre:'devir',goster:v=>v.ref==='rpm'},...tachKontrol().map(k=>({...k,goster:v=>v.ref==='tach'})),
    {tur:'number',id:'eo',etiket:'EO',def:'1'},devirBlok(),{tur:'number',id:'belirgin',etiket:'En az belirginlik (en büyüğün %)',def:'20'},{tur:'number',id:'faz',etiket:'En az faz değişimi',birim:'°',def:'45',goster:v=>v.ref==='tach'}],
  async ciz(h){const v=h.v;if(!v.c)h.hata('Kanal seçilmedi.');let rows;if(!(v.eo>0&&v.belirgin>0&&v.belirgin<=100))h.hata('EO ve belirginlik pozitif olmalı.');
    if(v.ref==='tach'){const{edges,s}=await tachVeri(h,[v.c],v.tach,v);rows=senkron(s[0],edges,v.eo,+v.devir).rows}
    else{const q=await h.oku(v.c),rpm=await devirOku(h,v.sp);rows=globalThis.aksiOrder.orderIz(q,rpm,v.eo,+v.devir)}
    const r=adaylar(rows,v.belirgin/100,Number.isFinite(v.faz)?v.faz:45);if(r.dar)h.hata('Devir %5 altında değişiyor; devir taraması olmadan aday aranmaz.');if(!r.egri.length)h.hata('Yeterli geçerli devir bloğu yok.');
    const paneller=[{xl:'Devir [rpm]',yl:`EO ${f4(v.eo)} genlik 0-tepe [${v.c.unit}]`,h:220,seriler:[{x:r.egri.map(q=>q.rpm),y:r.egri.map(q=>q.amp)}],isaretler:r.aday.map((a,i)=>({x:a.rpm,ad:`aday ${i+1}`}))}];
    if(v.ref==='tach'){const f=fazAc(r.egri.map(q=>q.phase));paneller.push({xl:'Devir [rpm]',yl:'Faz (açılmış) [°]',h:180,seriler:[{x:r.egri.map(q=>q.rpm),y:Array.from(f)}],isaretler:r.aday.map((a,i)=>({x:a.rpm,ad:`aday ${i+1}`}))})}
    h.grafik({cap:['Kritik devir ADAYLARI: devire göre kutulanmış genlik eğrisinin belirgin tepeleri. Yapısal rezonans, ölçüm etkisi veya başka kaynak olabilir; doğrulama gerekir. Q = tepe devri / yarı güç genişliği (hızlı devir taramasında güvenilmez).'],paneller});
    const bas=['Aday','Tepe devri rpm',`Genlik ${v.c.unit}`,'Alt yarı güç rpm','Üst yarı güç rpm','Q (tahmin)','Faz değişimi °','Değerlendirme'],
      satir=r.aday.map((a,i)=>[i+1,a.rpm,a.amp,a.n1,a.n2,a.q,a.dfaz,a.durum==='yok'?'Aday (faz bilgisi yok)':a.durum==='uyumlu'?'Aday (faz değişimi uyumlu)':'Zayıf aday (faz doğrulamıyor)']);
    h.csv(bas,satir);h.tablo(bas,satir);if(!r.aday.length)h.not('Bu eşiklerle aday tepe bulunmadı. Bu, kritik devir olmadığını göstermez.');
  }}));

aksiModul(()=>({id:'orbit12',ad:'Orbit (1X / 2X)',grup:G(),aciklama:'Keyphasor senkron ham, 1X ve 2X yörünge ve dönüş yönü.',
  kontroller:[...probKontrol(),...tachKontrol(),{tur:'select',id:'ne',etiket:'Gösterim',secenekler:[['1','1X süzülmüş'],['2','2X süzülmüş'],['12','1X + 2X'],['ham','Ham (süzülmemiş)']]},{tur:'number',id:'tur_',etiket:'Gösterilen devir (ham)',def:'8'}],
  async ciz(h){const v=h.v;probIste(h,v.x,v.y);const{edges,s}=await tachVeri(h,[v.x,v.y],v.tach,v),[a,b]=s,u=v.x.unit,sy=v.prob==='cw'?-1:1,donus=v.donus==='cw'?-1:1;
    const i0=edges.findIndex(t=>t>=Math.max(a.t0,b.t0)+.001);let e=edges.slice(Math.max(0,i0)).filter(t=>t<=Math.min(a.t0+(a.n-1)*a.dt,b.t0+(b.n-1)*b.dt)-.001);if(e.length<3)h.hata('Seçimde en az iki tam devir gerekli.');
    const rpm=Array.from({length:e.length-1},(_,i)=>60/(e[i+1]-e[i])),lo=Math.min(...rpm),hi=Math.max(...rpm),ort=rpm.reduce((p,q)=>p+q,0)/rpm.length;
    if(v.ne!=='ham'&&hi-lo>.05*ort)h.hata(`Devir seçimde ${f4(lo)}–${f4(hi)} rpm arasında değişiyor; süzülmüş orbit için en çok %5 değişen bir aralık seçin.`);
    let px,py,yonYazi='',cap;
    if(v.ne==='ham'){if(!(Number.isInteger(v.tur_)&&v.tur_>=1&&v.tur_<=200))h.hata('Devir sayısı 1–200 olmalı.');const k=Math.max(0,Math.floor((e.length-1-v.tur_)/2)),t0=e[k],t1=e[Math.min(e.length-1,k+v.tur_)],al=q=>{const i=Math.ceil((t0-q.t0)/q.dt),j=Math.floor((t1-q.t0)/q.dt)+1;const y=q.x.subarray(i,j),m=y.reduce((p,c)=>p+c,0)/y.length;return Array.from(y,c=>c-m)};px=al(a);py=al(b);const n=Math.min(px.length,py.length);px=px.slice(0,n);py=py.slice(0,n);cap=`Ham sinyal, ortalama çıkarılmış; seçimin ortasından ${Math.min(v.tur_,e.length-1)} devir.`}
    else{const K=v.ne==='12'?[1,2]:[+v.ne],Z=K.map(k=>{const R=senkron(a,e,k,1).rows,Q=new Map(senkron(b,e,k,1).rows.map(q=>[q.t,q])),ortak=R.filter(q=>Q.has(q.t));if(!ortak.length)h.hata('Geçerli senkron devir bulunamadı.');const m=l=>({r:l.reduce((p,q)=>p+q.r,0)/l.length,q:l.reduce((p,q)=>p+q.q,0)/l.length});return{k,n:ortak.length,X:m(ortak),Y:m(ortak.map(q=>Q.get(q.t)))}});
      const th=Array.from({length:361},(_,i)=>i*Math.PI/180),kur=c=>th.map(t=>Z.reduce((p,z)=>p+z[c].r*Math.cos(z.k*t)-z[c].q*Math.sin(z.k*t),0));px=kur('X');py=kur('Y');
      yonYazi=Z.map(z=>{const o=orbitYon(z.X,z.Y,sy),ileri=donus>0?o.arti:o.eksi,geri=donus>0?o.eksi:o.arti;return Math.abs(ileri-geri)<.05*(ileri+geri)?`${z.k}X: doğrusala yakın (yön belirsiz), ileri ${f4(ileri)} ${u}, geri ${f4(geri)} ${u}`:`${z.k}X: ${ileri>geri?'ileri dönüş':'geri dönüş'}, ileri ${f4(ileri)} ${u}, geri ${f4(geri)} ${u}`}).join('. ');
      cap=`${K.map(k=>k+'X').join(' + ')} keyphasor senkron bileşeni, ${Z[0].n} devrin eşfazlı ortalaması, ${f4(ort)} rpm. İzin başındaki nokta keyphasor anı, ikinci nokta 30° sonrası.`}
    // Y probu X'ten saat yönünde ise görünüm aynı bakıştan çizilsin diye dikey eksen ters çevrilir
    const Yc=py.map(c=>sy*c),seriler=[{ad:'',x:Array.from(px),y:Array.from(Yc),sirali:false}];
    if(v.ne!=='ham')seriler.push({ad:'Keyphasor',x:[px[0]],y:[Yc[0]],nokta:true,renk:'--c1'},{ad:'+30°',x:[px[30]],y:[Yc[30]],nokta:true,renk:'--c2'});
    h.grafik({cap:[cap+(sy<0?' Y ekseni, prob saat yönünde olduğu için ters işaretle çizilir (bakış yönü korunur).':'')],paneller:[panel(esit(px,Yc),{xl:`${v.x.name} [${u}]`,yl:`${v.y.name} [${u}]`,seriler})]});
    h.csv([`X ${u}`,`Y ${u}`],Array.from(px,(c,i)=>[c,py[i]]));if(yonYazi)h.not(yonYazi+'.');
  }}));

// Devir eğimine göre sınıf: 1 hızlanma, -1 yavaşlama, 0 kararlı (pencere: komşu bloklar)
function egimSinifla(t,r,sinir){const n=t.length;return t.map((_,i)=>{const a=Math.max(0,i-2),b=Math.min(n-1,i+2),s=(r[b]-r[a])/((t[b]-t[a])||1);return s>sinir?1:s<-sinir?-1:0})}
function frf(x,y,N){const K=N/2+1,xx=new Float64Array(K),yy=new Float64Array(K),rr=new Float64Array(K),ii=new Float64Array(K);let M=0;for(let s=0;s+N<=x.length;s+=N/2){const[a,b]=oneFFT(x.subarray(s,s+N),N),[c,d]=oneFFT(y.subarray(s,s+N),N);for(let i=0;i<K;i++){xx[i]+=a[i]**2+b[i]**2;yy[i]+=c[i]**2+d[i]**2;rr[i]+=a[i]*c[i]+b[i]*d[i];ii[i]+=a[i]*d[i]-b[i]*c[i]}M++}
  return{M,re:Array.from(rr,(v,i)=>v/xx[i]),im:Array.from(ii,(v,i)=>v/xx[i]),coh:Array.from(rr,(v,i)=>xx[i]>0&&yy[i]>0?Math.min(1,(v*v+ii[i]**2)/(xx[i]*yy[i])):0)}}
Object.assign(globalThis.aksiRotor,{egimSinifla,frf,devirOku,tachVeri,senkron,tachKontrol,devirBlok,cift});
