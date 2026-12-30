// Yorulma hesapları (ekrana bağlı değil; test/test-v63-yorulma.cjs doğrudan sınar). fail çekirdekten gelir.
// Dönüm noktaları (tepe ve çukurlar). esik: bundan küçük geri dönüşler yok sayılır (histerezis; 0 = hepsi)
function donum(x,esik=0){
  const v=[],k=[],n=x.length,ekle=i=>{v.push(x[i]);k.push(i)};
  if(!n)return{v,k};
  let yon=0,u=0,a=0,b=0; // u: güncel uç adayı; a,b: yön belli olana kadar en küçük/en büyük
  for(let i=1;i<n;i++){
    if(!yon){if(x[i]<x[a])a=i;if(x[i]>x[b])b=i;if(x[b]-x[a]>esik){const ilk=a<b?a:b;u=a<b?b:a;yon=a<b?1:-1;ekle(0);if(ilk&&x[ilk]!==x[0])ekle(ilk)}continue}
    if((x[i]-x[u])*yon>0)u=i;else if((x[u]-x[i])*yon>esik){ekle(u);yon=-yon;u=i}
  }
  if(yon){ekle(u)}else ekle(0);
  // ardışık aynı yönlü noktaları ayıkla
  const V=[],K=[];for(let i=0;i<v.length;i++){while(V.length>1&&(V.at(-1)-V.at(-2))*(v[i]-V.at(-1))>=0){V.pop();K.pop()}if(!V.length||v[i]!==V.at(-1)){V.push(v[i]);K.push(k[i])}}
  return{v:V,k:K};
}
// ASTM E1049-85 §5.4.4 rainflow sayımı. v: dönüm noktaları; k: örnek sıraları. Kalan aralıklar yarım çevrim.
function rainflow(v,k){
  const c=[],s=[];
  const say=(a,b,sayi,an)=>{const r=Math.abs(v[a]-v[b]);if(r>0)c.push({aralik:r,ort:(v[a]+v[b])/2,sayi,an:k?k[an]:an})};
  for(let i=0;i<v.length;i++){
    s.push(i);
    while(s.length>=3){
      const n=s.length,X=Math.abs(v[s[n-1]]-v[s[n-2]]),Y=Math.abs(v[s[n-2]]-v[s[n-3]]);
      if(X<Y)break;
      if(n===3){say(s[0],s[1],.5,i);s.shift()}else{say(s[n-3],s[n-2],1,i);s.splice(n-3,2)}
    }
  }
  for(let i=0;i+1<s.length;i++)say(s[i],s[i+1],.5,v.length-1);
  return c;
}
// Ortalama gerilme düzeltmesi -> eşdeğer tam değişken genlik. sm <= 0 için Goodman/Gerber/Soderberg düzeltme uygulamaz (basma yararı alınmaz)
function duzelt(sa,sm,yontem,Rm,Re){
  if(yontem==='yok')return sa;
  if(yontem==='swt'){const e=sm+sa;return e>0?Math.sqrt(e*sa):0}
  const R=yontem==='soderberg'?Re:Rm;
  if(!(R>0))fail(yontem==='soderberg'?'Akma dayanımı (Re) girin.':'Çekme dayanımı (Rm) girin.');
  if(sm>=R)fail('Ortalama gerilme malzeme dayanımına eşit veya büyük; düzeltme tanımsız (statik hasar).');
  if(sm<=0)return sa;
  return yontem==='gerber'?sa/(1-(sm/R)**2):sa/(1-sm/R);
}
// S-N (Basquin): N = Nref (Sref/sa)^k. sinir: yorulma sınırı genliği (0 = yok); alt: 'kes' | 'uzat' | 'haibach' (eğim 2k-1)
function omur(sa,{Nref,Sref,k,sinir=0,alt='kes'}){
  if(!(sa>0))return Infinity;
  if(sinir>0&&sa<sinir){if(alt==='kes')return Infinity;if(alt==='haibach')return Nref*(Sref/sinir)**k*(sinir/sa)**(2*k-1)}
  return Nref*(Sref/sa)**k;
}
function egriDenetle({Nref,Sref,k,sinir}){
  if(!(Nref>0&&Sref>0&&k>=1&&k<=30))fail('S-N eğrisi girin: referans genlik (MPa), referans çevrim ve eğim üssü k (1–30).');
  if(!(sinir>=0))fail('Yorulma sınırı 0 veya pozitif olmalı.');
}
// Miner: D = toplam(n_i / N_i); çevrimler kapanma sırasına göre biriktirilir
function miner(cevrimler,egri,yontem,Rm,Re){
  egriDenetle(egri);let D=0;
  const c=cevrimler.map(q=>{const sar=duzelt(q.aralik/2,q.ort,yontem,Rm,Re),N=omur(sar,egri);return{...q,sar,N,d:q.sayi/N}}).sort((a,b)=>a.an-b.an);
  const birikim=c.map(q=>D+=q.d);
  return{D,cevrimler:c,birikim};
}
// Hasar eşdeğer yükü (aralık olarak): (toplam n_i S_i^m / Nref)^(1/m)
function del(cevrimler,m,Nref){
  if(!(m>=1&&m<=30))fail('Yorulma üssü m 1 ile 30 arasında olmalı.');if(!(Nref>0))fail('Referans çevrim sayısı pozitif olmalı.');
  let s=0,e=0;for(const q of cevrimler)e=Math.max(e,q.aralik);if(!e)return 0;for(const q of cevrimler)s+=q.sayi*(q.aralik/e)**m;return e*(s/Nref)**(1/m);
}
// Taban ivmesi a [m/s²] -> SDOF göreli yer değiştirme z [m]: z'' + 2ζω z' + ω² z = -a. Giriş örnekler arasında doğrusal (kesin ayrıklaştırma)
function sdof(a,fs,fn,zeta){
  const w=2*Math.PI*fn,h=1/fs,wd=w*Math.sqrt(1-zeta*zeta),E=Math.exp(-zeta*w*h),c=Math.cos(wd*h),s=Math.sin(wd*h),q=zeta*w/wd;
  const P11=E*(c+q*s),P12=E*s/wd,P21=-E*w*w*s/wd,P22=E*(c-q*s);
  // A^-1 = [[-2ζ/ω, -1/ω²],[1, 0]]
  const ai=(x,y)=>[-2*zeta/w*x-y/(w*w),x],g0=ai(P12,P22-1),g1=ai(g0[0],g0[1]-h),B1=[g1[0]/h,g1[1]/h];
  const z=new Float64Array(a.length);let x=0,v=0;
  for(let n=0;n+1<a.length;n++){const u=-a[n],du=-a[n+1]-u,x1=P11*x+P12*v+g0[0]*u+B1[0]*du;v=P21*x+P22*v+g0[1]*u+B1[1]*du;x=x1;z[n+1]=x}
  return z;
}
globalThis.aksiYorulma={donum,rainflow,duzelt,omur,miner,del,sdof};
