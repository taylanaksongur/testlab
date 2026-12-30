// v6.2 bağımsız denetimde bulunan hataların korunması. Beklenen değerler elle veya bağımsız hesapla bilinir.
const fs=require('fs'),vm=require('vm'),assert=require('assert'),K=__dirname+'/../kaynak/',src=fs.readFileSync(K+'titresim.html','utf8');
const cut=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i+a.length);if(i<0||j<0)throw Error('kaynakta yok: '+a);return src.slice(i,j)},line=a=>cut(a,'\n');
const T={},ctx={console,Math,Array,Float32Array,Float64Array,Number,String,JSON,Map,Set,Object,localStorage:{},$:()=>null,aksiModul:f=>{const d=f();T[d.id]=d},S:{ch:[],on:[]},compareData:null,f4:v=>String(+(+v).toPrecision(5))};vm.createContext(ctx);
vm.runInContext([line('const fail=m=>'),cut('function fft(re,im){','// İki gerçek blok'),line('function ifft(re,im)'),line('const SINC_H=16'),cut('function sincAt(y,x,r){','// ---- devir ve EO'),line('function tachEdges('),line('function synchronousCalc('),line('function oneFFT('),
  ...['_dsp','_modal','_motor','_yorulma','50-rotor','51-order','52-fark','60-yorulma'].map(f=>`;(()=>{${fs.readFileSync(K+'moduller/'+f+'.js','utf8')}\n})();`)].join('\n'),ctx);
const{aksiMotor:M,aksiOrder:O,aksiFark:Fk,aksiYorulma:Y,aksiModal:A}=ctx,F=Float64Array,TAU=2*Math.PI,sig=(n,f)=>F.from({length:n},(_,i)=>f(i));
let n=0;const t=async(ad,f)=>{await f();n++;console.log('ok',ad)},yakin=(a,b,e,m='')=>assert.ok(Math.abs(a-b)<=e,`${m} beklenen ${b}, çıkan ${a}`);
// modül çizimini sahte h ile çalıştırır
const calis=async(id,v,veri)=>{const o={not:[]},h={v,sec:[0,1],hata:m=>{throw Error(m)},ilerle:async()=>true,oku:async c=>veri(c),grafik:s=>o.g=s,csv:(b,r)=>o.csv=r,tablo:(b,r)=>o.tablo=r,not:m=>o.not.push(m)};await T[id].ciz(h);return o};
const kanal=(unit,x,fs_)=>({name:unit,unit,dt:1/fs_,n:x.length,t0:0,x}),oku=c=>({x:c.x,fs:1/c.dt,dt:c.dt,n:c.x.length,t0:0,birim:c.unit,ad:c.name});
(async()=>{
await t('FDS: fs/10 yakınında hasar düşük çıkmaz (32 kat örneklenmiş sinyale göre)',async()=>{
  let s=7;const rnd=()=>(s=(s*16807)%2147483647)/2147483647,f0=100,B=Array.from({length:120},()=>[f0*(.3+1.4*rnd()),rnd()*TAU]);
  const sinyal=fr=>sig(8*fr,i=>{let a=0;for(const[f,p]of B)a+=Math.sin(TAU*f*i/fr+p);return a}),v={tk:1000,zt:5,Sr:100,Nr:2e6,us:10,f1:100,f2:100.01,po:'6'};
  const az=(await calis('yfds',{...v,k:kanal('m/s²',sinyal(1001),1001)},oku)).tablo[0][1];
  const z=Y.sdof(sinyal(32000),32000,100,.05),d=Y.donum(z),ref=Y.rainflow(d.v,d.k).reduce((a,q)=>a+q.sayi*(q.aralik/2*1e6/100)**10/2e6,0);yakin(az/ref,1,.05);
});
await t('bant sınırlı örnekleme: sinüs ara değeri',()=>{const x=sig(2000,i=>Math.sin(TAU*.31*i)),y=Y.cokOrnek(x,4);for(let i=400;i<7000;i++)yakin(y[i],Math.sin(TAU*.31*i/4),1e-3)});
await t('order izi: DC (prob boşluğu) düşük order genliğine sızmaz; kısa blok sessizce değiştirilmez',()=>{
  const rpm=()=>1800,q={x:sig(8192*4,i=>100+Math.cos(TAU*.25*30*i/8192)),t0:0,dt:1/8192};for(const r of O.orderIz(q,rpm,.25,4).slice(1,-1))yakin(r.amp,1,.002);
  assert.throws(()=>O.orderIz(q,rpm,1,1),/en az 4/);assert.throws(()=>O.orderIz(q,rpm,.2,4),/tam çevrim/);
});
await t('uzun kayıt: full spectrum şelale bütün blokları kullanır',async()=>{
  // 400 satırdan çok blok; olay eski adımın atladığı yerde
  const fr=1024,N=512,L=N*2000,bas=N*2.5*2|0,ol=i=>i>=2700&&i<3000?10:0,x=sig(L,i=>ol(i)*Math.cos(TAU*100*i/fr)),y=sig(L,i=>ol(i)*Math.sin(TAU*100*i/fr));
  const o=await calis('fullwf',{x:{...kanal('µm',x,fr),name:'X'},y:{...kanal('µm',y,fr),name:'Y'},prob:'ccw',donus:'ccw',n:'512',fm:NaN,eksen:'t'},oku);
  const p=o.g.paneller[0].isi,K=(p.satir[0].length-1)/2,k=K+50;let e=0,g=0;for(const s of p.satir){e+=s[k]**2;g+=s[2*K-k]**2}assert.ok(e>1,'ileri olay görülmedi '+e);assert.ok(g<e*1e-3);assert.ok(/3999 blok 400 satıra/.test(o.g.cap.join()));
});
await t('fark haritası: bütün bloklar kullanılır',async()=>{
  const N=512,x=new F(N*4000);x[3000]=1000;const h={ilerle:async()=>true},s=await Fk.kutula(h,{x,n:x.length,t0:0},N,1,null,0,x.length-1,120,N/2+1);assert.ok(s[0][50]>0);
});
await t('fark tepe tablosu: ilk 20 dışında kalan tepe "yalnız öteki kayıtta" denmez',()=>{
  const a=new F(2000),b=new F(2000);for(let k=0;k<40;k++){a[20+40*k]=1+k*.01;b[20+40*k]=3-k*.01}const r=Fk.tepeDegisim(a,b,1);assert.ok(r.length>=20&&r.every(q=>q.durum==='ikisi'));
  a[1901]=2;assert.strictEqual(Fk.tepeDegisim(a,b,1).find(q=>q.f===1901).durum,'inc');
});
await t('dişli: birbirini tutmayan sabit devirler ve bozuk çizgi biçimi reddedilir',()=>{
  const c=M.bos();Object.assign(c.miller[0],{kaynak:'sabit',rpm:6000});Object.assign(c.miller[1],{kaynak:'sabit',rpm:5000,yon:-1});c.disliler=[{ad:'G',tur:'es',a:'s1',za:30,b:'s2',zb:90}];
  assert.ok(M.dogrula(c).some(e=>/sabit devirleri/.test(e)));c.miller[1].rpm=2000;assert.deepStrictEqual([...M.dogrula(c)],[]);
  c.stil={harm:{renk:'#112233',tip:'yanlis'}};assert.ok(M.dogrula(c).length);c.stil.harm.tip='duz';assert.deepStrictEqual([...M.dogrula(c)],[]);
});
await t('DEL: yük olmayan kanal transfer katsayısız reddedilir',async()=>{
  const x=sig(1000,i=>Math.sin(i*.3)),v={tk:NaN,m:4,Nr:1e6,B:2};for(const u of['rpm','°C','V','g','mm/s','bar'])await assert.rejects(calis('ydel',{...v,k:kanal(u,x,100)},oku),/yük veya gerilme/,u);
  for(const u of['N','kN','N·m','Nm','MPa','µε','lbf'])assert.ok((await calis('ydel',{...v,k:kanal(u,x,100)},oku)).csv.length,u);
});
await t('S-N: dayanımı aşan en büyük gerilme uyarılır; SWT tamamen basmada hasar 0',async()=>{
  const v={tk:NaN,E:NaN,of:300,es:0,Sr:100,Nr:2e6,us:5,sn:0,alt:'kes',md:'goodman',Rm:600,Re:NaN},x=sig(1000,i=>500*Math.sin(i*.3));
  assert.ok((await calis('ysn',{...v,k:kanal('MPa',x,100)},oku)).not.some(m=>/dayanımı/.test(m)));assert.ok(!(await calis('ysn',{...v,of:0,k:kanal('MPa',x,100)},oku)).not.length);
  assert.strictEqual((await calis('ysn',{...v,md:'swt',of:-900,k:kanal('MPa',x,100)},oku)).tablo[0][0],0);
});
await t('Nyquist FRF: aynı kanal kuvvet ve cevap olamaz',async()=>{const c=kanal('N',sig(9000,i=>Math.sin(i)),100);await assert.rejects(calis('nyquist',{kaynak:'frf',c,f:c,lo:1,hi:40,coh:.5},oku),/iki farklı/)});
await t('EFDD pencere öz korelasyonu doğrudan toplamla aynı',()=>{const N=256,w=i=>.5-.5*Math.cos(TAU*i/N),r=A.spektrum([sig(1024,Math.sin)],1,N,{sifir:2}).rww;for(const k of[0,1,50,128]){let s=0;for(let i=0;i<N-k;i++)s+=w(i)*w(i+k);yakin(r[k],s,1e-9)}});
await t('kaynak: log eksen birimi çevrilmez, kısa seçim önbelleği siler, grup adı dille değişir',()=>{
  assert.ok(src.includes('ky=log===true?1:kat(yl)'));assert.ok(src.includes('c.p=c.cache=null'));for(const f of['50-rotor','51-order','52-fark'])assert.ok(!/grup:G[,}]/.test(fs.readFileSync(K+'moduller/'+f+'.js','utf8')));
});
console.log(n+' test geçti');
})().catch(e=>{console.error(e);process.exit(1)});
