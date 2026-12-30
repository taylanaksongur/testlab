const D=aksiDsp;
const OLC=()=>[['rms','RMS'],['ort','Ortalama'],['medyan','Medyan'],['std','Std sapma'],['var','Varyans'],['tepe','Tepe |x|'],['tt','Tepeden tepeye'],['crest','Crest factor'],['impulse','Impulse factor'],['clearance','Clearance factor'],['kurt','Kurtosis'],['skew','Skewness']];
const BOYUTSUZ=['crest','impulse','clearance','kurt','skew'];
const TANIM=()=>({rms:'RMS = √(Σx²/N).',ort:'Ortalama = Σx/N.',medyan:'Medyan: sıralı örneklerin ortancası.',std:'Std = √(Σ(x-m)²/N), m pencere ortalaması (N ile bölünür).',var:'Varyans = Σ(x-m)²/N.',
  tepe:'Tepe = en büyük |x|.',tt:'Tepeden tepeye = en büyük x - en küçük x.',crest:'Crest = tepe / RMS.',impulse:'Impulse = tepe / ortalama |x|.',clearance:'Clearance = tepe / (ortalama √|x|)².',
  kurt:'Kurtosis = m4/m2² (merkezi momentler; normal dağılımda 3, sinüste 1,5; 3 çıkarılmaz).',skew:'Skewness = m3/m2^1,5 (merkezi momentler).'});
aksiModul(()=>({
  id:'mhareket',ad:'Hareketli istatistik',grup:'istat',aciklama:'Kayan pencerede RMS, ortalama, medyan, std, tepe, crest, kurtosis ve diğerleri.',
  kontroller:[
    {id:'k',etiket:'Kanal',tur:'kanal'},
    {id:'m',etiket:'Ölçüt',tur:'select',secenekler:OLC()},
    {id:'w',etiket:'Pencere',tur:'number',def:'0.1',birim:'s'},
    {id:'ov',etiket:'Overlap',tur:'select',secenekler:[['0','%0'],['0.5','%50'],['0.75','%75'],['0.9','%90']],def:'0.5'},
    {id:'yer',etiket:'Zaman damgası',tur:'select',secenekler:[['orta','Pencere ortası'],['son','Pencere sonu (trailing)']]},
    {id:'ac',etiket:'AC (pencere ortalaması çıkarılır)',tur:'checkbox',def:true,goster:v=>['rms','tepe','crest','impulse','clearance'].includes(v.m)}
  ],
  async ciz(h){
    const v=h.v,c=v.k;if(!c)h.hata('Titreşim kanalı yok.');
    const s=await h.oku(c,{enAz:8}),L=Math.round(v.w*s.fs);
    if(!(L>=8&&L<=s.n))h.hata(`Pencere en az 8 örnek ve en çok seçim kadar olmalı (${f4(8*s.dt)} – ${f4(s.n*s.dt)} s).`);
    const hop=Math.max(1,Math.round(L*(1-v.ov))),M=Math.floor((s.n-L)/hop)+1;
    if(M>20000||v.m==='medyan'&&M*L>4e7)h.hata('Pencere sayısı çok yüksek: pencereyi büyütün, overlap\'i azaltın veya aralığı daraltın.');
    const t=new Float64Array(M),y=new Float64Array(M);let son=Date.now();
    for(let k=0;k<M;k++){const a=k*hop;y[k]=D.olcutler(s.x,a,a+L,v.ac,v.m==='medyan')[v.m];t[k]=s.t0+(a+(v.yer==='son'?L-1:(L-1)/2))*s.dt;if(Date.now()-son>80){await h.ilerle(k/M);son=Date.now()}}
    if(!y.some(Number.isFinite))h.hata('Bu ölçüt seçilen sinyalde tanımsız (sabit veya sıfır pencere; payda sıfır).');
    const u=BOYUTSUZ.includes(v.m)?'-':v.m==='var'?`(${c.unit})²`:c.unit,ad=OLC().find(q=>q[0]===v.m)[1],tum=D.olcutler(s.x,0,s.n,v.ac,true);
    h.grafik({cap:[TANIM()[v.m],`Pencere ${L} örnek (${f4(L*s.dt)} s), adım ${hop} örnek; zaman damgası ${v.yer==='son'?'pencere sonu':'pencere ortası'}. ${['rms','tepe','crest','impulse','clearance'].includes(v.m)?v.ac?'x: pencere ortalaması çıkarılmış sinyal.':'x: ham sinyal (DC dahil).':''} Tanımsız pencereler boş kalır.`],
      paneller:[{xl:'Zaman [s]',yl:`${ad} [${u}]`,h:320,seriler:[{x:t,y}]}]});
    h.csv(['Zaman [s]',`${ad} [${u}]`],Array.from(t,(q,i)=>[q,y[i]]));
    h.tablo(['Ölçüt (bütün seçim)','Değer','Birim'],OLC().map(([id,n])=>[n,tum[id],BOYUTSUZ.includes(id)?'-':id==='var'?`(${c.unit})²`:c.unit]));
  }
}));

aksiModul(()=>({
  id:'mdagilim',ad:'Histogram / kutu',grup:'istat',aciklama:'Genlik dağılımı (histogram) ve kutu grafiği.',
  kontroller:[
    {id:'gor',etiket:'Görünüm',tur:'select',secenekler:[['hist','Histogram'],['kutu','Kutu grafiği (seçili kanallar)']]},
    {id:'k',etiket:'Kanal',tur:'kanal',goster:v=>v.gor==='hist'},
    {id:'bin',etiket:'Bin sayısı',tur:'number',def:'100',goster:v=>v.gor==='hist'},
    {id:'y',etiket:'Dikey eksen',tur:'select',secenekler:[['say','Sayı'],['olas','Olasılık'],['yog','Olasılık yoğunluğu']],goster:v=>v.gor==='hist'}
  ],
  async ciz(h){
    const v=h.v;
    if(v.gor==='hist'){
      const c=v.k;if(!c)h.hata('Titreşim kanalı yok.');
      const s=await h.oku(c),o=D.olcutler(s.x,0,s.n,false,true),q=D.histogram(s.x,v.bin,o.min,o.max);
      const y=q.say.map(n=>v.y==='say'?n:v.y==='olas'?n/s.n:n/(s.n*q.w)),yl=v.y==='say'?'Örnek sayısı':v.y==='olas'?'Olasılık':`Olasılık yoğunluğu [1/(${c.unit})]`;
      h.grafik({cap:[`${s.n} örnek, ${v.bin} eşit genişlikte bin (genişlik ${f4(q.w)} ${c.unit}), en küçükten en büyüğe; son bin üst sınırı içerir.`,`Ortalama ${f4(o.ort)}, std ${f4(o.std)}, skewness ${f4(o.skew)}, kurtosis ${f4(o.kurt)} (normalde 3).`],
        paneller:[{xl:`Değer [${c.unit}]`,yl,h:320,seriler:[{cubuk:true,x0:q.x0,x1:q.x1,y}]}]});
      h.csv([`Alt sınır [${c.unit}]`,`Üst sınır [${c.unit}]`,yl],Array.from(y,(n,i)=>[q.x0[i],q.x1[i],n]));
      return;
    }
    const L=h.kanallar;if(!L.length)h.hata('Soldan en az bir titreşim kanalı seçin.');
    if(new Set(L.map(c=>c.unit)).size!==1)h.hata('Kutu grafiğinde bütün kanallar aynı birimde olmalı.');
    const K=[];for(const c of L){const s=await h.oku(c,{enCok:2**21});K.push(D.kutuOzet(s.x,c.name))}
    h.grafik({cap:['Kutu: Q1 – Q3, ortadaki çizgi medyan; yüzdelikler sıralı örnekler arasında doğrusal ara değerle. Bıyık: 1,5 × (Q3 - Q1) içinde kalan en uç örnek. Dışındakiler aykırı değerdir (çok sayıdaysa bir kısmı nokta olarak çizilir).'],
      paneller:[{yl:`[${L[0].unit}]`,h:340,kutular:K,xetiket:[]}]});
    const bas=['Kanal','En küçük','Alt bıyık','Q1','Medyan','Q3','Üst bıyık','En büyük','Aykırı sayısı','Örnek'],sat=K.map(k=>[k.ad,k.min,k.alt,k.q1,k.q2,k.q3,k.ust,k.max,k.aykiriSayi,k.n]);
    h.csv(bas,sat);h.tablo(bas,sat);
  }
}));

aksiModul(()=>({
  id:'mturev',ad:'Değişim hızı',grup:'istat',aciklama:'Sinyalin zamana göre türevi (birim/s).',
  kontroller:[
    {id:'k',etiket:'Kanal',tur:'kanal',filtre:'hepsi'},
    {id:'yon',etiket:'Yöntem',tur:'select',secenekler:[['merkez','Merkezi fark (süzme yok)'],['sg','Savitzky-Golay türevi']]},
    {id:'L',etiket:'Pencere (tek sayı)',tur:'number',def:'11',birim:'örnek',goster:v=>v.yon==='sg'},
    {id:'p',etiket:'Polinom derecesi',tur:'number',def:'3',goster:v=>v.yon==='sg'}
  ],
  async ciz(h){
    const v=h.v,c=v.k;if(!c)h.hata('Kanal yok.');
    const s=await h.oku(c,{enAz:3}),y=new Float64Array(s.n).fill(NaN);let tanim;
    if(v.yon==='sg'){const k=D.sgKatsayi(v.L,v.p,1,s.fs);if(s.n<v.L)h.hata('Seçim pencereden kısa.');y.set(D.merkezli(s.x,k));
      tanim=`Savitzky-Golay türevi: ortalanmış ${v.L} örneğe ${v.p}. derece polinom; ortadaki türev. Alçak geçiren süzme içerir; uçlarda ${(v.L-1)/2} örnek boş.`}
    else{for(let i=1;i<s.n-1;i++)y[i]=(s.x[i+1]-s.x[i-1])*s.fs/2;tanim='dx/dt = (x[n+1] - x[n-1]) / (2 dt). Süzme yok; yüksek frekanslı gürültü büyür. Frekans cevabı sin(2πf/fs)·fs olduğundan yüksek frekanslarda türev düşük okunur.'}
    const t=Float64Array.from({length:s.n},(_,i)=>s.t0+i*s.dt),u=`${c.unit}/s`;
    h.grafik({cap:[tanim],paneller:[{xl:'Zaman [s]',yl:`Sinyal [${c.unit}]`,h:130,seriler:[{x:t,y:s.x}]},{xl:'Zaman [s]',yl:`Değişim hızı [${u}]`,h:240,seriler:[{x:t,y}]}]});
    if(s.n<=10**6)h.csv(['Zaman [s]',`Sinyal [${c.unit}]`,`Değişim hızı [${u}]`],Array.from(t,(q,i)=>[q,s.x[i],y[i]]));
  }
}));

aksiModul(()=>({
  id:'mkorel',ad:'Korelasyon',grup:'istat',aciklama:'Otokorelasyon ve iki kanal arasında çapraz korelasyon.',
  kontroller:[
    {id:'x',etiket:'Kanal X',tur:'kanal'},
    {id:'y',etiket:'Kanal Y (aynı kanal: otokorelasyon)',tur:'kanal',sira:1},
    {id:'lag',etiket:'En büyük gecikme',tur:'number',def:'0.1',birim:'s'},
    {id:'tur',etiket:'Kestirim',tur:'select',secenekler:[['yanli','Standart (N ile bölünen)'],['ortak','Örtüşen bölümün Pearson katsayısı']]}
  ],
  async ciz(h){
    const v=h.v,a=v.x,b=v.y;if(!a||!b)h.hata('İki kanal seçin.');
    if(Math.abs(a.dt-b.dt)>a.dt*1e-9)h.hata('Örnekleme hızları aynı olmalı; yeniden örnekleme yapılmaz.');
    const A=await h.oku(a,{enCok:2**21}),B=await h.oku(b,{enCok:2**21});
    if(A.n!==B.n||Math.abs(A.t0-B.t0)>a.dt*1e-3)h.hata('Kanalların seçili aralıktaki örnekleri aynı zaman eksenine oturmuyor.');
    const K=Math.min(Math.round(v.lag*A.fs),Math.floor(A.n/2));if(!(K>=1))h.hata('En büyük gecikme en az 1 örnek olmalı.');
    const r=D.korelasyon(A.x,B.x,K,v.tur),oto=a===b,t=Float64Array.from(r,(_,i)=>(i-K)*A.dt);
    let m=-1;for(let i=oto?K:0;i<r.length;i++)if(Number.isFinite(r[i])&&(!oto||i>K&&r[i]>r[i-1]&&r[i]>=r[i+1])&&(m<0||Math.abs(r[i])>Math.abs(r[m])))m=i;
    const sonuc=m<0?'Sıfır dışında yerel tepe bulunmadı.':oto?`En büyük |r| olan sıfır dışı yerel tepe: r = ${f4(r[m])}, gecikme ${f4(t[m])} s (${m-K} örnek).`:`En büyük |r| = ${f4(r[m])}, gecikme ${f4(t[m])} s (${m-K} örnek).`;
    h.grafik({cap:[v.tur==='yanli'?'r(τ) = Σ (x[n]-x̄)(y[n+τ]-ȳ) / √(Σ(x-x̄)² Σ(y-ȳ)²); -1 ile 1 arasında. Gecikme büyüdükçe örtüşme azaldığı için değer küçülür.':'r(τ): her gecikmede yalnız örtüşen örneklerin Pearson korelasyon katsayısı.',
      'Pozitif gecikme: Y, X\'in gerisindedir (y[n+τ] ≈ x[n]). Korelasyon neden-sonuç göstermez.',sonuc],
      paneller:[{xl:'Gecikme τ [s]',yl:oto?'Otokorelasyon katsayısı':'Çapraz korelasyon katsayısı',h:320,ylim:[-1.05,1.05],seriler:[{x:t,y:r}],isaretler:m<0?[]:[{x:t[m],ad:`${f4(t[m])} s`}]}]});
    h.csv(['Gecikme [s]','Gecikme [örnek]','r'],Array.from(r,(q,i)=>[t[i],i-K,q]));
  }
}));
