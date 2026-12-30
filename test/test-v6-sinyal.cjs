// Sinyal modüllerinin hesapları, cevabı analitik olarak bilinen sinyallerle. İşlevler kaynaktan olduğu gibi alınır:
// kaynak/moduller/_dsp.js + kaynak/titresim.html içindeki fft, ifft, sincAt, tachEdges. SciPy kuruluysa ayrıca karşılaştırılır.
const fs=require('fs'),vm=require('vm'),cp=require('child_process'),K=__dirname+'/../kaynak/';
const src=fs.readFileSync(K+'titresim.html','utf8');
const cut=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i+a.length);if(i<0||j<0)throw Error('kaynakta yok: '+a);return src.slice(i,j)},line=a=>cut(a,'\n');
const ctx={console,Math,Array,Float32Array,Float64Array,Number};vm.createContext(ctx);
vm.runInContext([line('const fail=m=>'),cut('function fft(re,im){','// İki gerçek blok'),line('const SINC_H=16'),cut('function sincAt(y,x,r){','// ---- devir ve EO'),
  line('function ifft(re,im)'),line('function tachEdges('),fs.readFileSync(K+'moduller/_dsp.js','utf8')].join('\n'),ctx);
const D=ctx.aksiDsp,tachEdges=vm.runInContext('tachEdges',ctx),F=Float64Array,PI=Math.PI,TAU=2*PI;
let say=0;
const close=(ad,a,b,tol=1e-9)=>{say++;if(!(Math.abs(a-b)<=tol))throw Error(`${ad}: ${a} != ${b} (tol ${tol})`)};
const dogru=(ad,x)=>{say++;if(!x)throw Error(ad)};
const atar=(ad,f)=>{say++;try{f()}catch{return}throw Error(ad+': hata bekleniyordu')};
const sig=(n,f)=>F.from({length:n},(_,i)=>f(i));
let tohum=12345;const rnd=()=>(tohum=(tohum*16807)%2147483647)/2147483647,gauss=()=>Math.sqrt(-2*Math.log(rnd()))*Math.cos(TAU*rnd());
const fs_=8192,mod=z=>Math.hypot(z[0],z[1]);

// ---- Butterworth: |H|^2 = 1/(1+(W/Wc)^2n), W = tan(pi f/fs)
const W=f=>Math.tan(PI*f/fs_);
for(const n of[1,2,3,4,5,8]){
  const lp=D.butter('lp',n,fs_,500),hp=D.butter('hp',n,fs_,500),bp=D.butter('bp',n,fs_,300,900),bs=D.butter('bs',n,fs_,300,900),W0=Math.sqrt(W(300)*W(900)),B=W(900)-W(300);
  for(const f of[10,100,299,500,519,800,1500,3000,4000]){
    const g=x=>1/Math.sqrt(1+x**(2*n)),w=W(f),x=(w*w-W0*W0)/(B*w);
    close(`lp${n} ${f}`,mod(D.sosH(lp,f,fs_)),g(w/W(500)),1e-9);close(`hp${n} ${f}`,mod(D.sosH(hp,f,fs_)),g(W(500)/w),1e-9);
    close(`bp${n} ${f}`,mod(D.sosH(bp,f,fs_)),g(x),1e-9);close(`bs${n} ${f}`,mod(D.sosH(bs,f,fs_)),g(1/x),1e-9);
  }
  for(const s of[lp,hp,bp,bs])dogru('kararlı',D.kutup(s)<1);
}
atar('kesim>Nyquist',()=>D.butter('lp',4,fs_,5000));atar('bp sıra',()=>D.butter('bp',4,fs_,900,300));atar('derece',()=>D.butter('lp',2.5,fs_,100));
// notch: merkezde 0, uzakta 1, -3 dB genişliği f0/Q
{const s=D.notch(fs_,400,20);close('notch f0',mod(D.sosH(s,400,fs_)),0,1e-9);close('notch DC',mod(D.sosH(s,0,fs_)),1,1e-9);
  const bul=(a,b)=>{for(let i=0;i<60;i++){const m=(a+b)/2;(mod(D.sosH(s,m,fs_))>Math.SQRT1_2)===(a<400)?a=m:b=m}return a};close('notch bw',bul(400,600)-bul(200,400),20,.01)}
// sıfır faz: sinüs kaymadan |H|^2 ile çarpılır
{const s=D.butter('lp',4,fs_,500),x=sig(40000,i=>Math.sin(TAU*400*i/fs_)+Math.sin(TAU*2000*i/fs_)),y=D.filtfilt(s,x),g=mod(D.sosH(s,400,fs_))**2,g2=mod(D.sosH(s,2000,fs_))**2;
  let e=0;for(let i=2000;i<38000;i++)e=Math.max(e,Math.abs(y[i]-g*Math.sin(TAU*400*i/fs_)-g2*Math.sin(TAU*2000*i/fs_)));close('filtfilt sinüs',e,0,1e-6);
  const c=D.filtfilt(s,sig(5000,()=>3));close('filtfilt sabit',Math.max(...c)-3,0,1e-9);close('filtfilt sabit alt',Math.min(...c)-3,0,1e-9)}
// ---- FIR, hareketli ortalama, medyan, Savitzky-Golay
for(const[t,pas,dur]of[['lp',[100,300],[800,2000]],['hp',[800,2000],[100,300]],['bp',[700,900],[100,2000]],['bs',[100,2000],[700,900]]]){
  const h=D.fir(t,401,fs_,t==='bp'||t==='bs'?500:500,1200,'hamming');
  for(const f of pas)close(`fir ${t} geçen ${f}`,mod(D.firH(h,f,fs_)),1,3e-3);for(const f of dur)close(`fir ${t} durdurulan ${f}`,mod(D.firH(h,f,fs_)),0,3e-3);
}
atar('fir çift',()=>D.fir('lp',100,fs_,500));
{const x=sig(5000,()=>gauss()),h=sig(33,()=>rnd()-.5),y=D.evris(x,h);let e=0;for(let n=0;n<y.length;n++){let s=0;for(let k=0;k<33;k++)s+=(x[n-k]??0)*h[k];e=Math.max(e,Math.abs(s-y[n]))}close('evrişim',e,0,1e-9)}
{const L=21,f=123,y=D.merkezli(sig(4000,i=>Math.sin(TAU*f*i/fs_)),new F(L).fill(1/L)),g=Math.sin(PI*f*L/fs_)/(L*Math.sin(PI*f/fs_));
  for(const i of[10,100,3000,3989])close('ort',y[i],g*Math.sin(TAU*f*i/fs_),1e-9);dogru('uç boş',Number.isNaN(y[9])&&Number.isNaN(y[3990]))}
{const x=sig(500,()=>rnd()),y=D.hareketliMedyan(x,9);for(let i=4;i<496;i++){const s=[...x.slice(i-4,i+5)].sort();close('medyan',y[i],s[4],0)}dogru('uç boş',Number.isNaN(y[3])&&Number.isNaN(y[496]))}
{const p=i=>2+.3*i-.02*i*i+.001*i**3,x=sig(100,p),y=D.merkezli(x,D.sgKatsayi(11,3)),d=D.merkezli(x,D.sgKatsayi(11,3,1,10));
  for(let i=5;i<95;i++){close('SG kübik',y[i],p(i),1e-8);close('SG türev',d[i],10*(.3-.04*i+.003*i*i),1e-7)}
  const k=D.sgKatsayi(5,2);[-3,12,17,12,-3].forEach((v,i)=>close('SG 5,2 tablo',k[i],v/35,1e-12))}
// ---- pencereler: bilinen coherent gain ve ENBW
for(const[ad,cg,enbw]of[['rect',1,1],['hann',.5,1.5],['hamming',.54,1.3628],['blackman',.42,1.7268],['bharris',.35875,2.0044],['flattop',.21557895,3.7702]]){
  const m=D.pencereOlcu(D.pencere(ad,4096));close(ad+' cg',m.cg,cg,1e-9);close(ad+' enbw',m.enbw,enbw,1e-3)}
close('kaiser β=0',D.pencereOlcu(D.pencere('kaiser',256,0)).enbw,1,1e-12);
{const w=D.pencere('kaiser',9,3,true);close('kaiser orta',w[4],1,1e-12);close('kaiser uç',w[0],1/4.880792585865024,1e-9)} // I0(3)
// ---- PSD / ASD / genlik
for(const pn of['rect','hann','flattop','bharris','kaiser']){const x=sig(8*4096,i=>3*Math.sin(TAU*512*i/fs_)),r=D.welch(x,fs_,4096,0,pn,9);close(pn+' genlik',r.genlik[256],3,1e-6);let t=0;for(const v of r.p)t+=v*r.df;close(pn+' PSD toplam',t,4.5,1e-3)}
{const x=sig(2**18,()=>2*gauss()),r=D.welch(x,fs_,1024,.5,'hann');let t=0;for(const v of r.p)t+=v*r.df;close('beyaz gürültü varyansı',t,4,.08);close('beyaz gürültü PSD düzeyi',r.p.slice(10,500).reduce((a,b)=>a+b)/490,4/(fs_/2),2e-5)}
// ---- istatistik
{const x=sig(1000*16,i=>2*Math.sin(TAU*i/1000)+5),o=D.olcutler(x,0,x.length,true);
  close('rms',o.rms,Math.SQRT2);close('ort',o.ort,5);close('medyan',o.medyan,5,1e-9);close('std',o.std,Math.SQRT2);close('var',o.var,2);close('tepe',o.tepe,2);close('tt',o.tt,4);
  close('crest',o.crest,Math.SQRT2);close('impulse',o.impulse,PI/2,1e-5);let k=0;for(let i=0;i<1000;i++)k+=Math.sqrt(Math.abs(2*Math.sin(TAU*i/1000)))/1000;close('clearance',o.clearance,2/k**2,1e-9);
  close('kurt sinüs',o.kurt,1.5);close('skew sinüs',o.skew,0);close('rms dc dahil',D.olcutler(x,0,x.length,false).rms,Math.sqrt(27))}
{const o=D.olcutler(sig(100,()=>7));dogru('sabit: tanımsız',Number.isNaN(o.kurt)&&Number.isNaN(o.skew));close('sabit std',o.std,0,0);dogru('sabit AC crest',Number.isNaN(D.olcutler(sig(100,()=>7),0,100,true).crest))}
{const o=D.olcutler(sig(200000,()=>gauss()));close('kurt gauss',o.kurt,3,.05);close('skew gauss',o.skew,0,.02)}
{const k=D.kutuOzet([1,2,3,4,5,6,7,8,9,100]);close('q1',k.q1,3.25);close('q2',k.q2,5.5);close('q3',k.q3,7.75);close('bıyık',k.ust,9);close('aykırı',k.aykiriSayi,1)}
{const h=D.histogram([0,.1,.9,1,1,2,3,4],4,0,4);dogru('histogram',h.say.join()==='3,3,0,2'||h.say.join()==='3,2,1,2');dogru('histogram kesin',h.say.join()==='3,2,1,2')}
atar('sabit histogram',()=>D.histogram([1,1],10,1,1));
// ---- korelasyon: y = x gecikmiş 37 örnek
{const x=sig(5000,()=>gauss()),y=sig(5000,i=>i>=37?x[i-37]:gauss());for(const t of['yanli','ortak']){const r=D.korelasyon(x,y,100,t);let m=0;r.forEach((v,i)=>{if(v>r[m])m=i});close(t+' gecikme +',m-100,37,0);dogru(t+' tepe',r[m]>.98)}
  close('ortak tam',D.korelasyon(x,y,100,'ortak')[137],1,1e-9);const a=D.korelasyon(x,x,50);close('oto 0',a[50],1,1e-12);close('oto simetri',a[40],a[60],1e-12)}
{const x=sig(1000,i=>Math.sin(TAU*i/100)),r=D.korelasyon(x,x,100);close('periyodik yanlı',r[200],.9,.002)}
atar('sabit korelasyon',()=>D.korelasyon(sig(10,()=>1),sig(10,i=>i),3));
// ---- oktav
{const B=D.oktavBantlari(3,20,5000),b=B.find(q=>Math.abs(q.fm-1000)<1e-9);dogru('1 kHz bandı',!!b);close('üst/alt',b.f2/b.f1,10**.1,1e-9);
  close('1/1 1k alt',D.oktavBantlari(1,500,2000).find(q=>Math.abs(q.fm-1000)<1e-9).f1,707.945784,1e-5);dogru('1/12 merkez 1k değil',!D.oktavBantlari(12,900,1100).some(q=>Math.abs(q.fm-1000)<1e-6));
  for(let i=1;i<B.length;i++)close('bitişik',B[i].f1,B[i-1].f2,1e-6);
  const r=D.welch(sig(16*8192,i=>2*Math.sin(TAU*1000*i/fs_)),fs_,8192,.5,'hann');close('bant RMS',Math.sqrt(D.bantGuc(r.p,r.df,b.f1,b.f2)),Math.SQRT2,1e-3);close('komşu bant',Math.sqrt(D.bantGuc(r.p,r.df,b.f2,b.f2*10**.1)),0,1e-6)}
// ---- cepstrum: x = darbe + a*darbe(D) için c[D] = a/2, c[2D] = -a^2/4
{const N=4096,x=new F(N);x[10]=1;x[10+200]=.5;const r=D.kepstrum(x,N,0,'rect');close('cepstrum D',r.c[200],.25,1e-3);close('cepstrum 2D',r.c[400],-.0625,1e-3);close('cepstrum boş',r.c[137],0,1e-3)}
atar('sabit cepstrum',()=>D.kepstrum(new F(1024),1024,0,'rect'));
// ---- spectral kurtosis, kurtogram
{const r=D.spektralKurtosis(sig(256*200,i=>Math.sin(TAU*32*i/256)),256,0,'hann');close('SK sinüs',r.sk[32],-1,1e-6)}
{const r=D.spektralKurtosis(sig(256*4000,()=>gauss()),256,0,'hann');let m=0,n=0;for(const v of r.sk)if(Number.isFinite(v)){m+=v;n++}close('SK gauss',m/n,0,.02)}
atar('SK az blok',()=>D.spektralKurtosis(sig(1000,()=>gauss()),256,0,'hann'));
{const n=2**17,x=sig(n,i=>{const k=i%2048;return .05*gauss()+(k<200?Math.exp(-k/30)*Math.sin(TAU*3000*k/fs_):0)}),r=D.kurtogram(x,fs_,5);let en;r.seviye.forEach(l=>l.forEach(q=>{if(!en||q.k>en.k)en=q}));
  dogru('kurtogram 3 kHz darbeyi bulur',en.f1<=3000&&en.f2>=3000&&en.k>3||(console.log(en),false));
  const g=D.kurtogram(sig(n,()=>gauss()),fs_,4);for(const l of g.seviye)for(const q of l)close('kurtogram gauss',q.k,0,.15);
  const s=D.kurtogram(sig(n,i=>Math.sin(TAU*1000*i/fs_)),fs_,2);close('kurtogram sinüs',s.seviye[2][0].k,-1,.01);dogru('boş bant boş',Number.isNaN(s.seviye[2][3].k))}
// ---- CWT: frekans satırındaki sinüs |W| = A
{const f=[50,100,200],r=D.cwt(sig(16384,i=>1.7*Math.sin(TAU*100*i/fs_)),fs_,f),orta=r.nc>>1;close('cwt genlik',r.satir[1][orta],1.7,2e-3);
  const u=6*50/100-6;close('cwt komşu satır',r.satir[0][orta],1.7*Math.exp(-((6*100/50-6)**2)/2),2e-3);dogru('cwt 200',r.satir[2][orta]<.02);close('koni',D.cwtKoni(100),Math.SQRT2*6/(TAU*100),1e-12)}
// ---- DWT
for(const w of['db1','db2','db4']){
  const h=D.DALGACIK[w];close(w+' toplam',h.reduce((a,b)=>a+b),Math.SQRT2,1e-12);
  for(let s=0;s<h.length;s+=2){let q=0;for(let i=s;i<h.length;i++)q+=h[i]*h[i-s];close(w+' diklik',q,s?0:1,1e-12)}
  for(let p=0;p<h.length/2;p++){let q=0;h.forEach((v,i)=>q+=(i&1?-1:1)*i**p*v);close(w+' sıfır moment '+p,q,0,1e-9)}
  const x=sig(1024,()=>gauss()),q=D.dwt(x,w,5),y=D.idwt(q,w);let e=0,ex=0,ek=0;for(let i=0;i<1024;i++){e=Math.max(e,Math.abs(x[i]-y[i]));ex+=x[i]**2}
  for(const d of[q.A,...q.D])for(const v of d)ek+=v*v;close(w+' yeniden kurma',e,0,1e-10);close(w+' enerji',ek,ex,1e-8);
  const t=D.idwt(q,w,'A');for(let j=1;j<=5;j++)D.idwt(q,w,j).forEach((v,i)=>t[i]+=v);let e2=0;t.forEach((v,i)=>e2=Math.max(e2,Math.abs(v-x[i])));close(w+' bileşen toplamı',e2,0,1e-10);
}
{const q=D.dwt(F.from([1,3,5,11]),'db1',1);close('haar A',q.A[0],4/Math.SQRT2);close('haar D',q.D[0][1],-6/Math.SQRT2)}
// ---- TSA: 30 Hz devir; 1X ve 5X senkron, 137 Hz asenkron
{const n=fs_*20,x=sig(n,i=>{const t=i/fs_;return 2*Math.sin(TAU*30*t)+.5*Math.cos(TAU*150*t)+.8*Math.sin(TAU*137.7*t)}),tach=sig(n,i=>((30*i/fs_+.5)%1)<.1?5:0),
  k=tachEdges(tach,0,1/fs_,2.5,.5),r=D.tsa(x,fs_,k,128);dogru('devir sayısı',r.n>590);
  let e=0;const t0=k[0];for(let i=0;i<128;i++){const t=t0+i/128/30;e=Math.max(e,Math.abs(r.ortalama[i]-2*Math.sin(TAU*30*t)-.5*Math.cos(TAU*150*t)))}close('TSA dalga',e,0,.02);
  close('artık RMS',D.olcutler(r.artik,0,r.artik.length,true,false).rms,.8/Math.SQRT2,.01)}
atar('TSA az devir',()=>D.tsa(new F(1000),1000,[0,.1,.2,.3],64));

// ---- SciPy karşılaştırması (kuruluysa)
const py=`
import json,numpy as np
from scipy import signal
x=np.sin(np.arange(3000)*0.07)+0.3*np.cos(np.arange(3000)*1.9)+np.arange(3000)*1e-4
o={}
for n,t,f,k in [(4,'lp',500,'lowpass'),(5,'hp',200,'highpass'),(3,'bp',[300,900],'bandpass'),(4,'bs',[300,900],'bandstop')]:
    s=signal.butter(n,f,k,fs=8192,output='sos');o[t]=np.abs(signal.sosfreqz(s,worN=[50,400,1000,3000],fs=8192)[1]).tolist()
    o[t+'_ff']=signal.sosfiltfilt(s,x)[1000:2000:50].tolist();o[t+'_f']=signal.sosfilt(s,x)[::100].tolist()
b,a=signal.iirnotch(400,30,fs=8192);o['notch']=[*b,*a]
o['sg']=signal.savgol_coeffs(31,4).tolist();o['sgd']=signal.savgol_coeffs(31,4,deriv=1,delta=1/100).tolist()
for n,w in [('hann','hann'),('flattop','flattop'),('bharris','blackmanharris'),('kaiser',('kaiser',8.6))]: o[n]=signal.get_window(w,64).tolist()
f,p=signal.welch(x,8192,'hann',1024,512,detrend='constant');o['welch']=p[::16].tolist()
o['fir']=signal.firwin(101,500,fs=8192,window='hamming').tolist()
print(json.dumps(o))`;
let ref=null;try{ref=JSON.parse(cp.execFileSync('python3',['-I','-c',py],{stdio:['ignore','pipe','ignore'],maxBuffer:1e8}))}catch{console.log('SciPy yok: karşılaştırma atlandı')}
if(ref){
  const x=sig(3000,i=>Math.sin(i*.07)+.3*Math.cos(i*1.9)+i*1e-4),dizi=(ad,a,b,tol)=>{close(ad+' boy',a.length,b.length,0);a.forEach((v,i)=>close(ad+' '+i,v,b[i],tol))};
  for(const[n,t,f1,f2]of[[4,'lp',500],[5,'hp',200],[3,'bp',300,900],[4,'bs',300,900]]){const s=D.butter(t,n,fs_,f1,f2);
    dizi('scipy cevap '+t,[50,400,1000,3000].map(f=>mod(D.sosH(s,f,fs_))),ref[t],1e-9);dizi('scipy sosfilt '+t,Array.from(D.sosfilt(s,x)).filter((_,i)=>i%100===0),ref[t+'_f'],1e-9);
    const y=D.filtfilt(s,x);dizi('scipy sosfiltfilt '+t,ref[t+'_ff'].map((_,i)=>y[1000+50*i]),ref[t+'_ff'],2e-5)}
  const s=D.notch(fs_,400,30)[0];dizi('scipy notch',[s[0],s[1],s[2],1,s[3],s[4]],ref.notch,1e-12);
  dizi('scipy savgol',Array.from(D.sgKatsayi(31,4)),ref.sg,1e-10);dizi('scipy savgol türev',Array.from(D.sgKatsayi(31,4,1,100)),ref.sgd,1e-8);
  for(const n of['hann','flattop','bharris','kaiser'])dizi('scipy pencere '+n,Array.from(D.pencere(n,64,8.6)),ref[n],1e-9);
  dizi('scipy welch',Array.from(D.welch(x,fs_,1024,.5,'hann').p).filter((_,i)=>i%16===0),ref.welch,1e-12);
  dizi('scipy firwin',Array.from(D.fir('lp',101,fs_,500)),ref.fir,1e-12);
}
console.log(`sinyal modülleri: ${say} denetim geçti${ref?' (SciPy karşılaştırması dahil)':''}`);
