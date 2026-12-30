// Ek girdi biçimleri: CSV/ayraçlı metin, WAV, UFF/UNV 58 (ASCII ve 58b), MATLAB MAT v5/v7, JSON.
// Kural: örnekleme hızı ve birim dosyadan gelir ya da kullanıcıya sorulur; desteklenmeyen yapı nedeni yazılarak reddedilir.
// Okuyucular ekrandan bağımsızdır (test/test-v65-girdi.cjs); ekran yalnız en alttaki sor() işlevindedir.
// Her okuyucu aynı ara biçimi döndürür:
// {tur, notlar, seriler:[{ad, birim|null, y:Float64Array, dt|null, t0, zamanAdayi, grup}], matrisler, fsAday, sor}
const SINIR=2**29,BUYUK=()=>'Dosya 512 MB sınırından büyük; bu biçim bütünüyle belleğe alınarak okunur. Dosyayı bölerek aç.';
const sayiRe=/^[+-]?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?$/;
const ZAMAN={s:1,sec:1,secs:1,second:1,seconds:1,sn:1,saniye:1,ms:1e-3,msec:1e-3,'µs':1e-6,'μs':1e-6,us:1e-6,min:60,dk:60,h:3600,hr:3600};
const zamanKat=u=>ZAMAN[String(u??'').trim().toLowerCase()]??null;
const zamanAdi=a=>/^(time|zaman|süre|sure|duration|t)$/i.test(a.split('.').pop().trim());
const fsAdi=a=>/^(fs|f_s|srate|sample_?rate|sampling_?(rate|freq(uency)?)|örnekleme_?hızı)$/i.test(a.split('.').pop().trim());
const temizBirim=u=>{u=String(u??'').replace(/\0/g,'').trim();return!u||/^(none|unknown|n\/a)$/i.test(u)?null:u};
const metinCoz=b=>{try{return new TextDecoder('utf-8',{fatal:true}).decode(b)}catch{return new TextDecoder('windows-1254').decode(b)}};
const tumu=async f=>{if(f.size>SINIR)fail(BUYUK());return new Uint8Array(await f.arrayBuffer())};

// Zaman sütunundan sabit adım: her örnek t0+i·dt doğrusundan yarım adımdan az sapmalı
function esitAdim(t,kat,nerede){
  const n=t.length;if(n<2)fail(`${nerede}: zaman sütununda en az 2 örnek gerekir.`);
  const dt=(t[n-1]-t[0])/(n-1);if(!(dt>0)||!Number.isFinite(dt))fail(`${nerede}: zaman değerleri artmıyor.`);
  let sap=0;for(let i=1;i<n;i++){const d=t[i]-t[i-1],e=Math.abs(t[i]-t[0]-i*dt)/dt;if(e>sap)sap=e;if(!(d>.5*dt&&d<1.5*dt)||!(e<.5))fail(`${nerede}: örnekleme aralığı sabit değil (örnek ${i+1}). Program yalnız sabit örnekleme hızlı kayıtları okur; veri yeniden örneklenmeden açılmaz.`)}
  return{t0:t[0]*kat,dt:dt*kat,sap};
}

// ---------------- CSV / ayraçlı metin
const BIRIM_BASLIK=/^(.*?)\s*\[([^\]]*)\]$/;
function satirBol(s,ayrac){
  if(ayrac===' ')return s.trim().split(/\s+/);
  if(!s.includes('"'))return s.split(ayrac).map(x=>x.trim());
  const o=[];let q=false,h='';
  for(let i=0;i<s.length;i++){const c=s[i];if(q){if(c==='"'){if(s[i+1]==='"'){h+='"';i++}else q=false}else h+=c}else if(c==='"')q=true;else if(c===ayrac){o.push(h.trim());h=''}else h+=c}
  if(q)fail('Metin dosyasında kapanmayan tırnak var.');o.push(h.trim());return o;
}
async function csvOku(f,tick){
  const bas=new Uint8Array(await f.slice(0,1<<20).arrayBuffer());
  if(bas[0]===255&&bas[1]===254||bas[0]===254&&bas[1]===255)fail('Dosya UTF-16 kodlu. UTF-8 olarak kaydedip aç.');
  if(bas.includes(0))fail('Bu dosya düz metin değil (ikili içerik). Desteklenen biçimlerden biri olarak tanınamadı.');
  let kod='utf-8';try{new TextDecoder('utf-8',{fatal:true}).decode(bas,{stream:true})}catch{kod='windows-1254'}
  const dec=new TextDecoder(kod),ilk=dec.decode(bas).replace(/^\uFEFF/,'').split(/\r\n|\n|\r/).filter(l=>l.trim()&&!l.startsWith('#')).slice(0,20);
  if(ilk.length<2)fail('Dosyada veri satırı bulunamadı.');
  const ornek=ilk.slice(0,3),ayrac=ornek.some(l=>l.includes('\t'))?'\t':ornek.some(l=>l.includes(';'))?';':ornek.some(l=>l.includes(','))?',':' ';
  let ondalikVirgul=false,adlar=null,birimler=null,kol=null,satir=0,n=0,kap=4096,metinSatiri=0,nokta=false;
  const notlar=[];
  const isle=l=>{
    satir++;if(!l.trim()||l.startsWith('#'))return;
    let p=satirBol(l,ayrac);
    if(!kol){
      const veri=p.every(x=>x===''||sayiRe.test(ayrac===','?x:x.replace(',','.')))&&p.some(x=>x!=='');
      if(!veri){
        metinSatiri++;
        if(!adlar){while(p.length>1&&p.at(-1)==='')p.pop();adlar=p;return}
        if(!birimler&&p.every(x=>x===''||/^\[[^\]]*\]$/.test(x))){birimler=p.map(x=>x.slice(1,-1));return}
        fail(`Satır ${satir}: verinden önce tek başlık satırı (ve isteğe bağlı [birim] satırı) beklenir. Açıklama satırlarını sil veya başlarına # koy.`);
      }
      const m=adlar?adlar.length:p.length;kol=Array.from({length:m},()=>new Float64Array(kap));
    }
    const m=kol.length;while(p.length>m&&p.at(-1)==='')p.pop();
    if(p.length!==m)fail(`Satır ${satir}: ${p.length} alan var, ${m} bekleniyordu. Ayraç veya ondalık işareti karışmış olabilir.`);
    if(n===kap){if(kap*m>2**27)fail('Metin dosyası çok büyük (134 milyon değerden fazla). Dosyayı bölerek aç.');kap*=2;kol=kol.map(a=>{const b=new Float64Array(kap);b.set(a);return b})}
    for(let c=0;c<m;c++){
      let v=p[c];
      if(ayrac!==','&&v.includes(',')){if(v.includes('.'))fail(`Satır ${satir}: "${v}" hem nokta hem virgül içeriyor; binlik ayracı desteklenmez.`);ondalikVirgul=true;v=v.replace(',','.')}
      else if(ayrac!==','&&v.includes('.'))nokta=true;
      if(v===''||/^[+-]?(nan|inf(inity)?)$/i.test(v))kol[c][n]=NaN;else if(sayiRe.test(v))kol[c][n]=+v;else fail(`Satır ${satir}: "${p[c]}" sayı değil.`);
    }
    n++;
  };
  let kalan='';const PARCA=1<<22;
  for(let o=0;o<f.size;o+=PARCA){
    let t=kalan+dec.decode(await f.slice(o,o+PARCA).arrayBuffer(),{stream:o+PARCA<f.size});if(!o)t=t.replace(/^\uFEFF/,'');
    const l=t.split(/\r\n|\n|\r(?!$)/);kalan=o+PARCA<f.size?l.pop():'';for(const q of l)isle(q);
    if(tick)await tick(Math.min(1,(o+PARCA)/f.size));
  }
  if(!kol||n<2)fail('Dosyada en az 2 veri satırı bulunamadı.');
  if(ondalikVirgul&&nokta)fail('Dosyada hem ondalık virgül hem ondalık nokta var; hangisinin doğru olduğu bilinemez.');
  if(adlar&&birimler&&birimler.length>adlar.length)fail('Birim satırındaki alan sayısı başlıktan fazla.');
  const seriler=kol.map((a,i)=>{
    const h=(adlar?.[i]??'').trim(),m=h.match(BIRIM_BASLIK),ad=(m?m[1]:h)||`Sütun ${i+1}`,birim=temizBirim(m?m[2]:birimler?.[i]);
    return{ad,birim,y:a.slice(0,n),dt:null,t0:0,zamanAdayi:!!adlar&&zamanAdi(ad),grup:''};
  });
  if(!adlar)notlar.push('Başlık satırı yok: sütunlar numarayla adlandırıldı.');
  notlar.push(`Ayraç: ${ayrac==='\t'?'sekme':ayrac===' '?'boşluk':ayrac}; ondalık işareti: ${ondalikVirgul?'virgül (,)':'nokta (.)'}; kodlama: ${kod}.`);
  // zaman sütunu adı ve birimi dosyada ise adım doğrudan alınır
  const z=seriler.find(s=>s.zamanAdayi&&zamanKat(s.birim));
  if(z){const q=esitAdim(z.y,zamanKat(z.birim),z.ad);for(const s of seriler)if(s!==z){s.dt=q.dt;s.t0=q.t0}seriler.splice(seriler.indexOf(z),1);notlar.push(`Örnekleme hızı "${z.ad}" sütunundan: ${+(1/q.dt).toPrecision(10)} Hz (zaman değerlerinin doğrudan sapması en çok adımın %${+(100*q.sap).toFixed(2)}'i).`);if(q.sap>.05)notlar.push(`Dikkat: "${z.ad}" değerleri eşit aralıktan belirgin sapıyor. Neden yuvarlama değil gerçek örnekleme düzensizliği ise spektrum hatalı olur; hesap eşit aralık kabul eder.`)}
  return{tur:'CSV',notlar,seriler,sor:seriler.some(s=>!s.dt||s.birim===null)};
}

// ---------------- WAV
async function wavOku(f){
  const u=await tumu(f),v=new DataView(u.buffer),ad=o=>String.fromCharCode(u[o],u[o+1],u[o+2],u[o+3]);
  if(u.length<12||ad(0)!=='RIFF'||ad(8)!=='WAVE')fail('WAV başlığı tanınmadı (yalnız RIFF/WAVE okunur).');
  let fmt=null,veri=null;
  for(let p=12;p+8<=u.length;){
    const id=ad(p),n=v.getUint32(p+4,true);
    if(p+8+n>u.length)fail(`WAV dosyası eksik veya yarım ("${id}" bölümü dosya sonunu aşıyor).`);
    if(id==='fmt '){if(n<16)fail('WAV biçim bölümü bozuk.');let tag=v.getUint16(p+8,true);const kanal=v.getUint16(p+10,true),fs=v.getUint32(p+12,true),blok=v.getUint16(p+20,true),bit=v.getUint16(p+22,true);
      if(tag===0xFFFE){if(n<40)fail('WAV genişletilmiş biçim bölümü bozuk.');tag=v.getUint16(p+32,true);const g=[0,0,0,0,16,0,128,0,0,170,0,56,155,113];if(g.some((b,i)=>u[p+34+i]!==b))fail('WAV alt biçimi tanınmadı.')}
      fmt={tag,kanal,fs,blok,bit}}
    else if(id==='data'){if(veri)fail('WAV dosyasında birden fazla veri bölümü var; desteklenmiyor.');veri=[p+8,n]}
    p+=8+n+(n&1);
  }
  if(!fmt||!veri)fail('WAV dosyasında biçim veya veri bölümü yok.');
  const{tag,kanal,fs,blok,bit}=fmt;
  if(!(tag===1&&[8,16,24,32].includes(bit)||tag===3&&(bit===32||bit===64)))fail(`WAV kodlaması desteklenmiyor (biçim ${tag}, ${bit} bit). Yalnız PCM 8/16/24/32 bit ve IEEE float 32/64 bit okunur.`);
  const w=bit/8;if(!kanal||!fs||blok!==kanal*w)fail('WAV biçim bölümü tutarsız.');
  if(veri[1]%blok)fail('WAV veri bölümü tam sayıda örnek içermiyor.');
  const n=veri[1]/blok;if(n<2)fail('WAV dosyasında en az 2 örnek gerekir.');
  const al=tag===3?(w===4?o=>v.getFloat32(o,true):o=>v.getFloat64(o,true)):w===1?o=>(u[o]-128)/128:w===2?o=>v.getInt16(o,true)/32768:w===3?o=>((u[o]|u[o+1]<<8|u[o+2]<<16)<<8>>8)/8388608:o=>v.getInt32(o,true)/2147483648;
  const seriler=Array.from({length:kanal},(_,c)=>{const y=new Float64Array(n);for(let i=0,o=veri[0]+c*w;i<n;i++,o+=blok)y[i]=al(o);return{ad:`Kanal ${c+1}`,birim:null,y,dt:1/fs,t0:0,zamanAdayi:false,grup:''}});
  const kodlama=tag===3?`IEEE float ${bit} bit`:`PCM ${bit} bit`;
  return{tur:'WAV',notlar:[`WAV: ${kodlama}, ${fs} Hz, ${kanal} kanal.`,tag===1?'WAV fiziksel birim taşımaz: PCM değerleri tam ölçeğe (±1 FS) oranlandı.':'WAV fiziksel birim taşımaz: float değerler dosyadaki gibi alındı.','WAV mutlak zaman taşımaz: kayıt 0 s anından başlatıldı.'],seriler,olcek:true,sor:true};
}

// ---------------- UFF / UNV, veri kümesi 58 (ASCII ve 58b)
const uffSayi=/[+-]?(\d+\.?\d*|\.\d+)([eEdD][+-]?\d+)?/g;
async function uffOku(f){
  const u=await tumu(f),latin=new TextDecoder('latin1'),notlar=[],seriler=[],atlanan={},ret=[];let p=0;
  const satir=()=>{if(p>=u.length)return null;let e=u.indexOf(10,p);if(e<0)e=u.length;const s=latin.decode(u.subarray(p,e)).replace(/\r$/,'');p=e+1;return s};
  const ayirac=s=>s!==null&&s.trimEnd()==='    -1';
  const atla=()=>{for(;;){const s=satir();if(s===null)fail('UFF dosyası eksik: veri kümesi -1 ile kapanmıyor.');if(ayirac(s))return}};
  for(;;){
    const s=satir();if(s===null)break;if(!s.trim())continue;
    if(!ayirac(s))fail('UFF dosyasında veri kümesi dışında içerik var; yapı tanınmadı.');
    const tip=satir();if(tip===null)break;
    const m=tip.match(/^\s*(\d+)(b?)(.*)$/);if(!m)fail(`UFF veri kümesi numarası okunamadı: ${tip.slice(0,20)}`);
    const no=+m[1],ikili=m[2]==='b';
    if(no!==58){
      if(ikili)fail(`UFF: ikili veri kümesi ${no}b desteklenmiyor.`);
      atlanan[no]=(atlanan[no]||0)+1;atla();continue;
    }
    let le=true,bayt=0;
    if(ikili){const q=m[3].trim().split(/\s+/).map(Number);const[sira,bicim,ascii,nb]=q;if((sira!==1&&sira!==2)||ascii!==11||!(nb>0))fail('UFF 58b başlığı tanınmadı.');if(bicim!==2)fail(`UFF 58b: yalnız IEEE 754 kayan sayı biçimi okunur (dosyadaki biçim kodu ${bicim}: DEC VMS veya IBM).`);le=sira===1;bayt=nb}
    const h=Array.from({length:11},()=>{const q=satir();if(q===null)fail('UFF 58 başlığı yarım.');return q});
    const sinif=+h[5].slice(0,5),dugum=+h[5].slice(41,51),yon=+h[5].slice(51,55);
    const veriTipi=+h[6].slice(0,10),adet=+h[6].slice(10,20),esit=+h[6].slice(20,30),xmin=+h[6].slice(30,43),xinc=+h[6].slice(43,56);
    const eksen=q=>({tip:+q.slice(0,10),etiket:q.slice(26,46).trim(),birim:temizBirim(q.slice(47,67))}),X=eksen(h[7]),Y=eksen(h[8]);
    const id1=h[0].trim(),yonAd={1:'+X','-1':'-X',2:'+Y','-2':'-Y',3:'+Z','-3':'-Z'}[yon]||'';
    const ad=id1&&!/^none$/i.test(id1)?id1:`Düğüm ${dugum||0} ${yonAd}`.trim();
    if(![2,4,5,6].includes(veriTipi)||!Number.isSafeInteger(adet)||adet<0||(esit!==0&&esit!==1))fail(`UFF 58 "${ad}": veri tanımı tanınmadı (tip ${veriTipi}, ${adet} değer).`);
    const karmasik=veriTipi>4,zamanMi=X.tip===17&&(sinif===0||sinif===1)||sinif===1&&(X.tip===0||X.tip===1);
    const neden=karmasik?'karmaşık veri (frekans tanım alanı)':!zamanMi?`zaman kaydı değil (fonksiyon tipi ${sinif}, yatay eksen tipi ${X.tip})`:adet<2?'2 örnekten az':'';
    if(ikili){
      const son=p+bayt;if(son>u.length)fail(`UFF 58b "${ad}": ikili veri eksik veya yarım.`);
      if(!neden){
        if(esit!==1)fail(`UFF 58b "${ad}": eşit aralıklı olmayan ikili veri desteklenmiyor. ASCII 58 olarak dışa aktar.`);
        const w=veriTipi===2?4:8;if(bayt!==adet*w)fail(`UFF 58b "${ad}": bayt sayısı (${bayt}) değer sayısıyla uyuşmuyor.`);
        const v=new DataView(u.buffer,u.byteOffset+p,bayt),y=new Float64Array(adet);for(let i=0;i<adet;i++)y[i]=w===4?v.getFloat32(i*4,le):v.getFloat64(i*8,le);
        seriler.push(uffSeri(ad,y,X,Y,xmin,xinc));
      }else ret.push(`"${ad}": ${neden}`);
      p=son;const q=satir();if(!ayirac(q)){if(!(q!==null&&!q.trim()&&ayirac(satir())))fail(`UFF 58b "${ad}": veriden sonra -1 satırı yok.`)}
      continue;
    }
    const sayilar=[];
    for(;;){const q=satir();if(q===null)fail('UFF dosyası eksik: veri kümesi -1 ile kapanmıyor.');if(ayirac(q))break;if(neden)continue;
      const l=q.match(uffSayi)||[];if(q.replace(uffSayi,'').trim())fail(`UFF 58 "${ad}": veri satırında sayı olmayan içerik var (${q.trim().slice(0,30)}).`);
      for(const t of l)sayilar.push(+t.replace(/[dD]/,'e'))}
    if(neden){ret.push(`"${ad}": ${neden}`);continue}
    const bek=esit?adet:2*adet;if(sayilar.length!==bek)fail(`UFF 58 "${ad}": ${bek} sayı bekleniyordu, ${sayilar.length} okundu.`);
    if(esit)seriler.push(uffSeri(ad,Float64Array.from(sayilar),X,Y,xmin,xinc));
    else{const t=new Float64Array(adet),y=new Float64Array(adet);for(let i=0;i<adet;i++){t[i]=sayilar[2*i];y[i]=sayilar[2*i+1]}
      const k=zamanKat(X.birim),q=esitAdim(t,1,ad);const s=uffSeri(ad,y,X,Y,q.t0,q.dt);if(!k&&X.birim)fail(`UFF 58 "${ad}": zaman birimi "${X.birim}" tanınmadı.`);seriler.push(s)}
  }
  for(const[k,v]of Object.entries(atlanan))notlar.push(`UFF veri kümesi ${k} (${v} adet) okunmadı.`);
  if(atlanan[164])notlar.push('UFF 164 (birim sistemi) çarpanları uygulanmadı: değerler 58 kümesinde yazıldığı gibi, birim etiketiyle gösterilir.');
  notlar.push('UFF 58 örnekleme aralığını 6 anlamlı basamakla saklar: örnekleme hızı en çok milyonda 5 sapabilir.');
  if(ret.length)notlar.push(`Açılmayan UFF 58 kayıtları: ${ret.join('; ')}.`);
  if(!seriler.length)fail(`UFF dosyasında açılabilir zaman kaydı (veri kümesi 58) yok. ${ret.join('; ')}`);
  return{tur:'UFF',notlar,seriler,sor:seriler.some(s=>!s.dt||s.birim===null)};
}
// dt: zaman birimi dosyada yoksa boş bırakılır (kullanıcıya sorulur); adim dosyadaki ham değerdir
function uffSeri(ad,y,X,Y,xmin,xinc){
  if(!(xinc>0)||!Number.isFinite(xmin))fail(`UFF 58 "${ad}": örnekleme aralığı geçersiz.`);
  const k=X.birim?zamanKat(X.birim):null;if(X.birim&&!k)fail(`UFF 58 "${ad}": zaman birimi "${X.birim}" tanınmadı.`);
  return{ad,birim:Y.birim,y,dt:k?xinc*k:null,t0:k?xmin*k:0,hamDt:k?null:xinc,hamT0:k?null:xmin,zamanAdayi:false,grup:''};
}

// ---------------- MATLAB MAT (v5 ve v7; v7.3 = HDF5 okunmaz)
const MI={1:[1,'getInt8'],2:[1,'getUint8'],3:[2,'getInt16'],4:[2,'getUint16'],5:[4,'getInt32'],6:[4,'getUint32'],7:[4,'getFloat32'],9:[8,'getFloat64'],12:[8,'getBigInt64'],13:[8,'getBigUint64']};
const HDF=()=>'Bu dosya HDF5 yapısında (MATLAB v7.3 MAT dosyaları da böyledir). HDF5 okunmuyor. MATLAB içinde save(\'dosya.mat\',\'-v7\') ile yeniden kaydet veya CSV olarak dışa aktar.';
async function zlibAc(b,kalan){
  if(typeof DecompressionStream!=='function')fail('Bu tarayıcı sıkıştırılmış MAT öğelerini açamıyor (DecompressionStream yok). MATLAB içinde -v6 ile kaydet.');
  const parca=[];let n=0;
  try{const o=new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate')).getReader();for(;;){const{done,value}=await o.read();if(done)break;n+=value.length;if(n>kalan){o.cancel().catch(()=>{});break}parca.push(value)}}catch{fail('MAT dosyasındaki sıkıştırılmış öğe açılamadı; dosya bozuk olabilir.')}
  if(n>kalan)fail(BUYUK()); // küçük dosyadan çok büyük veri açılmasın: sınır açarken denetlenir
  const u=new Uint8Array(n);let p=0;for(const q of parca){u.set(q,p);p+=q.length}return u;
}
function matOge(u,p,le){
  if(p+8>u.length)fail('MAT dosyası eksik veya yarım.');
  const v=new DataView(u.buffer,u.byteOffset,u.byteLength);let tip=v.getUint32(p,le),n=tip>>>16,veri=p+4,son=p+8;
  if(n){tip&=0xFFFF;if(n>4)fail('MAT öğesi bozuk.')}else{n=v.getUint32(p+4,le);veri=p+8;son=veri+(tip===15?n:Math.ceil(n/8)*8)}
  if(veri+n>u.length)fail('MAT dosyası eksik veya yarım.');
  return{tip,d:u.subarray(veri,veri+n),son:Math.min(son,u.length)};
}
function matSayilar(o,le){
  const T=MI[o.tip];if(!T)fail(`MAT veri tipi ${o.tip} desteklenmiyor.`);const[w,g]=T,n=o.d.length/w;if(!Number.isInteger(n))fail('MAT öğesi bozuk.');const v=new DataView(o.d.buffer,o.d.byteOffset,o.d.length),y=new Float64Array(n);
  if(w===8&&o.tip!==9)for(let i=0;i<n;i++)y[i]=Number(v[g](i*w,le));else for(let i=0;i<n;i++)y[i]=v[g](i*w,le);return y;
}
const MSINIF={1:'cell',3:'object',4:'char',5:'sparse',16:'function',17:'opaque (table, string, datetime…)'};
// miMATRIX gövdesi -> out'a sayısal değişkenler
function matDizi(d,le,out,atlanan,onad,derin){
  if(!d.length)return;let p=0;const al=()=>{const o=matOge(d,p,le);p=o.son;return o};
  const bayrak=matSayilar(al(),le)[0];if(bayrak===undefined)fail('MAT öğesi bozuk.');const sinif=bayrak&255;
  if(sinif===17){const a=onad??new TextDecoder().decode(al().d);atlanan.push(`${a||'?'}: ${MSINIF[17]}`);return}
  const boyut=[...matSayilar(al(),le)],kendi=new TextDecoder().decode(al().d),ad=onad??kendi,adet=boyut.reduce((a,b)=>a*b,1);
  if(sinif===2){
    if(adet!==1){atlanan.push(`${ad}: ${boyut.join('×')} struct`);return}
    if(derin>6){atlanan.push(`${ad}: çok derin struct`);return}
    const uz=matSayilar(al(),le)[0],adlar=al().d;
    for(let i=0;i*uz<adlar.length;i++){const q=new TextDecoder().decode(adlar.subarray(i*uz,(i+1)*uz)).split('\0')[0],o=al();if(o.tip!==14)fail('MAT struct yapısı bozuk.');matDizi(o.d,le,out,atlanan,`${ad}.${q}`,derin+1)}
    return;
  }
  if(!(sinif>=6&&sinif<=15)){if(sinif!==4)atlanan.push(`${ad}: ${MSINIF[sinif]||'sınıf '+sinif}`);return}
  if(!ad)return; // adsız alt sistem verisi
  if(bayrak&0x0800){atlanan.push(`${ad}: karmaşık sayı`);return}
  if(bayrak&0x0200){atlanan.push(`${ad}: mantıksal (logical)`);return}
  if(boyut.length>2&&boyut.slice(2).some(x=>x!==1)){atlanan.push(`${ad}: ${boyut.join('×')} (2 boyuttan fazla)`);return}
  const y=adet?matSayilar(al(),le):new Float64Array(0);if(y.length!==adet)fail(`MAT "${ad}": değer sayısı boyutlarla uyuşmuyor.`);
  out.push({ad,satir:boyut[0],sutun:boyut[1],y});
}
async function matOku(f){
  const u=await tumu(f),bas=new TextDecoder('latin1').decode(u.subarray(0,116));
  if(bas.startsWith('MATLAB 7.3')||u[0]===0x89&&u[1]===72&&u[2]===68&&u[3]===70)fail(HDF());
  if(u.length<128||!bas.startsWith('MATLAB 5.0'))fail('MAT dosyası tanınmadı. Yalnız MATLAB v5 / v6 / v7 biçimi okunur; v4 ve v7.3 okunmaz. MATLAB içinde -v7 ile yeniden kaydet.');
  const son=String.fromCharCode(u[126],u[127]),le=son==='IM';if(!le&&son!=='MI')fail('MAT bayt sırası işareti tanınmadı.');
  const out=[],atlanan=[];let p=128,toplam=0;
  while(p<u.length){
    let o=matOge(u,p,le);p=o.son;
    if(o.tip===15){const a=await zlibAc(o.d,SINIR-toplam);toplam+=a.length;o=matOge(a,0,le)}
    if(o.tip===14)matDizi(o.d,le,out,atlanan,null,0);else atlanan.push(`öğe tipi ${o.tip}`);
  }
  const r=diziler('MAT',out,atlanan.length?[`Açılmayan MAT değişkenleri: ${atlanan.join('; ')}.`]:[]);
  if(!r.seriler.length&&!r.matrisler.length)fail(`MAT dosyasında açılabilir sayısal dizi yok. ${atlanan.join('; ')}`);
  return r;
}
// Adlı dizilerden (MAT, JSON) seriler; matrisler yönü kullanıcıya gösterilerek sonradan bölünür
function diziler(tur,liste,notlar){
  const seriler=[],matrisler=[];let fsAday=null;
  for(const v of liste){
    if(v.y.length===1){if(fsAdi(v.ad)&&v.y[0]>0&&Number.isFinite(v.y[0])){if(fsAday===null)fsAday={fs:v.y[0],ad:v.ad}}else notlar.push(`Tek değerli değişken kanal yapılmadı: ${v.ad} = ${+v.y[0].toPrecision(8)}`);continue}
    if(v.y.length<2)continue;
    if(v.satir>1&&v.sutun>1)matrisler.push(v);
    else seriler.push({ad:v.ad,birim:v.birim??null,y:v.y,dt:null,t0:0,zamanAdayi:zamanAdi(v.ad),grup:''});
  }
  return{tur,notlar,seriler,matrisler,fsAday,sor:true};
}
// Sütun-öncelikli (MATLAB) matrisi kanallara böler; satirKanal: her satır bir kanal
function matrisBol(m,satirKanal){
  const{satir:r,sutun:c,y}=m,kn=satirKanal?r:c,n=satirKanal?c:r;if(kn>256)fail(`${m.ad}: ${r}×${c} matris 256 kanaldan fazlasını verir; yönünü kontrol et.`);
  return Array.from({length:kn},(_,k)=>{const a=satirKanal?Float64Array.from({length:n},(_,i)=>y[k+i*r]):y.slice(k*r,(k+1)*r);return{ad:`${m.ad}(${satirKanal?k+1+',:':':,'+(k+1)})`,birim:null,y:a,dt:null,t0:0,zamanAdayi:false,grup:''}});
}

// ---------------- JSON
const JSEMA=()=>'Beklenen JSON: {"sampleRate":Hz, "channels":[{"name":"ad","unit":"g","data":[…]}]} (kanal başına "sampleRate", "t0" veya üstte "time" + "timeUnit" olabilir) ya da adlı sayı dizilerinden oluşan düz nesne {"time":[…],"acc":[…]}.';
const dizi=(a,ad)=>{if(!Array.isArray(a))fail(`${ad}: sayı dizisi değil. ${JSEMA()}`);const y=new Float64Array(a.length);for(let i=0;i<a.length;i++){const x=a[i];if(x===null)y[i]=NaN;else if(typeof x==='number')y[i]=x;else fail(`${ad}: dizide sayı olmayan değer var (örnek ${i+1}).`)}return y};
async function jsonOku(f){
  if(f.size>2**28)fail('JSON dosyası 256 MB sınırından büyük.');
  let j;try{j=JSON.parse(metinCoz(await tumu(f)).replace(/^\uFEFF/,''))}catch{fail(`JSON çözümlenemedi. ${JSEMA()}`)}
  if(!j||typeof j!=='object'||Array.isArray(j))fail(JSEMA());
  const notlar=[],hizOku=o=>{const h=o.sampleRate??o.fs;if(h===undefined)return null;if(!(typeof h==='number'&&h>0&&Number.isFinite(h)))fail('JSON: "sampleRate" pozitif bir sayı (Hz) olmalı.');return h};
  if(Array.isArray(j.channels)){
    const ust=hizOku(j),t=j.time!==undefined?dizi(j.time,'time'):null,tk=t?zamanKat(j.timeUnit):null;
    if(t&&ust)fail('JSON: hem "time" hem "sampleRate" var; hangisinin geçerli olduğu bilinemez.');
    if(t&&j.timeUnit!==undefined&&!tk)fail(`JSON: zaman birimi "${j.timeUnit}" tanınmadı.`);
    const z=t&&tk?esitAdim(t,tk,'time'):null;
    const yok=new Set(Object.keys(j).filter(k=>!['channels','sampleRate','fs','time','timeUnit','t0'].includes(k)));
    const seriler=j.channels.map((c,i)=>{
      if(!c||typeof c!=='object')fail(JSEMA());for(const k of Object.keys(c))if(!['name','unit','data','sampleRate','fs','t0'].includes(k))yok.add('channels.'+k);const ad=String(c.name??`Kanal ${i+1}`),y=dizi(c.data,ad),h=hizOku(c)??ust;
      if(t){if(y.length!==t.length)fail(`${ad}: örnek sayısı "time" dizisiyle aynı değil.`);if(hizOku(c))fail('JSON: hem "time" hem "sampleRate" var; hangisinin geçerli olduğu bilinemez.')}
      return{ad,birim:temizBirim(c.unit),y,dt:z?z.dt:h?1/h:null,t0:z?z.t0:typeof c.t0==='number'?c.t0:typeof j.t0==='number'?j.t0:0,zamanAdayi:false,grup:''};
    });
    if(yok.size)notlar.push(`JSON: şu alanlar kullanılmadı: ${[...yok].join(', ')}. Ölçek (scale, gain, offset) varsa uygulanmadı.`);
    if(!seriler.length)fail(`JSON: "channels" boş. ${JSEMA()}`);
    if(t&&!z)seriler.unshift({ad:'time',birim:null,y:t,dt:null,t0:0,zamanAdayi:true,grup:''});
    return{tur:'JSON',notlar,seriler,sor:seriler.some(s=>!s.dt||s.birim===null)};
  }
  const liste=[],atlanan=[];
  for(const[ad,v]of Object.entries(j)){
    if(typeof v==='number')liste.push({ad,y:Float64Array.of(v),satir:1,sutun:1});
    else if(Array.isArray(v)&&v.every(x=>x===null||typeof x==='number'))liste.push({ad,y:dizi(v,ad),satir:v.length,sutun:1});
    else atlanan.push(ad);
  }
  if(atlanan.length)notlar.push(`Sayı dizisi olmayan alanlar okunmadı: ${atlanan.join(', ')}.`);
  const r=diziler('JSON',liste,notlar);if(!r.seriler.length)fail(JSEMA());return r;
}

// ---------------- tanıma
async function tanir(f){
  const u=new Uint8Array(await f.slice(0,512).arrayBuffer()),s=new TextDecoder('latin1').decode(u),uz=(String(f.name||'').match(/\.([^.]+)$/)?.[1]||'').toLowerCase();
  if(s.startsWith('LMS Data Streaming Format')||s.startsWith('AKSILAB1'))return null;
  if(s.startsWith('RIFF')&&s.slice(8,12)==='WAVE')return wavOku;
  if(s.startsWith('RF64')||s.startsWith('BW64'))return async()=>fail('RF64 / BW64 (4 GB üstü WAV) desteklenmiyor.');
  if(s.startsWith('MATLAB'))return matOku;
  if(s.startsWith('\x89HDF')||/^(h5|hdf5|hdf)$/.test(uz))return async()=>fail(HDF());
  if(s.startsWith('TDSm')||s.startsWith('TDSh'))return async()=>fail('TDMS dosyaları "Test verisi" sekmesinde açılır.');
  if(/^ {4}-1\s*[\r\n]/.test(s))return uffOku;
  if(uz==='mat')return matOku;
  if(uz==='wav')return wavOku;
  if(uz==='uff'||uz==='unv')return async()=>fail('UFF/UNV başlığı tanınmadı: dosya "    -1" satırıyla başlamalı.');
  if(uz==='json')return jsonOku;
  if(/^(csv|tsv|txt|dat|asc)$/.test(uz))return csvOku;
  return null;
}

// ---------------- kanallara çevirme
const IVME=u=>/^g$/i.test(u)&&u!=='G'?'g':/^m\/(s²|s\^2|s2|s\*\*2)$/i.test(u)?'m/s²':/^mm\/(s²|s\^2|s2|s\*\*2)$/i.test(u)?'mm/s²':null;
const IVMEKAT={'g':1/9.80665,'m/s²':1,'mm/s²':1000};
function kanallar(r,ad){
  const notlar=[...r.notlar],kullanilan=new Set(),out=[];
  for(const s of r.seriler){
    const n=s.y.length;if(n<2){notlar.push(`${s.ad}: 2 örnekten az, atlandı.`);continue}
    let kotu=0;for(let i=0;i<n;i++)if(!Number.isFinite(s.y[i]))kotu++;
    if(kotu){notlar.push(`${s.ad}: ${kotu} örnek boş veya sonlu değil. Kanal açılmadı (boşluk doldurulmaz).`);continue}
    if(!(s.dt>0)||!Number.isFinite(s.dt)||!Number.isFinite(s.t0))fail(`${s.ad}: örnekleme hızı belirlenmedi.`);
    let isim=s.ad,k=2;while(kullanilan.has(isim))isim=`${s.ad} (${k++})`;kullanilan.add(isim);
    const birim=s.birim||'',iv=IVME(birim),y=s.y,fsn=+(1/s.dt).toPrecision(8);
    if(!birim)notlar.push(`${isim}: birim bilgisi yok.`);
    out.push({name:isim,n,t0:s.t0,dt:s.dt,group:`${r.tur}: ${fsn} Hz`,unit:iv||birim,acc:!!iv,fac:iv?IVMEKAT[iv]:1,spd:/^(rpm|rev\/min|1\/min)$/i.test(birim)?1:0,orig:iv?[iv,IVMEKAT[iv]]:null,make:async()=>y.slice()});
  }
  if(!out.length)fail(`${ad}: okunabilir kanal yok. ${notlar.join(' ')}`);
  return{channels:out,notes:notlar,tur:r.tur};
}
// Sorulan bilgileri uygular. c: {zaman:'fs'|'sutun', fs, sutun (seri sırası), zamanBirim, secili:[{ad,birim,olcek}|null]}
function uygula(r,c){
  const notlar=[...r.notlar];let z=null;const eksik=r.seriler.filter(s=>!s.dt);
  if(eksik.length){
    if(c.zaman==='sutun'){
      const t=r.seriler[c.sutun],k=zamanKat(c.zamanBirim);if(!t)fail('Zaman sütunu seçilmedi.');if(!k)fail('Zaman biriminin ne olduğunu seç.');
      z={...esitAdim(t.y,k,t.ad),n:t.y.length,t};notlar.push(`Örnekleme hızı "${t.ad}" sütunundan: ${+(1/z.dt).toPrecision(10)} Hz (zaman birimi ${c.zamanBirim}, kullanıcı seçimi).`);
    }else if(c.zaman==='birim'){const k=zamanKat(c.zamanBirim);if(!k)fail('Zaman biriminin ne olduğunu seç.');z={kat:k};notlar.push(`Zaman birimi dosyada yazılı değil; kullanıcı seçimi: ${c.zamanBirim}.`)}
    else{if(!(c.fs>0)||!Number.isFinite(c.fs))fail('Örnekleme hızını Hz olarak yaz (sıfırdan büyük).');z={dt:1/c.fs,t0:0};notlar.push(r.fsAday&&r.fsAday.fs===c.fs?`Örnekleme hızı dosyadaki "${r.fsAday.ad}" değişkeninden: ${c.fs} Hz. Kayıt 0 s anından başlatıldı.`:`Örnekleme hızı kullanıcı girişi: ${c.fs} Hz. Kayıt 0 s anından başlatıldı.`)}
  }
  const seriler=[];
  r.seriler.forEach((s,i)=>{
    const q=c.secili[i];if(!q||z?.t===s)return;
    let{dt,t0,y}=s;
    if(!dt){
      if(z.kat){if(!s.hamDt)fail(`${s.ad}: örnekleme hızı belirlenemedi.`);dt=s.hamDt*z.kat;t0=s.hamT0*z.kat}
      else{if(z.n&&y.length!==z.n){notlar.push(`${s.ad}: örnek sayısı (${y.length}) zaman sütunundan (${z.n}) farklı, atlandı.`);return}dt=z.dt;t0=z.t0}
    }
    const ad=q.ad||s.ad,birim=temizBirim(q.birim),olcek=q.olcek??1;
    if(!(Number.isFinite(olcek)&&olcek!==0))fail(`${ad}: ölçek sıfırdan farklı bir sayı olmalı.`);
    if(olcek!==1){y=y.map(v=>v*olcek);notlar.push(`${ad}: değerler kullanıcı ölçeğiyle çarpıldı (×${olcek}).`)}
    if(birim!==s.birim&&birim)notlar.push(`${ad}: birim kullanıcı girişi (${birim}).`);
    seriler.push({ad,birim,y,dt,t0});
  });
  return{...r,notlar,seriler};
}

// ---------------- soru penceresi
function el(t,p={},...k){const e=document.createElement(t);Object.assign(e,p);e.append(...k);return e}
function sor(r,dosya){
  return new Promise((tamam,hata)=>{
    const d=el('dialog',{id:'girdiDlg'});d.style.cssText='background:#101c2a;color:#e6eff9;border:1px solid #49d2e4;border-radius:8px;padding:16px;width:min(720px,94vw);max-height:88vh;overflow:auto;font:13px/1.45 system-ui,sans-serif';
    const govde=el('div'),uyari=el('p',{id:'girdiHata'});uyari.style.color='#ffb943';uyari.setAttribute('role','alert');
    let satirKanal=(r.matrisler||[]).map(m=>m.sutun>m.satir),seriler=[],alan={};
    const bitir=()=>{d.close?.();d.remove()};
    const kur=()=>{
      seriler=[...r.seriler];(r.matrisler||[]).forEach((m,i)=>seriler.push(...matrisBol(m,satirKanal[i])));
      const eski=alan,o=[];alan={satir:[]};
      // matris yönü
      (r.matrisler||[]).forEach((m,i)=>{const s=el('select',{id:'girdiYon'+i},new Option('Her sütun bir kanal','s'),new Option('Her satır bir kanal','r'));s.value=satirKanal[i]?'r':'s';s.onchange=()=>{satirKanal[i]=s.value==='r';kur()};o.push(el('p',{},`${m.ad}: ${m.satir}×${m.sutun} matris — `,s))});
      // zaman ekseni
      const eksik=seriler.filter(s=>!s.dt),hamli=eksik.length&&eksik.every(s=>s.hamDt);
      if(!eksik.length)o.push(el('p',{},`Örnekleme hızı dosyadan: ${[...new Set(seriler.map(s=>+(1/s.dt).toPrecision(8)))].join(', ')} Hz`));
      else{
        const birim=()=>{const s=el('select',{id:'girdiZB'},new Option('Zaman birimi seç',''),...['s','ms','µs','min','h'].map(x=>new Option(x,x)));s.value=eski.zb?.value||'';return s};
        alan.zb=birim();
        if(hamli){alan.mod={value:'birim'};o.push(el('p',{},`Dosyada zaman birimi yazılı değil. Örnekleme aralığı ${eksik[0].hamDt} hangi birimde? `,alan.zb))}
        else{
          const adaylar=seriler.map((s,i)=>[s,i]),aday=adaylar.find(([s])=>s.zamanAdayi);
          alan.mod=el('select',{id:'girdiMod'},new Option('Örnekleme hızını Hz olarak gir','fs'),new Option('Zaman sütunu / değişkeni kullan','sutun'));
          alan.mod.value=eski.mod?.value||(r.fsAday||!aday?'fs':'sutun');
          alan.fs=el('input',{id:'girdiFs',type:'text',inputMode:'decimal',size:10,value:eski.fs?.value??(r.fsAday?String(r.fsAday.fs):'')});
          alan.sutun=el('select',{id:'girdiSutun'},...adaylar.map(([s,i])=>new Option(s.ad,i)));alan.sutun.value=eski.sutun?.value??String(aday?aday[1]:0);
          const a=el('label',{},'Örnekleme hızı Hz ',alan.fs),b=el('label',{},'Zaman sütunu ',alan.sutun,' ',alan.zb);
          const goster=()=>{a.hidden=alan.mod.value!=='fs';b.hidden=alan.mod.value!=='sutun'};alan.mod.onchange=goster;goster();
          o.push(el('p',{},alan.mod,' ',a,b));
          if(r.fsAday)o.push(el('p',{},`Dosyadaki "${r.fsAday.ad}" = ${r.fsAday.fs} Hz olarak önerildi; kontrol et.`));
        }
      }
      // kanal tablosu
      const tb=el('table');tb.style.width='100%';
      tb.append(el('tr',{},el('th',{},'Aç'),el('th',{},'Kanal adı'),el('th',{},'Birim'),...(r.olcek?[el('th',{},'Ölçek (değer ×)')]:[]),el('th',{},'Örnek sayısı'),el('th',{},'İlk değerler')));
      seriler.forEach((s,i)=>{
        const c=el('input',{type:'checkbox',checked:s.y.length>=16||seriler.every(q=>q.y.length<16)}),ad=el('input',{type:'text',value:s.ad,size:18}),b=el('input',{type:'text',value:s.birim??(r.olcek?'FS':''),size:8,placeholder:'bilinmiyor'}),k=r.olcek?el('input',{type:'text',inputMode:'decimal',value:'1',size:7}):null;
        b.setAttribute('list','girdiBirimler');b.className='gBirim';ad.className='gAd';c.className='gAc';if(k)k.className='gOlcek';
        alan.satir.push({c,ad,b,k});
        tb.append(el('tr',{},el('td',{},c),el('td',{},ad),el('td',{},b),...(k?[el('td',{},k)]:[]),el('td',{},String(s.y.length)),el('td',{},Array.from(s.y.slice(0,3),v=>String(+v.toPrecision(4))).join(' ; '))));
      });
      o.push(tb);govde.replaceChildren(...o);
    };
    const ac=el('button',{id:'girdiAc',type:'button'},'Aç'),vaz=el('button',{id:'girdiVazgec',type:'button'},'Vazgeç');
    vaz.onclick=()=>{bitir();hata(Error('Dosya açma iptal edildi.'))};d.oncancel=e=>{e.preventDefault();vaz.onclick()};
    ac.onclick=()=>{
      try{
        const say=t=>{const s=String(t??'').trim().replace(',','.');return sayiRe.test(s)?+s:NaN};
        const secim={zaman:alan.mod?.value,fs:say(alan.fs?.value),sutun:alan.sutun?+alan.sutun.value:-1,zamanBirim:alan.zb?.value,secili:alan.satir.map(q=>q.c.checked?{ad:q.ad.value.trim(),birim:q.b.value,olcek:q.k?say(q.k.value):1}:null)};
        const s=uygula({...r,seriler},secim);if(!s.seriler.length)fail('En az bir kanal seç.');
        bitir();tamam(s);
      }catch(e){uyari.textContent=e.message}
    };
    d.append(el('h2',{},`${dosya}: eksik bilgiler`),el('p',{},'Program örnekleme hızını ve birimi varsaymaz. Dosyada yazılı olmayanları gir; bilmediğin birimi boş bırak.'),...r.notlar.map(t=>el('p',{className:'sub'},t)),govde,el('datalist',{id:'girdiBirimler'},...['g','m/s²','mm/s²','mm/s','µm','N','Pa','V','rpm','°C','bar'].map(x=>new Option(x,x))),uyari,el('div',{className:'bar'},ac,vaz));
    try{kur()}catch(e){hata(e);return}
    document.body.append(d);d.showModal();
  });
}

globalThis.aksiGirdi={
  tanir,
  async ac(oku,f,tick){
    let r;try{r=await oku(f,tick)}catch(e){if(e instanceof RangeError&&!/allocation|array length/i.test(e.message)||e instanceof TypeError)fail('Dosya yapısı bozuk: okunamadı.');throw e}
    if(r.sor){yuk('ac');yuk('ref');say('');r=await sor(r,f.name)} // soru penceresi açıkken tarama çubuğu kalmasın
    return kanallar(r,f.name);
  },
  // sınama için
  oku:{csvOku,wavOku,uffOku,matOku,jsonOku},uygula,kanallar,matrisBol
};
