// Modal ve yapısal dinamik sekmeleri. Hesaplar _modal.js içindedir.
const A=aksiModal,D=aksiDsp,TAU=2*Math.PI;
const GRUP=()=>'09 · MODAL VE YAPISAL DİNAMİK';
const BLOK=()=>[256,512,1024,2048,4096,8192,16384,32768,65536].map(n=>[String(n),String(n)]);
const N_=(def='8192')=>({id:'N',etiket:'FFT bloğu',tur:'select',secenekler:BLOK(),def});
const FMAX=()=>({id:'fmax',etiket:'En yüksek frekans',tur:'number',def:'',ipucu:'Nyquist',birim:'Hz'});
const FMIN=()=>({id:'fmin',etiket:'En düşük frekans',tur:'number',def:'1',birim:'Hz'});
const SORUN=()=>({ayrik:'temiz, ayrık tepe değil (komşu tepe veya dalgalanma)',cozunurluk:'çözünürlük yetersiz (bant < 8 Δf)',sonum:'sönüm ≥ %10, yöntem geçersiz',koherans:'koherans düşük'});
const durumYaz=s=>s.length?s.map(q=>SORUN()[q]).join(', '):'geçerli';
const faz=(r,i)=>Float64Array.from(r,(v,k)=>Math.atan2(i[k],v)*180/Math.PI);
const log10=a=>Float64Array.from(a,v=>v>0?Math.log10(v):NaN);

// Aynı zaman tabanında birden çok kanal
async function oku(h,kanallar,ayar){
  const s=[];for(const c of kanallar)s.push(await h.oku(c,ayar));
  for(const q of s){if(Math.abs(q.dt-s[0].dt)>s[0].dt*1e-9)h.hata('Örnekleme hızları aynı olmalı; yeniden örnekleme yapılmaz.');
    if(Math.abs(q.t0-s[0].t0)>s[0].dt*1e-3)h.hata('Kanalların zaman eksenleri eşzamanlı değil.')}
  const n=Math.min(...s.map(q=>q.n));return{x:s.map(q=>q.x.subarray(0,n)),fs:s[0].fs,n,t0:s[0].t0,s};
}
// Çalışma modal analizi (yalnız cevap) için kanal seti: aynı birim, en az iki kanal
function omaKanallar(h,enAz=2){
  const l=h.kanallar.filter(c=>A.birimTur(c.unit).tur!=='F');
  if(l.length<enAz)h.hata(`Soldan en az ${enAz} eşzamanlı cevap kanalı işaretleyin (işaretli: ${l.length}).`);
  if(l.length>12)h.hata('En çok 12 kanal işaretleyin.');
  if(l.some(c=>c.unit!==l[0].unit))h.hata('Mod biçimi için bütün kanallar aynı birimde olmalı.');
  return l;
}
// Durağanlık ve devir uyarısı
async function duraganlik(h,d){
  let oran=1;for(const x of d.x){const m=Math.floor(x.length/10);if(m<16)continue;const r=Array.from({length:10},(_,k)=>{let o=0;for(let i=k*m;i<(k+1)*m;i++)o+=x[i];o/=m;let s=0;for(let i=k*m;i<(k+1)*m;i++)s+=(x[i]-o)**2;return Math.sqrt(s/m)});oran=Math.max(oran,Math.max(...r)/Math.min(...r))}
  const u=[];if(oran>1.5)u.push(`UYARI: kayıt durağan görünmüyor (10 eşit parçada RMS oranı ${f4(oran)}).`);
  const t=h.tumKanallar.find(c=>c.spd);
  if(t){const s=await h.oku(t);let a=Infinity,b=-Infinity,o=0;for(const v of s.x){a=Math.min(a,v);b=Math.max(b,v);o+=v}o/=s.n;if(o>0&&(b-a)/o>.02)u.push(`UYARI: seçimde devir %${f4(100*(b-a)/o)} değişiyor; harmonikler mod gibi görünebilir veya modları yayar.`)}
  return u;
}
const OMA=()=>'Yalnız cevap (OMA): uyarımın geniş bantlı, durağan olduğu ve yapının doğrusal olduğu varsayılır. Dönen parça harmonikleri (EO) yapısal mod değildir; çok küçük sönümlü tepeleri devirle karşılaştırın.';

// ---- FRF
function frfGirdi(h,f,y){
  if(!f||!y||f===y)h.hata('Kuvvet (giriş) ve cevap için iki farklı kanal seçin.');
  const F=A.birimTur(f.unit),Y=A.birimTur(y.unit);
  if(F.tur!=='F')h.hata(`Kuvvet ölçümü yok: seçilen giriş kanalının birimi "${f.unit}", N veya kN olmalı. İki cevap kanalının oranı FRF değildir.`);
  if(!Y.tur||Y.tur==='F')h.hata(`Cevap kanalının birimi (${y.unit}) ivme, hız veya yer değiştirme olmalı.`);
  return{F,Y};
}
const NICELIK=()=>({d:['Receptance','m/N'],v:['Mobility','(m/s)/N'],a:['Accelerance','(m/s²)/N']});
function frfHesap(h,d,N,pn,tahmin,nicelik,F,Y){
  const G=A.spektrum([d.x[0].map(v=>v*F.si),d.x[1].map(v=>v*Y.si)],d.fs,N,{pn,ust:pn==='rect'?0:.5});
  if(G.M<4)h.hata(`Koherans ve ortalama için en az 4 blok gerekir; ${G.M} blok var. Bloğu küçültün veya aralığı uzatın.`);
  const r=A.frf(G,0,1),H=A.donustur(r[tahmin],G.f,Y.tur,nicelik);
  return{G,H,coh:r.coh,mag:Float64Array.from(H[0],(v,i)=>Math.hypot(v,H[1][i]))};
}
const bantSec=(h,G,v)=>{const fmax=Number.isFinite(v.fmax)?Math.min(v.fmax,G.fs/2):G.fs/2,fmin=Number.isFinite(v.fmin)?Math.max(0,v.fmin):0;if(!(fmax>fmin+4*G.df))h.hata('Frekans aralığı geçersiz.');return[fmin,fmax]};
const KUVVET=()=>({id:'f',etiket:'Kuvvet (giriş)',tur:'kanal',filtre:'hepsi',tercih:/force|kuvvet|hammer|çekiç|cekic|shaker/i});
const CEVAP=()=>({id:'y',etiket:'Cevap',tur:'kanal',sira:1});

aksiModul(()=>({
  id:'mfrf',ad:'FRF (H1/H2/Hv)',grup:GRUP(),aciklama:'Ölçülen kuvvetle receptance, mobility veya accelerance ve coherence.',
  kontroller:[KUVVET(),CEVAP(),
    {id:'t',etiket:'Tahmin',tur:'select',secenekler:[['H1','H1'],['H2','H2'],['Hv','Hv']]},
    {id:'q',etiket:'Büyüklük',tur:'select',secenekler:[['a','Accelerance'],['v','Mobility'],['d','Receptance']]},
    N_(),{id:'pn',etiket:'Pencere',tur:'select',secenekler:[['hann','Hann'],['rect','Rectangular']]},FMIN(),FMAX()],
  async ciz(h){
    const v=h.v,{F,Y}=frfGirdi(h,v.f,v.y),d=await oku(h,[v.f,v.y]),r=frfHesap(h,d,+v.N,v.pn,v.t,v.q,F,Y),[fmin,fmax]=bantSec(h,r.G,v),[ad,bir]=NICELIK()[v.q],esik=A.cohEsik(r.G.Mbagimsiz),f=r.G.f;
    h.grafik({cap:[`${ad} ${v.t}: giriş ${v.f.name} [${v.f.unit} → N], cevap ${v.y.name} [${v.y.unit} → SI]. H1 = Gxy/Gxx (cevap gürültüsüne karşı), H2 = Gyy/Gyx (giriş gürültüsüne karşı), |Hv| = √(|H1|·|H2|), fazı H1.`,
      `${r.G.M} blok, ${v.N} örnek, Δf = ${f4(r.G.df)} Hz, ${v.pn==='rect'?'dikdörtgen pencere, %0 overlap (blok içinde sönen darbe veya burst uyarımı için)':'Hann pencere, %50 overlap (sürekli uyarım için; çekiç darbesine uygun değildir)'}. Kuvvet ve üstel pencere uygulanmaz. Kalibrasyon ve sensör yönü doğrulanmalıdır.`,
      `Koherans %95 rastlantı eşiği ${f4(esik)} (${r.G.Mbagimsiz} bağımsız blok): altındaki frekanslarda FRF güvenilmez.`],
      paneller:[{xl:'Frekans [Hz]',yl:`|${ad}| [${bir}]`,h:260,ylog:true,xlim:[fmin,fmax],seriler:[{x:f,y:log10(r.mag)}],okuma:x=>{const i=Math.round(x/r.G.df);return r.mag[i]!==undefined?`${f4(f[i])} Hz: ${f4(r.mag[i])} ${bir}`:''}},
        {xl:'Frekans [Hz]',yl:'Faz [°]',h:150,xlim:[fmin,fmax],ylim:[-185,185],seriler:[{x:f,y:faz(r.H[0],r.H[1])}]},
        {xl:'Frekans [Hz]',yl:'Coherence γ²',h:140,xlim:[fmin,fmax],ylim:[0,1.05],seriler:[{ad:'γ²',x:f,y:r.coh},{ad:'%95 eşik',x:[fmin,fmax],y:[esik,esik],renk:'--warn'}]}]});
    h.csv(['Frekans [Hz]',`${ad} [${bir}]`,'Faz [°]','Coherence'],Array.from(f,(q,i)=>[q,r.mag[i],Math.atan2(r.H[1][i],r.H[0][i])*180/Math.PI,r.coh[i]]));
  }
}));

aksiModul(()=>({
  id:'mcsd',ad:'Cross PSD ve coherence',grup:GRUP(),aciklama:'İki eşzamanlı kanalın çapraz güç yoğunluğu, fazı ve koheransı.',
  kontroller:[{id:'x',etiket:'Referans kanal',tur:'kanal',filtre:'hepsi'},{id:'y',etiket:'Cevap',tur:'kanal',filtre:'hepsi',sira:1},N_(),FMIN(),FMAX()],
  async ciz(h){
    const v=h.v;if(!v.x||!v.y||v.x===v.y)h.hata('İki farklı kanal seçin.');
    const d=await oku(h,[v.x,v.y]),G=A.spektrum(d.x,d.fs,+v.N);if(G.M<4)h.hata(`Koherans için en az 4 blok gerekir; ${G.M} blok var.`);
    const r=A.frf(G,0,1),[fmin,fmax]=bantSec(h,G,v),re=G.re[0][1],im=G.im[0][1],mag=Float64Array.from(re,(q,i)=>Math.hypot(q,im[i])),yl=`|Gxy| [${v.x.unit}·${v.y.unit}/Hz]`,esik=A.cohEsik(G.Mbagimsiz);
    h.grafik({cap:[`Gxy = E[X*·Y], X: ${v.x.name}, Y: ${v.y.name}; tek taraflı, Hann, ${v.N} örnek, %50 overlap, ${G.M} blok. Pozitif faz: Y, X'e göre ileride.`,
      `γ² = |Gxy|²/(Gxx·Gyy); %95 rastlantı eşiği ${f4(esik)} (${G.Mbagimsiz} bağımsız blok). Bu iki kanal arasında neden-sonuç veya kuvvet-cevap ilişkisi iddia edilmez.`],
      paneller:[{xl:'Frekans [Hz]',yl,h:250,ylog:true,xlim:[fmin,fmax],seriler:[{x:G.f,y:log10(mag)}],okuma:x=>{const i=Math.round(x/G.df);return mag[i]!==undefined?`${f4(G.f[i])} Hz: ${f4(mag[i])}`:''}},
        {xl:'Frekans [Hz]',yl:'Faz [°]',h:150,xlim:[fmin,fmax],ylim:[-185,185],seriler:[{x:G.f,y:faz(re,im)}]},
        {xl:'Frekans [Hz]',yl:'Coherence γ²',h:140,xlim:[fmin,fmax],ylim:[0,1.05],seriler:[{ad:'γ²',x:G.f,y:r.coh},{ad:'%95 eşik',x:[fmin,fmax],y:[esik,esik],renk:'--warn'}]}]});
    h.csv(['Frekans [Hz]',yl,'Faz [°]','Coherence'],Array.from(G.f,(q,i)=>[q,mag[i],Math.atan2(im[i],re[i])*180/Math.PI,r.coh[i]]));
  }
}));

aksiModul(()=>({
  id:'mtepe',ad:'Modal tepe tablosu',grup:GRUP(),aciklama:'Tepe frekansı, yarı güç sönümü, koherans ve geçerlilik.',
  kontroller:[
    {id:'kay',etiket:'Kaynak',tur:'select',secenekler:[['frf','FRF (kuvvet ölçümlü)'],['psd','Cevap PSD (yalnız cevap)']]},
    {...KUVVET(),goster:v=>v.kay==='frf'},CEVAP(),N_(),
    {id:'pn',etiket:'Pencere',tur:'select',secenekler:[['hann','Hann'],['rect','Rectangular']],goster:v=>v.kay==='frf'},
    {id:'coh',etiket:'En düşük coherence',tur:'number',def:'0.8',goster:v=>v.kay==='frf'},
    {id:'prom',etiket:'Tepe belirginliği',tur:'number',def:'6',birim:'dB'},FMIN(),FMAX()],
  async ciz(h){
    const v=h.v,frfMi=v.kay==='frf';if(!(v.prom>0))h.hata('Tepe belirginliği pozitif olmalı.');if(frfMi&&!(v.coh>=0&&v.coh<=1))h.hata('Coherence sınırı 0–1 olmalı.');
    let f,mag,coh=null,yl,taban,df;
    if(frfMi){const{F,Y}=frfGirdi(h,v.f,v.y),d=await oku(h,[v.f,v.y]),r=frfHesap(h,d,+v.N,v.pn,'H1','v',F,Y);f=r.G.f;mag=r.mag;coh=r.coh;df=r.G.df;yl='|Mobility H1| [(m/s)/N]';
      taban=`Mobility (H1) tepesi: viskoz sönümlü tek serbestlik dereceli sistemde tepe frekansı sönümsüz doğal frekanstır ve yarı güç bandı tam 2ζfn'dir. ${r.G.M} blok, Δf = ${f4(df)} Hz.`}
    else{if(!v.y)h.hata('Cevap kanalı yok.');const d=await oku(h,[v.y]),G=A.spektrum(d.x,d.fs,+v.N);if(G.M<8)h.hata(`PSD tepe tablosu için en az 8 blok gerekir; ${G.M} blok var.`);f=G.f;df=G.df;mag=Float64Array.from(G.re[0][0],Math.sqrt);yl=`ASD [${v.y.unit}/√Hz]`;
      taban=`Cevap ASD tepesi (kuvvet ölçülmedi): yarı güç sönümü yalnız uyarım bant içinde düzse anlamlıdır; tepe zorlanmış harmonik olabilir, koherans yoktur. ${G.M} blok, Δf = ${f4(df)} Hz.`;for(const u of await duraganlik(h,d))h.not(u)}
    const[fmin,fmax]=bantSec(h,{fs:2*f[f.length-1],df},v),T=A.yariGuc(f,mag,{coh,cohMin:v.coh,minDb:v.prom,fmin,fmax}).slice(0,40);
    h.grafik({cap:[taban,'ζ = (f2 − f1)/(2·fn), f1 ve f2: genliğin tepe/√2 olduğu frekanslar. Geçerli sayılması için: ayrık tepe, bant ≥ 8 Δf, ζ < %10, (FRF\'de) koherans sınırı. Geçersiz satırdaki sönüm kullanılmamalıdır.'],
      paneller:[{xl:'Frekans [Hz]',yl,h:330,ylog:true,xlim:[fmin,fmax],seriler:[{x:f,y:log10(mag)}],isaretler:T.filter(q=>q.gecerli).map(q=>({x:q.fn,ad:f4(q.fn)})),okuma:x=>{const i=Math.round(x/df);return mag[i]!==undefined?`${f4(f[i])} Hz: ${f4(mag[i])}`:''}}]});
    const bas=['Doğal frekans [Hz]','Genlik','Sönüm ζ [%]','Coherence','f1 [Hz]','f2 [Hz]','Bant / Δf','Geçerlilik'],sat=T.map(q=>[q.fn,q.tepe,100*q.zeta,q.coh,q.f1,q.f2,q.oran,durumYaz(q.sorun)]);
    h.csv(bas,sat);h.tablo(bas,sat);h.not(T.length?`${T.length} tepe, ${T.filter(q=>q.gecerli).length} tanesi geçerlilik denetimlerinden geçti.`:'Bu belirginlikte tepe bulunamadı.');
  }
}));

aksiModul(()=>({
  id:'msonum',ad:'Serbest sönüm',grup:GRUP(),aciklama:'Darbe sonrası serbest titreşimden logaritmik azalma ile sönüm.',
  kontroller:[{id:'k',etiket:'Kanal',tur:'kanal'},
    {id:'bp',etiket:'Bant geçiren süz (tek mod)',tur:'checkbox'},
    {id:'f0',etiket:'Mod frekansı',tur:'number',def:'',birim:'Hz',goster:v=>v.bp},{id:'bw',etiket:'Bant genişliği',tur:'number',def:'',birim:'Hz',goster:v=>v.bp},
    {id:'tb',etiket:'Uydurma alt sınırı (ilk tepenin)',tur:'number',def:'10',birim:'%'}],
  async ciz(h){
    const v=h.v,c=v.k;if(!c)h.hata('Titreşim kanalı yok.');if(!(v.tb>=1&&v.tb<=60))h.hata('Alt sınır %1 ile %60 arasında olmalı.');
    const s=await h.oku(c,{enAz:64,enCok:2**21});let x=s.x,suz='Süzgeç yok: sinyalde tek mod baskın olmalı.';
    if(v.bp){if(!(v.f0>0&&v.bw>0&&v.bw<2*v.f0))h.hata('Mod frekansı ve bant genişliğini girin.');x=D.filtfilt(D.butter('bp',2,s.fs,v.f0-v.bw/2,v.f0+v.bw/2),x);
      suz=`Sıfır fazlı Butterworth bant geçiren ${f4(v.f0-v.bw/2)} – ${f4(v.f0+v.bw/2)} Hz. Dar bant süzgecin kendi sönümünü ölçüme katar; bant genişliği modun 2ζfn değerinden çok büyük olmalı. İlk 1/bant genişliği süre atlanır.`}
    const at=v.bp?Math.ceil(s.fs/v.bw):0;if(at>=x.length-64)h.hata('Seçim süzgeç bant genişliğine göre çok kısa.');
    const r=A.sonum(x.subarray(at),s.fs,{taban:v.tb/100}),t0=s.t0+at/s.fs;
    if(!(r.delta>0&&r.R2>=.95))h.hata(`Seçim serbest sönüm değil: genlik logaritması doğrusal azalmıyor (R² = ${f4(r.R2)}, δ = ${f4(r.delta)}). Darbenin hemen sonrasını, tek mod için süzerek seçin.`);
    if(v.bp&&!(v.bw>=16*r.zeta*r.fn))h.hata(`Süzgeç bandı (${f4(v.bw)} Hz) modun bant genişliğinin (2ζfn = ${f4(2*r.zeta*r.fn)} Hz) 8 katından dar; sönüm süzgeçten etkilenir. Bandı genişletin.`);
    const t=Float64Array.from({length:x.length},(_,i)=>s.t0+i/s.fs),y=Float64Array.from(x,q=>q-r.ofset),zw=r.delta*r.fd,et=r.tepeler.map(q=>t0+q.t),env=r.tepeler.map(q=>r.A0*Math.exp(-zw*(q.t-r.t0)));
    h.grafik({cap:[`Logaritmik azalma: ln(Ak) = ln(A0) − δ·k, ${r.n} ardışık pozitif tepeye en küçük kareler; ζ = δ/√(4π² + δ²). Doğrusal, viskoz sönümlü, tek modlu serbest titreşim varsayılır.`,suz,
      `δ = ${f4(r.delta)}, ζ = %${f4(100*r.zeta)}, fd = ${f4(r.fd)} Hz, fn = ${f4(r.fn)} Hz, R² = ${f4(r.R2)}.`],
      paneller:[{xl:'Zaman [s]',yl:`Cevap [${c.unit}]`,h:330,xlim:[s.t0,Math.min(t[t.length-1],t0+1.3*r.tepeler.at(-1).t+2/r.fd)],seriler:[{ad:'Sinyal',x:t,y},{ad:'Tepeler',x:et,y:r.tepeler.map(q=>q.A),nokta:true},{ad:'Uydurulan zarf',x:et,y:env,renk:'--warn'}]}]});
    const bas=['k','Zaman [s]',`Tepe [${c.unit}]`,`Zarf [${c.unit}]`],sat=r.tepeler.map((q,i)=>[i,et[i],q.A,env[i]]);h.csv(bas,sat);h.tablo(['δ','ζ [%]','fd [Hz]','fn [Hz]','R²','Periyot'],[[r.delta,100*r.zeta,r.fd,r.fn,r.R2,r.n]]);
  }
}));

// FDD modları: s1 tepeleri, belirginliğe göre en büyük K
function fddModlar(G,d,{fmin,fmax,K,prom}){
  const y=Float64Array.from(d.s[0],Math.sqrt);
  return A.tepeler(y,{a:Math.max(2,Math.ceil(fmin/G.df)),b:Math.floor(fmax/G.df),minDb:prom}).sort((a,b)=>b.prom-a.prom).slice(0,K).map(q=>q.i).sort((a,b)=>a-b)
    .map(i=>({i,f:i*G.df,sekil:A.olcekle(d.u[i])}));
}
const sekilTablo=(adlar,modlar)=>modlar.map((m,i)=>[i+1,m.f,...adlar.map((_,k)=>`${f4(Math.hypot(m.sekil.re[k],m.sekil.im[k]))} ∠ ${Math.round(Math.atan2(m.sekil.im[k],m.sekil.re[k])*180/Math.PI)}°`)]);

aksiModul(()=>({
  id:'mfdd',ad:'FDD / EFDD',grup:GRUP(),aciklama:'Çalışma modal analizi: spektral matrisin tekil değerleri, mod biçimi ve sönüm.',
  kontroller:[N_(),FMIN(),FMAX(),{id:'K',etiket:'En çok mod',tur:'number',def:'5'},{id:'prom',etiket:'Tepe belirginliği',tur:'number',def:'10',birim:'dB'},{id:'mn',etiket:'Korelasyonu çizilen mod',tur:'number',def:'1'}],
  async ciz(h){
    const v=h.v,l=omaKanallar(h);if(!(v.K>=1&&v.K<=20&&v.prom>0))h.hata('Mod sayısı (1–20) ve belirginlik geçersiz.');
    const d=await oku(h,l),N=+v.N,G=A.spektrum(d.x,d.fs,N,{sifir:2});if(G.M<20)h.hata(`FDD için en az 20 blok gerekir; ${G.M} blok var. Bloğu küçültün veya aralığı uzatın.`);
    await h.ilerle(.4);const r=A.fdd(G),[fmin,fmax]=bantSec(h,G,v),M=fddModlar(G,r,{fmin,fmax,K:Math.round(v.K),prom:v.prom});
    for(const m of M)m.e=A.efdd(G,r,m.i);
    const db=a=>Float64Array.from(a,q=>q>0?10*Math.log10(q):NaN),mn=Math.min(M.length,Math.max(1,Math.round(v.mn)||1)),e=M.length?M[mn-1].e:null,gec=q=>q.n>=4&&q.R2>=.95&&q.zeta>0;
    const paneller=[{xl:'Frekans [Hz]',yl:`Tekil değer [dB, ref 1 (${l[0].unit})²/Hz]`,h:300,xlim:[fmin,fmax],seriler:r.s.slice(0,4).map((s,i)=>({ad:`s${i+1}`,x:G.f,y:db(s)})),isaretler:M.map((m,i)=>({x:m.f,ad:`${i+1}: ${f4(m.f)}`}))}];
    if(e)paneller.push({xl:'Gecikme [s]',yl:`EFDD korelasyonu, mod ${mn}`,h:160,seriler:[{ad:'R(τ)/R(0)',x:Float64Array.from(e.r,(_,i)=>i/G.fs),y:e.r},{ad:'kullanılan uçlar',x:e.uc.map(q=>q.t),y:e.uc.map(q=>q.A),nokta:true}],xlim:[0,e.uc.length?Math.min(e.r.length/G.fs,1.5*e.uc.at(-1).t):e.r.length/G.fs]});
    h.grafik({cap:[`FDD: ${l.length} kanalın çapraz PSD matrisinin her çizgideki tekil değerleri (Hann, ${N} örnek, %50 overlap, ${G.M} blok, Δf = ${f4(d.fs/N)} Hz). Mod: s1 tepesi; biçim: birinci tekil vektör.`,
      'EFDD: tepe çevresinde MAC ≥ 0,8 olan bant ters FFT ile korelasyona çevrilir; pencere etkisi giderilir, 0,9–0,2 arasındaki uçlardan sönüm ve frekans bulunur. Yakın modlarda sonuç güvenilmez.',OMA()],paneller});
    const bas=['Mod','FDD f [Hz]','EFDD fn [Hz]','EFDD ζ [%]','Kullanılan uç','R²','Geçerlilik'],sat=M.map((m,i)=>[i+1,m.f,m.e.fn,100*m.e.zeta,m.e.n,m.e.R2,!gec(m.e)?'sönüm geçersiz (korelasyon üstel azalmıyor)':m.e.zeta<.001?'ζ < %0,1: harmonik olabilir':2*m.e.zeta*m.e.fn<4*d.fs/N?'çözünürlük sınırında':'geçerli']);
    h.csv(['Frekans [Hz]',...r.s.map((_,i)=>`s${i+1}`)],Array.from(G.f,(q,k)=>[q,...r.s.map(s=>s[k])]));
    h.tablo([...bas,...l.map(c=>`φ ${c.name}`)],sekilTablo(l,M).map((s,i)=>[...sat[i],...s.slice(2)]));
    h.not([M.length?`${M.length} tepe.`:'Bu belirginlikte tepe bulunamadı.',...await duraganlik(h,d)].join(' '));
  }
}));

// SSI için: fmax'a göre alçak geçiren + seyreltme
function seyrelt(h,d,fmax){
  if(!(fmax>0&&fmax<=d.fs/2))h.hata(`En yüksek frekans 0 ile ${f4(d.fs/2)} Hz arasında olmalı.`);
  const q=Math.max(1,Math.floor(d.fs/(2.8*fmax)));if(q===1)return{x:d.x,fs:d.fs,q};
  const h_=D.fir('lp',Math.min(8191,2*Math.ceil(12*q)+1),d.fs,Math.min(1.2*fmax,.45*d.fs/q));
  return{q,fs:d.fs/q,x:d.x.map(x=>{const y=D.merkezli(x,h_),M=(h_.length-1)/2,n=Math.floor((x.length-2*M)/q);return Float64Array.from({length:Math.max(0,n)},(_,i)=>y[M+i*q])})};
}
async function ssiHesap(h,d,v){
  const s=seyrelt(h,d,Number.isFinite(v.fmax)?v.fmax:d.fs/2);if(s.x[0].length>2**19)h.hata('SSI için seçim çok uzun; aralığı daraltın veya en yüksek frekansı küçültün.');
  await h.ilerle(.2);const i=Math.round(v.i),nmax=Math.round(v.nmax);if(!(nmax>=4&&nmax<=80))h.hata('En yüksek model derecesi 4–80 olmalı.');
  const r=A.ssi(s.x,s.fs,{i,nmax,zmax:v.zmax/100});await h.ilerle(.8);
  const M=A.kararlilik(r,{df:v.tf/100,dz:v.tz/100,dm:v.tm/100,minSayi:Math.round(v.ms)}).filter(m=>m.f>=(Number.isFinite(v.fmin)?v.fmin:0)&&m.f<=(Number.isFinite(v.fmax)?v.fmax:s.fs/2));
  return{r,M,s};
}
const SSIK=()=>[FMIN(),{...FMAX(),ipucu:'Nyquist'},{id:'i',etiket:'Blok satırı',tur:'number',def:'30'},{id:'nmax',etiket:'En yüksek model derecesi',tur:'number',def:'30'}];
const SSIT=()=>[{id:'tf',etiket:'Δf toleransı',tur:'number',def:'1',birim:'%'},{id:'tz',etiket:'Δζ toleransı',tur:'number',def:'5',birim:'%'},{id:'tm',etiket:'1−MAC toleransı',tur:'number',def:'2',birim:'%'},{id:'ms',etiket:'En az kararlı derece',tur:'number',def:'5'},{id:'zmax',etiket:'En büyük sönüm',tur:'number',def:'20',birim:'%'}];

aksiModul(()=>({
  id:'mssi',ad:'SSI kararlılık diyagramı',grup:GRUP(),aciklama:'Kovaryans tabanlı stokastik alt uzay tanımlama (SSI-COV).',
  kontroller:[...SSIK(),...SSIT()],
  async ciz(h){
    const v=h.v,l=omaKanallar(h),d=await oku(h,l),{r,M,s}=await ssiHesap(h,d,v);
    const seri=k=>{const p=r.flatMap(q=>q.kutuplar.filter(x=>x.sinif===k));return{x:p.map(x=>x.f),y:p.map(x=>x.n),nokta:true,sirali:false}};
    const fmax=Number.isFinite(v.fmax)?v.fmax:s.fs/2,fmin=Number.isFinite(v.fmin)?v.fmin:0;
    h.grafik({cap:[`SSI-COV: ${l.length} kanalın korelasyonlarından ${Math.round(v.i)} blok satırlı Toeplitz matrisi, SVD, sistem matrisi öz değerleri. fs = ${f4(s.fs)} Hz${s.q>1?` (${s.q} kat seyreltme, FIR alçak geçiren)`:''}, ${s.x[0].length} örnek.`,
      `Kararlı: bir önceki dereceye göre Δf ≤ %${f4(v.tf)}, Δζ ≤ %${f4(v.tz)}, 1−MAC ≤ %${f4(v.tm)}. Dikey çizgi: en az ${Math.round(v.ms)} derecede kararlı kutup kümesi (medyan).`,OMA()],
      paneller:[{xl:'Frekans [Hz]',yl:'Model derecesi',h:360,xlim:[fmin,fmax],ylim:[0,r.length?r.at(-1).n+2:4],isaretler:M.map((m,i)=>({x:m.f,ad:String(i+1)})),
        seriler:[{ad:'yeni',renk:'--dim',...seri(0)},{ad:'f kararlı',renk:'--warn',...seri(1)},{ad:'f, ζ, MAC kararlı',renk:'--c1',...seri(2)}],
        okuma:(x,y)=>{let e=null,u=Infinity;for(const q of r)for(const p of q.kutuplar){const m=((p.f-x)/(fmax-fmin))**2*9+((q.n-y)/(r.at(-1).n+2))**2;if(m<u){u=m;e=p}}return e?`${f4(e.f)} Hz · ζ %${f4(100*e.z)} · derece ${e.n}`:''}}]});
    const bas=['Mod','fn [Hz]','ζ [%]','Kararlı kutup sayısı'],sat=M.map((m,i)=>[i+1,m.f,100*m.z,m.n]);
    h.csv(['Derece','f [Hz]','ζ [%]','Sınıf (0 yeni, 1 f, 2 kararlı)'],r.flatMap(q=>q.kutuplar.map(p=>[q.n,p.f,100*p.z,p.sinif])));
    h.tablo([...bas,...l.map(c=>`φ ${c.name}`)],sekilTablo(l,M).map((q,i)=>[...sat[i],...q.slice(2)]));
    h.not([M.length?`${M.length} kararlı mod adayı.`:'Kararlı kutup kümesi yok: blok satırını, model derecesini veya kaydı artırın.',...await duraganlik(h,d)].join(' '));
  }
}));

aksiModul(()=>({
  id:'mmac',ad:'MAC',grup:GRUP(),aciklama:'Aynı sensör serbestlik dereceleri üzerinde mod biçimi benzerliği.',
  kontroller:[
    {id:'kar',etiket:'Karşılaştırma',tur:'select',secenekler:[['auto','FDD ↔ FDD (AutoMAC)'],['ssi','FDD ↔ SSI-COV'],['aralik','Başka zaman aralığı (FDD)'],['ref','Referans LDSF (FDD)']]},
    {id:'t0',etiket:'Diğer aralık başı',tur:'number',def:'',birim:'s',goster:v=>v.kar==='aralik'},{id:'t1',etiket:'Diğer aralık sonu',tur:'number',def:'',birim:'s',goster:v=>v.kar==='aralik'},
    N_(),FMIN(),FMAX(),{id:'K',etiket:'En çok mod',tur:'number',def:'5'},{id:'prom',etiket:'Tepe belirginliği',tur:'number',def:'10',birim:'dB'}],
  async ciz(h){
    const v=h.v,l=omaKanallar(h,3),N=+v.N;if(!(v.K>=1&&v.K<=20&&v.prom>0))h.hata('Mod sayısı (1–20) ve belirginlik geçersiz.');
    const modlar=async(kanallar,ayar)=>{const d=await oku(h,kanallar,ayar),G=A.spektrum(d.x,d.fs,N);if(G.M<20)h.hata(`FDD için en az 20 blok gerekir; ${G.M} blok var.`);const[fmin,fmax]=bantSec(h,G,v);return{d,M:fddModlar(G,A.fdd(G),{fmin,fmax,K:Math.round(v.K),prom:v.prom})}};
    const a=await modlar(l);let b=a,bad='FDD';
    if(v.kar==='ssi'){const q=await ssiHesap(h,a.d,{...v,i:30,nmax:30,zmax:20,tf:1,tz:5,tm:2,ms:5});b={M:q.M.slice(0,20)};bad='SSI-COV (30 blok satırı, derece ≤ 30)'}
    else if(v.kar==='aralik'){if(!(v.t1>v.t0))h.hata('Diğer aralığın başını ve sonunu saniye olarak girin.');b=await modlar(l,{sec:[v.t0,v.t1]});bad=`FDD, ${f4(v.t0)} – ${f4(v.t1)} s`}
    else if(v.kar==='ref'){if(!compareData)h.hata('Referans LDSF yüklü değil (Test comparison sekmesinden açın).');
      const r=l.map(c=>{const q=compareData.channels.find(x=>x.name===c.name);if(!q)h.hata(`Referans dosyada aynı adlı kanal yok: ${c.name}. MAC eşleşmiş sensör serbestlik derecesi gerektirir.`);if(q.unit!==c.unit)h.hata(`${c.name}: birimler farklı (${c.unit} / ${q.unit}).`);return q});
      const sec=[Math.max(...r.map(c=>c.t0)),Math.min(...r.map(c=>c.t0+(c.n-1)*c.dt))];b=await modlar(r,{sec});bad=`FDD, referans ${compareData.name}`}
    if(!a.M.length||!b.M.length)h.hata('Karşılaştıracak mod bulunamadı; belirginliği düşürün veya frekans aralığını değiştirin.');
    const Z=a.M.map(p=>Float64Array.from(b.M,q=>A.mac(p.sekil,q.sekil)));
    h.grafik({cap:[`MAC = |φa^H φb|² / ((φa^H φa)(φb^H φb)). Satır (A): seçili aralığın FDD modları; sütun (B): ${bad}.`,`Eşleşme kanal adıyla: ${l.map(c=>c.name).join(', ')}. Sensör yeri, yönü ve polaritesinin iki durumda aynı olduğu varsayılır. ${l.length} serbestlik derecesi: az sensörde farklı modlar da yüksek MAC verebilir (uzaysal örtüşme).`],
      paneller:[{xl:`B modu (${bad})`,yl:'A modu',h:300,xetiket:b.M.map((m,i)=>[i+.5,`${i+1}: ${f4(m.f)} Hz`]),isi:{x0:0,x1:b.M.length,y0:.5,y1:a.M.length+.5,satir:Z,z0:0,z1:1,zl:'MAC'},
        okuma:(x,y)=>{const i=Math.round(y)-1,j=Math.floor(x);return Z[i]?.[j]!==undefined?`A${i+1} ${f4(a.M[i].f)} Hz ↔ B${j+1} ${f4(b.M[j].f)} Hz: MAC ${f4(Z[i][j])}`:''}}]});
    const bas=['A modu (Hz)',...b.M.map((m,i)=>`B${i+1} ${f4(m.f)} Hz`)],sat=a.M.map((m,i)=>[`${i+1}: ${f4(m.f)}`,...Array.from(Z[i],q=>+q.toFixed(3))]);h.csv(bas,sat);h.tablo(bas,sat);
  }
}));

// ---- ODS: motor panelindeki sensör noktaları. Yön: A eksenel (resimde yatay), R radyal (yukarı), T teğetsel (eğik; derinlik)
function odsNoktalar(kanallar){
  let P=[];try{P=engPts()||[]}catch{}
  const out=[];
  for(const p of P)p.ch.forEach((ad,ax)=>{const c=ad&&kanallar.find(q=>q.name===ad&&!q.spd);if(c)out.push({p,ax,c})});
  return out;
}
const YON=flip=>[[flip?-1:1,0],[0,-1],[-.66*(flip?-1:1),.75]];
aksiModul(()=>({
  id:'mods',ad:'ODS (çalışma sehim biçimi)',grup:GRUP(),aciklama:'Sensör geometrisinde tek frekanstaki genlik ve faz; animasyon.',
  kontroller:[
    {id:'ref',etiket:'Faz referansı',tur:'kanal'},{id:'f0',etiket:'Frekans',tur:'number',def:'',ipucu:'en büyük tepe',birim:'Hz'},N_(),
    {id:'pn',etiket:'Pencere',tur:'select',secenekler:[['hann','Hann'],['rect','Rectangular']]},
    {id:'q',etiket:'Büyüklük',tur:'select',secenekler:[['olc','Ölçülen (kanal birimi)'],['d','Yer değiştirme (ivmeden, µm)']]},
    // her ölçüm yönü için polarite ters çevirme kutusu (geometriye göre)
    ...odsNoktalar(S.ch).map(q=>({id:'ters:'+q.c.name,etiket:`Ters: ${q.c.name}`,tur:'checkbox'})),
    {id:'fi',etiket:'Faz açısı (durağan çizim)',tur:'number',def:'0',birim:'°'},{id:'an',etiket:'Animasyon',tur:'checkbox',def:true}],
  async ciz(h){
    const v=h.v,S_=odsNoktalar(h.tumKanallar);
    if(S_.length<2)h.hata('ODS için sensör geometrisi gerekir: motor panelinde "＋ Sensör ekle" ile en az iki ölçüm yönünü motor üzerine yerleştirin.');
    const ref=v.ref,l=[ref,...S_.map(q=>q.c)];if(!ref)h.hata('Referans kanal yok.');
    const d=await oku(h,l),N=+v.N,G=A.spektrum(d.x,d.fs,N,{pn:v.pn,ust:.5});if(G.M<4)h.hata(`En az 4 blok gerekir; ${G.M} blok var.`);
    let k;if(Number.isFinite(v.f0)){k=Math.round(v.f0/G.df);if(!(k>=2&&k<G.K-2))h.hata(`Frekans ${f4(2*G.df)} – ${f4(d.fs/2-2*G.df)} Hz arasında olmalı.`)}else{k=2;for(let i=3;i<G.K-2;i++)if(G.re[0][0][i]>G.re[0][0][k])k=i}
    // tek taraflı PSD -> 0-tepe genlik: A = sqrt(2 P fs Σw²) / Σw (Hann: ENBW = 1,5 çizgi)
    const enbw=v.pn==='rect'?1:1.5,f=k*G.df,genlik=i=>Math.sqrt(2*G.re[i][i][k]*enbw*G.df);
    const R=S_.map((q,j)=>{const i=j+1;let a=genlik(i),ph=Math.atan2(G.im[0][i][k],G.re[0][i][k]),birim=q.c.unit;const coh=Math.min(1,(G.re[0][i][k]**2+G.im[0][i][k]**2)/(G.re[0][0][k]*G.re[i][i][k]));
      if(v.q==='d'){const t=A.birimTur(q.c.unit);if(t.tur!=='a')h.hata(`Yer değiştirmeye çevirmek için kanal ivme olmalı: ${q.c.name} [${q.c.unit}].`);a=a*t.si/(TAU*f)**2*1e6;ph+=Math.PI;birim='µm'}
      if(v['ters:'+q.c.name])ph+=Math.PI;return{...q,a,ph:Math.atan2(Math.sin(ph),Math.cos(ph)),coh,birim}});
    if(R.some(q=>q.birim!==R[0].birim))h.hata('ODS için bütün kanallar aynı birimde olmalı.');
    const enb=Math.max(...R.map(q=>q.a));if(!(enb>0))h.hata('Bu frekansta genlik sıfır.');
    const img=$('engImg'),W=1,H=img.naturalWidth?Math.min(img.naturalHeight,img.naturalWidth)/img.naturalWidth:1/2.8,yon=YON(E.flip),olc=.09;
    const noktalar=[...new Set(S_.map(q=>q.p))];
    const konum=(p,t)=>{let dx=0,dy=0;for(const q of R)if(q.p===p){const m=olc*q.a/enb*Math.cos(t+q.ph);dx+=m*yon[q.ax][0];dy+=m*yon[q.ax][1]}return[p.x*W+dx,(1-p.y)*H-dy]};
    const t0=(Number.isFinite(v.fi)?v.fi:0)*Math.PI/180,iz=p=>{const q=Array.from({length:73},(_,i)=>konum(p,TAU*i/72));return{x:q.map(a=>a[0]),y:q.map(a=>a[1]),sirali:false,renk:'--dim'}};
    const eksenAd=['A','R','T'];
    h.grafik({cap:[`ODS, f = ${f4(f)} Hz (çizgi aralığı ${f4(G.df)} Hz, ${G.M} blok). Genlik 0-tepe (tek sinüs varsayımı; çizgiler arasındaki tonda ${v.pn==='rect'?'dikdörtgen pencereyle %36’ya':'Hann ile %15’e'} kadar düşük okunur). Faz: referans ${ref.name}.`,
      'ODS bir doğal mod değildir; çalışma koşulundaki zorlanmış sehimdir. Yalnız ölçülen noktalar ve yönler hareket eder, aralar ENTERPOLE EDİLMEZ; ölçülmeyen yön sıfır sayılır. Sensör yönleri eksen takımına göre varsayılır (A yatay, R yukarı, T eğik); gerçek montaj polaritesini doğrulayın. Geometri 2B temsilidir, ölçekli değildir.'],
      paneller:[{xl:'Resim genişliği (göreli)',yl:'Resim yüksekliği (göreli)',h:260,xlim:[0,W],ylim:[-.05,H+.05],seriler:[...noktalar.map(iz),{ad:'ölçüm noktaları',x:noktalar.map(p=>p.x*W),y:noktalar.map(p=>(1-p.y)*H),nokta:true,sirali:false,renk:'--ink'},{ad:`faz ${f4(t0*180/Math.PI)}°`,x:noktalar.map(p=>konum(p,t0)[0]),y:noktalar.map(p=>konum(p,t0)[1]),nokta:true,sirali:false,renk:'--warn'}]}]});
    const bas=['Sıra','Nokta','Yön','Kanal',`Genlik 0-tepe [${R[0].birim}]`,'Faz [°]','Coherence'],sat=R.map((q,j)=>[j+1,q.p.l,eksenAd[q.ax],q.c.name,q.a,q.ph*180/Math.PI,q.coh]);h.csv(bas,sat);h.tablo(bas,sat);
    h.not([R.some(q=>q.coh<.8)?'UYARI: coherence < 0,8 olan yönlerde faz güvenilmez.':'',S_.length<4?'Az sayıda ölçüm yönü: biçim yalnız bu noktaları gösterir.':''].join(' ').trim());
    // animasyon: grafiğin altında ayrı tuval; sekme veya analiz değişince kendini kaldırır
    document.getElementById('odsAnim')?.remove();if(!v.an)return;
    const cv_=document.createElement('canvas');cv_.id='odsAnim';cv_.style.cssText='width:100%;display:block';$('freq').parentElement.insertBefore(cv_,$('freq').nextSibling); // sonuç tablosu katlanır bölümde; tuval grafiğin hemen altında
    const run=window.requestAnimationFrame,no=S.run;
    const ciz=ms=>{
      if(S.tab!=='mods'||S.run!==no||!cv_.isConnected){cv_.remove();return}
      const w=cv_.clientWidth||600,yk=w*H+24,k_=window.devicePixelRatio||1;if(cv_.width!==Math.round(w*k_)){cv_.width=Math.round(w*k_);cv_.height=Math.round(yk*k_);cv_.style.height=yk+'px'}
      const g=cv_.getContext('2d');g.setTransform(k_,0,0,k_,0,0);g.clearRect(0,0,w,yk);
      if(img.complete&&img.naturalWidth){const s=Math.min(w/img.naturalWidth,w*H/img.naturalHeight),iw=img.naturalWidth*s,ih=img.naturalHeight*s;g.globalAlpha=.55;g.drawImage(img,(w-iw)/2,(w*H-ih)/2,iw,ih);g.globalAlpha=1}
      const t=TAU*(ms/2000);
      for(const p of noktalar){const[x,y]=konum(p,t),X=x*w,Y=(H-y)*w,X0=p.x*w,Y0=p.y*H*w;g.strokeStyle=css('--warn');g.lineWidth=2;g.beginPath();g.moveTo(X0,Y0);g.lineTo(X,Y);g.stroke();g.fillStyle=css('--dim');g.beginPath();g.arc(X0,Y0,3,0,7);g.fill();g.fillStyle=css('--warn');g.beginPath();g.arc(X,Y,6,0,7);g.fill();g.fillStyle=css('--ink');g.font='12px system-ui';g.fillText(p.l,X0+8,Y0-8)}
      g.fillStyle=css('--dim');g.font='11px system-ui';g.fillText(`Animasyon yavaşlatılmıştır (${f4(f)} Hz → 0,5 Hz); genlik büyütülmüştür.`,8,yk-8);
      run(ciz)};
    run(ciz);
  }
}));
