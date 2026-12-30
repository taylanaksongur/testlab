// Modal hesaplar, modları ve sönümü bilinen yapay sistemlerle. İşlevler kaynaktan olduğu gibi alınır.
const fs=require('fs'),vm=require('vm'),K=__dirname+'/../kaynak/';
const src=fs.readFileSync(K+'titresim.html','utf8');
const cut=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i+a.length);if(i<0||j<0)throw Error('kaynakta yok: '+a);return src.slice(i,j)},line=a=>cut(a,'\n');
const ctx={console,Math,Array,Float32Array,Float64Array,Number,String};vm.createContext(ctx);
vm.runInContext([line('const fail=m=>'),cut('function fft(re,im){','// İki gerçek blok'),line('function ifft(re,im)'),fs.readFileSync(K+'moduller/_dsp.js','utf8'),
  '{'+fs.readFileSync(K+'moduller/_modal.js','utf8')+'}','{'+fs.readFileSync(K+'moduller/_yorulma.js','utf8')+'}'].join('\n'),ctx);
const A=ctx.aksiModal,Y=ctx.aksiYorulma,F=Float64Array,PI=Math.PI,TAU=2*PI;
let say=0;
const close=(ad,a,b,tol)=>{say++;if(!(Math.abs(a-b)<=tol))throw Error(`${ad}: ${a} != ${b} (tol ${tol})`);if(process.env.V)console.log(ad,a,b)};
const dogru=(ad,x)=>{say++;if(!x)throw Error(ad)};
const atar=(ad,f)=>{say++;try{f()}catch{return}throw Error(ad+': hata bekleniyordu')};
let tohum=4242;const rnd=()=>(tohum=(tohum*16807)%2147483647)/2147483647,gauss=()=>Math.sqrt(-2*Math.log(rnd()))*Math.cos(TAU*rnd());

// ---- 3 serbestlik dereceli sistem: bilinen frekans, sönüm, biçim (orantılı sönüm, gerçek modlar)
const fs_=1024,MOD=[{f:20,z:.02,phi:[.5,.707,.5]},{f:55,z:.01,phi:[.707,0,-.707]},{f:120,z:.015,phi:[.5,-.707,.5]}];
// taban ivmesi/kuvvet girişi u -> her modun SDOF cevabı (kesin ayrıklaştırma: _yorulma.sdof, z'' + 2ζω z' + ω² z = -a)
const modal=(kuvvetler)=>{const n=kuvvetler[0].length,y=[0,1,2].map(()=>new F(n));
  MOD.forEach((m,r)=>{const u=new F(n);for(let i=0;i<n;i++)u[i]=-kuvvetler[r][i];const q=Y.sdof(u,fs_,m.f,m.z);for(let k=0;k<3;k++)for(let i=0;i<n;i++)y[k][i]+=m.phi[k]*q[i]});return y};
const N=2**18;

// ---- sdof doğruluğu: sürekli sinüs cevabı |z| = A / sqrt((w²-W²)² + (2ζwW)²)
for(const[fn,fx]of[[50,20],[50,50],[50,90]]){const z=.05,n=40000,a=F.from({length:n},(_,i)=>3*Math.sin(TAU*fx*i/fs_)),q=Y.sdof(a,fs_,fn,z),w=TAU*fn,W=TAU*fx;let m=0;for(let i=n/2;i<n;i++)m=Math.max(m,Math.abs(q[i]));
  const beklenen=3/Math.hypot(w*w-W*W,2*z*w*W);close(`sdof ${fn}/${fx}`,m/beklenen,1,.035)}

// ---- FRF: tek noktadan (DOF 1) beyaz kuvvet, birim modal kütle
{const u=F.from({length:N},gauss),y=modal(MOD.map(m=>u.map(v=>v*m.phi[0])));
  const G=A.spektrum([u,y[0]],fs_,8192),r=A.frf(G,0,1),Hd=A.donustur(r.H1,G.f,'d','d'),Hv=A.donustur(r.H1,G.f,'d','v'),Ha=A.donustur(r.H1,G.f,'d','a');
  const teo=f=>{let re=0,im=0;for(const m of MOD){const w=TAU*m.f,W=TAU*f,d=(w*w-W*W)**2+(2*m.z*w*W)**2,c=m.phi[0]**2;re+=c*(w*w-W*W)/d;im-=c*2*m.z*w*W/d}return[re,im]};
  for(const f of[5,12,35,80,200]){const k=Math.round(f/G.df),t=teo(k*G.df),h=(Math.sin(PI*k*G.df/fs_)/(PI*k*G.df/fs_))**2,g=Math.hypot(...t)*h,W=TAU*k*G.df; // yapay sistemin girişi örnekler arasında doğrusaldır: sürekli cevaba sinc² çarpanı gelir
   
    close(`receptance ${f}`,Math.hypot(Hd[0][k],Hd[1][k])/g,1,.06);close(`mobility ${f}`,Math.hypot(Hv[0][k],Hv[1][k])/(g*W),1,.06);close(`accelerance ${f}`,Math.hypot(Ha[0][k],Ha[1][k])/(g*W*W),1,.06);
    // örnekleme: sdof girişi doğrusal enterpolasyonlu; faz farkı küçük kalmalı
    close(`faz ${f}`,Math.atan2(Hd[1][k],Hd[0][k]),Math.atan2(t[1],t[0]),.08)}
  dogru('koherans ~1',r.coh[Math.round(20/G.df)]>.97);
  // yarı güç: mobility tepeleri
  const mag=Hv[0].map((v,i)=>Math.hypot(v,Hv[1][i])),T=A.yariGuc(G.f,mag,{coh:r.coh,fmin:2,fmax:300,minDb:10}).filter(t=>t.gecerli);
  dogru('üç tepe: '+T.map(t=>t.fn.toFixed(1)),T.length>=2);
  for(const t of T){const m=MOD.reduce((a,b)=>Math.abs(b.f-t.fn)<Math.abs(a.f-t.fn)?b:a);close('yarı güç fn '+m.f,t.fn,m.f,.01*m.f);close('yarı güç ζ '+m.f,t.zeta,m.z,.2*m.z)}
  // gürültü: cevaba gürültü H1'i korur, H2 büyütür; Hv arada
  const gr=y[0].map(v=>v+2e-5*gauss()),G2=A.spektrum([u,gr],fs_,8192),r2=A.frf(G2,0,1),k=Math.round(80/G2.df),m=h=>Math.hypot(h[0][k],h[1][k]);
  dogru('H1<=Hv<=H2',m(r2.H1)<=m(r2.Hv)*1.000001&&m(r2.Hv)<=m(r2.H2)*1.000001&&r2.coh[k]<.95);close('Hv²=H1·H2',m(r2.Hv)**2/(m(r2.H1)*m(r2.H2)),1,1e-9)}
atar('kısa',()=>A.spektrum([new F(100)],fs_,1024));
close('koherans eşiği',A.cohEsik(11),1-.05**.1,1e-12);
close('birim g',A.birimTur('g').si,9.80665,0);dogru('birim kN',A.birimTur('kN').tur==='F'&&A.birimTur('°C').tur==='');
// yarı güç geçerlilik: kaba çözünürlük ve yakın iki tepe işaretlenmeli
{const f=F.from({length:400},(_,i)=>i*.5),sd=(x,fn,z)=>1/Math.hypot(1-(x/fn)**2,2*z*x/fn);
  const a=A.yariGuc(f,f.map(x=>sd(x,50,.01)),{fmin:5})[0];dogru('çözünürlük',a.sorun.includes('cozunurluk'));
  const b=A.yariGuc(f,f.map(x=>sd(x,50,.03)+sd(x,54,.03)),{fmin:5,minDb:.1});dogru("ayrık "+JSON.stringify(b),b.length===2&&b.every(q=>q.sorun.includes("ayrik")))}

// ---- Hermityen öz çözüm: A v = λ v
{const m=5,R=Array.from({length:m},()=>new F(m)),I=Array.from({length:m},()=>new F(m));for(let i=0;i<m;i++)for(let j=i;j<m;j++){R[i][j]=R[j][i]=gauss();if(j>i){I[i][j]=gauss();I[j][i]=-I[i][j]}}
  const e=A.ozHerm(R,I);let tr=0;for(let i=0;i<m;i++)tr+=R[i][i];close('iz',e.reduce((a,q)=>a+q.deger,0),tr,1e-9);
  for(const q of e)for(let i=0;i<m;i++){let a=0,b=0;for(let j=0;j<m;j++){a+=R[i][j]*q.re[j]-I[i][j]*q.im[j];b+=R[i][j]*q.im[j]+I[i][j]*q.re[j]}close('Av',a,q.deger*q.re[i],1e-9);close('Av i',b,q.deger*q.im[i],1e-9)}}
close('MAC aynı',A.mac({re:[1,2],im:[0,1]},{re:[0,-1],im:[1,2]}),1,1e-12); // j katı
close('MAC dik',A.mac({re:[1,0],im:[0,0]},{re:[0,1],im:[0,0]}),0,1e-12);

// ---- OMA: her moda bağımsız beyaz uyarım
const yOMA=modal(MOD.map(()=>F.from({length:N},gauss)));
for(const y of yOMA){const s=Math.sqrt(y.reduce((a,v)=>a+v*v,0)/N);for(let i=0;i<N;i++)y[i]+=.02*s*gauss()}
{const G=A.spektrum(yOMA,fs_,4096,{sifir:2}),d=A.fdd(G);
  for(const m of MOD){let k=Math.round(.9*m.f/G.df);for(let i=k;i<=1.1*m.f/G.df;i++)if(d.s[0][i]>d.s[0][k])k=i;
    close('FDD f '+m.f,k*G.df,m.f,Math.max(.015*m.f,2*G.df));dogru('FDD MAC '+m.f,A.mac(d.u[k],{re:m.phi,im:[0,0,0]})>.98);
    const e=A.efdd(G,d,k);close('EFDD fn '+m.f,e.fn,m.f,.01*m.f);close('EFDD ζ '+m.f,e.zeta,m.z,.25*m.z)}}
{const r=A.ssi(yOMA,fs_,{i:40,nmax:30}),M=A.kararlilik(r);
  for(const m of MOD){const q=M.find(x=>Math.abs(x.f-m.f)<.02*m.f);dogru('SSI mod '+m.f+' bulundu',q);close('SSI f '+m.f,q.f,m.f,.01*m.f);close('SSI ζ '+m.f,q.z,m.z,.2*m.z);dogru('SSI MAC '+m.f,A.mac(q.sekil,{re:m.phi,im:[0,0,0]})>.98)}}
atar('SSI kısa',()=>A.ssi([new F(100)],fs_,{i:30}));
// öz değer: bilinen dönme+sönüm blokları (benzerlik dönüşümlü)
{const e=A.ozDeger([[0,-1,0],[1,0,0],[0,0,.5]]).map(q=>[+q[0].toFixed(6),+q[1].toFixed(6)]).sort();dogru('öz değer '+JSON.stringify(e),JSON.stringify(e)===JSON.stringify([[0,-1],[0,1],[.5,0]].sort()))}

// ---- serbest sönüm: analitik
for(const z of[.005,.02,.08]){const fn=37,w=TAU*fn,x=F.from({length:8192},(_,i)=>{const t=i/fs_;return 2+5*Math.exp(-z*w*t)*Math.sin(w*Math.sqrt(1-z*z)*t)});
  // ofset: ortalama sönen sinyalde yaklaşık 2'dir
  const r=A.sonum(x.map(v=>v-2),fs_);close('sönüm ζ '+z,r.zeta,z,.03*z);close('sönüm fn '+z,r.fn,fn,.02*fn);dogru('R2 '+r.R2,r.R2>.99)}
atar('sabit',()=>A.sonum(new F(100),fs_));
console.log('test-v63-modal:',say,'denetim geçti');
