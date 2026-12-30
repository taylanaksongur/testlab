// Karşılaştırma bölümünün saf hesap işlevleri, cevabı analitik olarak bilinen yapay veriyle sınanır.
const fs=require('fs'),assert=require('assert'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'..','karsilastirma.html'),'utf8');
const src=html.slice(html.indexOf('// ==SAF-BASLA=='),html.indexOf('// ==SAF-BITIR=='));
const names='birimCevir,oranGecersiz,kanalEsle,ortalama,stdSapma,medyan,madHesap,ozet,zamanTemizle,ornekAraligi,devirHizi,evreler,kutula,degerX,skorla,olaylar,araliklar,kanalKarsilastir,kalite,ornekleme';
const P=new Function(src+`;return{${names}}`)();
let n=0;const t=(ad,f)=>{f();n++;console.log('ok',ad)};
const yakin=(a,b,e=1e-9,m='')=>assert.ok(Math.abs(a-b)<=e,`${m} beklenen ${b}, çıkan ${a}`);
const F=a=>Float64Array.from(a),dizi=(N,f)=>Float64Array.from({length:N},(_,i)=>f(i));

t('birim dönüşümü',()=>{
  let c=P.birimCevir('degF','degC');yakin(c.a*212+c.b,100,1e-9);yakin(c.a*32+c.b,0,1e-9);
  c=P.birimCevir('K','degC');yakin(c.a*273.15+c.b,0,1e-9);
  c=P.birimCevir('bar','kPa');yakin(c.a,100,1e-9);
  c=P.birimCevir('psig','kPa');assert.strictEqual(c,null);          // bağıl -> belirtilmemiş: çevrilmez
  assert.strictEqual(P.birimCevir('psia','psig'),null);
  yakin(P.birimCevir('in/s','mm/s').a,25.4,1e-12);
  yakin(P.birimCevir('RPM','rpm').a,1);
  for(const[a,b]of[['mPa','MPa'],['degC','bar'],['','rpm'],['g','kg/s'],['%','rpm'],['Hz','rpm']]){const r=P.birimCevir(a,b);if(a==='mPa')assert.strictEqual(r,null,'mPa/MPa');else assert.strictEqual(r,null,a+'>'+b)}
  assert.ok(P.oranGecersiz('degC')&&P.oranGecersiz('°F')&&P.oranGecersiz('dB')&&!P.oranGecersiz('K')&&!P.oranGecersiz('rpm'));
});
t('kanal eşleştirme',()=>{
  const r=[{name:'t45',unit:'degF'},{name:'P3',unit:'bar'},{name:'X',unit:'rpm'},{name:'x',unit:'rpm'}];
  assert.strictEqual(P.kanalEsle('T45','degC',r).durum,'tamam');
  assert.strictEqual(P.kanalEsle('P3','degC',r).durum,'birim');
  assert.strictEqual(P.kanalEsle('Q','degC',r).durum,'yok');
  assert.strictEqual(P.kanalEsle(' X ','rpm',r).durum,'belirsiz');
  assert.strictEqual(P.kanalEsle('X','rpm',r).ad,'X');
  assert.strictEqual(P.kanalEsle('Q','degC',r,'t45').durum,'tamam');
  assert.strictEqual(P.kanalEsle('Q','rpm',r,'P3').durum,'birim','elle seçim de birimi zorlayamaz');
  assert.strictEqual(P.kanalEsle('T45','degC',r,'').durum,'kapali');
});
t('istatistik, medyan, MAD',()=>{
  const s=P.ozet([1,2,3,4,NaN]);assert.strictEqual(s.n,4);yakin(s.mean,2.5);yakin(s.median,2.5);yakin(s.min,1);yakin(s.max,4);yakin(s.rms,Math.sqrt(7.5));yakin(s.std,Math.sqrt(5/3));yakin(s.pp,3);
  yakin(P.madHesap([1,2,3,4,100]),1);
});
t('zaman temizleme',()=>{const r=P.zamanTemizle([0,1,1,0.5,NaN,2]);assert.deepStrictEqual(r.idx,[0,1,5]);assert.strictEqual(r.atilan,3)});
t('devir hızı ve evre',()=>{
  const tt=dizi(3000,i=>i*.01),N=tt.map(x=>x<10?1000:x<20?1000+200*(x-10):3000),h=P.devirHizi(tt,N,1),e=P.evreler(h,20);
  yakin(h[1500],200,1e-6);yakin(h[500],0,1e-9);assert.strictEqual(e[1500],1);assert.strictEqual(e[500],0);assert.strictEqual(e[2500],0);
  assert.strictEqual(P.evreler(P.devirHizi(tt,N.map(v=>-v),1),20)[1500],2);
});
t('kalıcı olay başlangıcı ve süresi',()=>{
  const tt=dizi(100,i=>i*.1),d=new Uint8Array(100).fill(1),s=new Float64Array(100).fill(0);
  for(let i=20;i<25;i++){d[i]=2;s[i]=2}          // 0.4 s: kısa
  for(let i=50;i<=80;i++){d[i]=2;s[i]=3}         // 3 s
  const o=P.olaylar(tt,d,s,1,.5);assert.strictEqual(o.length,1);yakin(o[0].t0,5);yakin(o[0].sure,3,1e-9);assert.strictEqual(o[0].belirsiz,false);
  d[49]=0;assert.strictEqual(P.olaylar(tt,d,s,1,.5)[0].belirsiz,true);
});

// ---- kanal karşılaştırma
const temel={mode:'op',w:100,tol:50,minN:3,crit:'abs',thr:1,minAbs:0,minRef:3,icSacilim:false,dur:1,boslukMax:.1,sifirOran:.001};
const f=N=>300+0.05*N;          // sağlıklı: kanal yalnız devre bağlı (doğrusal)
function test(rampa,sapma,dt=.02,T0=0,g=f){        // 5 s sabit 2000, sonra rampa rpm/s ile 8000, 5 s sabit
  const sure=10+6000/rampa,N=Math.round(sure/dt)+1,tt=dizi(N,i=>T0+i*dt),spd=tt.map(x=>{const u=x-T0;return u<5?2000:Math.min(8000,2000+rampa*(u-5))});
  const y=spd.map((v,i)=>g(v)+(sapma?sapma(tt[i],v):0)),h=P.devirHizi(tt,spd,1),ph=P.evreler(h,40);
  return{t:tt,x:spd,ph,y,spd};
}
t('farklı hızlanma oranları yanlış sapma üretmez',()=>{
  const r=P.kanalKarsilastir(test(200),[test(350)],temel);
  assert.strictEqual(r.olaylar.length,0);
  let maxF=0,say=0;for(let i=0;i<r.fark.length;i++)if(r.durum[i]){say++;maxF=Math.max(maxF,Math.abs(r.fark[i]))}
  assert.ok(say>0.9*r.fark.length,'kapsam '+say/r.fark.length);
  assert.ok(maxF<1e-6,'en büyük fark '+maxF);
  for(const G of r.izgara)for(const d of G.fark)if(Number.isFinite(d))yakin(d,0,1e-6,'ızgara');
});
t('bilinen sabit fark',()=>{
  const r=P.kanalKarsilastir(test(200,()=>5),[test(300)],{...temel,thr:10});
  for(const G of r.izgara)G.fark.forEach((d,i)=>{if(Number.isFinite(d)){yakin(d,5,1e-6);yakin(G.yuzde[i],100*5/G.mean[i],1e-6);yakin(G.oran[i],(G.mean[i]+5)/G.mean[i],1e-9)}});
  assert.strictEqual(r.olaylar.length,0);
});
t('bilinen başlangıç anı (kararlı bekleme içinde) özgün zamanda bulunur',()=>{
  const T0=100,onset=T0+2;              // 2000 rpm beklemesinde, +8 sapma
  const inv=test(200,x=>x>=onset-1e-9?8:0,.02,T0),r=P.kanalKarsilastir(inv,[test(200)],{...temel,thr:3});
  assert.strictEqual(r.olaylar.length,1);yakin(r.olaylar[0].t0,onset,.021,'başlangıç');assert.strictEqual(r.olaylar[0].belirsiz,false);
  yakin(r.fark[r.olaylar[0].i0],8,1e-6);
});
t('rampa içinde başlayan sapma',()=>{
  const onset=17,r=P.kanalKarsilastir(test(200,x=>x>=onset-1e-9?8:0),[test(300)],{...temel,thr:3});
  yakin(r.olaylar[0].t0,onset,.021);
});
t('zaman modu: kaydırma, özgün zaman korunur; devir farklıysa karşılaştırılmaz',()=>{
  const off=-7,ref=test(200),inv=test(200,x=>x>=20-1e-9?8:0,.02,7);
  const o={...temel,mode:'time',w:.04,tol:.02,minN:1,thr:3,hizTol:100};
  const r=P.kanalKarsilastir({...inv,x:inv.t.map(v=>v+off),ph:null},[{...ref,x:ref.t,ph:null}],o);
  assert.strictEqual(r.olaylar.length,1);yakin(r.olaylar[0].t0,20,.021,'özgün zaman');
  const yavas=test(100),r2=P.kanalKarsilastir({...yavas,x:yavas.t,ph:null},[{...ref,x:ref.t,ph:null}],o);
  assert.strictEqual(r2.olaylar.length,0,'farklı rampa hızında yanlış olay');assert.ok(r2.farkliKosul>0);
  // devir koruması olmadan aynı veri yanlış sapma verirdi (korumanın gerekliliği)
  const r3=P.kanalKarsilastir({...yavas,x:yavas.t,ph:null,spd:null},[{...ref,x:ref.t,ph:null,spd:null}],o);assert.ok(r3.olaylar.length>0);
});
const uc=[0,1,2].map(k=>test(200,()=>[-1,0,1][k]));       // μ=f, σ=1, medyan=f, MAD=1
t('z ve robust z: bilinen değer',()=>{
  const r=P.kanalKarsilastir(test(200,()=>5),uc,{...temel,crit:'z',thr:3});
  const i=100;yakin(r.z[i],5,1e-3);yakin(r.skor[i],5/3,1e-3);assert.strictEqual(r.olaylar.length,1);
  const r2=P.kanalKarsilastir(test(200,()=>5),uc,{...temel,crit:'rz',thr:3});yakin(r2.z[i],5*0.6744897501960817,1e-3);yakin(r.izgara[1].z[10],5,1e-3);
  const r3=P.kanalKarsilastir(test(200,()=>2),uc,{...temel,crit:'z',thr:3});assert.strictEqual(r3.olaylar.length,0);
  const r4=P.kanalKarsilastir(test(200,()=>5),uc,{...temel,crit:'z',thr:3,minAbs:6});assert.strictEqual(r4.olaylar.length,0,'en az |Δ|');
});
t('σ=0 ve yetersiz referans: skor yok',()=>{
  const ayni=[test(200),test(200),test(200)];
  for(const crit of['z','rz']){const r=P.kanalKarsilastir(test(200,()=>5),ayni,{...temel,crit,thr:3});assert.strictEqual(r.degerlendirilen,0,crit);assert.strictEqual(r.olaylar.length,0);assert.ok(r.skor.every(Number.isNaN))}
  const r=P.kanalKarsilastir(test(200,()=>5),[test(200)],{...temel,crit:'z',thr:3});assert.strictEqual(r.degerlendirilen,0);
  const r2=P.kanalKarsilastir(test(200,()=>5),uc.slice(0,2),{...temel,crit:'z',thr:3});assert.strictEqual(r2.degerlendirilen,0,'2 referans yetmez');
});
t('kutu içi saçılım seçeneği yalnız istenirse ve işaretli',()=>{
  const gur=(k)=>test(200,x=>Math.round(x*50)%2?1:-1);          // ±1: σ(örnek)≈1
  const r=P.kanalKarsilastir(test(200,()=>50),[gur()],{...temel,crit:'z',thr:3,icSacilim:true});
  assert.ok(r.icKullanim>0&&r.icKullanim===r.degerlendirilen);assert.ok(r.olaylar.length>=1);
});
t('yüzde bandı ve sıfıra yakın payda',()=>{
  const r=P.kanalKarsilastir(test(200,null,.02,0,N=>1.1*f(N)),[test(200)],{...temel,crit:'pct',thr:5});
  yakin(r.skor[100],2,1e-6);assert.strictEqual(r.olaylar.length,1);
  const s=P.kanalKarsilastir(test(200,null,.02,0,N=>1),[test(200,null,.02,0,N=>(N-5000)/1000)],{...temel,crit:'pct',thr:5,sifirOran:.05});
  let sifir=0;for(const G of s.izgara){sifir+=G.sifir;G.mean.forEach((m,i)=>{if(Math.abs(m)<=s.sifirEsik){assert.ok(Number.isNaN(G.yuzde[i])&&Number.isNaN(G.oran[i]))}})}assert.ok(sifir>0);
});
t('NaN ve boşluk: fark uydurulmaz',()=>{
  const inv=test(200,x=>x>=12&&x<14?NaN:0),r=P.kanalKarsilastir(inv,[test(200)],temel);
  for(let i=0;i<inv.t.length;i++)if(Number.isNaN(inv.y[i]))assert.strictEqual(r.durum[i],0);
  assert.strictEqual(r.olaylar.length,0);
  const q=P.kalite(inv.t,inv.y,3,.1);assert.strictEqual(q.nan,inv.y.filter(Number.isNaN).length);assert.ok(q.sabitBayrak);yakin(q.sabit,5,.05);
});
t('referansta olmayan devir bölgesi eşleşmeyen olarak raporlanır',()=>{
  const ref=test(200);for(let i=0;i<ref.y.length;i++)if(ref.spd[i]>6000)ref.y[i]=NaN;
  const r=P.kanalKarsilastir(test(200),[ref],temel),G=r.izgara[1];
  const A=P.araliklar(G.yalnizInv,100);assert.strictEqual(A.length,1);assert.ok(A[0][0]>=6000&&A[0][0]<=6100&&A[0][1]>=7900,JSON.stringify(A));
  assert.ok(G.x.every((x,i)=>x<=6125||Number.isNaN(G.fark[i])));
});
t('hızlanma ile yavaşlama birbirine karıştırılmaz',()=>{
  const inv=test(200),ref=test(200);for(let i=0;i<ref.ph.length;i++)if(ref.ph[i]===1)ref.ph[i]=2;
  const r=P.kanalKarsilastir(inv,[ref],temel);
  for(let i=0;i<inv.ph.length;i++)if(inv.ph[i]===1)assert.strictEqual(r.durum[i],0);
});
t('çoklu referans zarfı',()=>{
  const r=P.kanalKarsilastir(test(200),uc,temel),G=r.izgara[1],i=10;
  yakin(G.max[i]-G.min[i],2,1e-6);yakin(G.mean[i],f(G.x[i]),1e-6);assert.strictEqual(G.nref[i],3);
});
t('örnekleme düzensizliği',()=>{const o=P.ornekleme(F([0,1,2,3,7,8]),2);yakin(o.dt,1);assert.strictEqual(o.duzensiz,1);yakin(o.enBuyuk,4);assert.strictEqual(o.atilan,2)});
// gürültülü sağlıklı veri: yanlış alarm yok, gerçek adım doğru anda
let tohum=7;const rast=()=>{tohum=(tohum*48271)%2147483647;return tohum/2147483647};
const gauss=()=>Math.sqrt(-2*Math.log(rast()))*Math.cos(2*Math.PI*rast());
const gurultulu=(kayma,sapma)=>test(200,x=>kayma+gauss()+(sapma?sapma(x):0));
t('gürültülü sağlıklı veri yanlış olay üretmez; gerçek adım bulunur',()=>{
  const refs=[-.3,0,.3].map(k=>gurultulu(k)),o={...temel,crit:'z',thr:3,dur:.5};
  for(const crit of['z','rz'])for(let d=0;d<5;d++){const r=P.kanalKarsilastir(gurultulu(0),refs,{...o,crit});assert.strictEqual(r.olaylar.length,0,crit);yakin(r.gurultu,1,.1,'σg')}
  const r=P.kanalKarsilastir(gurultulu(0,x=>x>=20?10:0),refs,o);assert.strictEqual(r.olaylar.length,1);yakin(r.olaylar[0].t0,20,.05,'başlangıç');
});
console.log(n,'test geçti');

// İngilizce sözlük: araclar/birlestir.cjs'nin çeviri işlevi bu sayfaya uygulanır (betiğin kendisi çalıştırılmaz, dosya yazılmaz)
{
  const kok=path.join(__dirname,'..')+'/',b=fs.readFileSync(kok+'araclar/birlestir.cjs','utf8');
  const acorn=require(kok+'araclar/node_modules/acorn'),log=[];
  const govde=b.slice(b.indexOf('const HARF='),b.indexOf('\n}\n',b.indexOf('function cevir('))+3);
  const D={k:JSON.parse(fs.readFileSync(kok+'kaynak/dil-karsilastirma.json','utf8'))},RT=fs.readFileSync(kok+'araclar/dil-calisma.js','utf8');
  const cevir=new Function('D','RT','acorn','console',govde+';return(h,a)=>{const r=cevir(h,a);return{r,hata}}')(D,RT,acorn,{log:(...x)=>log.push(x.join(' '))});
  const{hata}=cevir(html,'k');
  assert.strictEqual(hata,0,log.join('\n'));
  const fazla=log.filter(l=>l.includes('fazla'));assert.strictEqual(fazla.length,0,fazla.join('\n'));
  console.log('ok İngilizce sözlük eksiksiz',Object.keys(D.k).length,'metin',log.length?'\n'+log.join('\n'):'');
}
