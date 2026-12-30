// Modal ve yapısal dinamik hesapları (ekrana bağlı değil; test/test-v63-modal.cjs doğrudan sınar). fft, ifft, fail çekirdekten gelir.
const TAU=2*Math.PI,F64=n=>new Float64Array(n),dizi=(n,f)=>Array.from({length:n},(_,i)=>f(i));

// ---- spektral matris: Welch, Hann veya dikdörtgen, blok ortalaması çıkarılır. G[i][j] = E[conj(Xi) Xj], tek taraflı PSD ölçeği.
// sifir: 1 -> nfft = N, 2 -> N sıfır eklenir (doğrusal korelasyon için)
function spektrum(xs,fs,N,{ust=.5,pn='hann',sifir=1}={}){
  const m=xs.length,n=Math.min(...xs.map(x=>x.length));
  if(!(N>=16&&(N&(N-1))===0))fail('FFT bloğu 2 üssü olmalı.');if(n<N)fail(`Seçim bir FFT bloğundan kısa (${n} < ${N} örnek).`);
  const w=dizi(N,i=>pn==='rect'?1:.5-.5*Math.cos(TAU*i/N)),s2=w.reduce((a,v)=>a+v*v,0),hop=Math.max(1,Math.round(N*(1-ust))),M=Math.floor((n-N)/hop)+1,nfft=N*sifir,K=nfft/2+1;
  const re=dizi(m,()=>dizi(m,()=>F64(K))),im=dizi(m,()=>dizi(m,()=>F64(K))),Xr=dizi(m,()=>F64(nfft)),Xi=dizi(m,()=>F64(nfft));
  for(let k=0;k<M;k++){
    for(let c=0;c<m;c++){const x=xs[c],a=Xr[c],b=Xi[c];let s=0;for(let i=0;i<N;i++)s+=x[k*hop+i];s/=N;a.fill(0);b.fill(0);for(let i=0;i<N;i++)a[i]=(x[k*hop+i]-s)*w[i];fft(a,b)}
    for(let i=0;i<m;i++)for(let j=i;j<m;j++){const ar=Xr[i],ai=Xi[i],br=Xr[j],bi=Xi[j],R=re[i][j],I=im[i][j];for(let f=0;f<K;f++){R[f]+=ar[f]*br[f]+ai[f]*bi[f];I[f]+=ar[f]*bi[f]-ai[f]*br[f]}}
  }
  for(let i=0;i<m;i++)for(let j=i;j<m;j++){for(let f=0;f<K;f++){const o=(f&&f<K-1?2:1)/(fs*s2*M);re[i][j][f]*=o;im[i][j][f]*=o}if(j>i){re[j][i]=re[i][j];im[j][i]=im[i][j].map(v=>-v)}}
  // pencere öz korelasyonu (yalnız EFDD kullanır)
  let rww=null;if(sifir>1){const a=F64(2*N),b=F64(2*N);a.set(w);fft(a,b);for(let i=0;i<2*N;i++){a[i]=a[i]**2+b[i]**2;b[i]=0}ifft(a,b);rww=a.slice(0,N)}
  return{re,im,M,Mbagimsiz:Math.floor(n/N),K,nfft,N,df:fs/nfft,fs,rww,f:Float64Array.from({length:K},(_,i)=>i*fs/nfft)};
}

// ---- FRF: x giriş (kuvvet), y cevap. H1 = Gxy/Gxx, H2 = Gyy/Gyx, Hv = sqrt(|H1||H2|) büyüklüğünde, H1 fazında
function frf(G,x,y){
  const K=G.K,Gxx=G.re[x][x],Gyy=G.re[y][y],Cr=G.re[x][y],Ci=G.im[x][y],o={coh:F64(K),H1:[F64(K),F64(K)],H2:[F64(K),F64(K)],Hv:[F64(K),F64(K)]};
  for(let f=0;f<K;f++){const c2=Cr[f]**2+Ci[f]**2,a=Gxx[f],b=Gyy[f],g=a>0&&b>0?Math.min(1,c2/(a*b)):NaN;o.coh[f]=g;
    o.H1[0][f]=a>0?Cr[f]/a:NaN;o.H1[1][f]=a>0?Ci[f]/a:NaN;
    // Gyy/Gyx = Gyy/conj(Gxy) = Gyy*Gxy/|Gxy|^2
    o.H2[0][f]=c2>0?b*Cr[f]/c2:NaN;o.H2[1][f]=c2>0?b*Ci[f]/c2:NaN;
    const q=g>0?1/Math.sqrt(g):NaN;o.Hv[0][f]=o.H1[0][f]*q;o.Hv[1][f]=o.H1[1][f]*q}
  return o;
}
// Koherans rastlantı eşiği (%95): bağımsız blok sayısı M için 1 - 0,05^(1/(M-1))
const cohEsik=M=>M>1?1-Math.pow(.05,1/(M-1)):1;
// H (cevap türü 'a' ivme, 'v' hız, 'd' yer değiştirme; SI) -> istenen tür; H/(jw)^n
function donustur(H,f,kaynak,hedef){
  const d={d:0,v:1,a:2},n=d[kaynak]-d[hedef],K=f.length,r=F64(K),i=F64(K);
  for(let k=0;k<K;k++){const w=TAU*f[k];if(n&&!w){r[k]=i[k]=NaN;continue}let a=H[0][k],b=H[1][k];
    for(let q=0;q<Math.abs(n);q++){if(n>0){[a,b]=[b/w,-a/w]}else{[a,b]=[-b*w,a*w]}}r[k]=a;i[k]=b}
  return[r,i];
}
// Birimden büyüklük türü ve SI çarpanı
function birimTur(u){
  const t=String(u||'').trim().replace(/\s+/g,'').replace('µ','u').replace('μ','u').replace('^2','²').replace('/s2','/s²').toLowerCase();
  const m={g:['a',9.80665],'m/s²':['a',1],'mm/s²':['a',.001],'m/s':['v',1],'mm/s':['v',.001],m:['d',1],mm:['d',.001],um:['d',1e-6],n:['F',1],kn:['F',1000]}[t];
  return m?{tur:m[0],si:m[1]}:{tur:'',si:NaN};
}

// ---- tepe arama: belirginlik (prominence) dB, y > 0 genlik
function tepeler(y,{a=1,b=y.length-2,minDb=6}={}){
  const out=[];
  for(let i=Math.max(1,a);i<=Math.min(y.length-2,b);i++){
    if(!(y[i]>0&&y[i]>y[i-1]&&y[i]>=y[i+1]))continue;
    let sol=y[i],sag=y[i];
    for(let j=i-1;j>=0&&!(y[j]>y[i]);j--)if(y[j]<sol)sol=y[j];
    for(let j=i+1;j<y.length&&!(y[j]>y[i]);j++)if(y[j]<sag)sag=y[j];
    const p=20*Math.log10(y[i]/Math.max(sol,sag,1e-300));if(p>=minDb)out.push({i,prom:p});
  }
  return out;
}
// Yarı güç (tepe/√2) bant genişliği: zeta = (f2 - f1) / (2 fn). Geçerlilik denetimleri kod olarak döner:
// 'cozunurluk' bant < 8 Δf, 'ayrik' yarı güce inmeden komşu tepe, 'sonum' zeta >= 0,1, 'koherans' düşük
function yariGuc(f,y,{coh=null,cohMin=.8,minDb=6,fmin=0,fmax=Infinity}={}){
  const df=f[1]-f[0],out=[],yakin=tepeler(y,{minDb:.5}); // bandın içinde 0,5 dB'lik ikinci bir tepe varsa mod ayrık değildir
  for(const{i}of tepeler(y,{minDb})){
    if(!(f[i]>=fmin&&f[i]<=fmax))continue;
    const l=Math.log(y[i-1]),c=Math.log(y[i]),r=Math.log(y[i+1]),pay=l-2*c+r,d=Number.isFinite(pay)&&pay<0?Math.max(-.5,Math.min(.5,.5*(l-r)/pay)):0;
    const tepe=Number.isFinite(d)&&d?Math.exp(c-.25*(l-r)*d):y[i],fn=f[i]+d*df,hedef=tepe/Math.SQRT2,sorun=[];
    const yan=yon=>{let min=y[i];for(let j=i+yon;j>=0&&j<y.length;j+=yon){if(y[j]<=hedef){const k=j-yon;return f[j]+(f[k]-f[j])*(hedef-y[j])/(y[k]-y[j])}if(y[j]>min*1.1)return NaN;if(y[j]<min)min=y[j]}return NaN};
    const f1=yan(-1),f2=yan(1),var_=Number.isFinite(f1+f2),zeta=var_?(f2-f1)/(2*fn):NaN,oran=var_?(f2-f1)/df:NaN,g=coh?coh[i]:NaN;
    if(!var_||yakin.some(t=>t.i!==i&&f[t.i]>f1&&f[t.i]<f2))sorun.push('ayrik');if(var_){if(oran<8)sorun.push('cozunurluk');if(zeta>=.1)sorun.push('sonum')}
    if(coh&&!(g>=cohMin))sorun.push('koherans');
    out.push({i,fn,tepe,f1,f2,zeta,oran,coh:g,sorun,gecerli:!sorun.length});
  }
  return out;
}

// ---- karmaşık Hermityen öz çözüm (Jacobi). Ar, Ai: m x m. Öz değerler büyükten küçüğe, vektör {re,im}
function ozHerm(Ar,Ai){
  const m=Ar.length,a=Ar.map(r=>Float64Array.from(r)),b=Ai.map(r=>Float64Array.from(r)),Vr=dizi(m,i=>dizi(m,j=>+(i===j))),Vi=dizi(m,()=>dizi(m,()=>0));
  let top=0;for(let i=0;i<m;i++)for(let j=0;j<m;j++)top+=a[i][j]**2+b[i][j]**2;
  for(let tur=0;tur<60;tur++){
    let dis=0;for(let p=0;p<m;p++)for(let q=p+1;q<m;q++)dis+=a[p][q]**2+b[p][q]**2;
    if(dis<=top*1e-30)break;
    for(let p=0;p<m;p++)for(let q=p+1;q<m;q++){
      const r=Math.hypot(a[p][q],b[p][q]);if(!(r>0))continue;
      // e^{-j fi} ile q ekseni döndürülür (pivot gerçek olur), sonra gerçek Jacobi dönüşü
      const cr=a[p][q]/r,ci=b[p][q]/r,th=.5*Math.atan2(2*r,a[q][q]-a[p][p]),c=Math.cos(th),s=Math.sin(th);
      // U: sütun p = c e_p - s e^{-j fi} e_q ; sütun q = s e_p + c e^{-j fi} e_q
      const don=(Xr,Xi,k)=>{const pr=Xr[k][p],pi=Xi[k][p],qr=Xr[k][q]*cr+Xi[k][q]*ci,qi=Xi[k][q]*cr-Xr[k][q]*ci;Xr[k][p]=c*pr-s*qr;Xi[k][p]=c*pi-s*qi;Xr[k][q]=s*pr+c*qr;Xi[k][q]=s*pi+c*qi};
      for(let k=0;k<m;k++){don(a,b,k);don(Vr,Vi,k)}
      for(let k=0;k<m;k++){const pr=a[p][k],pi=b[p][k],qr=a[q][k]*cr-b[q][k]*ci,qi=b[q][k]*cr+a[q][k]*ci;a[p][k]=c*pr-s*qr;b[p][k]=c*pi-s*qi;a[q][k]=s*pr+c*qr;b[q][k]=s*pi+c*qi}
    }
  }
  return dizi(m,i=>i).sort((i,j)=>a[j][j]-a[i][i]).map(i=>({deger:a[i][i],re:dizi(m,k=>Vr[k][i]),im:dizi(m,k=>Vi[k][i])}));
}
// MAC = |a^H b|^2 / ((a^H a)(b^H b))
function mac(a,b){
  let r=0,i=0,na=0,nb=0;for(let k=0;k<a.re.length;k++){const x=a.re[k],y=a.im[k],u=b.re[k],v=b.im[k];r+=x*u+y*v;i+=x*v-y*u;na+=x*x+y*y;nb+=u*u+v*v}
  return na>0&&nb>0?(r*r+i*i)/(na*nb):NaN;
}
// En büyük bileşen 1 (gerçek) olacak biçimde ölçekle
function olcekle(v){
  let k=0,e=0;v.re.forEach((x,i)=>{const q=x*x+v.im[i]**2;if(q>e){e=q;k=i}});const a=v.re[k],b=v.im[k];
  return{re:v.re.map((x,i)=>(x*a+v.im[i]*b)/e),im:v.re.map((x,i)=>(v.im[i]*a-x*b)/e)};
}

// ---- FDD: her frekans çizgisinde çıkış PSD matrisinin tekil (öz) değerleri. Gyy = E[y y^H] = conj(G)
function fdd(G){
  const m=G.re.length,s=dizi(m,()=>F64(G.K)),u=new Array(G.K);
  for(let f=0;f<G.K;f++){const e=ozHerm(dizi(m,i=>dizi(m,j=>G.re[i][j][f])),dizi(m,i=>dizi(m,j=>-G.im[i][j][f])));
    for(let i=0;i<m;i++)s[i][f]=Math.max(0,e[i].deger);u[f]={re:e[0].re,im:e[0].im}}
  return{s,u};
}
// EFDD: tepe çevresinde MAC >= esik olan çizgiler tek serbestlik dereceli çan kabul edilir; ters FFT ile korelasyon,
// pencere öz korelasyonuna bölünür, uç değerlerin logaritmik azalmasından sönüm, aralıklarından frekans. G, sifir=2 ile hesaplanmalı
function efdd(G,d,ip,{macEsik=.8,ust=.9,alt=.2}={}){
  const K=G.K,nfft=G.nfft,re=F64(nfft),im=F64(nfft);let a=ip,b=ip;
  while(a>1&&mac(d.u[a-1],d.u[ip])>=macEsik)a--;while(b<K-2&&mac(d.u[b+1],d.u[ip])>=macEsik)b++;
  for(let f=a;f<=b;f++){re[f]=d.s[0][f];re[nfft-f]=d.s[0][f]}
  ifft(re,im);
  const L=Math.floor(G.N/2),r=F64(L);for(let t=0;t<L;t++)r[t]=re[t]/re[0]*G.rww[0]/G.rww[t];
  const uc=[];
  for(let t=1;t<L-1;t++){const v=r[t];if(!((v>r[t-1]&&v>=r[t+1]&&v>0)||(v<r[t-1]&&v<=r[t+1]&&v<0)))continue;
    const p=r[t-1]-2*v+r[t+1],dd=p?.5*(r[t-1]-r[t+1])/p:0,A=Math.abs(v-.25*(r[t-1]-r[t+1])*dd);
    if(A<alt)break;if(uc.length&&A>uc.at(-1).A*1.02)break;uc.push({t:(t+dd)/G.fs,A})}
  const k=uc.filter(q=>q.A<=ust),taban={r:r.subarray(0,L),bant:[a*G.df,b*G.df],uc:k};
  if(k.length<4)return{...taban,fn:NaN,zeta:NaN,R2:NaN,n:k.length};
  const x=k.map((_,i)=>i),E=dogru(x,k.map(q=>Math.log(q.A))),T=dogru(x,k.map(q=>q.t)),del=-2*E.egim,zeta=del/Math.hypot(TAU,del),fd=1/(2*T.egim);
  return{...taban,fn:fd/Math.sqrt(1-zeta*zeta),zeta,R2:E.R2,n:k.length};
}
function dogru(x,y){
  const n=x.length,mx=x.reduce((a,v)=>a+v,0)/n,my=y.reduce((a,v)=>a+v,0)/n;let xx=0,xy=0,yy=0;
  for(let i=0;i<n;i++){xx+=(x[i]-mx)**2;xy+=(x[i]-mx)*(y[i]-my);yy+=(y[i]-my)**2}
  const egim=xy/xx;return{egim,kesim:my-egim*mx,R2:yy>0?xy*xy/(xx*yy):1};
}

// ---- serbest sönüm: her periyottaki pozitif tepe; ln(A_k) = ln(A_0) - delta k doğrusal uydurması
function sonum(x,fs,{taban=.1}={}){
  let o=0;for(const v of x)o+=v;o/=x.length;
  // periyotlar: yukarı sıfır geçişleri (küçük gürültü geçişleri 0,02*en büyük genlik histereziyle elenir)
  let enb=0;for(const v of x)enb=Math.max(enb,Math.abs(v-o));if(!(enb>0))fail('Sinyal sabit; sönüm hesaplanamaz.');
  const h=enb*.02,gec=[];let alt=false,son=-1;
  for(let i=1;i<x.length;i++){const v=x[i]-o,p=x[i-1]-o;if(v<-h)alt=true;if(p<0&&v>=0)son=i-1+p/(p-v);if(alt&&v>h&&son>=0){gec.push(son);alt=false}}
  const T=[];
  for(let q=0;q+1<gec.length;q++){let j=Math.ceil(gec[q]);for(let i=j;i<=gec[q+1];i++)if(x[i]>x[j])j=i;
    const a=x[j-1]??x[j],b=x[j],c=x[j+1]??x[j],p=a-2*b+c,d=p<0?.5*(a-c)/p:0;T.push({t:(j+d)/fs,A:b-.25*(a-c)*d-o,T:(gec[q+1]-gec[q])/fs})}
  if(!T.length)fail('Tam periyot bulunamadı.');
  let b=0;T.forEach((q,i)=>{if(q.A>T[b].A)b=i});const k=[];
  for(let i=b;i<T.length&&T[i].A>taban*T[b].A;i++)k.push(T[i]);
  if(k.length<5)fail(`Serbest sönüm bölümünde en az 5 tam periyot gerekir; ${k.length} bulundu. Aralık darbenin hemen ardından başlamalı.`);
  const n=k.map((_,i)=>i),E=dogru(n,k.map(q=>Math.log(q.A))),del=-E.egim,fd=(k.length-1)/(k.at(-1).t-k[0].t),zeta=del/Math.hypot(TAU,del);
  return{ofset:o,tepeler:k,delta:del,zeta,fd,fn:fd/Math.sqrt(1-zeta*zeta),R2:E.R2,A0:Math.exp(E.kesim),t0:k[0].t,n:k.length};
}

// ---- SSI-COV
// Tek taraflı Jacobi SVD: A (satır dizileri, p x q, p >= q) -> {s, U (sütun vektörleri)}
function svd(A){
  const p=A.length,q=A[0].length,W=dizi(q,j=>Float64Array.from({length:p},(_,i)=>A[i][j]));
  for(let tur=0;tur<40;tur++){let don=0;
    for(let i=0;i<q-1;i++)for(let j=i+1;j<q;j++){const u=W[i],v=W[j];let a=0,b=0,c=0;for(let k=0;k<p;k++){a+=u[k]*u[k];b+=v[k]*v[k];c+=u[k]*v[k]}
      if(!(Math.abs(c)>1e-12*Math.sqrt(a*b)))continue;don++;const z=(b-a)/(2*c),t=(z>=0?1:-1)/(Math.abs(z)+Math.sqrt(1+z*z)),cs=1/Math.sqrt(1+t*t),sn=cs*t;
      for(let k=0;k<p;k++){const x=u[k],y=v[k];u[k]=cs*x-sn*y;v[k]=sn*x+cs*y}}
    if(!don)break}
  const s=W.map(w=>Math.sqrt(w.reduce((a,v)=>a+v*v,0))),sira=dizi(q,i=>i).sort((i,j)=>s[j]-s[i]);
  return{s:sira.map(i=>s[i]),U:sira.map(i=>W[i].map(v=>s[i]?v/s[i]:0))};
}
// En küçük kareler A X = B (Householder). A: p x n, B: p x n (satır dizileri) -> X: n x n
function enKucukKare(A,B){
  const p=A.length,n=A[0].length,r=B[0].length,R=A.map(a=>Float64Array.from(a)),Q=B.map(b=>Float64Array.from(b));
  for(let k=0;k<n;k++){let s=0;for(let i=k;i<p;i++)s+=R[i][k]**2;s=Math.sqrt(s);if(!s)fail('SSI: gözlenebilirlik matrisi tekil; model derecesini küçültün.');
    const al=R[k][k]>0?-s:s,v=F64(p);v[k]=R[k][k]-al;for(let i=k+1;i<p;i++)v[i]=R[i][k];let vv=0;for(let i=k;i<p;i++)vv+=v[i]**2;
    for(const X of[R,Q]){const m=X[0].length;for(let j=0;j<m;j++){let d=0;for(let i=k;i<p;i++)d+=v[i]*X[i][j];d*=2/vv;for(let i=k;i<p;i++)X[i][j]-=d*v[i]}}}
  const X=dizi(n,()=>F64(r));
  for(let j=0;j<r;j++)for(let i=n-1;i>=0;i--){let s=Q[i][j];for(let k=i+1;k<n;k++)s-=R[i][k]*X[k][j];X[i][j]=s/R[i][i]}
  return X;
}
// Gerçek matrisin öz değerleri: Hessenberg indirgeme + Wilkinson kaydırmalı karmaşık QR
function ozDeger(A){
  const n=A.length,H=A.map(r=>Float64Array.from(r));
  for(let k=0;k<n-2;k++){let p=k+1;for(let i=k+2;i<n;i++)if(Math.abs(H[i][k])>Math.abs(H[p][k]))p=i;if(!H[p][k])continue;
    if(p!==k+1){[H[p],H[k+1]]=[H[k+1],H[p]];for(const r of H){const t=r[p];r[p]=r[k+1];r[k+1]=t}}
    for(let i=k+2;i<n;i++){const m=H[i][k]/H[k+1][k];if(!m)continue;for(let j=0;j<n;j++)H[i][j]-=m*H[k+1][j];for(let j=0;j<n;j++)H[j][k+1]+=m*H[j][i]}}
  const r=H.map(x=>Float64Array.from(x)),c=dizi(n,()=>F64(n)),out=[];let hi=n-1,say=0;
  while(hi>=0){
    let lo=hi;while(lo>0&&Math.hypot(r[lo][lo-1],c[lo][lo-1])>1e-13*(Math.hypot(r[lo][lo],c[lo][lo])+Math.hypot(r[lo-1][lo-1],c[lo-1][lo-1])))lo--;
    if(lo===hi){out.push([r[hi][hi],c[hi][hi]]);hi--;say=0;continue}
    if(++say>200)fail('SSI: öz değer yakınsamadı; model derecesini küçültün.');
    // Wilkinson kaydırması: alt 2x2'nin son köşeye yakın öz değeri
    const a=[r[hi-1][hi-1],c[hi-1][hi-1]],b=[r[hi-1][hi],c[hi-1][hi]],g=[r[hi][hi-1],c[hi][hi-1]],d=[r[hi][hi],c[hi][hi]];
    const p=[(a[0]-d[0])/2,(a[1]-d[1])/2],bg=[b[0]*g[0]-b[1]*g[1],b[0]*g[1]+b[1]*g[0]],x=p[0]*p[0]-p[1]*p[1]+bg[0],y=2*p[0]*p[1]+bg[1],h=Math.hypot(x,y);
    let sr=Math.sqrt(Math.max(0,(h+x)/2)),si=(y<0?-1:1)*Math.sqrt(Math.max(0,(h-x)/2));if(p[0]*sr+p[1]*si<0){sr=-sr;si=-si}
    const qr=p[0]+sr,qi=p[1]+si,q2=qr*qr+qi*qi;let mr=d[0],mi=d[1];if(q2){mr-=(bg[0]*qr+bg[1]*qi)/q2;mi-=(bg[1]*qr-bg[0]*qi)/q2}
    if(say%20===0){mr+=Math.abs(g[0])*.75;mi+=Math.abs(g[0])*.4}
    for(let i=lo;i<=hi;i++){r[i][i]-=mr;c[i][i]-=mi}
    const G=[];
    for(let k=lo;k<hi;k++){const ar=r[k][k],ai=c[k][k],br=r[k+1][k],bi=c[k+1][k],nn=Math.hypot(ar,ai,br,bi)||1,u=[ar/nn,ai/nn,br/nn,bi/nn];G.push(u);
      for(let j=k;j<=hi;j++){const x1=r[k][j],y1=c[k][j],x2=r[k+1][j],y2=c[k+1][j];
        r[k][j]=u[0]*x1+u[1]*y1+u[2]*x2+u[3]*y2;c[k][j]=u[0]*y1-u[1]*x1+u[2]*y2-u[3]*x2;
        r[k+1][j]=u[0]*x2-u[1]*y2-u[2]*x1+u[3]*y1;c[k+1][j]=u[0]*y2+u[1]*x2-u[2]*y1-u[3]*x1}}
    for(let k=lo;k<hi;k++){const u=G[k-lo];
      for(let i=lo;i<=Math.min(k+1,hi);i++){const x1=r[i][k],y1=c[i][k],x2=r[i][k+1],y2=c[i][k+1];
        r[i][k]=x1*u[0]-y1*u[1]+x2*u[2]-y2*u[3];c[i][k]=x1*u[1]+y1*u[0]+x2*u[3]+y2*u[2];
        r[i][k+1]=-x1*u[2]-y1*u[3]+x2*u[0]+y2*u[1];c[i][k+1]=x1*u[3]-y1*u[2]-x2*u[1]+y2*u[0]}}
    for(let i=lo;i<=hi;i++){r[i][i]+=mr;c[i][i]+=mi}
  }
  return out;
}
// Öz vektör: ters yineleme (A - mu I) v = v
function ozVektor(A,mu){
  const n=A.length,[mr,mi]=mu,e=1e-10*(1+Math.hypot(mr,mi)),R=A.map((a,i)=>a.map((v,j)=>i===j?v-mr-e:v)),I=dizi(n,i=>{const r=F64(n);r[i]=-mi;return r}),P=dizi(n,i=>i),L=[];
  for(let k=0;k<n;k++){let p=k,b=0;for(let i=k;i<n;i++){const v=Math.hypot(R[i][k],I[i][k]);if(v>b){b=v;p=i}}[R[p],R[k]]=[R[k],R[p]];[I[p],I[k]]=[I[k],I[p]];
    const adim={p,m:[]};if(!(Math.hypot(R[k][k],I[k][k])>1e-300))R[k][k]=1e-300;
    for(let i=k+1;i<n;i++){const d=R[k][k]**2+I[k][k]**2,fr=(R[i][k]*R[k][k]+I[i][k]*I[k][k])/d,fi=(I[i][k]*R[k][k]-R[i][k]*I[k][k])/d;adim.m.push([fr,fi]);
      for(let j=k;j<n;j++){const x=R[k][j],y=I[k][j];R[i][j]-=fr*x-fi*y;I[i][j]-=fr*y+fi*x}}
    L.push(adim)}
  let vr=Float64Array.from(P,i=>1+(i%3)*.3),vi=F64(n);
  for(let tur=0;tur<3;tur++){
    L.forEach((a,k)=>{[vr[k],vr[a.p]]=[vr[a.p],vr[k]];[vi[k],vi[a.p]]=[vi[a.p],vi[k]];a.m.forEach(([fr,fi],q)=>{const i=k+1+q,x=vr[k],y=vi[k];vr[i]-=fr*x-fi*y;vi[i]-=fr*y+fi*x})});
    for(let i=n-1;i>=0;i--){let x=vr[i],y=vi[i];for(let j=i+1;j<n;j++){x-=R[i][j]*vr[j]-I[i][j]*vi[j];y-=R[i][j]*vi[j]+I[i][j]*vr[j]}const d=R[i][i]**2+I[i][i]**2;vr[i]=(x*R[i][i]+y*I[i][i])/d;vi[i]=(y*R[i][i]-x*I[i][i])/d}
    let s=0;for(let i=0;i<n;i++)s=Math.max(s,Math.hypot(vr[i],vi[i]));for(let i=0;i<n;i++){vr[i]/=s;vi[i]/=s}
  }
  return{re:vr,im:vi};
}
// ys: kanal dizileri; i: blok satırı; dereceler 2,4,...,nmax -> [{n, kutuplar:[{f,z,sekil}]}]
function ssi(ys,fs,{i=30,nmax=40,zmax=.2}={}){
  const m=ys.length,N=Math.min(...ys.map(y=>y.length)),p=i*m;
  if(!(Number.isInteger(i)&&i>=5))fail('SSI blok satırı en az 5 olmalı.');if(p>320)fail(`SSI matrisi çok büyük (${p}); blok satırını veya kanal sayısını azaltın.`);
  if(N<20*i)fail(`SSI için en az ${20*i} örnek gerekir; ${N} örnek var.`);
  nmax=Math.min(nmax,(i-1)*m,p);if(nmax<2)fail('Model derecesi için blok satırını artırın.');
  const y=ys.map(q=>{let o=0;for(let k=0;k<N;k++)o+=q[k];o/=N;return Float64Array.from({length:N},(_,k)=>q[k]-o)});
  const R=dizi(2*i,L=>L?dizi(m,a=>Float64Array.from({length:m},(_,b)=>{const u=y[a],v=y[b];let s=0;for(let k=0;k<N-L;k++)s+=u[k+L]*v[k];return s/(N-L)})):null);
  const T=dizi(p,r=>Float64Array.from({length:p},(_,c)=>R[i+Math.floor(r/m)-Math.floor(c/m)][r%m][c%m]));
  const{s,U}=svd(T),out=[];
  for(let n=2;n<=nmax;n+=2){
    if(!(s[n-1]>s[0]*1e-12))break;
    const O=dizi(p,r=>Float64Array.from({length:n},(_,c)=>U[c][r]*Math.sqrt(s[c]))),A=enKucukKare(O.slice(0,p-m),O.slice(m)),kutuplar=[];
    for(const mu of ozDeger(A)){
      const a=Math.hypot(mu[0],mu[1]),th=Math.atan2(mu[1],mu[0]);if(!(a>0&&th>1e-6&&th<Math.PI*.98))continue;
      const lr=Math.log(a)*fs,li=th*fs,w=Math.hypot(lr,li),z=-lr/w;if(!(z>0&&z<=zmax))continue;
      const v=ozVektor(A,mu),sekil={re:dizi(m,a2=>O[a2].reduce((t,q,k)=>t+q*v.re[k],0)),im:dizi(m,a2=>O[a2].reduce((t,q,k)=>t+q*v.im[k],0))};
      kutuplar.push({f:w/TAU,z,sekil:olcekle(sekil)});
    }
    out.push({n,kutuplar:kutuplar.sort((a,b)=>a.f-b.f)});
  }
  return out;
}
// Kararlılık: önceki dereceye göre Δf, Δzeta, MAC. sinif: 0 yeni, 1 yalnız frekans, 2 kararlı. Kararlı kutuplar frekansça kümelenir
function kararlilik(sonuc,{df=.01,dz=.05,dm=.02,minSayi=5}={}){
  let once=[];const kararli=[];
  for(const d of sonuc){for(const p of d.kutuplar){let e=null;for(const q of once)if(!e||Math.abs(q.f-p.f)<Math.abs(e.f-p.f))e=q;
      p.sinif=0;p.n=d.n;if(e&&Math.abs(e.f-p.f)<=df*p.f){p.sinif=1;if(Math.abs(e.z-p.z)<=dz*p.z&&(p.sekil.re.length<2||1-mac(e.sekil,p.sekil)<=dm)){p.sinif=2;kararli.push(p)}}}
    once=d.kutuplar}
  kararli.sort((a,b)=>a.f-b.f);const kume=[];
  for(const p of kararli){const k=kume.at(-1);if(k&&p.f-k.at(-1).f<=df*p.f)k.push(p);else kume.push([p])}
  const med=a=>{const s=[...a].sort((x,y)=>x-y),h=s.length>>1;return s.length%2?s[h]:(s[h-1]+s[h])/2};
  return kume.filter(k=>k.length>=minSayi).map(k=>{const f=med(k.map(p=>p.f)),z=med(k.map(p=>p.z));let e=k[0];for(const p of k)if(Math.abs(p.f-f)+Math.abs(p.z-z)*f<Math.abs(e.f-f)+Math.abs(e.z-z)*f)e=p;return{f,z,n:k.length,sekil:e.sekil}});
}
globalThis.aksiModal={spektrum,frf,cohEsik,donustur,birimTur,tepeler,yariGuc,ozHerm,mac,olcekle,fdd,efdd,dogru,sonum,svd,ozDeger,ozVektor,ssi,kararlilik};
