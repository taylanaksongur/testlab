// Rainflow, S-N/Miner, FDS ve hasar eşdeğer yükü. Hesaplar _yorulma.js içindedir.
const Y=aksiYorulma,MT=aksiModal;
const GRUP=()=>'12 · ŞOK VE YORULMA';
const num=(id,etiket,def='',ek={})=>({id,etiket,tur:'number',def,...ek});
// birim -> MPa çarpanı veya gerinim çarpanı (boyutsuz)
function gerilmeBirim(u){
  const t=String(u||'').trim().replace(/\s+/g,'').replace('µ','u').replace('μ','u');
  const s={MPa:1,mpa:1,'N/mm²':1,'N/mm2':1,GPa:1000,kPa:.001,Pa:1e-6}[t];if(s)return{s};
  const g={ue:1e-6,uE:1e-6,'uε':1e-6,ustrain:1e-6,microstrain:1e-6,'um/m':1e-6,strain:1,'m/m':1}[t];return g?{g}:{};
}
const GIRDI=()=>[{id:'k',etiket:'Kanal',tur:'kanal',filtre:'hepsi'},
  num('tk','Transfer katsayısı','',{birim:'MPa / birim',ipucu:'gerilme kanalı: boş'}),num('E','Elastisite modülü (gerinim kanalı)','',{birim:'GPa'}),
  num('of','Statik ortalama gerilme ekle','0',{birim:'MPa'}),num('es','Küçük çevrim eşiği (aralık)','0',{birim:'MPa'})];
// Seçili aralık -> gerilme dizisi [MPa] ve açıklaması. İvme/hız vb. kanal transfer katsayısı olmadan kabul edilmez.
async function gerilme(h){
  const v=h.v,c=v.k;if(!c)h.hata('Kanal yok.');
  const b=gerilmeBirim(c.unit);let k,aciklama;
  if(Number.isFinite(v.tk)){if(!(v.tk>0))h.hata('Transfer katsayısı pozitif olmalı.');k=v.tk;aciklama=`Gerilme = ${f4(k)} MPa/(${c.unit}) × ölçüm: KULLANICININ transfer katsayısı. Sabit (frekanstan bağımsız) katsayı yalnız doğrulandığı frekans bandı ve konum için geçerlidir; rezonansta geçersizdir.`}
  else if(b.s){k=b.s;aciklama=`Gerilme doğrudan ölçülen kanaldan (${c.unit} → MPa). Kanalın basınç değil gerilme olduğunu kullanıcı doğrulamalıdır.`}
  else if(b.g){if(!(v.E>0))h.hata('Gerinim kanalı: elastisite modülü E (GPa) girin.');k=b.g*v.E*1000;aciklama=`Gerilme = E·ε, E = ${f4(v.E)} GPa (tek eksenli, doğrusal elastik varsayım).`}
  else h.hata(`Yorulma için gerilme veya gerinim gerekir. "${c.unit}" birimli kanaldan (ör. ham ivme) ömür veya hasar hesaplanmaz; doğrulanmış bir transfer katsayısı (MPa / ${c.unit}) girin.`);
  const s=await h.oku(c,{enAz:3,enCok:2**22}),of=Number.isFinite(v.of)?v.of:0,x=Float64Array.from(s.x,q=>q*k+of),es=Number.isFinite(v.es)&&v.es>0?v.es:0;
  return{x,s,c,es,aciklama:aciklama+(of?` Ortalamaya ${f4(of)} MPa eklendi.`:'')+(es?` ${f4(es)} MPa'dan küçük geri dönüşler sayılmadı.`:' Bütün geri dönüşler (gürültü dahil) sayıldı.')};
}
const say=c=>Y.rainflow(c.v,c.k);
const RF=()=>'Rainflow: ASTM E1049-85 §5.4.4; kalan aralıklar yarım çevrim. Tepeler örneklerden alınır: çevrim başına 10 örnek varken aralık en çok %5, daha az örnekte daha çok düşük okunur.';

aksiModul(()=>({
  id:'yrf',ad:'Rainflow',grup:GRUP(),aciklama:'ASTM E1049 çevrim sayımı: histogram ve ortalama–genlik matrisi.',
  kontroller:[...GIRDI(),{id:'ne',etiket:'Yatay eksen',tur:'select',secenekler:[['aralik','Gerilme aralığı'],['genlik','Gerilme genliği']]},num('nb','Sınıf sayısı','32')],
  async ciz(h){
    const v=h.v,q=await gerilme(h),nb=Math.round(v.nb);if(!(nb>=4&&nb<=128))h.hata('Sınıf sayısı 4–128 olmalı.');
    const d=Y.donum(q.x,q.es),C=say(d);if(!C.length)h.hata('Sayılacak çevrim yok.');
    const k=v.ne==='genlik'?.5:1;let enb=0,a=Infinity,b=-Infinity;for(const c of C){enb=Math.max(enb,c.aralik*k);a=Math.min(a,c.ort);b=Math.max(b,c.ort)}
    if(!(b>a)){a-=.5;b+=.5}
    const H=new Float64Array(nb),M=Array.from({length:nb},()=>new Float64Array(nb).fill(NaN));let top=0,zm=0;
    for(const c of C){const i=Math.min(nb-1,Math.floor(c.aralik*k/enb*nb)),j=Math.min(nb-1,Math.floor((c.ort-a)/(b-a)*nb));H[i]+=c.sayi;M[i][j]=(M[i][j]||0)+c.sayi;top+=c.sayi}
    for(const r of M)for(const z of r)if(z>zm)zm=z;
    const x0=Array.from(H,(_,i)=>i*enb/nb),x1=x0.map(z=>z+enb/nb),ad=v.ne==='genlik'?'Gerilme genliği [MPa]':'Gerilme aralığı [MPa]';
    h.grafik({cap:[RF(),q.aciklama,`${f4(top)} çevrim, en büyük aralık ${f4(enb/k)} MPa. Bu bir sayımdır; malzeme verisi olmadan hasar veya ömür anlamı taşımaz.`],
      paneller:[{xl:ad,yl:'Çevrim sayısı (log)',h:250,ylog:true,tabanYok:true,ylim:[Math.log10(.4),Math.log10(Math.max(...H))+.2],seriler:[{cubuk:true,x0,x1,y:Float64Array.from(H,z=>z>0?Math.log10(z):NaN)}],okuma:x=>{const i=Math.floor(x/enb*nb);return H[i]!==undefined?`${f4(x0[i])} – ${f4(x1[i])} MPa: ${f4(H[i])} çevrim`:''}},
        {xl:'Ortalama gerilme [MPa]',yl:ad,h:300,isi:{x0:a,x1:b,y0:0,y1:enb,satir:M,z0:0,z1:zm,zl:'çevrim'},okuma:(x,y)=>{const i=Math.floor(y/enb*nb),j=Math.floor((x-a)/(b-a)*nb);return M[i]?.[j]!==undefined?`ort ${f4(x)} MPa, ${f4(y)} MPa: ${f4(M[i][j]||0)} çevrim`:''}}]});
    h.csv(['Aralık [MPa]','Ortalama [MPa]','Çevrim','Zaman [s]'],C.map(c=>[c.aralik,c.ort,c.sayi,q.s.t0+c.an*q.s.dt]));
    h.tablo(['Alt [MPa]','Üst [MPa]','Çevrim'],x0.map((z,i)=>[z,x1[i],H[i]]).filter(r=>r[2]>0));
  }
}));

const SN=()=>[num('Sr','S-N referans gerilme genliği','',{birim:'MPa'}),num('Nr','S-N referans çevrim','2000000'),num('us','S-N eğim üssü k','')];
aksiModul(()=>({
  id:'ysn',ad:'S-N ve Miner hasarı',grup:GRUP(),aciklama:'Kullanıcının malzeme eğrisi, ortalama gerilme düzeltmesi ve doğrusal hasar birikimi.',
  kontroller:[...GIRDI(),...SN(),
    num('sn','Yorulma sınırı genliği','0',{birim:'MPa'}),{id:'alt',etiket:'Sınır altı',tur:'select',secenekler:[['kes','Hasar yok'],['uzat','Aynı eğimle uzat'],['haibach','Haibach (2k−1)']]},
    {id:'md',etiket:'Ortalama gerilme düzeltmesi',tur:'select',secenekler:[['yok','Yok'],['goodman','Goodman'],['gerber','Gerber'],['soderberg','Soderberg'],['swt','SWT']]},
    num('Rm','Çekme dayanımı Rm','',{birim:'MPa',goster:v=>v.md==='goodman'||v.md==='gerber'}),num('Re','Akma dayanımı Re','',{birim:'MPa',goster:v=>v.md==='soderberg'})],
  async ciz(h){
    const v=h.v,q=await gerilme(h),egri={Nref:v.Nr,Sref:v.Sr,k:v.us,sinir:v.sn,alt:v.alt},C=say(Y.donum(q.x,q.es));if(!C.length)h.hata('Sayılacak çevrim yok.');
    const r=Y.miner(C,egri,v.md,v.Rm,v.Re),sure=q.s.n*q.s.dt,poz=r.cevrimler.filter(c=>c.sar>0);
    const dyn=v.md==='soderberg'?v.Re:v.md==='goodman'||v.md==='gerber'?v.Rm:NaN;let ust=-Infinity;for(const c of C)ust=Math.max(ust,c.ort+c.aralik/2);
    if(ust>dyn)h.not(`UYARI: en büyük gerilme ${f4(ust)} MPa, girilen dayanımı (${f4(dyn)} MPa) aşıyor. Statik hasar veya akma olabilir; bu çevrimlerde gerilme-ömür hesabı geçerli değildir.`);
    let smax=0,smin=Infinity;for(const c of poz){smax=Math.max(smax,c.sar);smin=Math.min(smin,c.sar)}
    // S-N eğrisi
    const FORM={yok:'',goodman:': σar = σa/(1 − σm/Rm)',gerber:': σar = σa/(1 − (σm/Rm)²)',soderberg:': σar = σa/(1 − σm/Re)',swt:': σar = √(σmax·σa), σmax ≤ 0 ise hasar yok'};
    const lo=Math.log10(Math.max(Number.isFinite(smin)?smin:0,smax*1e-3,v.Sr*1e-2)),hi=Math.log10(Math.max(smax,v.Sr)*1.5),cx=[],cy=[];
    for(let i=0;i<=200;i++){const s=10**(lo+(hi-lo)*i/200),N=Y.omur(s,egri);cx.push(Number.isFinite(N)?Math.log10(N):NaN);cy.push(s)}
    const nk=64,H=new Float64Array(nk);for(const c of poz)H[Math.min(nk-1,Math.floor(c.sar/smax*nk))]+=c.sayi;
    const px=[],py=[];H.forEach((n,i)=>{if(n){px.push(Math.log10(n));py.push((i+.5)*smax/nk)}});
    const t=r.cevrimler.map(c=>q.s.t0+c.an*q.s.dt);
    h.grafik({cap:[RF(),q.aciklama,`S-N (kullanıcı): N = ${f4(v.Nr)}·(${f4(v.Sr)}/σa)^${f4(v.us)}${v.sn>0?`, yorulma sınırı ${f4(v.sn)} MPa (${v.alt==='kes'?'altında hasar yok':v.alt==='haibach'?'altında eğim 2k−1':'altında aynı eğim'})`:''}. Ortalama gerilme düzeltmesi: ${v.md==='yok'?'yok':v.md}${FORM[v.md]}${v.md==='goodman'||v.md==='gerber'||v.md==='soderberg'?' (basma ortalamasına yarar verilmez)':''}.`,
      `Miner: D = Σ ni/Ni = ${f4(r.D)} (seçili ${f4(sure)} s için). ${r.D>0?`D = 1 için bu kaydın ${f4(1/r.D)} kez tekrarı gerekir`:'Bu kayıt ve eğriyle hasar yok'}. Doğrusal birikim, sıra etkisi yok; saçılım, yüzey, boyut, sıcaklık ve güvenlik katsayıları eğriye kullanıcı tarafından işlenmiş olmalıdır. Sertifikasyon ömrü değildir.`],
      paneller:[{xl:'Çevrim sayısı (log10 N)',yl:'Gerilme genliği [MPa]',h:280,seriler:[{ad:'S-N eğrisi',x:cx,y:cy,sirali:false},{ad:'sayılan çevrimler (sınıf)',x:px,y:py,nokta:true,sirali:false,renk:'--warn'}],okuma:(x,y)=>`N = ${f4(10**x)}, σa = ${f4(y)} MPa (N eğri = ${f4(Y.omur(y,egri))})`},
        {xl:'Zaman [s]',yl:'Birikmiş hasar D',h:200,seriler:[{x:t,y:r.birikim}]}]});
    h.csv(['Zaman [s]','Aralık [MPa]','Ortalama [MPa]','Düzeltilmiş genlik [MPa]','ni','Ni','D birikim'],r.cevrimler.map((c,i)=>[t[i],c.aralik,c.ort,c.sar,c.sayi,c.N,r.birikim[i]]));
    h.tablo(['D (seçili aralık)','Süre [s]','Toplam çevrim','En büyük düzeltilmiş genlik [MPa]'],[[r.D,sure,C.reduce((a,c)=>a+c.sayi,0),smax]]);
  }
}));

aksiModul(()=>({
  id:'yfds',ad:'Fatigue damage spectrum',grup:GRUP(),aciklama:'İvme tabanlı SDOF model hasar indeksi (parça ömrü değildir).',
  kontroller:[{id:'k',etiket:'Kanal',tur:'kanal'},num('tk','Transfer katsayısı','',{birim:'MPa / mm göreli yer değiştirme'}),num('zt','Sönüm ζ','5',{birim:'%'}),...SN(),
    num('f1','En düşük doğal frekans','10',{birim:'Hz'}),num('f2','En yüksek doğal frekans','500',{birim:'Hz'}),{id:'po',etiket:'Nokta / oktav',tur:'select',secenekler:[['3','3'],['6','6'],['12','12']],def:'6'}],
  async ciz(h){
    const v=h.v,c=v.k;if(!c)h.hata('Titreşim kanalı yok.');const b=MT.birimTur(c.unit);
    if(b.tur!=='a')h.hata(`FDS taban ivmesi ister; "${c.unit}" ivme birimi değil.`);
    if(!(v.tk>0))h.hata('Transfer katsayısı girin (MPa / mm göreli yer değiştirme). Katsayı olmadan gerilme ve hasar hesaplanmaz.');
    if(!(v.zt>0&&v.zt<50))h.hata('Sönüm %0 ile %50 arasında olmalı.');
    const egri={Nref:v.Nr,Sref:v.Sr,k:v.us,sinir:0};if(!(v.Nr>0&&v.Sr>0&&v.us>=1&&v.us<=30))h.hata('S-N eğrisi girin: referans genlik (MPa), referans çevrim ve eğim üssü k (1–30).');
    const s=await h.oku(c,{enAz:64,enCok:2**20}),sure=s.n*s.dt;let o=0;for(const q of s.x)o+=q;o/=s.n;const a=Float64Array.from(s.x,q=>(q-o)*b.si);
    if(!(v.f1>0&&v.f2>v.f1))h.hata('Doğal frekans aralığı geçersiz.');if(v.f2>s.fs/10)h.hata(`En yüksek doğal frekans fs/10 = ${f4(s.fs/10)} Hz'i geçemez.`);
    if(v.f1*sure<10)h.hata(`Kayıt çok kısa: en düşük frekansta en az 10 periyot gerekir (${f4(10/v.f1)} s).`);
    const n=Math.floor(Math.log2(v.f2/v.f1)*+v.po+1e-9)+1,fn=new Float64Array(n),Dm=new Float64Array(n),ek=new Float64Array(n);let kat=0,ax=null;
    for(let i=0;i<n;i++){await h.ilerle(i/n);fn[i]=v.f1*2**(i/+v.po);const q0=Y.fdsKat(s.fs,fn[i]);if(q0!==kat){ax=null;ax=Y.cokOrnek(a,q0);kat=q0}const z=Y.sdof(ax,s.fs*q0,fn[i],v.zt/100),d=Y.inceTepe(Y.donum(z),z),C=Y.rainflow(d.v,d.k);let dm=0,m=0;for(const q of C){const sa=q.aralik/2*1000*v.tk;dm+=q.sayi/Y.omur(sa,egri);m=Math.max(m,sa)}Dm[i]=dm;ek[i]=m}
    if(!Dm.some(q=>q>0))h.hata('Hasar indeksi her frekansta sıfır (sabit sinyal).');
    h.grafik({cap:[`FDS: her fn için taban ivmesiyle uyarılan SDOF (ζ = %${f4(v.zt)}) göreli yer değiştirmesi z (giriş bant sınırlı ara değerle en az 40·fn örneklemeye çıkarılır, ortalama çıkarılmış, başlangıç durgun); σ = ${f4(v.tk)} MPa/mm × z (kullanıcı modeli); rainflow (ASTM E1049) ve Miner, S-N: N = ${f4(v.Nr)}·(${f4(v.Sr)}/σa)^${f4(v.us)}, yorulma sınırı ve ortalama gerilme yok.`,
      `Model hasar indeksi (${f4(sure)} s). Ortamları aynı modelle karşılaştırmak içindir; gerçek parçanın hasarı veya ömrü DEĞİLDİR.`],
      paneller:[{xl:'Osilatör doğal frekansı [Hz] (log10)',yl:'Hasar indeksi',h:330,ylog:true,xetiket:Array.from(fn,q=>[Math.log10(q),f4(Math.round(q*10)/10)]),xlim:[Math.log10(fn[0]),Math.log10(fn[n-1])],seriler:[{x:Array.from(fn,Math.log10),y:Array.from(Dm,q=>q>0?Math.log10(q):NaN)}],okuma:x=>{let j=0;for(let i=1;i<n;i++)if(Math.abs(Math.log10(fn[i])-x)<Math.abs(Math.log10(fn[j])-x))j=i;return`${f4(fn[j])} Hz: ${f4(Dm[j])}`}}]});
    const bas=['fn [Hz]','Hasar indeksi','En büyük model genlik [MPa]'],sat=Array.from(fn,(q,i)=>[q,Dm[i],ek[i]]);h.csv(bas,sat);h.tablo(bas,sat);
  }
}));

aksiModul(()=>({
  id:'ydel',ad:'Hasar eşdeğer yükü',grup:GRUP(),aciklama:'Yük bloklarında sabit genlikli eşdeğer yük aralığı (DEL).',
  kontroller:[{id:'k',etiket:'Kanal',tur:'kanal',filtre:'hepsi'},num('tk','Transfer katsayısı (isteğe bağlı)','',{ipucu:'yok'}),{id:'bu',etiket:'Transfer sonrası birim',tur:'select',secenekler:[['MPa','MPa'],['N','N'],['Nm','N·m']],goster:v=>String(v.tk??'').trim()!==''&&!Number.isNaN(v.tk)},
    num('m','Yorulma üssü m','4'),num('Nr','Referans çevrim sayısı','1000000'),num('B','Yük bloğu sayısı','10')],
  async ciz(h){
    const v=h.v,c=v.k;if(!c)h.hata('Kanal yok.');const tr=Number.isFinite(v.tk);if(tr&&!(v.tk>0))h.hata('Transfer katsayısı pozitif olmalı.');
    const yuk=!c.spd&&(gerilmeBirim(c.unit).s||gerilmeBirim(c.unit).g||/^(N|kN|MN|lbf|klbf|(N|kN|MN)[·.* ]?m|(lb|lbf)[·.* -]?(ft|in))$/.test(String(c.unit||'').trim()));if(!tr&&!yuk)h.hata(`"${c.unit||''}" bir yük veya gerilme birimi olarak tanınmadı: eşdeğer yük için yük/gerilme/gerinim kanalı seçin ya da doğrulanmış transfer katsayısı girin.`);
    const birim=tr?({MPa:'MPa',N:'N',Nm:'N·m'})[v.bu||'MPa']:c.unit,B=Math.round(v.B),s=await h.oku(c,{enAz:3,enCok:2**22});if(!(B>=1&&B<=200&&s.n>=8*B))h.hata('Yük bloğu sayısı geçersiz.');
    const k=tr?v.tk:1,x=Float64Array.from(s.x,q=>q*k),L=Math.floor(s.n/B),x0=[],x1=[],y=[],n=[];
    const hesap=a=>{const d=Y.donum(a),C=Y.rainflow(d.v,d.k);return{S:Y.del(C,v.m,v.Nr),n:C.reduce((t,q)=>t+q.sayi,0)}};
    for(let i=0;i<B;i++){const r=hesap(x.subarray(i*L,i===B-1?s.n:(i+1)*L));x0.push(s.t0+i*L*s.dt);x1.push(s.t0+(i===B-1?s.n:(i+1)*L)*s.dt);y.push(r.S);n.push(r.n)}
    const t=hesap(x);
    h.grafik({cap:[`DEL = (Σ ni·Si^m / Nref)^(1/m); Si: rainflow (ASTM E1049) çevrim ARALIĞI (tepe-tepe), m = ${f4(v.m)}, Nref = ${f4(v.Nr)}. Sonuç Nref çevrimde aynı Miner hasarını veren sabit aralıktır; ortalama yük düzeltmesi yok.`,
      `${tr?`Yük = ${f4(v.tk)} × ${c.unit} → ${birim}: KULLANICININ transfer katsayısı.`:`Girdi: ${c.name} [${c.unit}].`} Bütün seçim: DEL = ${f4(t.S)} ${birim}. Bloklar ayrı sayılır (bloklar arası büyük çevrimler blok değerlerine girmez). Parça ömrü değildir.`],
      paneller:[{xl:'Zaman [s] (yük blokları)',yl:`Eşdeğer yük aralığı [${birim}]`,h:320,seriler:[{cubuk:true,x0,x1,y}],isaretler:[]}]});
    const bas=['Blok','Başlangıç [s]','Bitiş [s]','Çevrim',`DEL [${birim}]`],sat=y.map((q,i)=>[i+1,x0[i],x1[i],n[i],q]);sat.push(['Tümü',s.t0,x1.at(-1),t.n,t.S]);h.csv(bas,sat);h.tablo(bas,sat);
  }
}));
