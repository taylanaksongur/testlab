const D=aksiDsp;
aksiModul(()=>({
  id:'mcwt',ad:'CWT (Morlet)',grup:'zf',aciklama:'Sürekli dalgacık dönüşümü: genlik scalogramı ve etki konisi.',
  kontroller:[
    {id:'k',etiket:'Kanal',tur:'kanal'},
    {id:'f0',etiket:'En düşük frekans',tur:'number',def:'10',birim:'Hz'},
    {id:'f1',etiket:'En yüksek frekans',tur:'number',def:'',ipucu:'0.3 fs',birim:'Hz'},
    {id:'nf',etiket:'Ölçek sayısı',tur:'select',secenekler:[['32','32'],['64','64'],['128','128']],def:'64'}
  ],
  async ciz(h){
    const v=h.v,c=v.k;if(!c)h.hata('Titreşim kanalı yok.');
    const s=await h.oku(c,{enAz:64,enCok:2**18}),f0=v.f0,sinir=s.fs/2*6/9,f1=Number.isFinite(v.f1)?v.f1:Math.min(sinir,.3*s.fs),T=s.n*s.dt;
    if(!(f0>0&&f1>f0&&f1<=sinir*1.0000001))h.hata(`Frekans aralığı 0 ile ${f4(sinir)} Hz arasında ve alt sınır üstten küçük olmalı.`);
    if(2*D.cwtKoni(f0)>=T)h.hata(`En düşük frekans bu seçim için çok düşük: bütün kayıt kenar etkisinde kalır. En az ${f4(D.cwtKoni(1)*2/T)} Hz seçin veya aralığı uzatın.`);
    const nf=+v.nf,l0=Math.log10(f0),l1=Math.log10(f1),adim=(l1-l0)/(nf-1),F=Array.from({length:nf},(_,i)=>10**(l0+i*adim));
    await h.ilerle(.1);const r=D.cwt(s.x,s.fs,F);await h.ilerle(.9);
    let z=0;r.satir.forEach((sat,i)=>{const k=D.cwtKoni(F[i]);for(let j=0;j<r.nc;j++){const t=(j+.5)*T/r.nc;if(t>=k&&t<=T-k&&sat[j]>z)z=sat[j]}});
    if(!(z>0))h.hata('Katsayılar sıfır (sabit sinyal); grafik çizilmez.');
    const y0=l0-adim/2,y1=l1+adim/2;
    h.grafik({cap:['Morlet (ω0 = 6) sürekli dalgacık dönüşümü. Genlik normalizasyonu: satır frekansı f = 6/(2πs) olan A genlikli sinüs |W| = A okunur; renk |W|.',
      'Karartılan bölge etki konisidir (kenardan √2·s saniye, s ölçek): oradaki değerler kayıt ucundan etkilenir ve güvenilmez. Her sütun o zaman diliminin en büyüğüdür; ortalama çıkarılmıştır.'],
      paneller:[{xl:'Zaman [s]',yl:'Frekans [Hz] (logaritmik)',h:360,ylog:true,isi:{x0:s.t0,x1:s.t0+T,y0,y1,satir:r.satir,z0:0,z1:z,zl:`|W| [${c.unit}]`,koni:y=>{const k=D.cwtKoni(10**y);return[s.t0+k,s.t0+T-k]}},
        okuma:(t,y)=>{const i=Math.min(nf-1,Math.max(0,Math.round((y-l0)/adim))),j=Math.min(r.nc-1,Math.max(0,Math.floor((t-s.t0)/T*r.nc))),k=D.cwtKoni(F[i]);return`${f4(t)} s, ${f4(F[i])} Hz: ${f4(r.satir[i][j])} ${c.unit}`+(t<s.t0+k||t>s.t0+T-k?' (etki konisi dışında, güvenilmez)':'')}}]});
    if(r.nc*nf<=10**6)h.csv(['Zaman [s]','Frekans [Hz]',`|W| [${c.unit}]`,'Koni içinde'],r.satir.flatMap((sat,i)=>{const k=D.cwtKoni(F[i]);return Array.from(sat,(w,j)=>{const t=(j+.5)*T/r.nc;return[s.t0+t,F[i],w,t>=k&&t<=T-k?1:0]})}));
  }
}));

aksiModul(()=>({
  id:'mdwt',ad:'DWT',grup:'zf',aciklama:'Ayrık dalgacık ayrıştırması: yaklaşım ve detay bileşenleri.',
  kontroller:[
    {id:'k',etiket:'Kanal',tur:'kanal'},
    {id:'w',etiket:'Dalgacık',tur:'select',secenekler:[['db1','Haar (db1)'],['db2','Daubechies db2'],['db4','Daubechies db4']],def:'db4'},
    {id:'L',etiket:'Seviye',tur:'select',secenekler:[1,2,3,4,5,6,7,8].map(n=>[String(n),String(n)]),def:'4'}
  ],
  async ciz(h){
    const v=h.v,c=v.k;if(!c)h.hata('Titreşim kanalı yok.');
    const s=await h.oku(c,{enCok:2**20}),L=+v.L,q=D.dwt(s.x,v.w,L),t=Float64Array.from({length:q.n},(_,i)=>s.t0+i*s.dt);
    let top=0;for(let i=0;i<q.n;i++)top+=s.x[i]**2;
    const kat=k=>{let e=0;for(const x of k)e+=x*x;return top?100*e/top:NaN};
    const parca=[{ad:`A${L}`,f:[0,s.fs/2**(L+1)],y:D.idwt(q,v.w,'A'),e:kat(q.A)}];for(let j=L;j>=1;j--)parca.push({ad:`D${j}`,f:[s.fs/2**(j+1),s.fs/2**j],y:D.idwt(q,v.w,j),e:kat(q.D[j-1])});
    await h.ilerle(.8);
    h.grafik({cap:[`${v.w} dalgacığı, ${L} seviye, periyodik uzatma (baş ve son birbirine bağlanır: uçlarda yapay sıçrama olabilir). Her panel, yalnız o katsayılardan sinyal uzayında yeniden kurulan bileşendir; hepsinin toplamı sinyale eşittir.`,
      `Frekans aralıkları yaklaşıktır (ideal yarım bant değildir). Yüzde: katsayı enerjisi / sinyal enerjisi. ${s.n>q.n?`Sondaki ${s.n-q.n} örnek 2^${L} katı olmadığı için atıldı.`:''}`],
      paneller:[{xl:'Zaman [s]',yl:`Sinyal [${c.unit}]`,h:100,seriler:[{x:t,y:s.x.subarray(0,q.n)}]},...parca.map(p=>({xl:'Zaman [s]',yl:`${p.ad}: ${f4(p.f[0])} – ${f4(p.f[1])} Hz, %${f4(p.e)} [${c.unit}]`,h:90,seriler:[{x:t,y:p.y}]}))]});
    h.tablo(['Bileşen','Alt [Hz]','Üst [Hz]','Enerji %','Katsayı sayısı'],parca.map(p=>[p.ad,p.f[0],p.f[1],p.e,p.ad[0]==='A'?q.A.length:q.D[+p.ad.slice(1)-1].length]));
    h.csv(['Bileşen','Sıra','Katsayı'],[...q.A].map((x,i)=>[`A${L}`,i,x]).concat(...q.D.map((d,j)=>[...d].map((x,i)=>[`D${j+1}`,i,x]))));
  }
}));

aksiModul(()=>({
  id:'mtsa',ad:'TSA / artık',grup:'zf',aciklama:'Devirle senkron zaman ortalaması (TSA) ve artık sinyal.',
  kontroller:[
    {id:'k',etiket:'Kanal',tur:'kanal'},
    {id:'ref',etiket:'Devir referansı',tur:'select',def:()=>S.ch.some(c=>/keyphasor|tach|1ppr/i.test(c.name))||!S.ch.some(c=>c.spd)?'tach':'rpm',secenekler:[['tach','Tach / keyphasor kanalı (devirde 1 darbe)'],['rpm','Devir kanalı (rpm)'],['sabit','Sabit devir']]},
    {id:'tach',etiket:'Tach kanalı',tur:'kanal',tercih:/keyphasor|tach|1ppr/i,goster:v=>v.ref==='tach'},
    {id:'esik',etiket:'Yükselen eşik',tur:'number',def:'2.5',goster:v=>v.ref==='tach'},
    {id:'hist',etiket:'Histerezis',tur:'number',def:'0.5',goster:v=>v.ref==='tach'},
    {id:'dk',etiket:'Devir kanalı',tur:'kanal',filtre:'devir',goster:v=>v.ref==='rpm'},
    {id:'rpm',etiket:'Sabit devir',tur:'number',def:'',birim:'rpm',goster:v=>v.ref==='sabit'},
    {id:'M',etiket:'Devir başına nokta',tur:'select',secenekler:[64,128,256,512,1024,2048].map(n=>[String(n),String(n)]),def:'256'}
  ],
  async ciz(h){
    const v=h.v,c=v.k;if(!c)h.hata('Titreşim kanalı yok.');
    const s=await h.oku(c,{enCok:2**22}),kenar=[];let kaynak;
    if(v.ref==='tach'){
      const k=v.tach;if(!k||k===c)h.hata('Titreşim kanalından farklı bir tach kanalı seçin.');
      const q=await h.oku(k,{enCok:2**22});for(const t of tachEdges(q.x,q.t0,q.dt,v.esik,v.hist))kenar.push(t-s.t0);
      if(kenar.length<11)h.hata(`Tach kanalında ${kenar.length} yükselen kenar bulundu; en az 11 gerekir. Eşik ve histerezisi kontrol edin.`);
      kaynak=`Tetik: ${k.name}, eşik ${f4(v.esik)}, histerezis ${f4(v.hist)}; devirde 1 darbe varsayılır.`;
    }else if(v.ref==='rpm'){
      const k=v.dk;if(!k)h.hata('Devir kanalı yok.');await need(k);
      const a=Math.max(0,Math.floor((s.t0-k.t0)/k.dt)-1),b=Math.min(k.n,Math.ceil((s.t0+s.n*s.dt-k.t0)/k.dt)+2);
      if(!(b-a>=2)||k.t0+a*k.dt>s.t0+k.dt||k.t0+(b-1)*k.dt<s.t0+(s.n-1)*s.dt-k.dt)h.hata('Devir kanalı seçili aralığı tam kapsamıyor.');
      const r=await read(k,a,b),rpm=t=>{const x=Math.min(b-a-1,Math.max(0,(t-k.t0)/k.dt-a)),j=Math.floor(x),d=x-j;return(r[j]*(1-d)+r[Math.min(j+1,b-a-1)]*d)*k.spd};
      let faz=0,sonraki=0,once=rpm(s.t0)/60;if(!(once>0))h.hata('Devir sıfır veya negatif.');
      for(let i=1;i<s.n;i++){const f=rpm(s.t0+i*s.dt)/60;if(!(f>0))h.hata('Seçim boyunca pozitif devir gerekir.');const d=(once+f)/2*s.dt;while(sonraki<=faz+d){kenar.push((i-1+(sonraki-faz)/d)*s.dt);sonraki++}faz+=d;once=f}
      kaynak=`Devir başlangıçları ${k.name} kanalının integralinden; başlangıç açısı keyfidir. Devir kanalındaki küçük hata zamanla faz kaymasına ve TSA genliğinin düşmesine yol açar.`;
    }else{
      if(!(v.rpm>0))h.hata('Sabit devir girin (rpm).');if(!(v.rpm/60*4<s.fs))h.hata(`Devir çok yüksek: bir devirde en az 4 örnek gerekir (en çok ${f4(s.fs*15)} rpm).`);for(let i=0;i*60/v.rpm<=(s.n-1)*s.dt;i++)kenar.push(i*60/v.rpm);
      kaynak=`Sabit ${f4(v.rpm)} rpm varsayıldı; gerçek devir farklıysa TSA genliği düşer. Başlangıç açısı keyfidir.`;
    }
    await h.ilerle(.4);
    const M=+v.M,r=D.tsa(s.x,s.fs,kenar,M),rpm=r.sure.map(T=>60/T),enK=Math.min(...rpm),enB=Math.max(...rpm);
    await h.ilerle(.8);
    const aci=Float64Array.from({length:M},(_,i)=>i*360/M),re=Float64Array.from(r.ortalama),im=new Float64Array(M);fft(re,im);
    // M nokta, fs ve devir: anti-alias süzgecinin altında kalan en yüksek EO
    const eoMax=Math.floor(Math.min(.42*M,.42*s.fs*60/enB)),eo=Float64Array.from({length:eoMax+1},(_,i)=>i),gen=eo.map(i=>Math.hypot(re[i],im[i])*(i?2:1)/M);
    const dv=Float64Array.from({length:r.artik.length},(_,i)=>i/M),o=D.olcutler(r.artik,0,r.artik.length,true,false),to=D.olcutler(r.ortalama,0,M,true,false);
    h.grafik({cap:[kaynak,`${r.n} tam devir, ${f4(enK)} – ${f4(enB)} rpm. Her devir ${M} eşit açıya yeniden örneklenir (devir içinde hız sabit kabul edilir, bant sınırlı sinc) ve ortalanır; devirle senkron olmayan bileşen yaklaşık 1/√${r.n} katına iner.`,
      'Artık = açısal örneklenmiş sinyal - TSA (dişli kavrama harmonikleri ayrıca çıkarılmaz).'],paneller:[
      {xl:'Açı [°]',yl:`TSA [${c.unit}]  RMS ${f4(to.rms)}`,h:170,seriler:[{x:aci,y:r.ortalama}]},
      {xl:'Order [EO]',yl:`TSA order genliği 0-tepe [${c.unit}]`,h:150,seriler:[{cubuk:true,x0:eo.map(i=>i-.4),x1:eo.map(i=>i+.4),y:gen}]},
      {xl:'Devir sayısı',yl:`Artık [${c.unit}]  RMS ${f4(o.rms)}, kurtosis ${f4(o.kurt)}`,h:170,seriler:[{x:dv,y:r.artik}]}]});
    h.tablo(['Büyüklük','Değer'],[['Devir sayısı',r.n],[`TSA RMS [${c.unit}]`,to.rms],[`Artık RMS [${c.unit}]`,o.rms],['Artık kurtosis',o.kurt],['Artık crest factor',o.crest],['En düşük rpm',enK],['En yüksek rpm',enB]]);
    h.csv(['Açı [°]',`TSA [${c.unit}]`],Array.from(aci,(q,i)=>[q,r.ortalama[i]]));
  }
}));
