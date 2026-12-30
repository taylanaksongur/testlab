// Order haritası ve hızlanma / yavaşlama karşılaştırması (devir kanalından açısal yeniden örnekleme)
const G=()=>'10 · MOTOR VE ROTOR'; // işlev: dil değişince yeniden okunur
// q: {x,t0,dt}; rpm(t) -> devir. Devirde eşit aralıklı örnekler; her blok "devir" tur, yarı bindirmeli. spr: tur başına örnek
function aciBloklari(q,rpm,devir,spr,cb){
  const{x,t0,dt}=q,n=x.length,N=spr*devir,zaman=[],val=[];let th=0,sonraki=0,onceki=rpm(t0),bas=0;
  const kes=()=>{zaman.length=0;val.length=0;sonraki=Math.ceil(th*spr)/spr};
  const isle=()=>{while(val.length>=N){const b=val.slice(0,N),sure=zaman[N-1]-zaman[0]+(zaman[N-1]-zaman[N-2]);let r0=Infinity,r1=0;for(const t of[zaman[0],zaman[N>>1],zaman[N-1]]){const r=rpm(t);r0=Math.min(r0,r);r1=Math.max(r1,r)}
    cb({v:b,t:zaman[0]+sure/2,sure,rpm:60*devir/sure,egim:(rpm(zaman[N-1])-rpm(zaman[0]))/(zaman[N-1]-zaman[0]),maxrpm:r1});val.splice(0,N/2);zaman.splice(0,N/2)}};
  for(let i=1;i<n;i++){const r=rpm(t0+i*dt);if(!(r>0)||!(onceki>0)){onceki=r;kes();continue}
    const d=(onceki+r)*dt/120,oran=Math.min(1,spr*d);
    while(sonraki<=th+d){const u=(sonraki-th)/d,y=sincAt(x,i-1+u,oran);sonraki+=1/spr;if(Number.isFinite(y)){val.push(y);zaman.push(t0+(i-1+u)*dt)}else{val.length=0;zaman.length=0}}
    th+=d;onceki=r;isle()}
}
// Hann pencereli tek order DFT'si: 0-tepe genlik (order*devir tam sayıysa sabit sinüsü tam okur)
// Blok ortalaması çıkarılır: DC (yer değiştirme probunun boşluğu) düşük order'a sızmasın
function orderGenlik(v,eo,spr){const N=v.length;let re=0,im=0,sw=0,o=0;for(const a of v)o+=a;o/=N;for(let k=0;k<N;k++){const w=.5-.5*Math.cos(2*Math.PI*k/N),p=2*Math.PI*eo*k/spr;re+=w*(v[k]-o)*Math.cos(p);im-=w*(v[k]-o)*Math.sin(p);sw+=w}return 2*Math.hypot(re,im)/sw}
const sinirEO=(spr,dt,maxrpm)=>Math.min(.4*spr,.42*60/(dt*maxrpm));
function orderIz(q,rpm,eo,devir){const spr=2**Math.max(6,Math.ceil(Math.log2(eo*4+1))),o=[];if(!(devir>=4))fail('Devir kanalıyla order izi için en az 4 devir/blok seçin: daha kısa blok komşu yarım orderları ayıramaz.');if(!(eo*devir>=1))fail(`EO ${f4(eo)} için blok en az bir tam çevrim içermeli; devir/blok sayısını artırın.`);aciBloklari(q,rpm,devir,spr,b=>{if(eo<=sinirEO(spr,q.dt,b.maxrpm))o.push({t:b.t,rpm:b.rpm,egim:b.egim,amp:orderGenlik(b.v,eo,spr),phase:NaN})});return o}
function orderSpektrum(v,devir,spr,cap){const N=v.length,re=new Float64Array(N),im=new Float64Array(N);let m=0;for(const a of v)m+=a;m/=N;for(let i=0;i<N;i++)re[i]=(v[i]-m)*(.5-.5*Math.cos(2*Math.PI*i/N));fft(re,im);return Float64Array.from({length:Math.floor(cap*devir)+1},(_,k)=>Math.hypot(re[k],im[k])*4/N)}
globalThis.aksiOrder={aciBloklari,orderGenlik,orderIz,orderSpektrum,sinirEO};

const devirSec=()=>({tur:'select',id:'devir',etiket:'Devir/blok',secenekler:[['4','4'],['8','8'],['16','16'],['32','32']],def:'8'});

aksiModul(()=>({id:'ordermap',ad:'Order haritası',grup:G(),aciklama:'Order genliğinin devir veya zamanla değişimi (açısal yeniden örnekleme).',
  kontroller:[{tur:'kanal',id:'c',etiket:'Kanal'},{tur:'kanal',id:'sp',etiket:'Devir kanalı',filtre:'devir'},{tur:'select',id:'eksen',etiket:'Yatay eksen',secenekler:[['r','Devir'],['t','Zaman']]},{tur:'number',id:'eom',etiket:'En yüksek order',def:'16'},devirSec()],
  async ciz(h){const v=h.v;if(!v.c)h.hata('Kanal seçilmedi.');if(!(v.eom>=1&&v.eom<=200))h.hata('En yüksek order 1–200 arasında olmalı.');
    const q=await h.oku(v.c),rpm=await globalThis.aksiRotor.devirOku(h,v.sp),spr=2**Math.ceil(Math.log2(v.eom/.4)),devir=+v.devir,K=Math.floor(v.eom*devir),bl=[];
    aciBloklari(q,rpm,devir,spr,b=>{const cap=sinirEO(spr,q.dt,b.maxrpm),s=orderSpektrum(b.v,devir,spr,Math.min(cap,v.eom)),g=new Float64Array(K+1).fill(NaN);g.set(s.subarray(0,K+1));bl.push({t:b.t,rpm:b.rpm,g})});
    if(!bl.length)h.hata('Yeterli devir yok (devir kanalı aralığı kapsamalı ve sıfırdan büyük olmalı).');await h.ilerle(.8);
    const zaman=v.eksen==='t',x=b=>zaman?b.t:b.rpm,lo=Math.min(...bl.map(x)),hi=Math.max(...bl.map(x));if(!zaman&&!(hi-lo>.05*hi))h.hata('Devir %5 altında değişiyor; devir ekseni anlamsız. Zaman eksenini seçin.');if(!(hi>lo))h.hata('Harita için en az iki blok gerekir.');
    const n=Math.max(2,Math.min(300,bl.length)),T=Array.from({length:n},()=>null);for(const b of bl){const i=Math.min(n-1,Math.floor((x(b)-lo)/(hi-lo)*n)),z=T[i]??={p:new Float64Array(K+1),m:0};for(let k=0;k<=K;k++)z.p[k]+=b.g[k]**2;z.m++}
    const satir=Array.from({length:K+1},(_,k)=>Float64Array.from({length:n},(_,i)=>T[i]?Math.sqrt(T[i].p[k]/T[i].m):NaN));let z1=0;for(const s of satir)for(const a of s)if(a>z1)z1=a;
    h.grafik({cap:[`0-tepe genlik, Hann pencere, ${devir} devirlik bloklar (yarı bindirme), order adımı ${f4(1/devir)}. Aynı sütuna düşen bloklar güç ortalamasıdır; boş sütun: o aralıkta blok yok. Örnekleme hızının izin vermediği order boş bırakılır. Devir: ${v.sp.name}.`],
      paneller:[{xl:zaman?'Zaman [s]':'Devir [rpm]',yl:'Order [EO]',h:380,isi:{x0:lo,x1:hi,y0:-.5/devir,y1:(K+.5)/devir,satir,z0:0,z1:z1||1,zl:v.c.unit}}]});
    h.csv([zaman?'Zaman s':'Devir rpm','Order',`Genlik 0-pk ${v.c.unit}`],T.flatMap((z,i)=>z?Array.from(z.p,(p,k)=>[lo+(i+.5)*(hi-lo)/n,k/devir,Math.sqrt(p/z.m)]):[]).filter(r=>Number.isFinite(r[2])).slice(0,1e6));
  }}));

aksiModul(()=>({id:'runcoast',ad:'Hızlanma / yavaşlama',grup:G(),aciklama:'Seçili order genliğinin hızlanma ve yavaşlamada devire göre karşılaştırması.',
  kontroller:[{tur:'kanal',id:'c',etiket:'Kanal'},{tur:'select',id:'ref',etiket:'Devir referansı',secenekler:[['rpm','Devir kanalı (faz yok)'],['tach','Keyphasor (fazlı)']]},{tur:'kanal',id:'sp',etiket:'Devir kanalı',filtre:'devir',goster:v=>v.ref==='rpm'},...globalThis.aksiRotor.tachKontrol().map(k=>({...k,goster:v=>v.ref==='tach'})),
    {tur:'number',id:'eo',etiket:'EO',def:'1'},devirSec(),{tur:'number',id:'egim',etiket:'Kararlı sayılan devir eğimi',birim:'rpm/s',def:'20'}],
  async ciz(h){const v=h.v,A=globalThis.aksiRotor;if(!v.c)h.hata('Kanal seçilmedi.');if(!(v.eo>0&&v.egim>=0))h.hata('EO pozitif, eğim sınırı sıfır veya büyük olmalı.');let rows,yon;
    if(v.ref==='tach'){const{edges,s}=await A.tachVeri(h,[v.c],v.tach,v);rows=A.senkron(s[0],edges,v.eo,+v.devir).rows;yon=A.egimSinifla(rows.map(r=>r.t),rows.map(r=>r.rpm),v.egim)}
    else{const q=await h.oku(v.c),rpm=await A.devirOku(h,v.sp);rows=orderIz(q,rpm,v.eo,+v.devir);yon=rows.map(r=>r.egim>v.egim?1:r.egim<-v.egim?-1:0)}
    if(!rows.length)h.hata('Yeterli geçerli devir bloğu yok.');
    const g=[[1,'Hızlanma','--c0'],[-1,'Yavaşlama','--c1']].map(([k,ad,renk])=>({ad,renk,i:rows.map((_,i)=>i).filter(i=>yon[i]===k).sort((a,b)=>rows[a].rpm-rows[b].rpm)}));
    if(g.every(q=>!q.i.length))h.hata('Seçimde hızlanma veya yavaşlama yok (devir eğimi sınırın altında).');
    const seri=al=>g.filter(q=>q.i.length).map(q=>({ad:q.ad,renk:q.renk,x:q.i.map(i=>rows[i].rpm),y:q.i.map(i=>al(rows[i])),nokta:true}));
    const paneller=[{xl:'Devir [rpm]',yl:`EO ${f4(v.eo)} genlik 0-tepe [${v.c.unit}]`,h:240,seriler:seri(r=>r.amp)}];if(v.ref==='tach')paneller.push({xl:'Devir [rpm]',yl:'Faz [°]',h:180,ylim:[-190,190],seriler:seri(r=>r.phase)});
    h.grafik({cap:[`Hızlanma: devir eğimi > ${f4(v.egim)} rpm/s; yavaşlama: < −${f4(v.egim)} rpm/s. ${v.ref==='tach'?'Keyphasor referanslı faz.':'Devir kanalından açısal örnekleme; faz bilgisi yok.'} ${v.devir} devirlik bloklar. İki evre eşdeğer koşul sayılmaz (yük, sıcaklık farklı olabilir).`],paneller});
    const bas=['Zaman s','Devir rpm',`Genlik 0-pk ${v.c.unit}`,'Faz deg','Sınıf'],satir=rows.map((r,i)=>[r.t,r.rpm,r.amp,r.phase,yon[i]>0?'Hızlanma':yon[i]<0?'Yavaşlama':'Kararlı']);h.csv(bas,satir);
    const say=k=>yon.filter(y=>y===k).length;h.not(`Blok sayısı: hızlanma ${say(1)}, yavaşlama ${say(-1)}, kararlı (gösterilmeyen) ${say(0)}.`);if(!say(1)||!say(-1))h.not('Yalnız bir evre var; karşılaştırma yapılamaz.');
  }}));
