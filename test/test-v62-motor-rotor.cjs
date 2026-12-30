// v6.2 motor mimarisi, rotor dinamiği, order ve iki kayıt farkı: cevabı hesapla bilinen yapay veriler, kaynaktaki işlevlerin kendisi.
const fs=require('fs'),vm=require('vm'),assert=require('assert'),K=__dirname+'/../kaynak/',src=fs.readFileSync(K+'titresim.html','utf8');
const cut=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i+a.length);if(i<0||j<0)throw Error('kaynakta yok: '+a);return src.slice(i,j)},line=a=>cut(a,'\n');
const ctx={console,Math,Array,Float32Array,Float64Array,Number,JSON,Map,Set,Object,localStorage:{},$:()=>null,aksiModul:()=>{},S:{},compareData:null};vm.createContext(ctx);
vm.runInContext([line('const fail=m=>'),cut('function fft(re,im){','// İki gerçek blok'),line('const SINC_H=16'),cut('function sincAt(y,x,r){','// ---- devir ve EO'),line('function tachEdges('),line('function synchronousCalc('),line('function oneFFT('),
  ...['_motor','50-rotor','51-order','52-fark'].map(f=>`;(()=>{${fs.readFileSync(K+'moduller/'+f+'.js','utf8')}\n})();`)].join('\n'),ctx);
const{aksiMotor:M,aksiRotor:R,aksiOrder:O,aksiFark:Fk}=ctx,F=Float64Array,PI=Math.PI,TAU=2*PI,tachEdges=vm.runInContext('tachEdges',ctx),sync=vm.runInContext('synchronousCalc',ctx);
let n=0;const t=(ad,f)=>{f();n++;console.log('ok',ad)},yakin=(a,b,e,m='')=>assert.ok(Math.abs(a-b)<=e,`${m} beklenen ${b}, çıkan ${a}`),sig=(k,f)=>F.from({length:k},(_,i)=>f(i));

const cfg=()=>{const c=M.bos();c.miller=[{...c.miller[0],kaynak:'sabit',rpm:6000},{...c.miller[1],kaynak:'sabit',rpm:12000,yon:-1},{...c.miller[0],id:'s3',ad:'GB',yon:-1,kaynak:'yok'}];
  c.kademeler=[{mil:'s1',tur:'fan',ad:'F',palet:20,stator:33}];c.disliler=[{ad:'G',tur:'es',a:'s1',za:30,b:'s3',zb:90,zr:''}];
  c.rulmanlar=[{ad:'B1',ic:'s1',dis:'',n:9,d:8,D:40,aci:0,kayma:2},{ad:'IS',ic:'s1',dis:'s2',n:9,d:8,D:40,aci:0,kayma:2}];return c};
const bul=(c,id)=>M.hatlar(c).find(l=>l.id===id),frek=c=>Object.fromEntries(c.miller.map(m=>[m.id,M.milDevir(c,m.id,()=>NaN)/60]));
t('karakteristik frekanslar: mil, BPF, yan bant, toplam/fark, dişli',()=>{
  const c=cfg();assert.deepStrictEqual([...M.dogrula(c)],[]);const f=frek(c),d=id=>M.deger(bul(c,id),f);
  yakin(f.s3,100/3,1e-12);yakin(d('h:s1:2'),200,1e-9);yakin(d('h:s2:0.5'),100,1e-9);yakin(d('bpf:0:1'),2000,1e-9);yakin(d('bpf:0:3'),6000,1e-9);
  yakin(d('ybpf:0:1:s1:-1'),1900,1e-9);yakin(d('ybpf:0:1:s1:2'),2200,1e-9);yakin(d('vn:0'),3300,1e-9);
  yakin(d('rr:0:s2'),20*300,1e-9,'zıt dönen: 20·(100+200)');yakin(d('sum:s1:s2'),300,1e-9);yakin(d('dif:s1:s2'),100,1e-9);
  yakin(d('gmf:0:1'),3000,1e-9);yakin(d('ygmf:0:1:s1:1'),3100,1e-9);yakin(d('ygmf:0:1:s3:-1'),3000-100/3,1e-9);
  const p=cfg();p.disliler=[{ad:'P',tur:'planet',a:'s1',za:20,b:'s3',zb:'',zr:80}];p.miller[2].yon=1;assert.deepStrictEqual([...M.dogrula(p)],[]);yakin(frek(p).s3,20,1e-9);yakin(M.deger(bul(p,'gmf:0:1'),frek(p)),1600,1e-9);
});
t('rulman: sabit ve dönen dış bilezik (elle hesap)',()=>{
  const c=cfg(),f=frek(c),d=id=>M.deger(bul(c,id),f),g=.2;
  yakin(d('ftf:0'),50*(1-g),1e-9);yakin(d('bpfo:0:1'),9*50*(1-g),1e-9);yakin(d('bpfi:0:1'),9*50*(1+g),1e-9);yakin(d('bsf:0:1'),40/16*100*(1-g*g),1e-9);
  // iç +100 Hz, dış −200 Hz: kafes = 100·0,4 − 200·0,6 = −80; bağıl 300 Hz
  yakin(d('ftf:1'),80,1e-9);yakin(d('bpfo:1:1'),9*.4*300,1e-9);yakin(d('bpfi:1:1'),9*.6*300,1e-9);yakin(d('bsf:1:2'),2*2.5*.96*300,1e-9);
});
t('geçersiz yapılandırma reddedilir',()=>{
  const bozuk=[c=>c.kademeler[0].palet=2.5,c=>c.disliler[0].za=0,c=>c.miller[2].yon=1,c=>{c.miller[2].kaynak='oran';c.miller[2].ust='s1';c.miller[2].oran=.5},c=>c.rulmanlar[0].d=50,c=>c.rulmanlar[0].n=20,c=>c.rulmanlar[0].aci=90,
    c=>{c.miller[0].kaynak='oran';c.miller[0].ust='s2';c.miller[0].oran=1;c.miller[1].kaynak='oran';c.miller[1].ust='s1';c.miller[1].oran=1},c=>c.miller[0].rpm=-1,c=>c.harm=0,c=>c.miller=[null]];
  for(const[i,b]of bozuk.entries()){const c=cfg();b(c);assert.ok(M.dogrula(c).length,'kabul edildi: '+i)}assert.ok(M.dogrula({}).length);
});
const fs_=8192;
t('full spectrum: ileri ve geri daire, prob yerleşimi ve dönüş yönü',()=>{
  const x=sig(32768,i=>3*Math.cos(TAU*100*i/fs_)+1*Math.cos(TAU*200*i/fs_)),y=sig(32768,i=>3*Math.sin(TAU*100*i/fs_)-1*Math.sin(TAU*200*i/fs_));
  const at=(r,f)=>r.g[r.f.findIndex(v=>Math.abs(v-f)<1e-9)];
  let r=R.tamSpektrum(x,y,1/fs_,4096,'ccw','ccw');yakin(at(r,100),3,1e-9);yakin(at(r,-100),0,1e-9);yakin(at(r,-200),1,1e-9);
  r=R.tamSpektrum(x,y,1/fs_,4096,'ccw','cw');yakin(at(r,-100),3,1e-9);yakin(at(r,200),1,1e-9);
  r=R.tamSpektrum(x,y,1/fs_,4096,'cw','ccw');yakin(at(r,-100),3,1e-9);
  // doğrusal titreşim iki yöne eşit bölünür
  r=R.tamSpektrum(x.map((_,i)=>2*Math.cos(TAU*100*i/fs_)),new F(32768),1/fs_,4096,'ccw','ccw');yakin(at(r,100),1,1e-9);yakin(at(r,-100),1,1e-9);
  const o=R.orbitYon({r:3,q:0},{r:0,q:-1},1);yakin(o.arti,2,1e-12);yakin(o.eksi,1,1e-12); // x=3cos, y=sin
});
t('Bode: keyphasor fazı ve açma',()=>{
  const y=sig(fs_*4,i=>2*Math.cos(TAU*50*i/fs_+.7)),tk=sig(fs_*4,i=>((50*i/fs_)%1)<.3?5:0),e=tachEdges(tk,0,1/fs_,2.5,.5),r=sync(y,0,1/fs_,e,1,4);
  assert.ok(r.rows.length>20);for(const q of r.rows.slice(2,-2)){yakin(q.amp,2,.002);yakin(q.phase,.7*180/PI,2.5);yakin(q.rpm,3000,5)}
  assert.deepStrictEqual([...R.fazAc([170,-170,-100,170,NaN,-175])].map(v=>Number.isNaN(v)?'x':v),[170,190,260,170,'x',185]);
  assert.deepStrictEqual([...R.egimSinifla([0,1,2,3,4,5,6,7],[10,10,10,10,100,200,300,400],20)].slice(0,2),[0,0]);
});
t('kritik devir adayı: tek serbestlikli sistem cevabı',()=>{
  const z=.05,n0=6000,rows=Array.from({length:1200},(_,i)=>{const rpm=3000+i*5,u=rpm/n0;return{rpm,amp:u*u/Math.hypot(1-u*u,2*z*u),phase:-Math.atan2(2*z*u,1-u*u)*180/PI}}),r=R.adaylar(rows);
  assert.strictEqual(r.aday.length,1);const a=r.aday[0];yakin(a.rpm,n0,80);yakin(a.q,1/(2*z),1);yakin(a.dfaz,90,8);assert.strictEqual(a.durum,'uyumlu');
  assert.strictEqual(R.adaylar(rows.map(q=>({rpm:q.rpm,amp:q.rpm/1000,phase:0}))).aday.length,0);assert.ok(R.adaylar(rows.map(q=>({...q,rpm:5000}))).dar);
  assert.strictEqual(R.adaylar(rows.map(q=>({rpm:q.rpm,amp:q.amp,phase:NaN}))).aday[0].durum,'yok');
});
t('order izi: hızlanan sinyalde 2X genliği ve order spektrumu',()=>{
  const rpm=t=>1800+600*t,th=t=>(1800*t+300*t*t)/60,q={x:sig(fs_*8,i=>3*Math.sin(TAU*2*th(i/fs_))+.5*Math.sin(TAU*5*th(i/fs_))),t0:0,dt:1/fs_};
  const a=O.orderIz(q,rpm,2,8),b=O.orderIz(q,rpm,5,8);assert.ok(a.length>30);for(const r of a.slice(1,-1)){yakin(r.amp,3,.01);yakin(r.egim,600,1e-6)}for(const r of b.slice(1,-1))yakin(r.amp,.5,.005);
  let k=0;O.aciBloklari(q,rpm,8,64,bl=>{const s=O.orderSpektrum(bl.v,8,64,16);if(k++===3){yakin(s[16],3,.01);yakin(s[40],.5,.005);assert.ok(s[30]<.01);yakin(bl.rpm,rpm(bl.t),15)}});assert.ok(k>10);
});
t('FRF H1: bilinen kazanç ve faz',()=>{
  const x=sig(65536,i=>Math.cos(TAU*128*i/fs_)),y=sig(65536,i=>2*Math.cos(TAU*128*i/fs_+PI/4)),r=R.frf(x,y,4096),k=64;yakin(Math.hypot(r.re[k],r.im[k]),2,1e-9);yakin(Math.atan2(r.im[k],r.re[k]),PI/4,1e-9);yakin(r.coh[k],1,1e-9);
});
t('iki kayıt farkı: genlik, PSD integrali, oranlar, ortak ızgara, tepe tablosu',()=>{
  const s=(a,f,fsr=fs_,k=65536)=>sig(k,i=>a*Math.sin(TAU*f*i/fsr)),A=Fk.spektrum(s(3,100),1/fs_,4096),B=Fk.spektrum(s(2,100),1/fs_,4096),k=50;
  yakin(A.amp[k],3,1e-9);yakin(B.amp[k],2,1e-9);let p=0;for(const v of A.psd)p+=v*A.df;yakin(p,4.5,1e-9);
  yakin(Fk.farkHesapla(A.amp,B.amp,'fark',false,0)[k],1,1e-9);yakin(Fk.farkHesapla(A.amp,B.amp,'yuzde',false,1e-4)[k],50,1e-6);yakin(Fk.farkHesapla(A.amp,B.amp,'db',false,1e-4)[k],20*Math.log10(1.5),1e-9);yakin(Fk.farkHesapla(A.psd,B.psd,'db',true,1e-9)[k],20*Math.log10(1.5),1e-9);
  assert.ok(Number.isNaN(Fk.farkHesapla(A.amp,B.amp,'yuzde',false,1e-4)[900]),'sıfıra yakın paydada boşluk');
  assert.strictEqual(Fk.ortakBlok(1/8192,1/4096,4096),2048);assert.strictEqual(Fk.ortakBlok(1/8192,1/10000,4096),0);
  const c=Fk.spektrum(s(2,100,4096,32768),1/4096,2048);yakin(c.df,A.df,1e-12);yakin(c.amp[k],2,1e-9);
  const x=sig(65536,i=>3*Math.sin(TAU*100*i/fs_)+Math.sin(TAU*300*i/fs_)),y=sig(65536,i=>2*Math.sin(TAU*100*i/fs_)+Math.sin(TAU*500*i/fs_)),r=Fk.tepeDegisim(Fk.spektrum(x,1/fs_,4096).amp,Fk.spektrum(y,1/fs_,4096).amp,2);
  const d=f=>r.find(q=>Math.abs((Number.isNaN(q.f)?q.fr:q.f)-f)<2.1);yakin(d(100).a-d(100).b,1,1e-9);assert.strictEqual(d(100).durum,'ikisi');assert.strictEqual(d(300).durum,'inc');assert.strictEqual(d(500).durum,'ref_');
  assert.deepStrictEqual([...Fk.renk(0)],[236,238,242]);assert.ok(Fk.renk(-1)[2]>Fk.renk(-1)[0]&&Fk.renk(1)[0]>Fk.renk(1)[2]);
});
console.log(n+' test geçti');
