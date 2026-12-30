// Motor mimarisi, karakteristik frekanslar, yapılandırma penceresi ve grafiklerdeki motor çizgileri.
// Her karakteristik frekans mil dönüş frekanslarının doğrusal birleşiminin mutlak değeridir: f = |Σ k·f_mil|.
const SINIF=()=>[['harm','Mil harmonikleri'],['bpf','Palet geçiş (BPF)'],['yan','Yan bantlar'],['etk','Stator / rotor-rotor'],['top','Miller arası toplam ve fark'],['gmf','Dişli kavrama (GMF)'],['rul','Rulman']];
const STIL={harm:['#ffbb65','kesik'],bpf:['#5dd6a0','duz'],yan:['#8fbf9f','nokta'],etk:['#c599fa','kesik'],top:['#f17499','nokta'],gmf:['#4cc5de','duz'],rul:['#f4d36a','kesik']};
const CIZGI={duz:[],kesik:[6,4],nokta:[2,3]};
const bosMil=(id,ad)=>({id,ad,yon:1,kaynak:'yok',kanal:'',rpm:'',ust:'',oran:'',keyphasor:''});
const bos=()=>({v:1,tur:'turbofan',miller:[bosMil('s1','N1'),bosMil('s2','N2')],kademeler:[],disliler:[],rulmanlar:[],harm:3,yanSayi:2,sec:[],stil:{}});
const sayiMi=v=>v!==''&&v!==null&&Number.isFinite(+v);
const tam=(v,en)=>sayiMi(v)&&Number.isInteger(+v)&&+v>=en;

function dogrula(c){
  const h=[];
  if(!c||c.v!==1||!Array.isArray(c.miller)||!Array.isArray(c.kademeler)||!Array.isArray(c.disliler)||!Array.isArray(c.rulmanlar)||!Array.isArray(c.sec))return['Yapılandırma biçimi tanınmadı.'];
  if(c.miller.some(m=>typeof m?.id!=='string')||c.stil&&(typeof c.stil!=='object'||Object.values(c.stil).some(q=>!q||q.tip&&!Object.hasOwn(CIZGI,q.tip)||q.renk&&!/^#[0-9a-f]{6}$/i.test(q.renk))))return['Yapılandırma biçimi tanınmadı.'];
  if(!c.miller.length)h.push('En az bir mil gerekir.');
  if([c.miller,c.kademeler,c.disliler,c.rulmanlar].some(l=>l.length>64||l.some(q=>!q||typeof q!=='object')))return['Yapılandırma biçimi tanınmadı.'];
  if(!tam(c.harm,1)||c.harm>20)h.push('Harmonik sayısı 1–20 arasında tam sayı olmalı.');
  if(!tam(c.yanSayi,0)||c.yanSayi>10)h.push('Yan bant sayısı 0–10 arasında tam sayı olmalı.');
  const M=new Map(c.miller.map(m=>[m.id,m]));if(M.size!==c.miller.length)h.push('Mil kimlikleri yinelenmiş.');
  const adlar=new Set();
  for(const m of c.miller){
    const ad=String(m.ad??'').trim();if(!ad)h.push('Her milin adı olmalı.');if(adlar.has(ad))h.push(`${ad}: mil adı yinelenmiş.`);adlar.add(ad);
    if(+m.yon!==1&&+m.yon!==-1)h.push(`${ad}: dönüş yönü geçersiz.`);
    if(m.kaynak==='kanal'&&!m.kanal)h.push(`${ad}: devir kanalı seçilmedi.`);
    if(m.kaynak==='sabit'&&!(sayiMi(m.rpm)&&+m.rpm>0))h.push(`${ad}: sabit devir pozitif olmalı.`);
    if(m.kaynak==='oran'){if(!M.has(m.ust)||m.ust===m.id)h.push(`${ad}: bağlı olduğu mil seçilmedi.`);if(!(sayiMi(m.oran)&&+m.oran>0))h.push(`${ad}: devir oranı pozitif olmalı.`)}
    if(!['yok','kanal','sabit','oran'].includes(m.kaynak))h.push(`${ad}: devir kaynağı geçersiz.`);
    const gor=new Set();for(let q=m;q&&q.kaynak==='oran';q=M.get(q.ust)){if(gor.has(q.id)){h.push(`${ad}: devir oranları döngü oluşturuyor.`);break}gor.add(q.id)}
  }
  for(const k of c.kademeler){const ad=String(k.ad||'?');if(!M.has(k.mil))h.push(`${ad}: kademenin mili seçilmedi.`);
    if(k.palet!==''&&!tam(k.palet,1))h.push(`${ad}: palet sayısı pozitif tam sayı olmalı.`);if(k.stator!==''&&!tam(k.stator,1))h.push(`${ad}: stator sayısı pozitif tam sayı olmalı.`)}
  for(const d of c.disliler){const ad=String(d.ad||'?'),a=M.get(d.a),b=M.get(d.b),planet=d.tur==='planet';
    if(!a||!b||a===b){h.push(`${ad}: iki farklı mil seçilmeli.`);continue}
    if(!tam(d.za,5)||!tam(planet?d.zr:d.zb,5)){h.push(`${ad}: diş sayıları en az 5 olan tam sayılar olmalı.`);continue}
    if(planet&&+d.zr<=+d.za){h.push(`${ad}: çember dişlinin diş sayısı güneş dişliden büyük olmalı.`);continue}
    if(+b.yon!==(planet?+a.yon:-a.yon))h.push(planet?`${ad}: çember sabit planet dişlide taşıyıcı güneşle aynı yöne döner.`:`${ad}: dış kavramalı dişlide miller zıt yöne döner.`);
    const r=disliOran(d);
    if(b.kaynak==='oran'&&!(b.ust===a.id&&Math.abs(+b.oran-r)<=1e-4*r))h.push(`${ad}: ${b.ad} milinin devir oranı diş sayılarıyla uyuşmuyor (${+r.toPrecision(6)}).`);
  }
  for(const d of c.disliler){const e=disliFark(c,d,()=>NaN);if(e>1e-3)h.push(`${d.ad||'?'}: iki milin sabit devirleri diş sayılarıyla uyuşmuyor (fark %${+(100*e).toPrecision(3)}).`)}
  for(const r of c.rulmanlar){const ad=String(r.ad||'?');
    if(!M.has(r.ic)||r.dis&&!M.has(r.dis)||r.ic===r.dis){h.push(`${ad}: iç bilezik mili seçilmeli; dış bilezik mili sabit veya farklı bir mil olmalı.`);continue}
    const n=+r.n,d=+r.d,D=+r.D,a=+r.aci;
    if(!tam(r.n,3))h.push(`${ad}: eleman sayısı en az 3 olan tam sayı olmalı.`);
    else if(!(sayiMi(r.d)&&sayiMi(r.D)&&d>0&&D>d))h.push(`${ad}: eleman çapı pozitif ve adım çapından küçük olmalı.`);
    else if(d>D*Math.sin(Math.PI/n)*(1+1e-9))h.push(`${ad}: bu çaptaki ${n} eleman adım çemberine sığmaz.`);
    if(!(sayiMi(r.aci)&&a>=0&&a<90))h.push(`${ad}: temas açısı 0 ile 90 derece arasında olmalı.`);
    if(!(sayiMi(r.kayma)&&+r.kayma>=0&&+r.kayma<=10))h.push(`${ad}: kayma aralığı %0–10 olmalı.`);
  }
  return[...new Set(h)];
}
// Kendi devir kaynağı olan sürülen milin, diş sayılarından beklenen devirden bağıl sapması (bilinmiyorsa NaN)
function disliFark(c,d,oku){const b=c.miller.find(q=>q.id===d.b);if(!b||b.kaynak==='yok')return NaN;const a=milDevir(c,d.a,oku),v=milDevir(c,d.b,oku),r=disliOran(d);return a>0&&v>0&&r>0?Math.abs(v/a/r-1):NaN}
const disliOran=d=>d.tur==='planet'?+d.za/(+d.za+ +d.zr):+d.za/+d.zb;

// Milin devri [rpm]. oku(kanal adı) -> rpm veya NaN. Dişli ile sürülen ve kaynağı olmayan mil diş sayısından hesaplanır
function milDevir(c,id,oku,gor=new Set()){
  const m=c.miller.find(q=>q.id===id);if(!m||gor.has(id))return NaN;gor.add(id);
  if(m.kaynak==='sabit')return+m.rpm;if(m.kaynak==='kanal')return Math.abs(oku(m.kanal));
  if(m.kaynak==='oran')return milDevir(c,m.ust,oku,gor)*+m.oran;
  const d=c.disliler.find(q=>q.b===id);return d?milDevir(c,d.a,oku,gor)*disliOran(d):NaN;
}
const deger=(l,f)=>{let s=0;for(const[id,k]of l.t){if(!Number.isFinite(f[id]))return NaN;s+=k*f[id]}return Math.abs(s)};

// Bütün karakteristik frekans tanımları: {id, ad, s (sınıf), t:[[mil,katsayı]], kayma}
function hatlar(c){
  const L=[],M=new Map(c.miller.map(m=>[m.id,m])),H=+c.harm,K=+c.yanSayi,n=m=>M.get(m).ad,yon=m=>+M.get(m).yon;
  const ek=(id,s,ad,t,kayma=0)=>L.push({id,s,ad,t,kayma});
  const yanlar=(kok,ad,mil,kf,m2,adm)=>{for(let k=1;k<=K;k++)for(const z of[-1,1])ek(`${kok}:${m2}:${z*k}`,'yan',`${ad} ${z<0?'−':'+'}${k}·f(${adm})`,mil===m2?[[mil,kf+z*k]]:[[mil,kf],[m2,z*k]])};
  for(const m of c.miller)for(const h of[.5,...Array.from({length:H},(_,i)=>i+1)])ek(`h:${m.id}:${h}`,'harm',`${m.ad} ${h}X`,[[m.id,h]]);
  c.kademeler.forEach((q,i)=>{if(!M.has(q.mil))return;const ad=`${n(q.mil)} ${q.ad||i+1}`,Z=+q.palet,V=+q.stator;
    if(tam(q.palet,1))for(let h=1;h<=H;h++){ek(`bpf:${i}:${h}`,'bpf',`${ad} BPF×${h}`,[[q.mil,h*Z]]);yanlar(`ybpf:${i}:${h}`,`${ad} BPF×${h}`,q.mil,h*Z,q.mil,n(q.mil))}
    if(tam(q.stator,1))ek(`vn:${i}`,'etk',`${ad} stator geçişi ${V}·f (dönen çerçeve)`,[[q.mil,V]]);
    if(tam(q.palet,1))for(const o of c.miller)if(o.id!==q.mil)ek(`rr:${i}:${o.id}`,'etk',`${ad} paletleri, ${o.ad} çerçevesinde ${Z}·|Δf|`,[[q.mil,Z*yon(q.mil)],[o.id,-Z*yon(o.id)]]);
  });
  for(let i=0;i<c.miller.length;i++)for(let j=i+1;j<c.miller.length;j++){const a=c.miller[i],b=c.miller[j];
    ek(`sum:${a.id}:${b.id}`,'top',`f(${a.ad})+f(${b.ad})`,[[a.id,1],[b.id,1]]);ek(`dif:${a.id}:${b.id}`,'top',`|f(${a.ad})−f(${b.ad})|`,[[a.id,1],[b.id,-1]])}
  c.disliler.forEach((d,i)=>{if(!M.has(d.a)||!M.has(d.b))return;const planet=d.tur==='planet',ad=d.ad||`Dişli ${i+1}`,
    kf=planet?+d.zr*disliOran(d):+d.za; // planet (çember sabit): GMF = Zr·f_taşıyıcı
    for(let h=1;h<=H;h++){ek(`gmf:${i}:${h}`,'gmf',`${ad} GMF×${h}`,[[d.a,h*kf]]);for(const m of[d.a,d.b])yanlar(`ygmf:${i}:${h}`,`${ad} GMF×${h}`,d.a,h*kf,m,n(m))}});
  c.rulmanlar.forEach((r,i)=>{if(!M.has(r.ic))return;const ad=r.ad||`Rulman ${i+1}`,g=+r.d/+r.D*Math.cos(+r.aci*Math.PI/180),z=+r.n,kayma=+r.kayma/100;
    const si=yon(r.ic),so=r.dis?yon(r.dis):0,t=(ki,ko)=>[[r.ic,ki*si],...(r.dis?[[r.dis,ko*so]]:[])];
    ek(`ftf:${i}`,'rul',`${ad} FTF`,t((1-g)/2,(1+g)/2),kayma);
    const bagil=k=>t(k,-k); // dış bilezik döndüğünde bağıl devir f_iç − f_dış (yön işaretli)
    for(let h=1;h<=H;h++){ek(`bpfo:${i}:${h}`,'rul',`${ad} BPFO×${h}`,bagil(h*z*(1-g)/2),kayma);ek(`bpfi:${i}:${h}`,'rul',`${ad} BPFI×${h}`,bagil(h*z*(1+g)/2),kayma);ek(`bsf:${i}:${h}`,'rul',`${ad} BSF×${h}`,bagil(h*+r.D/(2*+r.d)*(1-g*g)),kayma)}
  });
  return L;
}
const formul=(l,c)=>(l.t.length>1?'|':'')+l.t.map(([id,k],i)=>`${k<0?'−':i?'+':''}${+Math.abs(k).toPrecision(6)}·f(${c.miller.find(m=>m.id===id).ad})`).join(' ')+(l.t.length>1?'|':'');

// ---- durum (tarayıcıda saklanır)
const durum={cfg:bos(),acik:false,hz:'Hz'};
try{const q=JSON.parse(localStorage.aksiMotor||'{}');if(q.cfg&&!dogrula(q.cfg).length)durum.cfg=q.cfg;durum.acik=!!q.acik;if(['Hz','kHz','CPM'].includes(q.hz))durum.hz=q.hz}catch{}
const sakla=()=>{try{localStorage.aksiMotor=JSON.stringify(durum)}catch{}};
const stil=s=>({renk:durum.cfg.stil[s]?.renk||STIL[s][0],tip:durum.cfg.stil[s]?.tip||STIL[s][1]});
const secili=()=>{const q=new Set(durum.cfg.sec);return hatlar(durum.cfg).filter(l=>q.has(l.id))};

// ---- devir verisi: her devir kanalı için bütün kaydın izi (zaman, rpm) ve seçili aralığın değerleri
let izler=new Map(),secim=[0,0];
async function hazirla(){
  izler=new Map();secim=[...S.sel];
  for(const m of durum.cfg.miller){if(m.kaynak!=='kanal'||izler.has(m.kanal))continue;const c=S.ch.find(q=>q.name===m.kanal&&q.spd);if(!c)continue;
    try{const q=await speedTrace(c,6000);izler.set(m.kanal,{t:q.t,v:q.v})}catch{}}
}
const izDeger=(q,t)=>{const x=q.t,n=x.length;if(!n||t<x[0]-1e-9||t>x[n-1]+1e-9)return NaN;let l=0,h=n-1;while(h-l>1){const m=(l+h)>>1;x[m]<=t?l=m:h=m}return n<2?q.v[0]:q.v[l]+(q.v[h]-q.v[l])*Math.min(1,Math.max(0,(t-x[l])/((x[h]-x[l])||1)))};
const okuAn=t=>ad=>{const q=izler.get(ad);return q?izDeger(q,t):NaN};
// t anındaki mil frekansları [Hz]
const frekAn=(t,c=durum.cfg)=>Object.fromEntries(c.miller.map(m=>[m.id,milDevir(c,m.id,okuAn(t))/60]));
// seçili aralıkta bir hattın en küçük / ortalama / en büyük değeri
function aralik(l,ref){
  const n=200;let lo=Infinity,hi=-Infinity,s=0,k=0;
  for(let i=0;i<=n;i++){const t=secim[0]+(secim[1]-secim[0])*i/n,f=frekAn(t);let v=deger(l,f);if(ref){const r=ref(t);v=r>0?v*60/r:NaN}if(!Number.isFinite(v))continue;lo=Math.min(lo,v);hi=Math.max(hi,v);s+=v;k++}
  return k>.9*n?{lo,hi,ort:s/k}:null;
}
const neden=()=>{const h=dogrula(durum.cfg);return h.length?h[0]:!durum.cfg.sec.length?'Motor yapılandırmasında gösterilecek çizgi seçilmedi.':''};
const yazNot=t=>{const e=$('motorNot');if(e){e.textContent=t;e.hidden=!t}};
// Ölçülen iki mil devri diş sayılarıyla uyuşmuyorsa (seçim ortasında %1'den çok) uyarı metni
function disliUyari(){const l=durum.cfg.disliler.map(d=>[d.ad||'?',disliFark(durum.cfg,d,okuAn((secim[0]+secim[1])/2))]).filter(q=>q[1]>.01);return l.length?`UYARI: ölçülen devir oranı diş sayılarıyla uyuşmuyor: ${l.map(q=>`${q[0]} %${f4(100*q[1])}`).join(', ')}. GMF süren milden hesaplanır; diş sayılarını ve devir kanallarını denetleyin.`:''}
// Tek frekans/order ekseni için dikey çizgiler. ref: order ekseninde referans devri veren işlev (t -> rpm)
function dikeyler(ref,tol=ref?.005:.02){
  if(!durum.acik){yazNot('');return[]}
  const e=neden();if(e){yazNot('Motor çizgisi yok: '+e);return[]}
  const out=[],yok=[],degisen=[];
  for(const l of secili()){const a=aralik(l,ref);if(!a){yok.push(l.ad);continue}if(a.hi-a.lo>tol*Math.max(a.ort,1e-9)){degisen.push(l.ad);continue}const q=stil(l.s);out.push({x:a.ort,ad:l.ad,label:l.ad,color:q.renk,dash:CIZGI[q.tip]})}
  yazNot([yok.length?`Devri bilinmediği için çizilmeyen: ${yok.slice(0,6).join(', ')}${yok.length>6?' …':''}`:'',degisen.length?`Seçili aralıkta devir değiştiği için tek çizgiyle gösterilemeyen: ${degisen.slice(0,6).join(', ')}${degisen.length>6?' …':''}. Aralığı daraltın.`:'',disliUyari()].filter(Boolean).join(' · '));
  return out;
}
function ciz(g,X,xr,top,h,w,liste=dikeyler()){
  g.save();g.beginPath();g.rect(L,top,w-L-R,h);g.clip();g.lineWidth=1;
  let k=0;for(const m of liste){if(!(m.x>=xr[0]&&m.x<=xr[1]))continue;g.strokeStyle=g.fillStyle=m.color;g.setLineDash(m.dash);g.beginPath();g.moveTo(X(m.x),top);g.lineTo(X(m.x),top+h);g.stroke();g.setLineDash([]);
    g.save();g.translate(X(m.x)+3,top+22+(k++%3)*26);g.rotate(Math.PI/2);g.textAlign='left';g.textBaseline='bottom';g.fillText(m.ad,0,0);g.restore()}
  g.restore();
}
// Harita üstüne eğriler: F blok grupları (t, rpm); konum(t, rpm, hz) -> [px,py]
function egriler(g,F,byRpm,konum,w,top,h){
  if(!durum.acik){yazNot('');return}
  const e=neden();if(e){yazNot('Motor çizgisi yok: '+e);return}
  const sira=F.t.map((_,k)=>k).filter(k=>!byRpm||Number.isFinite(F.rpm?.[k]));if(byRpm)sira.sort((a,b)=>F.rpm[a]-F.rpm[b]);
  const yok=[];g.save();g.beginPath();g.rect(L,top,w-L-R,h);g.clip();g.lineWidth=1.3;
  let no=0;for(const l of secili()){const q=stil(l.s);g.strokeStyle=g.fillStyle=q.renk;let son=null,pen=false,say=0;g.setLineDash(CIZGI[q.tip]);g.beginPath();
    for(const k of sira){const f=deger(l,frekAn(F.t[k])),p=Number.isFinite(f)?konum(F.t[k],F.rpm?.[k]??NaN,f):null;
      if(!p||!Number.isFinite(p[0]+p[1])){pen=false;continue}say++;if(byRpm)g.fillRect(p[0]-1,p[1]-1,2,2);else pen?g.lineTo(...p):g.moveTo(...p);pen=true;
      if(p[0]>=L&&p[0]<w-R-20&&p[1]>top+12&&p[1]<top+h)son=p}
    g.stroke();g.setLineDash([]);if(!say)yok.push(l.ad);else if(son){g.textAlign='right';g.textBaseline='bottom';g.fillText(l.ad,son[0]-(no++%4)*22,son[1]-2)}}
  g.restore();
  yazNot(yok.length?`Devri bilinmediği için çizilmeyen: ${yok.slice(0,6).join(', ')}${yok.length>6?' …':''}`:'');
}
// Şelale: her izin devrine veya zamanına karşılık gelen frekanslar; iz tabanına kısa işaret
function selale(g,F,Q,byRpm,X,base,w,h){
  if(!durum.acik){yazNot('');return}
  const e=neden();if(e){yazNot('Motor çizgisi yok: '+e);return}
  const d=Q.length>1?Math.abs((byRpm?Q.at(-1).rpm-Q[0].rpm:Q.at(-1).x-Q[0].x))/(Q.length-1):Infinity;
  const t=Q.map(q=>{if(!byRpm)return q.x;let en=-1;F.rpm.forEach((v,k)=>{if(Number.isFinite(v)&&(en<0||Math.abs(v-q.rpm)<Math.abs(F.rpm[en]-q.rpm)))en=k});return en<0||Math.abs(F.rpm[en]-q.rpm)>d?NaN:F.t[en]});
  g.save();g.beginPath();g.rect(L,0,w-L-R,h+24);g.clip();g.lineWidth=2;
  let no=0;for(const l of secili()){const q=stil(l.s);g.strokeStyle=g.fillStyle=q.renk;let son=null;
    Q.forEach((_,k)=>{if(!Number.isFinite(t[k]))return;const f=deger(l,frekAn(t[k]));if(!Number.isFinite(f))return;const x=X(f),y=base(k);g.beginPath();g.moveTo(x,y);g.lineTo(x,y-9);g.stroke();if(x>=L&&x<w-R)son=[x,y]});
    if(son){g.textAlign='left';g.textBaseline='bottom';g.fillText(l.ad,son[0]+2,son[1]-10-(no++%3)*11)}}
  g.restore();yazNot('');
}
// plotSeries ile çizilen sekmeler: eksen Hz ise frekans, EO ise order çizgileri
function seriIsaret(xl){
  if(!durum.acik){yazNot('');return[]}
  if(/\[Hz\]/.test(xl)&&!['srs','limits'].includes(S.tab))return dikeyler();
  if(/\[EO\]/.test(xl)){
    let ref=null;
    if(S.tab==='ang'){const v=$('angSpeed').value;if(v==='c'){const r=+$('n1').value;ref=()=>r}else{const c=S.ch[v];const q=c&&izler.get(c.name);ref=q?t=>Math.abs(izDeger(q,t)):null;
      if(c&&!q){yazNot('Motor çizgisi yok: referans devir kanalı hiçbir mile bağlı değil. Motor yapılandırmasında milin devir kaynağını bu kanal yapın.');return[]}}}
    else if(S.tab==='sync'){const k=S.ch[$('tach').value]?.name,m=durum.cfg.miller.find(m=>m.keyphasor===k);if(!m){yazNot('Motor çizgisi yok: seçili keyphasor kanalı hiçbir mile bağlı değil. Motor yapılandırmasında milin keyphasor alanını doldurun.');return[]}ref=t=>milDevir(durum.cfg,m.id,okuAn(t))}
    return ref?dikeyler(ref):[];
  }
  yazNot('');return[];
}

// ---- yapılandırma penceresi
let taslak=null;
const el=(t,a={},...k)=>{const e=document.createElement(t);for(const[n,v]of Object.entries(a))n==='style'?e.style.cssText=v:e[n]=v;e.append(...k);return e};
const KAYNAK=()=>[['yok','Yok / dişliden'],['kanal','Devir kanalı'],['sabit','Sabit devir'],['oran','Başka milin oranı']];
const KTUR=()=>[['fan','Fan'],['komp','Kompresör'],['turb','Türbin']];
const DTUR=()=>[['es','Dış kavrama (iki dişli)'],['planet','Planet (çember sabit)']];
const MTUR=()=>[['turbofan','Turbofan'],['turbojet','Turbojet'],['turboshaft','Turboşaft'],['turboprop','Turboprop'],['endustri','Endüstriyel'],['serbest','Serbest tasarım']];
function giris(o,k,sec,gen){
  let e;
  if(sec){e=el('select');for(const[v,a]of sec)e.append(new Option(a,v));e.value=String(o[k]??'')}
  else e=el('input',{type:'text',value:o[k]??'',size:gen||6});
  e.dataset.k=k;e.onchange=()=>{let v=e.value.trim();if(e.tagName==='INPUT'&&/^-?\d+,\d+$/.test(v))v=v.replace(',','.');o[k]=k==='yon'?+v:v;pencereCiz()};
  return e;
}
function tablo(baslik,liste,sutunlar,yeni){
  const t=el('table',{className:'mtablo'}),tr=el('tr');for(const s of sutunlar)tr.append(el('th',{textContent:s[1]}));tr.append(el('th'));t.append(tr);
  liste.forEach((o,i)=>{const r=el('tr');for(const s of sutunlar)r.append(el('td',{},giris(o,s[0],s[2],s[3])));const sil=el('button',{type:'button',textContent:'✕',title:'Satırı sil'});sil.onclick=()=>{liste.splice(i,1);taslak.sec=[];pencereCiz()};r.append(el('td',{},sil));t.append(r)});
  const ekle=el('button',{type:'button',textContent:'＋ Satır ekle'});ekle.dataset.ekle=baslik;ekle.onclick=()=>{liste.push(yeni());pencereCiz()};
  return el('fieldset',{},el('legend',{textContent:baslik}),el('div',{className:'scroll'},t),ekle);
}
let pencere=null,govde=null,uyari=null;
function pencereKur(){
  if(pencere)return;
  pencere=el('dialog',{id:'motorDlg'});govde=el('div');uyari=el('p',{id:'motorHata',role:'status'});
  pencere.append(el('style',{textContent:'#motorDlg{background:var(--zone);color:var(--ink);border:1px solid var(--line);border-radius:8px;width:min(1100px,96vw);max-height:90vh}#motorDlg fieldset{border:1px solid var(--line);border-radius:6px;margin:8px 0}#motorDlg .mtablo{width:auto}#motorDlg td,#motorDlg th{padding:2px 4px;text-align:left}#motorDlg input,#motorDlg select{min-height:28px}#motorDlg .hatlar{columns:3 260px;max-height:230px;overflow:auto;font-size:12px}#motorDlg .hatlar label{display:block}'}),govde,uyari);
  document.body.append(pencere);
}
function pencereCiz(){
  const c=taslak,yeniId=()=>'s'+(1+Math.max(0,...c.miller.map(m=>+m.id.slice(1)||0)));
  const devir=S.ch.filter(q=>q.spd).map(q=>[q.name,q.name]),tumu=S.ch.map(q=>[q.name,q.name]),miller=c.miller.map(m=>[m.id,m.ad]);
  const sec=(l,k)=>{const o=[['','—'],...l];for(const q of[...c.miller])if(k&&q[k]&&!o.some(v=>v[0]===q[k]))o.push([q[k],q[k]]);return o};
  const baslik=el('h2',{textContent:'Motor yapılandırması'}),bilgi=el('p',{className:'sub',textContent:'Değerleri motorun çizim veya el kitabından girin. Program palet, diş veya rulman sayısı varsaymaz.'});
  const genel=el('div',{className:'bar'},el('label',{},el('span',{textContent:'Motor tipi'}),giris(c,'tur',MTUR())),el('label',{},el('span',{textContent:'Harmonik sayısı'}),giris(c,'harm',null,3)),el('label',{},el('span',{textContent:'Yan bant sayısı (±)'}),giris(c,'yanSayi',null,3)));
  const stiller=el('div',{className:'bar'});for(const[s,ad]of SINIF()){const q=c.stil[s]??={renk:STIL[s][0],tip:STIL[s][1]};const r=el('input',{type:'color',value:q.renk,title:ad});r.onchange=()=>q.renk=r.value;stiller.append(el('label',{},el('span',{textContent:ad}),r,giris(q,'tip',[['duz','Düz'],['kesik','Kesikli'],['nokta','Noktalı']])))}
  const hata=dogrula(c),hl=el('div',{className:'hatlar'}),sb=el('div',{className:'bar'});
  if(!hata.length){const L=hatlar(c),var_=new Set(c.sec);
    for(const[s,ad]of SINIF()){const q=L.filter(l=>l.s===s);if(!q.length)continue;const hep=q.every(l=>var_.has(l.id)),b=el('button',{type:'button',textContent:(hep?'− ':'＋ ')+ad});b.dataset.sinif=s;b.onclick=()=>{const k=new Set(c.sec);for(const l of q)hep?k.delete(l.id):k.add(l.id);c.sec=[...k];pencereCiz()};sb.append(b)}
    for(const l of L){const x=el('input',{type:'checkbox',checked:var_.has(l.id)});x.dataset.hat=l.id;x.onchange=()=>{const k=new Set(c.sec);x.checked?k.add(l.id):k.delete(l.id);c.sec=[...k]};hl.append(el('label',{},x,' '+l.ad))}
  }
  const kaydet=el('button',{type:'button',id:'motorKaydet',textContent:'Uygula'}),iptal=el('button',{type:'button',textContent:'Vazgeç'}),disari=el('button',{type:'button',textContent:'JSON kaydet'}),ice=el('input',{type:'file',id:'motorDosya',accept:'.json'});
  kaydet.onclick=()=>{const h=dogrula(taslak);if(h.length){uyari.textContent=h.join(' ');return}durum.cfg=taslak;durum.acik=true;$('motorAc').checked=true;sakla();pencere.close();analyse()};
  iptal.onclick=()=>pencere.close();
  disari.onclick=()=>{const h=dogrula(taslak);if(h.length){uyari.textContent=h.join(' ');return}const a=el('a',{href:URL.createObjectURL(new Blob([JSON.stringify(taslak,null,2)],{type:'application/json'})),download:'motor_yapilandirmasi.json'});a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6e4)};
  ice.onchange=async()=>{try{const f=ice.files[0];if(!f)return;if(f.size>1e6)fail('Yapılandırma biçimi tanınmadı.');let j;try{j=JSON.parse(await f.text())}catch{fail('Yapılandırma biçimi tanınmadı.')}const h=dogrula(j);if(h.length)fail(h.join(' '));j.stil=j.stil&&typeof j.stil==='object'?j.stil:{};taslak=j;pencereCiz();uyari.textContent='Dosya okundu. Kullanmak için Uygula düğmesine basın.'}catch(e){uyari.textContent=e.message}};
  govde.replaceChildren(baslik,bilgi,genel,
    tablo('Miller',c.miller,[['ad','Ad'],['yon','Yön',[[1,'Saat yönü tersi (+)'],[-1,'Saat yönü (−)']]],['kaynak','Devir kaynağı',KAYNAK()],['kanal','Kanal',sec(devir,'kanal')],['rpm','Sabit rpm'],['ust','Bağlı mil',sec(miller)],['oran','Oran'],['keyphasor','Keyphasor',sec(tumu,'keyphasor')]],()=>bosMil(yeniId(),'N'+(c.miller.length+1))),
    tablo('Kademeler',c.kademeler,[['mil','Mil',sec(miller)],['tur','Tür',KTUR()],['ad','Ad'],['palet','Palet sayısı'],['stator','Stator sayısı']],()=>({mil:c.miller[0]?.id||'',tur:'komp',ad:'',palet:'',stator:''})),
    tablo('Dişli kutusu',c.disliler,[['ad','Ad'],['tur','Tür',DTUR()],['a','Süren mil (güneş)',sec(miller)],['za','Diş (süren)'],['b','Sürülen mil (taşıyıcı)',sec(miller)],['zb','Diş (sürülen)'],['zr','Diş (çember)']],()=>({ad:'',tur:'es',a:'',za:'',b:'',zb:'',zr:''})),
    tablo('Rulmanlar',c.rulmanlar,[['ad','Ad'],['ic','İç bilezik mili',sec(miller)],['dis','Dış bilezik mili (boş: sabit)',sec(miller)],['n','Eleman sayısı'],['d','Eleman çapı mm'],['D','Adım çapı mm'],['aci','Temas açısı °'],['kayma','Kayma ±%']],()=>({ad:'',ic:'',dis:'',n:'',d:'',D:'',aci:0,kayma:2})),
    el('fieldset',{},el('legend',{textContent:'Çizgi biçimi'}),stiller),
    el('fieldset',{},el('legend',{textContent:'Grafiklerde gösterilecek çizgiler'}),sb,hl),
    el('div',{className:'bar'},kaydet,iptal,disari,el('label',{},el('span',{textContent:'JSON yükle'}),ice)));
  uyari.textContent=hata.join(' ');
}
const ac=()=>{pencereKur();taslak=JSON.parse(JSON.stringify(durum.cfg));pencereCiz();if(!pencere.open)pencere.showModal()};
if($('motorBtn')){
  $('motorBtn').onclick=ac;$('motorAc').checked=durum.acik;$('motorAc').onchange=()=>{durum.acik=$('motorAc').checked;sakla();analyse()};
  $('hzBirim').value=durum.hz;$('hzBirim').onchange=()=>{durum.hz=$('hzBirim').value;sakla();drawTime();analyse()};
}

globalThis.aksiMotor={dogrula,hatlar,deger,formul,milDevir,bos,durum,hazirla,dikeyler,ciz,egriler,selale,seriIsaret,yazNot,aralik,SINIF,ac};

aksiModul(()=>({
  id:'motorfrek',ad:'Karakteristik frekanslar',grup:'10 · MOTOR VE ROTOR',aciklama:'Motor yapılandırmasından hesaplanan mil, palet, dişli ve rulman frekansları.',
  kontroller:[],
  async ciz(h){
    const c=durum.cfg,e=dogrula(c);if(e.length)h.hata(e[0]);
    await hazirla();await h.ilerle(.5);
    const S_=SINIF(),satir=[],P=S_.map(()=>({x:[],y:[]}));
    for(const l of hatlar(c)){const a=aralik(l);if(!a)continue;const i=S_.findIndex(q=>q[0]===l.s);P[i].x.push(a.ort);P[i].y.push(i+1);
      satir.push([l.ad,S_[i][1],formul(l,c),a.lo,a.ort,a.hi,l.kayma?a.lo*(1-l.kayma):NaN,l.kayma?a.hi*(1+l.kayma):NaN])}
    if(!satir.length)h.hata('Hiçbir milin devri bilinmiyor. Motor yapılandırmasında devir kaynağı tanımlayın.');
    const bas=['Ad','Sınıf','Formül','En düşük Hz','Ortalama Hz','En yüksek Hz','Kayma alt Hz','Kayma üst Hz'];
    h.grafik({cap:[`Seçili aralık ${f4(h.sec[0])}–${f4(h.sec[1])} s. Nokta: aralık ortalaması. Hesaplanan beklenen frekanslardır, ölçüm değildir.`,'Stator/rotor-rotor satırları dönen çerçevededir; gövdedeki bir sensör bunları doğrudan bu frekansta görmeyebilir.','Sınıf ekseni:',S_.map((q,i)=>`${i+1} = ${q[1]}`).join(' · ')],
      paneller:[{xl:'Frekans [Hz]',yl:'Sınıf',h:260,ylim:[0,S_.length+1],seriler:P.map((q,i)=>{const s=q.x.map((x,k)=>k).sort((a,b)=>q.x[a]-q.x[b]);return{x:s.map(k=>q.x[k]),y:s.map(k=>q.y[k]),nokta:true}}).filter(q=>q.x.length)}]});
    h.csv(bas,satir);h.tablo(bas,satir);const u=disliUyari();if(u)h.not(u);
  }
}));
