// v6.1 bağımsız denetiminde bulunan hataların geri gelmemesi için sınamalar. Kaynak ve birleşik dosya birlikte denetlenir.
const fs=require('fs'),assert=require('assert'),path=require('path'),R=path.join(__dirname,'..'),oku=f=>fs.readFileSync(path.join(R,f),'utf8');
const K=oku('karsilastirma.html'),Pf=oku('performans.html'),B=oku('ldsf-goruntuleyici.html');
const blok=(h,a)=>h.slice(h.indexOf(`// ==${a}-BASLA==`),h.indexOf(`// ==${a}-BITIR==`));
const k=new Function(blok(K,'SAF')+'\n'+blok(K,'SAF2')+';return{devirHizi,zYanlisAlarm,sivriUc,cusum,skorla}')(),p=new Function(blok(Pf,'SAF')+';return{egim,birlesikU,CIKTI,ayristir,degerlendir,birimTani}')();
let n=0;const t=(ad,f)=>{f();n++;console.log('ok',ad)},yakin=(a,b,e,m='')=>assert.ok(Math.abs(a-b)<=e,`${m} beklenen ${b}, çıkan ${a}`);
const N=360000,T=Float64Array.from({length:N},(_,i)=>i*.1);

t('10 saatlik kayıtta eğim kaymaz (devir hızı ve sıcaklık hızı)',()=>{
  // y = 9000 + 50 sin(2πt/600); 1 s pencerede eğim = 50·2π/600·cos(...) (pencere etkisi < 1e-4)
  const w=2*Math.PI/600;
  for(const[ad,f]of[['devirHizi',k.devirHizi],['egim',p.egim]]){const e=f(T,T.map(v=>9000+50*Math.sin(w*v)),1);let m=0;for(let i=100;i<N-100;i++)m=Math.max(m,Math.abs(e[i]-50*w*Math.cos(w*T[i])));assert.ok(m<1e-4,`${ad}: en büyük hata ${m}`)}
  const y=T.map((v,i)=>i===5000?NaN:3*v);yakin(k.devirHizi(T,y,2)[5003],3,1e-6);assert.ok(Number.isNaN(k.devirHizi(T,y,2)[5000]));
});
t('hareketli RMS büyük bir geçişten sonra artık bırakmaz',()=>{
  const y=Float64Array.from({length:N},(_,i)=>i<1000?1e9:Math.sin(i)),r=p.degerlendir(p.ayristir('movrms({A},20)').agac,{A:{y,d:[0,1,-2,0,0],w:0}},N,T);yakin(r.y[N-2000],Math.SQRT1_2,.01);
});
t('az referansta z-skorunun yanlış alarm olasılığı (Student t)',()=>{
  // scipy.stats: 2·t.sf(3/√(1+1/n), n−1)
  for(const[r,q]of[[3,.12168993434632014],[4,.0748398806017778],[5,.051979694201925934],[20,.008636093415381485]])yakin(k.zYanlisAlarm(r,3),q,1e-9);
  assert.match(K,/UYARI: z-skoru \$\{nr\} referansla/);
});
t('belirsizlik: küçük debide duyarlılık türevi doğru',()=>{
  // SFC = mf/(Q·n): bağıl belirsizlik = u/mf ; mf = 2e-6 kg/s
  const o=p.CIKTI.find(q=>q.id==='AFR'),x={ma:1e-3,mf:2e-6};yakin(p.birlesikU(z=>o.f(z),x,['ma','mf'],{ma:0,mf:2e-8},[])/(1e-3/2e-6),.01,1e-6);
});
t('gösterge birimli ortam basıncı kanalı reddedilir',()=>{assert.strictEqual(p.birimTani('kPa g').ag,'g');assert.match(Pf,/birimTani\(kanal\(rolDurum\('pa'\)\.ch\)\.unit\)\.ag==='g'\)throw/)});
t('sayısal "Time [s]" sütunu okunur; birimsiz sayı tahmin edilmez',()=>{
  for(const h of[K,Pf]){const al=(a,b)=>h.slice(h.indexOf(a),h.indexOf(b)),f=new Function(h.match(/const KAT=.*/)[0]+'\n'+al('function stamp(s){','// Tarih-saat damgası')+al('function zamanOku(','function parseHeader(')+';return zamanOku')();
    yakin(f('12.5','s'),12.5,0);yakin(f('2','min'),120,0);yakin(f('1,5','s',true),1.5,0);assert.ok(Number.isNaN(f('12.5','')));assert.ok(Number.isNaN(f('','s')));yakin(f('25.12.2026 11:28:50','s'),Date.UTC(2026,11,25,11,28,50)/1000,0)}
});
t('sivri uç ön elemesi sonucu değiştirmez',()=>{
  let s=7;const r=()=>(s=s*48271%2147483647)/2147483647-.5,y=Float64Array.from({length:4000},(_,i)=>i*.01+r());y[500]+=40;y[1500]-=40;y[1501]-=40;const q=k.sivriUc(y,8);assert.strictEqual(q.adet,3);assert.ok(q.isaret[500]&&q.isaret[1500]&&q.isaret[1501]);
});
t('kurtogram: darbe aralığı bant örneklemesine denk gelince de tam hızdaki kurtosis',()=>{
  // beklenen: aynı bandın karmaşık zarfının tam örnekleme hızında hesaplanan <|c|^4>/<|c|^2>^2 - 2 değeri
  const vm=require('vm'),S=oku('kaynak/titresim.html'),kes=(a,b)=>{const i=S.indexOf(a);return S.slice(i,S.indexOf(b,i+a.length))},c={console,Math,Array,Float32Array,Float64Array,Number};vm.createContext(c);
  vm.runInContext([kes('const fail=m=>','\n'),kes('function fft(re,im){','// İki gerçek blok'),kes('function ifft(re,im)','\n'),oku('kaynak/moduller/_dsp.js'),'globalThis.fft=fft;globalThis.ifft=ifft'].join('\n'),c);
  const n=16384,fs_=8192,x=new Float64Array(n);let s=5;for(let i=0;i<n;i++){s=s*48271%2147483647;x[i]=.1*(s/2147483647-.5)}
  for(let i=0;i+200<n;i+=1024)for(let j=0;j<200;j++)x[i+j]+=3*Math.exp(-j/20)*Math.sin(2*Math.PI*2500*j/fs_);
  const q=c.aksiDsp.kurtogram(x,fs_,2).seviye[2],m=x.reduce((a,b)=>a+b)/n,uc=Math.ceil(n*.02),X=Float64Array.from(x,(v,i)=>{const e=Math.min(i,n-1-i);return(v-m)*(e<uc?.5-.5*Math.cos(Math.PI*e/uc):1)}),Y=new Float64Array(n);c.fft(X,Y);
  for(let b=0;b<4;b++){const a=new Float64Array(n),d=new Float64Array(n);for(let i=Math.max(1,b*n/8);i<(b+1)*n/8;i++){a[i]=X[i];d[i]=Y[i]}c.ifft(a,d);let u=0,w=0,N_=0;for(let i=uc;i<n-uc;i++){const g=a[i]*a[i]+d[i]*d[i];u+=g;w+=g*g;N_++}const k0=N_*w/(u*u)-2;yakin(q[b].k,k0,.02*Math.abs(k0)+.05,`bant ${b}`)}
});
t('varsayılan büyük kayıt seçimi (2^21+1 örnek) modül sınırına takılmaz',()=>assert.match(oku('kaynak/moduller/_cerceve.js'),/if\(b-a===enCok\+1\)b--/));
t('birleşik dosya güncel ve dış adrese istek içermez',()=>{
  for(const s of['zYanlisAlarm','zamanOku','CUSUM is not reset','at least 4 samples per revolution'])assert.ok(B.includes(s),'birleşik dosyada yok: '+s);
  assert.ok(!/<(script|link|img|iframe)[^>]+(src|href)=\\?["']https?:/i.test(B)&&!/\b(fetch|XMLHttpRequest|WebSocket|EventSource|sendBeacon)\s*\(/.test(B));
});
console.log(n+' test geçti');
