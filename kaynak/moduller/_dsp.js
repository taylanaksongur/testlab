// Ekrana bağlı olmayan sayısal işlevler (test/test-v6-sinyal.cjs bu dosyayı doğrudan sınar). fft, ifft, fail, sincAt çekirdekten gelir.
const TAU=2*Math.PI,pow2=n=>2**Math.ceil(Math.log2(Math.max(2,n))),taban2=n=>2**Math.floor(Math.log2(n));
const ort=x=>{let s=0;for(let i=0;i<x.length;i++)s+=x[i];return s/x.length};

// ---- karmaşık sayı
const C=(r,i=0)=>[r,i],ca=(a,b)=>[a[0]+b[0],a[1]+b[1]],cs=(a,b)=>[a[0]-b[0],a[1]-b[1]],cm=(a,b)=>[a[0]*b[0]-a[1]*b[1],a[0]*b[1]+a[1]*b[0]],
  cd=(a,b)=>{const d=b[0]*b[0]+b[1]*b[1];return[(a[0]*b[0]+a[1]*b[1])/d,(a[1]*b[0]-a[0]*b[1])/d]},
  ckok=a=>{const r=Math.hypot(a[0],a[1]),x=Math.sqrt((r+a[0])/2),y=Math.sqrt(Math.max(0,(r-a[0])/2));return[x,a[1]<0?-y:y]};

// ---- IIR: Butterworth (analog prototip -> frekans dönüşümü -> ön çarpıtmalı bilineer dönüşüm), ikinci derece bölümler
// Her bölüm [b0,b1,b2,a1,a2]
function butter(tip,n,fs,f1,f2){
  if(!(Number.isInteger(n)&&n>=1&&n<=10))fail('Filtre derecesi 1 ile 10 arasında tam sayı olmalı.');
  const bant=tip==='bp'||tip==='bs';
  if(!(f1>0&&f1<fs/2&&(!bant||f2>f1&&f2<fs/2)))fail(bant?'Kesim frekansları 0 ile Nyquist arasında ve alt kesim üstten küçük olmalı.':'Kesim frekansı 0 ile Nyquist arasında olmalı.');
  const k2=2*fs,W=f=>k2*Math.tan(Math.PI*f/fs),W1=W(f1),W2=bant?W(f2):0,W0=Math.sqrt(W1*W2),bw=W2-W1;
  const zd=s=>cd(ca(C(k2),s),cs(C(k2),s)),sos=[];let k=C(1),ref;
  const kazanc=(zeros,poles,k0)=>{let g=C(k0);for(const z of zeros)g=cm(g,cs(C(k2),z));for(const p of poles)g=cd(g,cs(C(k2),p));return g};
  const P=[];for(let i=0;i<n;i++){const t=Math.PI*(2*i+1)/(2*n)+Math.PI/2;P.push([Math.cos(t),Math.abs(Math.sin(t))<1e-12?0:Math.sin(t)])}
  const az=[],ap=[];let k0=1;
  for(const p of P){
    if(p[1]<-1e-12)continue;const gercek=Math.abs(p[1])<=1e-12;
    if(!bant){
      const s=tip==='lp'?cm(p,C(W1)):cd(C(W1),p),z=zd(s),b=tip==='lp'?1:-1;
      if(gercek){sos.push([1,b,0,-z[0],0]);ap.push(s);if(tip==='lp')k0*=W1;else az.push(C(0))}
      else{sos.push([1,2*b,1,-2*z[0],z[0]*z[0]+z[1]*z[1]]);ap.push(s,[s[0],-s[1]]);if(tip==='lp')k0*=W1*W1;else az.push(C(0),C(0))}
    }else{
      const ps=tip==='bp'?cm(p,C(bw/2)):cd(C(bw/2),p),kk=ckok(cs(cm(ps,ps),C(W0*W0))),s1=ca(ps,kk),s2=cs(ps,kk),cw=(1-(W0/k2)**2)/(1+(W0/k2)**2),b=tip==='bp'?[1,0,-1]:[1,-2*cw,1];
      const ekle=()=>{if(tip==='bp'){k0*=bw;az.push(C(0))}else az.push([0,W0],[0,-W0])};
      if(gercek){const z1=zd(s1),z2=zd(s2),t=ca(z1,z2),c=cm(z1,z2);sos.push([...b,-t[0],c[0]]);ap.push(s1,s2);ekle()}
      else for(const s of[s1,s2]){const z=zd(s);sos.push([...b,-2*z[0],z[0]*z[0]+z[1]*z[1]]);ap.push(s,[s[0],-s[1]]);ekle()}
    }
  }
  // analog sıfırlar bilineer dönüşümde sayısal sıfırlara gider; payda ve pay bölümlerde hazır, yalnız kazanç kalır
  const g=kazanc(az,ap,k0)[0],m=sos.length,q=Math.abs(g)**(1/m);
  sos.forEach((s,i)=>{const c=i===0&&g<0?-q:q;s[0]*=c;s[1]*=c;s[2]*=c});
  return sos;
}
// Notch: ikinci derece IIR, -3 dB bant genişliği f0/Q (tek geçişte)
function notch(fs,f0,Q){
  if(!(f0>0&&f0<fs/2))fail('Merkez frekansı 0 ile Nyquist arasında olmalı.');if(!(Q>0&&f0/Q<fs/2))fail('Q sıfırdan büyük ve f0/Q Nyquist frekansından küçük olmalı.');
  const w0=TAU*f0/fs,g=1/(1+Math.tan(w0/Q/2)),c=Math.cos(w0);return[[g,-2*g*c,g,-2*g*c,2*g-1]];
}
const kutup=sos=>Math.max(...sos.map(([,,,a1,a2])=>{const d=a1*a1-4*a2;return d<0?Math.sqrt(a2):(Math.abs(a1)+Math.sqrt(d))/2}));
// geçici rejimin genliği 'oran' katına inene kadar geçen örnek sayısı
const gecici=(sos,oran)=>{const r=kutup(sos);if(!(r<1))fail('Filtre kararsız; kesim frekansı veya derece sayısal duyarlılık sınırında.');return r>0?Math.ceil(Math.log(oran)/Math.log(r)):sos.length*2};
function sosfilt(sos,x,zi){
  const y=Float64Array.from(x);
  sos.forEach(([b0,b1,b2,a1,a2],i)=>{let z1=zi?zi[i][0]:0,z2=zi?zi[i][1]:0;for(let n=0;n<y.length;n++){const v=y[n],o=b0*v+z1;z1=b1*v-a1*o+z2;z2=b2*v-a2*o;y[n]=o}});
  return y;
}
// birim basamak için kalıcı durum (ileri-geri süzmede başlangıç sıçramasını önler)
function sosDurum(sos){let u=1;return sos.map(([b0,b1,b2,a1,a2])=>{const G=(b0+b1+b2)/(1+a1+a2),z2=u*(b2-a2*G),z1=u*(b1-a1*G)+z2;u*=G;return[z1,z2]})}
function filtfilt(sos,x){
  const n=x.length,pad=Math.min(n-1,Math.max(3*(2*sos.length+1),gecici(sos,1e-6))),e=new Float64Array(n+2*pad);
  for(let i=0;i<pad;i++){e[i]=2*x[0]-x[pad-i];e[pad+n+i]=2*x[n-1]-x[n-2-i]}e.set(x,pad);
  const zi=sosDurum(sos),k=v=>zi.map(([a,b])=>[a*v,b*v]);
  const y=sosfilt(sos,e,k(e[0]));y.reverse();const z=sosfilt(sos,y,k(y[0]));z.reverse();return z.slice(pad,pad+n);
}
// H(e^jw)
function sosH(sos,f,fs){
  const w=TAU*f/fs,z1=[Math.cos(w),-Math.sin(w)],z2=[Math.cos(2*w),-Math.sin(2*w)];let H=C(1);
  for(const[b0,b1,b2,a1,a2]of sos)H=cm(H,cd(ca(C(b0),ca(cm(C(b1),z1),cm(C(b2),z2))),ca(C(1),ca(cm(C(a1),z1),cm(C(a2),z2)))));
  return H;
}

// ---- pencereler (periyodik biçim: spektrum analizi için)
const bessel0=x=>{let s=1,t=1;for(let k=1;k<200;k++){t*=(x/2/k)**2;s+=t;if(t<s*1e-16)break}return s};
const KOS={rect:[1],hann:[.5,.5],hamming:[.54,.46],blackman:[.42,.5,.08],bharris:[.35875,.48829,.14128,.01168],flattop:[.21557895,.41663158,.277263158,.083578947,.006947368]};
function pencere(ad,N,beta=8.6,simetrik=false){
  const D=simetrik?N-1:N;
  if(ad==='kaiser'){if(!(beta>=0&&beta<=40))fail('Kaiser β 0 ile 40 arasında olmalı.');const d=bessel0(beta);return Float64Array.from({length:N},(_,i)=>bessel0(beta*Math.sqrt(Math.max(0,1-(2*i/D-1)**2)))/d)}
  const a=KOS[ad];if(!a)fail('Bilinmeyen pencere.');
  return Float64Array.from({length:N},(_,i)=>{let s=0;for(let k=0;k<a.length;k++)s+=(k&1?-1:1)*a[k]*Math.cos(TAU*k*i/D);return s});
}
function pencereOlcu(w){let s=0,q=0;for(const v of w){s+=v;q+=v*v}return{cg:s/w.length,enbw:w.length*q/(s*s),s1:s,s2:q}}

// ---- blok ortalamalı spektrum
// Her blokta ortalama çıkarılır. p: tek taraflı PSD (birim²/Hz), guc: ortalama |X|², enb: en büyük |X|²
function welch(x,fs,N,ort_,pn,beta){
  if(!(N>=8&&(N&(N-1))===0))fail('FFT bloğu 2 üssü olmalı.');if(x.length<N)fail(`Seçim bir FFT bloğundan kısa (${x.length} < ${N} örnek).`);
  const w=pencere(pn,N,beta),m=pencereOlcu(w),hop=Math.max(1,Math.round(N*(1-ort_))),M=Math.floor((x.length-N)/hop)+1,guc=new Float64Array(N/2+1),enb=new Float64Array(N/2+1),re=new Float64Array(N),im=new Float64Array(N);
  for(let k=0;k<M;k++){let s=0;for(let i=0;i<N;i++)s+=x[k*hop+i];s/=N;for(let i=0;i<N;i++)re[i]=(x[k*hop+i]-s)*w[i];im.fill(0);fft(re,im);
    for(let i=0;i<=N/2;i++){const v=re[i]*re[i]+im[i]*im[i];guc[i]+=v;if(v>enb[i])enb[i]=v}}
  for(let i=0;i<=N/2;i++)guc[i]/=M;
  const p=Float64Array.from(guc,(v,i)=>v*(i&&i<N/2?2:1)/(fs*m.s2)),genlik=q=>Float64Array.from(q,(v,i)=>Math.sqrt(v)*(i&&i<N/2?2:1)/m.s1);
  return{p,genlik:genlik(guc),tepe:genlik(enb),M,hop,df:fs/N,kullanilan:(M-1)*hop+N,...m};
}

// ---- FIR (pencereli sinc) ve diğer süzgeçler
function fir(tip,taps,fs,f1,f2,pn='hamming',beta){
  const bant=tip==='bp'||tip==='bs';
  if(!(Number.isInteger(taps)&&taps>=3&&taps<=8191&&taps%2===1))fail('FIR uzunluğu 3 ile 8191 arasında tek sayı olmalı.');
  if(!(f1>0&&f1<fs/2&&(!bant||f2>f1&&f2<fs/2)))fail(bant?'Kesim frekansları 0 ile Nyquist arasında ve alt kesim üstten küçük olmalı.':'Kesim frekansı 0 ile Nyquist arasında olmalı.');
  const M=(taps-1)/2,w=pencere(pn,taps,beta,true),lp=f=>Float64Array.from({length:taps},(_,i)=>{const t=i-M;return t?Math.sin(TAU*f/fs*t)/(Math.PI*t):2*f/fs});
  const birim=h=>{let s=0;for(let i=0;i<taps;i++)s+=h[i]*w[i];return Float64Array.from(h,(v,i)=>v*w[i]/s)}; // DC kazancı 1 alçak geçiren
  const delta=i=>i===M?1:0,A=birim(lp(f1));
  if(tip==='lp')return A;
  if(tip==='hp')return Float64Array.from(A,(v,i)=>delta(i)-v);
  const B=birim(lp(f2));
  if(tip==='bs')return Float64Array.from(A,(v,i)=>v+delta(i)-B[i]);
  return Float64Array.from(A,(v,i)=>B[i]-v);
}
const firH=(h,f,fs)=>{let r=0,i=0;const w=TAU*f/fs;for(let n=0;n<h.length;n++){r+=h[n]*Math.cos(w*n);i-=h[n]*Math.sin(w*n)}return[r,i]};
// doğrusal evrişim (örtüş-ekle); çıkış boyu x.length+h.length-1
function evris(x,h){
  const L=h.length,N=Math.max(1024,pow2(4*L)),adim=N-L+1,y=new Float64Array(x.length+L-1),Hr=new Float64Array(N),Hi=new Float64Array(N),re=new Float64Array(N),im=new Float64Array(N);
  Hr.set(h);fft(Hr,Hi);
  for(let s=0;s<x.length;s+=adim){re.fill(0);im.fill(0);const e=Math.min(x.length,s+adim);for(let i=s;i<e;i++)re[i-s]=x[i];fft(re,im);
    for(let k=0;k<N;k++){const a=re[k],b=im[k];re[k]=a*Hr[k]-b*Hi[k];im[k]=a*Hi[k]+b*Hr[k]}ifft(re,im);
    for(let i=0;i<e-s+L-1;i++)y[s+i]+=re[i]}
  return y;
}
// tek uzunluklu çekirdek, gecikme giderilmiş; uçlarda yarım pencere boş (NaN)
function merkezli(x,h){const M=(h.length-1)/2,y=evris(x,h);return Float64Array.from({length:x.length},(_,i)=>i<M||i>=x.length-M?NaN:y[i+M])}
function hareketliMedyan(x,L){
  const M=(L-1)/2,y=new Float64Array(x.length).fill(NaN),s=[],yer=v=>{let a=0,b=s.length;while(a<b){const m=(a+b)>>1;s[m]<v?a=m+1:b=m}return a};
  for(let i=0;i<x.length;i++){s.splice(yer(x[i]),0,x[i]);if(i>=L)s.splice(yer(x[i-L]),1);if(i>=L-1)y[i-M]=s[M]}
  return y;
}
// Savitzky-Golay katsayıları: pencereye en küçük kareler polinomu; turev. türevin ortadaki değeri (evrişim sırasında)
function sgKatsayi(L,derece,turev=0,fs=1){
  if(!(Number.isInteger(L)&&L>=3&&L%2===1&&L<=2001))fail('Pencere 3 ile 2001 arasında tek sayı olmalı.');
  if(!(Number.isInteger(derece)&&derece>=0&&derece<L&&derece<=8))fail('Polinom derecesi 0 ile 8 arasında ve pencereden küçük olmalı.');if(turev>derece)fail('Türev derecesi polinom derecesinden büyük olamaz.');
  const m=(L-1)/2,Q=[],R=[];
  for(let j=0;j<=derece;j++){const v=Float64Array.from({length:L},(_,i)=>((i-m)/m)**j),r=[];for(let k=0;k<j;k++){let d=0;for(let i=0;i<L;i++)d+=Q[k][i]*v[i];for(let i=0;i<L;i++)v[i]-=d*Q[k][i];r[k]=d}let n=0;for(const a of v)n+=a*a;n=Math.sqrt(n);r[j]=n;Q.push(v.map(a=>a/n));R.push(r)}
  // A=QR: katsayılar R^-1 Q^T; turev. satır
  const e=new Float64Array(derece+1);for(let j=0;j<=derece;j++){let s=j===turev?1:0;for(let k=0;k<j;k++)s-=R[j][k]*e[k];e[j]=s/R[j][j]} // R^T e = birim vektör
  let olcek=1;for(let k=2;k<=turev;k++)olcek*=k;olcek*=(fs/m)**turev;
  const c=Float64Array.from({length:L},(_,i)=>{let s=0;for(let j=0;j<=derece;j++)s+=e[j]*Q[j][i];return s*olcek});
  return c.reverse(); // evrişim çekirdeği
}

// ---- istatistik
const OLCUT=['rms','ort','medyan','std','var','tepe','tt','crest','impulse','clearance','kurt','skew'];
// x[a..b) penceresinin ölçütleri. ac: RMS ve tepe türevlerinde pencere ortalaması çıkarılır. std/var: N ile bölünür; kurtosis m4/m2² (normal=3)
function olcutler(x,a=0,b=x.length,ac=false,medyanli=true){
  const N=b-a;let m=0,mn=Infinity,mx=-Infinity;for(let i=a;i<b;i++){const v=x[i];m+=v;if(v<mn)mn=v;if(v>mx)mx=v}m/=N;
  const o=ac?m:0;let q=0,ab=0,kok=0,tp=0,m2=0,m3=0,m4=0;
  for(let i=a;i<b;i++){const v=x[i]-o,u=Math.abs(v),d=x[i]-m,d2=d*d;q+=v*v;ab+=u;kok+=Math.sqrt(u);if(u>tp)tp=u;m2+=d2;m3+=d2*d;m4+=d2*d2}
  q/=N;ab/=N;kok/=N;m2/=N;m3/=N;m4/=N;
  const sabit=!(Math.sqrt(m2)>1e-9*Math.max(Math.abs(mn),Math.abs(mx))),sifir=!(tp>1e-12*Math.max(Math.abs(mn),Math.abs(mx)));
  const r={rms:Math.sqrt(q),ort:m,std:sabit?0:Math.sqrt(m2),var:sabit?0:m2,tepe:tp,tt:mx-mn,min:mn,max:mx,
    crest:sifir||!q?NaN:tp/Math.sqrt(q),impulse:sifir||!ab?NaN:tp/ab,clearance:sifir||!kok?NaN:tp/(kok*kok),
    kurt:sabit?NaN:m4/(m2*m2),skew:sabit?NaN:m3/m2**1.5,medyan:NaN};
  if(medyanli){const s=Float64Array.from(x.subarray(a,b)).sort();r.medyan=(s[(N-1)>>1]+s[N>>1])/2}
  return r;
}
// sıralı dizide doğrusal ara değerli yüzdelik (Hyndman-Fan tip 7; NumPy varsayılanı)
const yuzdelik=(s,p)=>{const h=(s.length-1)*p,i=Math.floor(h);return s[i]+(h-i)*((s[i+1]??s[i])-s[i])};
function kutuOzet(x,ad){
  const s=Float64Array.from(x).sort(),q1=yuzdelik(s,.25),q2=yuzdelik(s,.5),q3=yuzdelik(s,.75),d=1.5*(q3-q1);
  let alt=q1,ust=q3;const ay=[];let sayi=0;for(const v of s){if(v<q1-d||v>q3+d){sayi++;if(ay.length<400||sayi%50===0)ay.push(v)}else{if(v<alt)alt=v;if(v>ust)ust=v}}
  if(sayi){ay.push(s[0],s[s.length-1])}
  return{ad,q1,q2,q3,alt,ust,min:s[0],max:s[s.length-1],aykiri:ay.filter(v=>v<q1-d||v>q3+d),aykiriSayi:sayi,n:s.length};
}
function histogram(x,kutu,mn,mx){
  if(!(Number.isInteger(kutu)&&kutu>=2&&kutu<=1000))fail('Bin sayısı 2 ile 1000 arasında tam sayı olmalı.');if(!(mx>mn))fail('Sinyal sabit; histogram çizilmez.');
  const w=(mx-mn)/kutu,say=new Float64Array(kutu);for(const v of x){if(v<mn||v>mx)continue;say[Math.min(kutu-1,Math.floor((v-mn)/w))]++}
  return{say,w,x0:Float64Array.from({length:kutu},(_,i)=>mn+i*w),x1:Float64Array.from({length:kutu},(_,i)=>mn+(i+1)*w)};
}
// r(k), k=-K..K; y[n+k] ile x[n]. 'yanli': tüm kayıt ortalama ve std'siyle, N'ye bölünür. 'ortak': her gecikmede örtüşen bölümün Pearson katsayısı
function korelasyon(x,y,K,tur='yanli'){
  const n=x.length;if(y.length!==n)fail('İki sinyalin uzunluğu aynı olmalı.');if(!(K>=1&&K<n))fail('En büyük gecikme 1 örnekten büyük ve seçimden kısa olmalı.');
  const mx=ort(x),my=ort(y),N=pow2(n+K+1),a=new Float64Array(N),b=new Float64Array(N),c=new Float64Array(N),d=new Float64Array(N);
  let sx=0,sy=0,ax=0,ay=0;for(let i=0;i<n;i++){a[i]=x[i]-mx;c[i]=y[i]-my;sx+=a[i]*a[i];sy+=c[i]*c[i];ax=Math.max(ax,Math.abs(x[i]));ay=Math.max(ay,Math.abs(y[i]))}
  if(!(Math.sqrt(sx/n)>1e-9*ax&&Math.sqrt(sy/n)>1e-9*ay))fail('Sabit sinyal için korelasyon katsayısı tanımsız.');
  const PX=new Float64Array(n+1),PY=new Float64Array(n+1),QX=new Float64Array(n+1),QY=new Float64Array(n+1);
  for(let i=0;i<n;i++){PX[i+1]=PX[i]+a[i];PY[i+1]=PY[i]+c[i];QX[i+1]=QX[i]+a[i]*a[i];QY[i+1]=QY[i]+c[i]*c[i]}
  fft(a,b);fft(c,d);for(let k=0;k<N;k++){const r=a[k]*c[k]+b[k]*d[k],i=a[k]*d[k]-b[k]*c[k];a[k]=r;b[k]=i}ifft(a,b);
  const r=new Float64Array(2*K+1);
  for(let k=-K;k<=K;k++){
    const s=a[(k+N)%N];let v;
    if(tur==='yanli')v=s/Math.sqrt(sx*sy);
    else{const m=n-Math.abs(k),i0=Math.max(0,-k),j0=Math.max(0,k),Sx=PX[i0+m]-PX[i0],Sy=PY[j0+m]-PY[j0],vx=QX[i0+m]-QX[i0]-Sx*Sx/m,vy=QY[j0+m]-QY[j0]-Sy*Sy/m;v=m>2&&vx>1e-12*sx&&vy>1e-12*sy?(s-Sx*Sy/m)/Math.sqrt(vx*vy):NaN}
    r[k+K]=Math.max(-1,Math.min(1,v));
  }
  return r;
}

// ---- kesirli oktav: 10 tabanlı merkez ve sınır frekansları (IEC 61260-1 tanımı)
function oktavBantlari(b,fAlt,fUst){
  const G=10**.3,o=[];for(let x=-30*b;x<=20*b;x++){const fm=1000*G**(b%2?x/b:(2*x+1)/(2*b)),f1=fm*G**(-1/(2*b)),f2=fm*G**(1/(2*b));if(f1>=fAlt&&f2<=fUst)o.push({fm,f1,f2})}return o;
}
// PSD'nin [f1,f2] integrali; her bin [f-df/2,f+df/2] genişliğindedir, DC sayılmaz
function bantGuc(p,df,f1,f2){let s=0;for(let k=Math.max(1,Math.floor(f1/df-.5));k<p.length;k++){const a=(k-.5)*df,b=(k+.5)*df;if(a>=f2)break;const g=Math.min(b,f2)-Math.max(a,f1);if(g>0)s+=p[k]*g*(k===p.length-1?2:1)}return s}

// ---- cepstrum: blokların ln|X| ortalamasının ters FFT'si
function kepstrum(x,N,ort_,pn,beta){
  if(x.length<N)fail(`Seçim bir FFT bloğundan kısa (${x.length} < ${N} örnek).`);
  const w=pencere(pn,N,beta),hop=Math.max(1,Math.round(N*(1-ort_))),M=Math.floor((x.length-N)/hop)+1,L=new Float64Array(N),re=new Float64Array(N),im=new Float64Array(N),mut=new Float64Array(N);let taban=0;
  for(let k=0;k<M;k++){let s=0;for(let i=0;i<N;i++)s+=x[k*hop+i];s/=N;for(let i=0;i<N;i++)re[i]=(x[k*hop+i]-s)*w[i];im.fill(0);fft(re,im);
    let mx=0;for(let i=0;i<N;i++){mut[i]=Math.hypot(re[i],im[i]);if(mut[i]>mx)mx=mut[i]}
    if(!(mx>0))fail('Blokta bütün spektrum sıfır (sabit sinyal); logaritma tanımsız.');
    for(let i=1;i<N;i++){const t=mx*1e-12;if(mut[i]<t)taban++;L[i]+=Math.log(Math.max(mut[i],t))}}
  for(let i=1;i<N;i++)L[i]/=M;L[0]=L[1]; // ortalaması çıkarılan sinyalde DC anlamsız: komşu çizginin değeri
  im.fill(0);const c=Float64Array.from(L);ifft(c,im);return{c:c.slice(0,N/2+1),M,taban};
}

// ---- spectral kurtosis (STFT kestiricisi): sabit genlikli sinüs -1, durağan Gauss gürültüsü 0
function spektralKurtosis(x,N,ort_,pn){
  const w=pencere(pn,N),hop=Math.max(1,Math.round(N*(1-ort_))),M=Math.floor((x.length-N)/hop)+1;if(!(M>=20))fail(`En az 20 blok gerekir; bu ayarla ${Math.max(0,M)} blok var. Aralığı uzatın veya FFT bloğunu küçültün.`);
  const s1=new Float64Array(N/2+1),s2=new Float64Array(N/2+1),re=new Float64Array(N),im=new Float64Array(N),m=ort(x);
  for(let k=0;k<M;k++){for(let i=0;i<N;i++)re[i]=(x[k*hop+i]-m)*w[i];im.fill(0);fft(re,im);for(let i=0;i<=N/2;i++){const v=re[i]*re[i]+im[i]*im[i];s1[i]+=v;s2[i]+=v*v}}
  let top=0;for(const v of s1)top=Math.max(top,v);if(!(top>0))fail('Sabit sinyal; spectral kurtosis tanımsız.');
  const sk=Float64Array.from(s1,(v,i)=>i<2||i>N/2-2||!(v>top*1e-20)?NaN:(M+1)/(M-1)*(M*s2[i]/(v*v)-1)-1);
  return{sk,M,hop};
}
// Kurtogram: [0,fs/2] her seviyede 2^s eşit banda bölünür (FFT'de ideal bant geçiren), karmaşık zarfın SK'sı = <|c|^4>/<|c|^2>^2 - 2
function kurtogram(x,fs,sMax){
  const n=taban2(x.length);if(n<512)fail(`Kurtogram için en az 512 örnek gerekir.`);
  // kayıt uçları %2 kosinüsle yumuşatılır ve zarfın o bölümü sayılmaz: yoksa uçtaki sıçrama boş bantlarda sahte darbe üretir
  const m=ort(x.subarray(0,n)),re=new Float64Array(n),im=new Float64Array(n),uc=Math.ceil(n*.02);for(let i=0;i<n;i++){const e=Math.min(i,n-1-i);re[i]=(x[i]-m)*(e<uc?.5-.5*Math.cos(Math.PI*e/uc):1)}fft(re,im);
  let top=0;for(let k=1;k<n/2;k++)top+=re[k]**2+im[k]**2;if(!(top>0))fail('Sabit sinyal; kurtogram tanımsız.');
  const sm=Math.min(sMax,Math.floor(Math.log2(n/2/128))),sv=[];
  for(let s=0;s<=sm;s++){const B=2**s,W=n/2/B,v=[];
    for(let b=0;b<B;b++){const G=2*W,r=new Float64Array(G),q=new Float64Array(G);for(let k=0;k<W;k++){const j=b*W+k; // zarf 2 kat sık örneklenir: |c|⁴ ortalaması W hızında örtüşür, 2W hızında tamdır
      if(j){r[k]=re[j];q[k]=im[j]}}
      let e=0;for(let k=0;k<W;k++)e+=r[k]*r[k]+q[k]*q[k];if(!(e>top*1e-10)){v.push({k:NaN,f1:b*fs/2/B,f2:(b+1)*fs/2/B});continue}
      ifft(r,q);const at=Math.ceil(G*.02),N=G-2*at;let a=0,c=0;for(let i=at;i<G-at;i++){const p=r[i]*r[i]+q[i]*q[i];a+=p;c+=p*p}v.push({k:N*c/(a*a)-2,f1:b*fs/2/B,f2:(b+1)*fs/2/B})}
    sv.push(v)}
  return{seviye:sv,n};
}

// ---- CWT, Morlet (w0=6). Genlik normalizasyonu: merkez frekansındaki A genlikli sinüs |W|=A verir
const MW0=6;
const cwtOlcek=f=>MW0/(TAU*f); // ölçek [s]
const cwtKoni=f=>Math.SQRT2*cwtOlcek(f); // etki konisi (e^-2 güç) [s]
function cwt(x,fs,frekanslar,sutun=1000){
  const n=x.length,N=pow2(2*n),m=ort(x),Xr=new Float64Array(N),Xi=new Float64Array(N),re=new Float64Array(N),im=new Float64Array(N);for(let i=0;i<n;i++)Xr[i]=x[i]-m;fft(Xr,Xi);
  const nc=Math.min(sutun,n),satir=[],ilk=i=>Math.floor(i*n/nc);
  for(const f of frekanslar){const s=cwtOlcek(f);re.fill(0);im.fill(0);
    for(let k=1;k<N/2;k++){const u=s*TAU*k*fs/N-MW0;if(Math.abs(u)>9)continue;const g=2*Math.exp(-u*u/2);re[k]=Xr[k]*g;im[k]=Xi[k]*g}
    ifft(re,im);const r=new Float64Array(nc);for(let c=0;c<nc;c++){let v=0;for(let i=ilk(c);i<ilk(c+1);i++){const a=Math.hypot(re[i],im[i]);if(a>v)v=a}r[c]=v}satir.push(r)}
  return{satir,nc};
}

// ---- DWT (periyodik uzatma, dik Daubechies)
const R2=Math.SQRT2,R3=Math.sqrt(3);
const DALGACIK={db1:[1/R2,1/R2],db2:[1+R3,3+R3,3-R3,1-R3].map(v=>v/(4*R2)),
  db4:[.23037781330885523,.7148465705525415,.6308807679295904,-.02798376941698385,-.18703481171888114,.030841381835986965,.032883011666982945,-.010597401784997278]};
const yuksek=h=>h.map((_,m)=>(m&1?-1:1)*h[h.length-1-m]);
function dwtAdim(a,h){const g=yuksek(h),N=a.length,A=new Float64Array(N/2),D=new Float64Array(N/2);for(let k=0;k<N/2;k++){let s=0,t=0;for(let m=0;m<h.length;m++){const v=a[(2*k+m)%N];s+=h[m]*v;t+=g[m]*v}A[k]=s;D[k]=t}return[A,D]}
function idwtAdim(A,D,h){const g=yuksek(h),N=2*A.length,a=new Float64Array(N);for(let k=0;k<A.length;k++)for(let m=0;m<h.length;m++)a[(2*k+m)%N]+=h[m]*A[k]+g[m]*D[k];return a}
function dwt(x,ad,L){
  const h=DALGACIK[ad];if(!h)fail('Bilinmeyen dalgacık.');if(!(Number.isInteger(L)&&L>=1&&L<=12))fail('Ayrıştırma seviyesi 1 ile 12 arasında olmalı.');
  const n=Math.floor(x.length/2**L)*2**L;if(n<h.length*2**(L-1))fail('Seçim bu seviye için kısa.');
  let a=Float64Array.from(x.subarray(0,n));const D=[];for(let j=0;j<L;j++){const[A,d]=dwtAdim(a,h);D.push(d);a=A}
  return{A:a,D,n};
}
// katsayılardan sinyal uzayında bileşen: sec 'A' veya detay seviyesi (1..L); undefined: hepsi
function idwt(q,ad,sec){
  const h=DALGACIK[ad],L=q.D.length;let a=sec===undefined||sec==='A'?q.A:new Float64Array(q.A.length);
  for(let j=L;j>=1;j--){const d=sec===undefined||sec===j?q.D[j-1]:new Float64Array(q.D[j-1].length);a=idwtAdim(a,d,h)}
  return a;
}

// ---- TSA: her devir (ardışık iki tetik) M eşit açıya yeniden örneklenir ve ortalanır. kenar: devir başlangıç zamanları [s, y[0]'a göre]
function tsa(y,fs,kenar,M){
  if(!(Number.isInteger(M)&&M>=16&&M<=4096))fail('Devir başına nokta 16 ile 4096 arasında olmalı.');
  const devir=[],sure=[];
  for(let i=0;i+1<kenar.length;i++){const T=kenar[i+1]-kenar[i];if(!(T>0))fail('Tetik zamanları artmalı.');const q=Math.min(1,M/(T*fs)),r=new Float64Array(M);let tam=true;
    for(let k=0;k<M&&tam;k++){r[k]=sincAt(y,(kenar[i]+k/M*T)*fs,q);if(!Number.isFinite(r[k]))tam=false}
    if(tam){devir.push(r);sure.push(T)}}
  const n=devir.length;if(n<10)fail(`TSA için en az 10 tam devir gerekir; ${n} devir bulundu.`);
  const ortalama=new Float64Array(M);for(const r of devir)for(let k=0;k<M;k++)ortalama[k]+=r[k]/n;
  const artik=new Float64Array(n*M);devir.forEach((r,i)=>{for(let k=0;k<M;k++)artik[i*M+k]=r[k]-ortalama[k]});
  return{ortalama,artik,n,sure};
}
globalThis.aksiDsp={butter,notch,kutup,gecici,sosfilt,filtfilt,sosH,pencere,pencereOlcu,welch,fir,firH,evris,merkezli,hareketliMedyan,sgKatsayi,olcutler,yuzdelik,kutuOzet,histogram,korelasyon,oktavBantlari,bantGuc,kepstrum,spektralKurtosis,kurtogram,cwt,cwtOlcek,cwtKoni,DALGACIK,dwt,idwt,tsa,pow2,taban2};
