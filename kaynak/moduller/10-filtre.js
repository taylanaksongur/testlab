const D=aksiDsp;
const PENC=()=>[['rect','Rectangular'],['hann','Hann'],['hamming','Hamming'],['blackman','Blackman'],['bharris','Blackman-Harris (4 terim)'],['flattop','Flat-top'],['kaiser','Kaiser']];
const bantli=t=>t==='bp'||t==='bs',frek=t=>t==='lp'||t==='hp'||bantli(t);
aksiModul(()=>({
  id:'mfiltre',ad:'Filtreler',grup:'filtre',aciklama:'Butterworth, FIR, hareketli ortalama, medyan ve Savitzky-Golay; cevap grafikleri ve önce/sonra.',
  kontroller:[
    {id:'k',etiket:'Kanal',tur:'kanal'},
    {id:'tip',etiket:'Filtre',tur:'select',secenekler:[['lp','Alçak geçiren'],['hp','Yüksek geçiren'],['bp','Bant geçiren'],['bs','Bant durduran'],['notch','Notch (çentik)'],['ma','Hareketli ortalama'],['med','Hareketli medyan'],['sg','Savitzky-Golay']]},
    {id:'yontem',etiket:'Yöntem',tur:'select',secenekler:[['butter','Butterworth (IIR)'],['fir','FIR (pencereli sinc)']],goster:v=>frek(v.tip)},
    {id:'f1',etiket:'Kesim / alt kesim',tur:'number',def:'100',birim:'Hz',goster:v=>frek(v.tip)},
    {id:'f2',etiket:'Üst kesim',tur:'number',def:'500',birim:'Hz',goster:v=>bantli(v.tip)},
    {id:'f0',etiket:'Merkez frekansı',tur:'number',def:'50',birim:'Hz',goster:v=>v.tip==='notch'},
    {id:'q',etiket:'Q (f0 / bant genişliği)',tur:'number',def:'30',goster:v=>v.tip==='notch'},
    {id:'n',etiket:'Derece',tur:'number',def:'4',goster:v=>frek(v.tip)&&v.yontem==='butter'},
    {id:'taps',etiket:'FIR uzunluğu (tek sayı)',tur:'number',def:'201',goster:v=>frek(v.tip)&&v.yontem==='fir'},
    {id:'fp',etiket:'FIR penceresi',tur:'select',secenekler:[['hamming','Hamming'],['hann','Hann'],['blackman','Blackman'],['kaiser','Kaiser']],goster:v=>frek(v.tip)&&v.yontem==='fir'},
    {id:'beta',etiket:'Kaiser β',tur:'number',def:'8.6',goster:v=>frek(v.tip)&&v.yontem==='fir'&&v.fp==='kaiser'},
    {id:'yon',etiket:'Uygulama',tur:'select',secenekler:[['sifir','Sıfır faz (ileri-geri)'],['nedensel','Nedensel (tek yön)']],goster:v=>frek(v.tip)&&v.yontem==='butter'||v.tip==='notch'},
    {id:'L',etiket:'Pencere (tek sayı)',tur:'number',def:'11',birim:'örnek',goster:v=>v.tip==='ma'||v.tip==='med'||v.tip==='sg'},
    {id:'p',etiket:'Polinom derecesi',tur:'number',def:'3',goster:v=>v.tip==='sg'},
    {id:'gor',etiket:'Görünüm',tur:'select',secenekler:[['once','Önce / sonra'],['cevap','Filtre cevabı (genlik, faz, dürtü)']]}
  ],
  async ciz(h){
    const v=h.v,c=v.k;if(!c)h.hata('Titreşim kanalı yok.');
    const fs=1/c.dt,nyq=fs/2;
    // filtre tasarımı: H(f) karmaşık, uygula(x) -> {y, kenar}
    let H=null,dürtü=null,uygula,sifir=true,tanim;
    const tek=(L,ad)=>{if(!(Number.isInteger(L)&&L>=3&&L%2===1&&L<=100001))h.hata('Pencere 3 ile 100001 arasında tek sayı olmalı.');return L};
    const merkez=k=>x=>({y:D.merkezli(x,k),kenar:(k.length-1)/2});
    if(v.tip==='notch'||frek(v.tip)&&v.yontem==='butter'){
      const sos=v.tip==='notch'?D.notch(fs,v.f0,v.q):D.butter(v.tip,v.n,fs,v.f1,v.f2);
      sifir=v.yon!=='nedensel';const Nd=D.gecici(sos,.01),uzun=Math.min(2**16,D.gecici(sos,1e-4)+8);
      H=f=>{const z=D.sosH(sos,f,fs);return sifir?[z[0]*z[0]+z[1]*z[1],0]:z};
      if(sifir){const x=new Float64Array(2*uzun+1);x[uzun]=1;const y=D.sosfilt(sos,x);y.reverse();const z=D.sosfilt(sos,y);z.reverse();dürtü={y:z,ilk:-uzun}}
      else{const x=new Float64Array(uzun);x[0]=1;dürtü={y:D.sosfilt(sos,x),ilk:0}}
      uygula=x=>{const kenar=Nd;if((sifir?2:1)*kenar>=x.length)h.hata(`Seçim filtrenin geçici rejiminden kısa: en az ${(sifir?2:1)*kenar+1} örnek gerekir.`);
        const y=sifir?D.filtfilt(sos,x):D.sosfilt(sos,x);y.fill(NaN,0,kenar);if(sifir)y.fill(NaN,x.length-kenar);return{y,kenar}};
      tanim=[v.tip==='notch'?`Notch: ikinci derece IIR, merkez ${f4(v.f0)} Hz, Q ${f4(v.q)}; tek geçişte -3 dB bant genişliği ${f4(v.f0/v.q)} Hz.`
          :`Butterworth ${v.tip.toUpperCase()}, derece ${v.n}, bilineer dönüşüm (kesim frekansında ön çarpıtma); tek geçişte kesimde -3 dB.`,
        sifir?'Sıfır faz: ileri ve geri süzme (tek uzantılı uç doldurma). Etkin genlik tek geçişin karesidir (kesimde -6 dB), etkin derece iki katıdır.':'Nedensel: tek yönde süzme, başlangıç durumu sıfır; faz kayması vardır.'];
    }else if(frek(v.tip)){
      const k=D.fir(v.tip,v.taps,fs,v.f1,v.f2,v.fp,v.beta);H=f=>{const z=D.firH(k,f,fs);return[Math.hypot(...z),0]};dürtü={y:k,ilk:-(k.length-1)/2};uygula=merkez(k);
      tanim=[`FIR: pencereli sinc, ${k.length} katsayı, ${v.fp} penceresi. Doğrusal fazlıdır; (N-1)/2 = ${(k.length-1)/2} örneklik gecikme giderildiği için faz 0 gösterilir, genlik |H(f)| (tek geçiş).`];
    }else if(v.tip==='ma'){
      const L=tek(v.L),k=new Float64Array(L).fill(1/L);H=f=>[f?Math.abs(Math.sin(Math.PI*f*L/fs)/(L*Math.sin(Math.PI*f/fs))):1,0];dürtü={y:k,ilk:-(L-1)/2};uygula=merkez(k);
      tanim=[`Hareketli ortalama: ortalanmış ${L} örnek (${f4(L/fs)} s). |H(f)| = |sin(πfL/fs) / (L sin(πf/fs))|; ilk sıfır ${f4(fs/L)} Hz.`];
    }else if(v.tip==='sg'){
      const L=tek(v.L),k=D.sgKatsayi(L,v.p);H=f=>[Math.hypot(...D.firH(k,f,fs)),0];dürtü={y:k,ilk:-(L-1)/2};uygula=merkez(k);
      tanim=[`Savitzky-Golay: ortalanmış ${L} örneğe ${v.p}. derece en küçük kareler polinomu; ortadaki değer alınır.`];
    }else{
      const L=tek(v.L);uygula=x=>({y:D.hareketliMedyan(x,L),kenar:(L-1)/2});
      tanim=[`Hareketli medyan: ortalanmış ${L} örneğin (${f4(L/fs)} s) ortancası.`];
    }
    if(v.gor==='cevap'){
      if(!H)h.hata('Medyan filtresi doğrusal değildir: frekans, faz ve dürtü cevabı tanımlı değildir. Önce / sonra görünümünü kullanın.');
      const K=2000,f=Float64Array.from({length:K+1},(_,i)=>i*nyq/K),db=new Float64Array(K+1),faz=new Float64Array(K+1);let once=0,ek=0;
      for(let i=0;i<=K;i++){const z=H(f[i]),m=Math.hypot(z[0],z[1]);db[i]=m>1e-8?20*Math.log10(m):NaN;
        if(m>1e-8){let p=Math.atan2(z[1],z[0])*180/Math.PI+ek;while(p-once>180){p-=360;ek-=360}while(p-once<-180){p+=360;ek+=360}faz[i]=once=p}else faz[i]=NaN}
      const n=dürtü.y.length,x=Float64Array.from({length:n},(_,i)=>(i+dürtü.ilk)/fs);
      h.grafik({cap:[...tanim,`Örnekleme ${f4(fs)} Hz. Genlik = 20 log10 |H|; -160 dB altı çizilmez.`],paneller:[
        {xl:'Frekans [Hz]',yl:'Genlik [dB]',h:200,ylim:[Math.max(-120,Math.floor(db.reduce((a,b)=>Number.isFinite(b)?Math.min(a,b):a,0))-3),5],seriler:[{x:f,y:db}]},
        {xl:'Frekans [Hz]',yl:'Faz [°]',h:120,seriler:[{x:f,y:faz}]},
        {xl:'Zaman [s]',yl:'Dürtü cevabı',h:140,seriler:[{x,y:dürtü.y}]}]});
      h.csv(['Frekans [Hz]','Genlik [dB]','Faz [°]'],Array.from(f,(q,i)=>[q,db[i],faz[i]]));
      return;
    }
    const s=await h.oku(c,{enAz:16}),r=uygula(s.x),y=r.y,t=Float64Array.from({length:s.n},(_,i)=>s.t0+i*s.dt);
    await h.ilerle(.6);
    // spektrum karşılaştırması: iki sinyalin aynı (geçerli) bölümü
    let a=0,b=s.n;while(a<b&&!Number.isFinite(y[a]))a++;while(b>a&&!Number.isFinite(y[b-1]))b--;
    if(b-a<16)h.hata('Kenar etkisi atılınca geriye yeterli örnek kalmıyor; aralığı uzatın.');
    const N=Math.min(D.taban2(b-a),8192),A=D.welch(s.x.subarray(a,b),fs,N,.5,'hann'),B=D.welch(y.subarray(a,b),fs,N,.5,'hann'),f=Float64Array.from(A.genlik,(_,i)=>i*A.df);
    h.grafik({cap:[...tanim,`Her iki uçta ${r.kenar} örnek (${f4(r.kenar/fs)} s) kenar etkisi nedeniyle boş bırakılır${sifir?'':' (nedensel filtrede yalnız başta)'}.`,`Spektrum: 0-tepe genlik, Hann, ${N} örneklik blok, %50 overlap, güç ortalaması; iki sinyalde aynı bölüm.`],paneller:[
      {xl:'Zaman [s]',yl:`Sinyal [${c.unit}]`,h:200,seriler:[{ad:'Önce',x:t,y:s.x},{ad:'Sonra',x:t,y}]},
      {xl:'Frekans [Hz]',yl:`Genlik 0-tepe [${c.unit}]`,h:190,seriler:[{ad:'Önce',x:f,y:A.genlik},{ad:'Sonra',x:f,y:B.genlik}]}]});
    if(s.n<=10**6)h.csv(['Zaman [s]',`Önce [${c.unit}]`,`Sonra [${c.unit}]`],Array.from(t,(q,i)=>[q,s.x[i],y[i]]));else h.not('1 milyondan uzun seçimde zaman CSV\'si verilmez; aralığı daraltın.');
  }
}));

aksiModul(()=>({
  id:'mpencere',ad:'Pencere / ASD',grup:'filtre',aciklama:'Seçilen pencere ile genlik spektrumu, PSD ve ASD.',
  kontroller:[
    {id:'k',etiket:'Kanal',tur:'kanal'},
    {id:'tur',etiket:'Büyüklük',tur:'select',secenekler:[['asd','ASD (birim/√Hz)'],['psd','PSD (birim²/Hz)'],['amp','Genlik spektrumu (0-tepe)']]},
    {id:'pn',etiket:'Pencere',tur:'select',secenekler:PENC(),def:'hann'},
    {id:'beta',etiket:'Kaiser β',tur:'number',def:'8.6',goster:v=>v.pn==='kaiser'},
    {id:'N',etiket:'FFT bloğu',tur:'select',secenekler:[512,1024,2048,4096,8192,16384,32768,65536].map(n=>[String(n),String(n)]),def:'4096'},
    {id:'ov',etiket:'Overlap',tur:'select',secenekler:[['0','%0'],['0.5','%50'],['0.75','%75']],def:'0.5'},
    {id:'av',etiket:'Blokları birleştir',tur:'select',secenekler:[['p','Güç ortalaması'],['mx','En yüksek (peak hold)']],goster:v=>v.tur==='amp'},
    {id:'log',etiket:'Logaritmik',tur:'checkbox',def:true}
  ],
  async ciz(h){
    const v=h.v,c=v.k;if(!c)h.hata('Titreşim kanalı yok.');
    const N=+v.N,s=await h.oku(c,{enAz:N}),r=D.welch(s.x,s.fs,N,+v.ov,v.pn,v.beta);await h.ilerle(.8);
    const y=v.tur==='psd'?r.p:v.tur==='asd'?r.p.map(Math.sqrt):v.av==='mx'?r.tepe:r.genlik,f=Float64Array.from(y,(_,i)=>i*r.df),u=c.unit||'birim';
    let mx=0;for(let i=1;i<y.length;i++)mx=Math.max(mx,y[i]);if(!(mx>0))h.hata('Spektrum sıfır (sabit sinyal); grafik çizilmez.');
    const cz=v.log?y.map(q=>q>mx*1e-12?Math.log10(q):NaN):y,yl=v.tur==='psd'?`PSD [(${u})²/Hz]`:v.tur==='asd'?`ASD [(${u})/√Hz]`:`Genlik 0-tepe [${u}]`;
    let t=0;for(let i=1;i<r.p.length;i++)t+=r.p[i]*r.df;
    h.grafik({cap:[`Pencere ${v.pn}: coherent gain ${f4(r.cg)}, ENBW ${f4(r.enbw)} çizgi = ${f4(r.enbw*r.df)} Hz. Çözünürlük ${f4(r.df)} Hz, ${r.M} blok; her blokta ortalama çıkarılır.`,
      v.tur==='amp'?`Genlik = |X| / Σw, DC ve Nyquist dışında 2 ile çarpılır. ${v.av==='mx'?'Blokların en yükseği.':'Blok güçlerinin ortalamasının karekökü.'} Çizgi merkezindeki sinüs için genliği verir.`
        :`Tek taraflı PSD = 2 |X|² / (fs Σw²) (DC ve Nyquist 2 ile çarpılmaz), blok ortalaması. ASD = √PSD. DC hariç toplam: RMS ${f4(Math.sqrt(t))} ${u}.`,
      ...(r.kullanilan<s.n?[`Sondaki ${s.n-r.kullanilan} örnek tam blok oluşturmadığı için kullanılmadı.`]:[])],
      paneller:[{xl:'Frekans [Hz]',yl,ylog:v.log,h:340,seriler:[{x:f,y:cz}]}]});
    h.csv(['Frekans [Hz]',yl],Array.from(f,(q,i)=>[q,y[i]]));
  }
}));
