const D=aksiDsp;
const BLOK=()=>[512,1024,2048,4096,8192,16384,32768,65536].map(n=>[String(n),String(n)]);
aksiModul(()=>({
  id:'moktav',ad:'Oktav bantları',grup:'frekans',aciklama:'1/1, 1/3, 1/6 ve 1/12 oktav bant RMS değerleri.',
  kontroller:[
    {id:'k',etiket:'Kanal',tur:'kanal'},
    {id:'b',etiket:'Bant',tur:'select',secenekler:[['1','1/1 oktav'],['3','1/3 oktav'],['6','1/6 oktav'],['12','1/12 oktav']],def:'3'},
    {id:'N',etiket:'FFT bloğu',tur:'select',secenekler:BLOK(),def:'8192'},
    {id:'y',etiket:'Dikey eksen',tur:'select',secenekler:[['rms','RMS (kanal birimi)'],['db','dB (referans: 1 kanal birimi)']]}
  ],
  async ciz(h){
    const v=h.v,c=v.k;if(!c)h.hata('Titreşim kanalı yok.');
    const N=+v.N,s=await h.oku(c,{enAz:N}),r=D.welch(s.x,s.fs,N,.5,'hann'),b=+v.b;
    const hepsi=D.oktavBantlari(b,r.df/2,s.fs/2),B=hepsi.filter(q=>q.f2-q.f1>=3*r.df);
    if(!B.length)h.hata('Bu FFT bloğuyla en az 3 FFT çizgisi genişliğinde bant yok; daha büyük blok seçin.');
    const rms=B.map(q=>Math.sqrt(D.bantGuc(r.p,r.df,q.f1,q.f2))),db=v.y==='db',y=rms.map(q=>db?q>0?20*Math.log10(q):NaN:q);
    if(!rms.some(q=>q>0))h.hata('Spektrum sıfır (sabit sinyal); grafik çizilmez.');
    const x0=B.map(q=>Math.log10(q.f1)),x1=B.map(q=>Math.log10(q.f2)),yl=db?`Bant RMS [dB, ref 1 ${c.unit}]`:`Bant RMS [${c.unit}]`,ad=q=>q>=1000?`${+(q/1000).toPrecision(3)}k`:String(+q.toPrecision(3));
    h.grafik({cap:[`1/${b} oktav. Merkez ve sınır frekansları 10 tabanlı dizi (G = 10^0,3; IEC 61260-1 tanımı). Bant değeri PSD'nin bant içinde integralidir (Hann, ${N} blok, %50 overlap, güç ortalaması); IEC 61260 filtre takımı veya ses seviyesi ölçümü değildir.`,
      `3 FFT çizgisinden (${f4(3*r.df)} Hz) dar veya Nyquist üstüne taşan bantlar gösterilmez (${hepsi.length-B.length} dar bant atlandı).`],
      paneller:[{xl:'Bant merkez frekansı [Hz]',yl,h:320,tabanYok:db,xlim:[x0[0],x1.at(-1)],xetiket:B.map(q=>[Math.log10(q.fm),ad(q.fm)]),seriler:[{cubuk:true,x0,x1,y}],
        okuma:x=>{const i=x0.findIndex((q,j)=>x>=q&&x<x1[j]);return i<0?'':`${f4(B[i].fm)} Hz (${f4(B[i].f1)} – ${f4(B[i].f2)} Hz): ${f4(y[i])} ${db?'dB':c.unit}`}}]});
    const bas=['Merkez [Hz]','Alt sınır [Hz]','Üst sınır [Hz]',yl],sat=B.map((q,i)=>[q.fm,q.f1,q.f2,y[i]]);h.csv(bas,sat);h.tablo(bas,sat);
  }
}));

aksiModul(()=>({
  id:'mcepstrum',ad:'Cepstrum',grup:'frekans',aciklama:'Gerçek ve güç cepstrumu: spektrumdaki eşit aralıklı yapılar.',
  kontroller:[
    {id:'k',etiket:'Kanal',tur:'kanal'},
    {id:'tur',etiket:'Cepstrum',tur:'select',secenekler:[['gercek','Gerçek (real)'],['guc','Güç (power)']]},
    {id:'N',etiket:'FFT bloğu',tur:'select',secenekler:BLOK(),def:'8192'},
    {id:'pn',etiket:'Pencere',tur:'select',secenekler:[['hann','Hann'],['rect','Rectangular'],['hamming','Hamming']]},
    {id:'q0',etiket:'En küçük quefrency',tur:'number',def:'1',birim:'ms'},
    {id:'q1',etiket:'En büyük quefrency',tur:'number',def:'',ipucu:'tümü',birim:'ms'}
  ],
  async ciz(h){
    const v=h.v,c=v.k;if(!c)h.hata('Titreşim kanalı yok.');
    const N=+v.N,s=await h.oku(c,{enAz:N}),r=D.kepstrum(s.x,N,v.pn==='rect'?0:.5,v.pn),enb=N/2/s.fs*1000,q0=v.q0,q1=Number.isFinite(v.q1)?Math.min(v.q1,enb):enb;
    const a=Math.max(1,Math.ceil(q0/1000*s.fs)),b=Math.floor(q1/1000*s.fs);
    if(!(q0>=0&&b>a+2))h.hata(`Quefrency aralığı geçersiz (0 – ${f4(enb)} ms).`);
    const q=Float64Array.from({length:b-a+1},(_,i)=>(a+i)/s.fs*1000),y=q.map((_,i)=>v.tur==='guc'?(2*r.c[a+i])**2:r.c[a+i]);
    const T=[];for(let i=1;i<y.length-1;i++)if(y[i]>0&&y[i]>=y[i-1]&&y[i]>y[i+1])T.push(i);T.sort((i,j)=>y[j]-y[i]);
    const yl=v.tur==='guc'?'Güç cepstrumu':'Gerçek cepstrum';
    h.grafik({cap:[v.tur==='guc'?'Güç cepstrumu = |IFFT(ln |X|²)|² (ln |X|² blok ortalaması).':'Gerçek cepstrum = IFFT(ln |X|) (ln |X| blok ortalaması).',
      `${r.M} blok, ${N} örnek, ${v.pn} penceresi; her blokta ortalama çıkarılır, DC çizgisine komşu değer konur. Quefrency q, frekansta 1/q aralıklı yapıya karşılık gelir (sinyalin kendi frekansı değildir).`,
      ...(r.taban?[`${r.taban} sıfıra yakın çizgi, logaritma için bloğun en büyüğünün 1e-12 katına yükseltildi.`]:[]),...(T.length?[`En yüksek tepe: q = ${f4(q[T[0]])} ms, 1/q = ${f4(1000/q[T[0]])} Hz.`]:[])],
      paneller:[{xl:'Quefrency [ms]',yl,h:320,seriler:[{x:q,y}],isaretler:T.length?[{x:q[T[0]],ad:`${f4(1000/q[T[0]])} Hz`}]:[]}]});
    h.csv(['Quefrency [ms]',yl],Array.from(q,(t,i)=>[t,y[i]]));
    h.tablo(['Quefrency [ms]','1/q [Hz]','Değer'],T.slice(0,8).map(i=>[q[i],1000/q[i],y[i]]));
  }
}));

aksiModul(()=>({
  id:'msk',ad:'Spectral kurtosis',grup:'frekans',aciklama:'Darbeli (impulsif) içeriğin hangi frekans bandında olduğu: spectral kurtosis ve kurtogram.',
  kontroller:[
    {id:'k',etiket:'Kanal',tur:'kanal'},
    {id:'gor',etiket:'Görünüm',tur:'select',secenekler:[['sk','Spectral kurtosis (STFT)'],['kg','Kurtogram (filtre bankası)']]},
    {id:'N',etiket:'FFT bloğu',tur:'select',secenekler:[['64','64'],['128','128'],['256','256'],...BLOK()],def:'256',goster:v=>v.gor==='sk'},
    {id:'ov',etiket:'Overlap',tur:'select',secenekler:[['0','%0'],['0.5','%50']],goster:v=>v.gor==='sk'},
    {id:'sm',etiket:'En yüksek seviye',tur:'select',secenekler:[2,3,4,5,6,7,8].map(n=>[String(n),String(n)]),def:'5',goster:v=>v.gor==='kg'}
  ],
  async ciz(h){
    const v=h.v,c=v.k;if(!c)h.hata('Titreşim kanalı yok.');
    const s=await h.oku(c,{enAz:512,enCok:2**21});
    if(v.gor==='sk'){
      const N=+v.N,r=D.spektralKurtosis(s.x,N,+v.ov,'hann'),f=Float64Array.from(r.sk,(_,i)=>i*s.fs/N);
      h.grafik({cap:[`SK(f) = (M+1)/(M-1) · (M Σ|X|⁴ / (Σ|X|²)² - 1) - 1; X: ${N} örneklik Hann pencereli STFT, M = ${r.M} blok, adım ${r.hop}.`,
        `Durağan Gauss gürültüsünde 0, sabit genlikli sinüste -1, seyrek darbelerde pozitif. Tek çizginin Gauss gürültüsündeki saçılımı yaklaşık ±${f4(Math.sqrt(4/r.M))} (1σ, örtüşmesiz blok). DC ve Nyquist yanındaki ikişer çizgi gösterilmez.`],
        paneller:[{xl:'Frekans [Hz]',yl:'Spectral kurtosis',h:320,seriler:[{x:f,y:r.sk}]}]});
      h.csv(['Frekans [Hz]','SK'],Array.from(f,(q,i)=>[q,r.sk[i]]));return;
    }
    const r=D.kurtogram(s.x,s.fs,+v.sm),S_=r.seviye,nx=2**(S_.length-1),satir=S_.map((l,k)=>Float64Array.from({length:nx},(_,i)=>l[Math.floor(i/nx*l.length)].k));
    let en=null,z1=0;S_.forEach((l,k)=>l.forEach(q=>{if(Number.isFinite(q.k)){z1=Math.max(z1,q.k);if(!en||q.k>en.k)en={...q,s:k}}}));
    const hucre=(x,y)=>{const k=Math.min(S_.length-1,Math.max(0,Math.floor(y))),l=S_[k],q=l[Math.min(l.length-1,Math.max(0,Math.floor(x/(s.fs/2)*l.length)))];return{k,q}};
    h.grafik({cap:['Kurtogram: seviye s\'de 0 – fs/2 aralığı 2^s eşit banda bölünür (FFT üzerinde ideal bant geçiren; Antoni\'nin hızlı kurtogram algoritması değildir). Renk: karmaşık zarf c için <|c|⁴> / <|c|²>² - 2.',
      `Gauss gürültüsünde 0, sabit sinüste -1. İlk ${r.n} örnek kullanıldı; iki uçtaki %2'lik bölüm yumuşatılıp hesaba katılmaz. Gücü toplamın 1e-10 katından az olan bant boş bırakılır. En yüksek değer ${f4(en.k)}: seviye ${en.s}, bant ${f4(en.f1)} – ${f4(en.f2)} Hz (merkez ${f4((en.f1+en.f2)/2)} Hz, genişlik ${f4(en.f2-en.f1)} Hz). Seçilen bant ${Math.round((en.f2-en.f1)*r.n*.96/s.fs)} bağımsız örnek içerir; az örnekte yüksek değer rastlantı olabilir.`],
      paneller:[{xl:'Bant merkez frekansı [Hz]',yl:'Seviye (bant genişliği fs/2^(s+1))',h:330,isi:{x0:0,x1:s.fs/2,y0:0,y1:S_.length,satir,z0:-1,z1:Math.max(1,z1),zl:'kurtosis'},
        okuma:(x,y)=>{const{k,q}=hucre(x,y);return`Seviye ${k}: ${f4(q.f1)} – ${f4(q.f2)} Hz, kurtosis ${f4(q.k)}`}}]});
    h.csv(['Seviye','Alt [Hz]','Üst [Hz]','Kurtosis'],S_.flatMap((l,k)=>l.map(q=>[k,q.f1,q.f2,q.k])));
  }
}));
