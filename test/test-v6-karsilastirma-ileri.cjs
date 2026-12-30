// Karşılaştırma bölümünün ileri analiz hesapları (SAF2 bloğu): cevabı elle/analitik bilinen veriyle,
// ayrıca SciPy/statsmodels/scikit-learn ile bir kez hesaplanıp buraya yazılan referans sayılarla sınanır.
const fs=require('fs'),assert=require('assert'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'..','karsilastirma.html'),'utf8');
const blok=a=>html.slice(html.indexOf(`// ==${a}-BASLA==`),html.indexOf(`// ==${a}-BITIR==`));
const src=blok('SAF')+'\n'+blok('SAF2');
const names=[...blok('SAF2').matchAll(/^(?:function (\S+?)\(|const (\S+?)=)/gm)].map(m=>m[1]||m[2]);
const P=new Function(src+`;return{${names},ortalama,stdSapma,medyan}`)();
let n=0;const t=(ad,f)=>{f();n++;console.log('ok',ad)};
const yakin=(a,b,e=1e-9,m='')=>assert.ok(Math.abs(a-b)<=e,`${m} beklenen ${b}, çıkan ${a}`);
const F=a=>Float64Array.from(a),dizi=(N,f)=>Float64Array.from({length:N},(_,i)=>f(i));
const lcg=s=>()=>{s=(s*48271)%2147483647;return s/2147483647};
const gauss=(N,tohum)=>{const r=lcg(tohum);return dizi(N,()=>Math.sqrt(-2*Math.log(r()))*Math.cos(2*Math.PI*r()))};
// referans dizileri (Python'da aynı üreteçle kuruldu)
const X=gauss(400,11),E=gauss(400,23),Y=new Float64Array(400);
for(let i=0;i<400;i++)Y[i]=(i?.5*Y[i-1]:0)+(i>1?.4*X[i-2]:0)+E[i];
const T400=dizi(400,i=>i/100);

t('persentil ve genişletilmiş istatistik',()=>{
  yakin(P.persentil([1,2,3,4],25),1.75);yakin(P.persentil([4,NaN,1,3,2],50),2.5);
  const s=P.genisIstatistik(F([0,1,2,3]),F([1,2,3,4]),1.5,1,4,4);
  yakin(s.rms,Math.sqrt(7.5));yakin(s.crest,4/Math.sqrt(7.5));yakin(s.skew,0);yakin(s.kurt,1.64);yakin(s.egim,1);yakin(s.hizOrt,1);yakin(s.hizMax,1);
  yakin(s.enerji,2.5+6.5+12.5);yakin(s.entropi,2);yakin(s.var,5/3);
  // sinüs: crest √2, basıklık 1,5
  const q=P.genisIstatistik(dizi(1000,i=>i/1000),dizi(1000,i=>Math.sin(2*Math.PI*i/100)),.01,-1,1,32);yakin(q.crest,Math.SQRT2,1e-9);yakin(q.kurt,1.5,1e-9);
  const r=P.genisIstatistik(T400,Y,.05,0,1,8);yakin(r.skew,0.03337879407337497,1e-12);yakin(r.kurt,2.87360824237026,1e-10);
  yakin(r.p1,-2.779702364279868,1e-10);yakin(r.p25,-0.7708484412978097,1e-10);yakin(r.p95,2.1890007615804326,1e-10);
  assert.ok(Number.isNaN(P.genisIstatistik(F([0,1,2]),F([5,5,5]),2,5,5,8).skew),'sabit sinyalde çarpıklık yok');
});
t('persentil zarfı',()=>{
  const x=dizi(100,i=>i<50?.5:1.5),y=dizi(100,i=>i%50),Z=P.persentilZarfi([{x,y,ph:null}],0,1,10,90,20);
  yakin(Z.get(0).alt,4.9);yakin(Z.get(1).orta,24.5);yakin(Z.get(1).ust,44.1);
  assert.strictEqual(P.persentilZarfi([{x,y,ph:null}],0,1,10,90,60).size,0,'az örnekli kutu boş');
});
t('zaman kaydırması: bilinen gecikme, işaret, belirsizlik bayrakları',()=>{
  const sig=x=>Math.exp(-((x-30)**2)/20)+.5*Math.exp(-((x-55)**2)/5),ta=dizi(2001,i=>i*.05);
  const a=ta.map(x=>sig(x-4)),b=ta.map(sig);                   // a, b'den 4 s geride
  const g=P.gecikmeBul(ta,a,ta,b,20);yakin(g.gecikme,4,1e-9);yakin(g.r,1,1e-9);assert.deepStrictEqual(g.bayrak,[]);
  yakin(P.gecikmeBul(ta,b,ta,a,20).gecikme,-4,1e-9);
  assert.ok(P.gecikmeBul(ta,a,ta,b,2).bayrak.includes('sinir'));
  const s=ta.map(x=>Math.sin(2*Math.PI*x/10));assert.ok(P.gecikmeBul(ta,s,ta,s,25).bayrak.includes('belirsiz'),'periyodik');
  assert.deepStrictEqual(P.gecikmeBul(ta,ta.map(()=>1),ta,b,10).bayrak,['sabit']);
  assert.ok(P.gecikmeBul(ta,gauss(2001,3),ta,gauss(2001,5),10).bayrak.includes('zayif'));
});
t('Welch: SciPy ile aynı; sinüs genliği; PSD integrali',()=>{
  const w=P.welch(Y,100,128);
  [[1,0.06477675895931154],[5,0.04740881546486991],[20,0.03433773911816674],[64,0.0044535152899547676]].forEach(([k,v])=>yakin(w.psd[k],v,1e-13));
  yakin(w.psd.reduce((a,b)=>a+b),1.9699090911508144,1e-12);
  const s=P.welch(dizi(4096,i=>7+3*Math.sin(2*Math.PI*125*i/1000)),1000,1024);yakin(s.genlik[128],3,1e-9);yakin(s.psd.reduce((a,b)=>a+b)*s.df,4.5,1e-9);assert.strictEqual(s.blok,7);
  assert.strictEqual(P.tepeBul(s.f,s.genlik,1)[0].f,125);
  assert.strictEqual(P.spektrumUygun([0,1,2,3,4,5,6,8],[1,1,1,1,1,1,1,1]).neden,'duzensiz');
  assert.strictEqual(P.spektrumUygun([0,1,2,3,4,5,6,7],[1,NaN,1,1,1,1,1,1]).neden,'nan');
  yakin(P.spektrumUygun(T400,Y).fs,100,1e-9);
});
t('blok ortalaması ve taban istatistiği',()=>{
  const b=P.blokla([0,.5,1,1.5,2],[1,3,5,NaN,9],1);assert.deepStrictEqual(b.y,[2,5,9]);assert.deepStrictEqual(b.i,[0,2,4]);
  const s=P.tabanIstatistik([[1,3],[10,8]]);yakin(s.mu,5.5);yakin(s.sigmaMR,2/1.128379,1e-12);      // kayıtlar arası fark alınmaz
  assert.strictEqual(P.tabanIstatistik([new Float64Array(500000).map((_,i)=>i%7)]).n,500000,'büyük kayıt');
});
t('EWMA ve CUSUM elle hesap',()=>{
  const e=P.ewma([1,1],0,1,.5,3);yakin(e.z[0],.5);yakin(e.z[1],.75);yakin(e.ust[0],3*.5);yakin(e.ust[1],3*Math.sqrt(1/3*(1-.5**4)));
  const c=P.cusum([2,2,-3,NaN],0,1,.5);assert.deepStrictEqual(c.art,[1.5,3,0,0]);assert.deepStrictEqual(c.aza,[0,0,2.5,2.5]);
});
t('değişim noktası: bilinen basamak/varyans/eğim; tam arama ile aynı',()=>{
  const g=gauss(300,7),y=Array.from(dizi(300,i=>.2*g[i]+(i>=100?5:0)+(i>=220?-3:0)));
  const ceza=v=>2*P.farkVaryansi(y)*Math.log(y.length)*v;
  assert.deepStrictEqual(P.degisimNoktalari(y,5,'ort',ceza(1)).sinir,[100,220]);
  const v=Array.from(dizi(300,i=>g[i]*(i<150?.2:3)));const r=P.degisimNoktalari(v,10,'ortvar',3*Math.log(300)).sinir;assert.strictEqual(r.length,1);yakin(r[0],150,3);
  const e=Array.from(dizi(200,i=>.05*g[i]+(i<100?0:(i-100)*.1)));const q=P.degisimNoktalari(e,10,'egim',3*.0025*Math.log(200)*3).sinir;assert.strictEqual(q.length,1);yakin(q[0],100,4);
  assert.deepStrictEqual(P.degisimNoktalari(Array.from(g),5,'ort',3*Math.log(300)*2).sinir,[],'sabit seviyede nokta yok');
  // küçük dizide bütün bölümlemeleri deneyen arama ile aynı amaç değeri
  const k=[0,0,1,5,5,6,0,1,0,0,1],pen=3,sse=s=>{const m=P.ortalama(s);return s.reduce((a,x)=>a+(x-m)**2,0)};let en=Infinity,iyi;
  for(let m=0;m<1<<(k.length-1);m++){const b=[0];for(let i=1;i<k.length;i++)if(m>>(i-1)&1)b.push(i);b.push(k.length);let c=-pen,ok=true;for(let i=1;i<b.length;i++){if(b[i]-b[i-1]<2){ok=false;break}c+=sse(k.slice(b[i-1],b[i]))+pen}if(ok&&c<en){en=c;iyi=b.slice(1,-1)}}
  assert.deepStrictEqual(P.degisimNoktalari(k,2,'ort',pen).sinir,iyi);
});
t('özdeğer, Pearson, Spearman, kısmi korelasyon (NumPy/SciPy referansı)',()=>{
  const r=(a,b)=>P.pearson(a,b).r,L=[X,E,Y],C=L.map(a=>L.map(b=>r(a,b))),o=P.ozayrisim(C);
  [1.8026215333320912,0.9984987062399218,0.19887976042798633].forEach((v,i)=>yakin(o.deger[i],v,1e-10));
  o.vektor.forEach((v,i)=>C.forEach((s,j)=>yakin(s.reduce((a,x,k)=>a+x*v[k],0),o.deger[i]*v[j],1e-9)));
  yakin(r(X,Y),0.010790929249519196,1e-12);yakin(P.spearman(X,Y).r,-0.023504771904824404,1e-12);
  yakin(P.spearman([1,2,3,4],[1,8,27,64]).r,1);
  yakin(P.kismiKorelasyon(X,Y,[E]).r,-0.05663217116727903,1e-10);
  assert.ok(Number.isNaN(r(X,X.map(()=>2))),'sabit değişken');
  assert.ok(Number.isNaN(P.kismiKorelasyon(X,Y,[X]).r),'kontrol A ile aynı: tanımsız');
});
t('Mahalanobis ve PCA: analitik kimlikler, tekillik ve yetersiz örnek',()=>{
  const g=gauss(2000,5),h=gauss(2000,9),sat=Array.from({length:2000},(_,i)=>[10+2*g[i],-1+.5*(.8*g[i]+.6*h[i])]),M=P.cokModel(sat,true,0);
  assert.strictEqual(M.hata,'');assert.ok(!M.tekil);
  const rho=(M.deger[0]-M.deger[1])/2;yakin(M.deger[0]+M.deger[1],2,1e-9);yakin(rho,.8,.03);
  // iki değişken için kapalı biçim
  const p=[14,-1],z=P.olcekliSatir(M,p),d2=(z[0]**2-2*rho*z[0]*z[1]+z[1]**2)/(1-rho*rho);yakin(P.mahalanobis(M,p),Math.sqrt(d2),1e-9);
  const a=P.pcaNokta(M,p,1),b=P.pcaNokta(M,p,2);yakin(b.t2,d2,1e-9);yakin(b.q,0,1e-18);yakin(a.t2Katki.reduce((x,y)=>x+y),a.t2,1e-9);yakin(a.qKatki.reduce((x,y)=>x+y),a.q,1e-12);yakin(a.q+a.skor[0]**2,z[0]**2+z[1]**2,1e-9);
  const tek=P.cokModel(sat.map(r=>[r[0],2*r[0]]),true,0);assert.ok(tek.tekil);assert.ok(!P.cokModel(sat.map(r=>[r[0],2*r[0]]),true,.1).tekil);
  assert.strictEqual(P.cokModel(sat.map(r=>[r[0],3]),true,0).hata,'sabit');assert.strictEqual(P.cokModel(sat.slice(0,8),true,0).hata,'az');
});
t('en küçük kareler, F olasılığı, ADF, Granger (statsmodels/SciPy referansı)',()=>{
  const R=P.ekk([[1,2,3,4,5]],[3,5,7,9,11]);yakin(R.sabit,1,1e-9);yakin(R.beta[0],2,1e-9);yakin(R.r2,1,1e-12);
  yakin(P.fOlasilik(3.2,3,40),0.03342118072289293,1e-10);
  yakin(P.adf(Y,4).t,-7.349721033796258,1e-8);assert.ok(P.adf(Y,4).duragan);
  let s=0;assert.ok(!P.adf(gauss(400,31).map(v=>s+=v),4).duragan,'rastgele yürüyüş durağan değil');
  const g=P.granger(X,Y,3);yakin(g.F,30.756400743900958,1e-8);yakin(g.pDeger/7.243351491543212e-18,1,1e-6);
  const q=P.granger(Y,X,3);yakin(q.F,0.2826508096651038,1e-9);yakin(q.pDeger,0.8379268982980426,1e-9);
  assert.ok(Number.isNaN(P.granger(X,X.map(()=>1),3).F));
});
t('gecikmeli korelasyon işareti',()=>{
  const a=gauss(500,13),b=dizi(500,i=>i>=7?a[i-7]:0),L=P.gecikmeliKorelasyon(a,b,-20,20,100),e=L.reduce((m,q)=>q.r>m.r?q:m);
  assert.strictEqual(e.k,7);yakin(e.r,1,1e-9);
});
t('karşılıklı bilgi (scikit-learn referansı)',()=>{
  yakin(P.karsilikliBilgi(X,Y,6).mi,0.03364793927466768,1e-12);yakin(P.karsilikliBilgi(X,X,8).mi,3,1e-12);
  yakin(P.karsilikliBilgi(X,X.map(v=>v**3),8).mi,3,1e-12);yakin(P.karsilikliBilgi(X,Y,6).yanlilik,25/(800*Math.LN2),1e-12);
  assert.ok(Number.isNaN(P.karsilikliBilgi(X.slice(0,50),Y.slice(0,50),8).mi),'az örnek');
});
t('veri kalitesi: uçta takılma, sivri uç, gürültü eğilimi, histogram',()=>{
  const y=dizi(1000,i=>Math.max(-.9,Math.min(.9,Math.sin(i/50)))),u=P.ucTakilma(y,5);assert.ok(u.adet>100);assert.strictEqual(u.hi,.9);
  assert.strictEqual(P.ucTakilma(dizi(100,i=>i),5).adet,0);
  const g=gauss(1000,17).map(v=>v*.1);g[500]=5;const s=P.sivriUc(g,8);assert.strictEqual(s.adet,1);assert.strictEqual(s.isaret[500],1);yakin(s.sigma,.1,.02);
  assert.strictEqual(P.sivriUc(dizi(1000,i=>i>=500?5:0).map((v,i)=>v+.01*gauss(1000,19)[i]),8).adet,0,'basamak sivri uç değil');
  const rg=gauss(2000,29),rampa=dizi(2000,i=>(i>600&&i<1400?(i-600)*10:i>=1400?8000:0)+5*rg[i]);assert.strictEqual(P.sivriUc(rampa,8).adet,0,'gürültülü rampada yanlış sivri uç yok');
  const e=P.kaliteEgilimi(dizi(1000,i=>i),gauss(1000,21).map((v,i)=>v*(i<500?1:3)),10);assert.strictEqual(e.length,10);assert.ok(e[9].gurultu/e[0].gurultu>2);
  assert.deepStrictEqual(P.histogram([0,1,1,2],2).map(b=>b.n),[1,3]);
});
t('kural değerlendirme ve 0–100 skor',()=>{
  const tt=dizi(100,i=>i*.1),a=dizi(100,i=>i>=20?5:0),b=dizi(100,i=>i>=50?-2:0);
  const R=P.kuralDegerlendir(tt,[{y:a,yon:1,esik:1},{y:b,yon:-1,esik:1}],true,1,.5);assert.strictEqual(R.araliklar.length,1);yakin(R.araliklar[0].t0,5);yakin(R.saglanan[0].saglanan,80);
  yakin(P.kuralDegerlendir(tt,[{y:a,yon:1,esik:1},{y:b,yon:-1,esik:1}],false,1,.5).araliklar[0].t0,2);
  const s=P.sapmaSkoru({x:1.5,y:2,z:NaN},{x:3,y:1,z:1},{x:1,y:1,z:5});yakin(s.skor,75);assert.strictEqual(s.agirlik,2);assert.ok(Number.isNaN(s.alt.z));
});
console.log(n,'test geçti');
