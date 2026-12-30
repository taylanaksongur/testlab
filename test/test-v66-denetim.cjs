// v6.3 bağımsız denetiminde bulunan hatalar geri gelmesin (derlenmiş sayfa, Playwright, file://).
// Önce: python3 birlestir.py. Başka bir sürümü sınamak için: SAYFA=/yol/dosya.html
const fs=require('fs'),os=require('os'),path=require('path'),zlib=require('zlib'),cp=require('child_process');
let pw;try{pw=require('playwright')}catch{pw=require(path.join(cp.execSync('npm root -g').toString().trim(),'playwright'))}
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'v66-')),SAYFA=process.env.SAYFA||path.join(__dirname,'..','ldsf-goruntuleyici.html');
const F=(ad,ic)=>{const p=path.join(dir,ad);fs.writeFileSync(p,ic);return p};
let iyi=0,kotu=0;const ok=(ad,c,bilgi='')=>{c?iyi++:kotu++;if(!c)console.log('HATA '+ad+'  '+String(bilgi).slice(0,300))};
const dene=async(ad,f)=>{try{await f()}catch(e){ok(ad,false,e.message)}};
// ---- dosyalar (program kodundan bağımsız yazılır)
const fsr=4096,n=fsr*12,G=9.80665,ton=[[10,50,.3],[4,200,1.1],[2,1000,.2]]; // hız: V mm/s, f Hz, faz
const t=Array.from({length:n},(_,i)=>i/fsr),ivme=t.map(x=>ton.reduce((s,[V,f,p])=>s+V*1e-3*2*Math.PI*f*Math.cos(2*Math.PI*f*x+p),0));
const hiz=t.map(x=>ton.reduce((s,[V,f,p])=>s+V*Math.sin(2*Math.PI*f*x+p),0)),tepe=Math.max(...hiz.map(Math.abs)),rms=Math.sqrt(ton.reduce((s,[V])=>s+V*V/2,0));
const veri=F('veri.csv','Time [s];A1 [g];B2 [m/s^2];D3 [µm]\n'+t.map((x,i)=>`${x.toFixed(9)};${(ivme[i]/G).toPrecision(12)};${ivme[i].toPrecision(12)};${Math.sin(2*Math.PI*50*x).toFixed(9)}`).join('\n')+'\n');
const wavExt=(()=>{const y=[0,16384,-32768,8192],d=Buffer.alloc(8),f=Buffer.alloc(40);y.forEach((v,i)=>d.writeInt16LE(v,2*i));
  f.writeUInt16LE(0xFFFE,0);f.writeUInt16LE(1,2);f.writeUInt32LE(8000,4);f.writeUInt32LE(16000,8);f.writeUInt16LE(2,12);f.writeUInt16LE(16,14);f.writeUInt16LE(22,16);f.writeUInt16LE(16,18);Buffer.from('0100000000001000800000aa00389b71','hex').copy(f,24);
  const b=(id,q)=>{const h=Buffer.alloc(8);h.write(id,0,'latin1');h.writeUInt32LE(q.length,4);return Buffer.concat([h,q])},g=Buffer.concat([Buffer.from('WAVE'),b('fmt ',f),b('data',d)]);return b('RIFF',g)})();
const uff=(sinif,eksen,birim)=>{const s=(v,w)=>String(v).padStart(w),e=v=>s(v.toExponential(5).replace(/e([+-])(\d)$/,'e$10$2'),13);
  return['    -1','    58','Kayit','NONE','NONE','NONE','NONE',`${s(sinif,5)}${s(0,10)}${s(0,5)}${s(0,10)} NONE      ${s(1,10)}${s(3,4)} NONE      ${s(1,10)}${s(1,4)}`,`${s(4,10)}${s(4,10)}${s(1,10)}${e(0)}${e(.001)}${e(0)}`,
    `${s(eksen,10)}${s(0,5)}${s(0,5)}${s(0,5)} ${'NONE'.padEnd(20)} ${birim.padEnd(20)}`,`${s(12,10)}${s(0,5)}${s(0,5)}${s(0,5)} ${'NONE'.padEnd(20)} ${'g'.padEnd(20)}`,`${s(0,10)}    0    0    0 NONE                 NONE`,`${s(0,10)}    0    0    0 NONE                 NONE`,
    '  1.00000000000e+00  2.00000000000e+00  3.00000000000e+00  4.00000000000e+00','    -1',''].join('\n')};
const matBas=Buffer.concat([Buffer.from('MATLAB 5.0 MAT-file'.padEnd(124)),Buffer.from([0,1,0x49,0x4d])]),matOge=(tip,d)=>{const h=Buffer.alloc(8);h.writeUInt32LE(tip,0);h.writeUInt32LE(d.length,4);return Buffer.concat([h,d])};
const matBomba=Buffer.concat([matBas,matOge(15,zlib.deflateSync(Buffer.alloc(540*2**20)))]),matBozuk=Buffer.concat([matBas,matOge(14,matOge(6,Buffer.alloc(0)))]);
const kars=(ad,k)=>F(ad,'Duration [s];N1 [rpm];EGT [degC];P [bar]\n'+Array.from({length:30000},(_,i)=>`${(i*.02).toFixed(2)};${5000+100*Math.sin(i/900)};${600+20*Math.sin(i/700)+k+Math.sin(i*1.7)};${4+.1*Math.sin(i/300)+.01*Math.sin(i*2.3+k)}`).join('\n')+'\n');
const birimsiz=F('birimsiz.csv','Time;N1 [rpm]\n0;1000\n1;1100\n2;1200\n'),ms=F('ms.csv','Time [ms];N1 [rpm]\n0;1000\n500;1100\n1000;1200\n');
(async()=>{
  const b=await pw.chromium.launch();
  for(const dil of['tr','en']){
    const cx=await b.newContext({acceptDownloads:true,viewport:{width:1400,height:950}}),g=await cx.newPage(),hata=[],ag=[];
    g.on('pageerror',e=>hata.push(e.message));g.on('console',m=>m.type()==='error'&&hata.push(m.text()));cx.on('request',r=>/^(https?|wss?):/.test(r.url())&&ag.push(r.url()));
    await g.goto('file://'+SAYFA);await g.waitForTimeout(600);if(dil==='en'){await g.click('#dilEn');await g.waitForTimeout(500)}
    const bekle=async()=>{await g.waitForTimeout(150);await g.waitForFunction(()=>!/^(Hesaplanıyor|Computing|Calculating|Kanal yükleniyor)/.test(document.getElementById('fr').textContent)&&!document.getElementById('yuk').children.length,null,{timeout:60000});await g.waitForTimeout(120)};
    const nav=async i=>{await g.evaluate(i=>document.querySelector(`[data-nav="${i}"]`).click(),i);await bekle()};
    const sec=async(id,v)=>{await g.evaluate(([i,v])=>{const e=document.getElementById(i);if(e.type==='checkbox')e.checked=v;else e.value=v;e.dispatchEvent(new Event('change'))},[id,v]);await bekle()};
    const metin=id=>g.evaluate(i=>{const e=document.getElementById(i);return e&&!e.hidden?e.textContent:''},id),ac=async p=>{await g.setInputFiles('#file',p);await g.waitForTimeout(500);await bekle()};
    const kanal=async(ad,a)=>{await g.evaluate(([n,a])=>{const l=[...document.querySelectorAll('#list label')].find(l=>l.querySelector('span')?.textContent===n),i=l.querySelector('input');if(i.checked!==a)i.click()},[ad,a]);await bekle()};
    const oku=(ad,buf)=>g.evaluate(async([ad,s])=>{const f=new File([Uint8Array.from(atob(s),c=>c.charCodeAt(0))],ad);try{const o=await aksiGirdi.tanir(f),r=await o(f);return{s:r.seriler.map(q=>({y:[...q.y],dt:q.dt})),n:r.notlar.join(' ')}}catch(e){return{h:e.message}}},[ad,Buffer.from(buf).toString('base64')]);
    const duzen=async(d,seri)=>{await g.evaluate(()=>document.getElementById('grf_freq').click());await g.evaluate(([d,seri])=>{const yaz=(e,v)=>{if(e.type==='checkbox')e.checked=v;else e.value=v;e.dispatchEvent(new Event('change'))};for(const k in d)yaz(document.querySelector(`#grfDlg [data-g="${k}"]`),d[k]);for(const e of document.querySelectorAll('#grfDlg input[placeholder]'))if(seri?.[e.placeholder])yaz(e,seri[e.placeholder])},[d,seri]);
      await g.evaluate(()=>document.getElementById('grfUygula').click());const acik=await g.evaluate(()=>document.getElementById('grfDlg').open);if(acik)await g.evaluate(()=>document.getElementById('grfDlg').close());await bekle();return acik};
    const sifirla=async()=>{await g.evaluate(()=>{document.getElementById('grf_freq').click();document.getElementById('grfSifirla').click()});await bekle()};
    const cizim=()=>g.evaluate(()=>document.getElementById('freq').plots.map(p=>p.x));

    await dene('girdi',async()=>{
      let r=await oku('a.wav',wavExt);ok(dil+' WAV genişletilmiş biçim okunur',r.s&&r.s[0].y.join()==='0,0.5,-1,0.25'&&r.s[0].dt===1/8000,JSON.stringify(r));
      r=await oku('a.uff',uff(1,17,'s'));ok(dil+' UFF zaman kaydı okunur',r.s?.[0].y.join()==='1,2,3,4'&&r.s[0].dt===.001,JSON.stringify(r));
      ok(dil+' UFF otokorelasyon zaman kaydı sayılmaz',!!(await oku('a.uff',uff(7,17,'s'))).h);ok(dil+' UFF frekans eksenli kayıt zaman sayılmaz',!!(await oku('a.uff',uff(1,18,'NONE'))).h);
      r=await oku('a.json','{"sampleRate":1000,"channels":[{"name":"a","unit":"g","data":[1,2],"scale":9.81}]}');ok(dil+' JSON kullanılmayan ölçek yazılır',/channels\.scale/.test(r.n||''),JSON.stringify(r));
      r=await oku('a.mat',matBozuk);ok(dil+' bozuk MAT okunaklı hata verir',r.h&&!/undefined|DataView|bounds/.test(r.h),r.h);
      if(dil==='tr'){r=await oku('b.mat',matBomba);ok('küçük dosyadan 512 MB üstü açılmaz',/512 MB/.test(r.h||''),r.h)}
    });
    await dene('mm/s',async()=>{
      await ac(veri);await kanal('B2',true);await kanal('D3',true);await sec('sq','vel');
      const st=await g.evaluate(()=>[...document.querySelectorAll('#st tr')].map(r=>[...r.children].map(c=>c.textContent)));
      for(const ad of['A1','B2']){const r=st.find(q=>q[0].startsWith(ad));ok(`${dil} ${ad} çok tonlu hız RMS ve tepe`,/mm\/s\]/.test(r[0])&&Math.abs(+r[1]/rms-1)<2e-3&&Math.abs(+r[2]/tepe-1)<2e-3,r.join('|')+` beklenen ${rms} ${tepe}`)}
      ok(dil+' ivme olmayan kanal hıza çevrilmez',/^D3 \[µm\]/.test(st.find(q=>q[0].startsWith('D3'))[0]));
      await sec('sqf','0');ok(dil+' geçersiz alt frekansta tanım cümlesi yazılmaz',!/0–0 Hz/.test(await metin('statNot2')),await metin('statNot2'));await sec('sqf','10');await sec('sq','');await kanal('D3',false);await kanal('B2',false);
    });
    await dene('düzenleyici',async()=>{
      await nav('amp');ok(dil+' ters sınır kabul edilmez',await duzen({xmin:'5',xmax:'3'}));ok(dil+' log eksende 0 sınırı kabul edilmez',await duzen({xlog:true,xmin:'0'}));
      ok(dil+' geçerli sınır kabul edilir',!await duzen({xlog:true,xmin:'20',xmax:'500'}));const x=(await cizim())[0];ok(dil+' log sınır uygulanır',Math.abs(x[0]-Math.log10(20))<1e-9&&Math.abs(x[1]-Math.log10(500))<1e-9,x);
      ok(dil+' elle sınır grafiğin altında yazar',/20 – 500/.test(await metin('grafikNot')),await metin('grafikNot'));await sifirla();ok(dil+' sıfırlayınca not kalkar',!await metin('grafikNot'));
      await duzen({xlog:true});await sec('xmin','30');await sec('xmax','300');const y=(await cizim())[0];ok(dil+' genel X sınırı log eksende de geçerli',Math.abs(y[0]-Math.log10(30))<1e-9,y);await sec('xmin','');await sec('xmax','');await sifirla();
      await duzen({lejant:'sagust'},{A1:'YENI-AD'});ok(dil+' lejant adı',(await g.evaluate(()=>aksiRapor.svgCiz('freq'))).includes('YENI-AD'));
      await kanal('D3',true);await kanal('A1',false);const s=await g.evaluate(()=>aksiRapor.svgCiz('freq'));ok(dil+' ad başka kanala geçmez',!s.includes('YENI-AD')&&s.includes('D3'));await kanal('A1',true);await kanal('D3',false);await sifirla();
      await nav('cross');await kanal('B2',true);await nav('env');await duzen({ylog:true,xlog:true});ok(dil+' log eksende çizilemeyen değer sayısı yazar',/(çizilemedi|could not be drawn)/.test(await metin('grafikNot')),await metin('grafikNot'));await sifirla();await kanal('B2',false);
    });
    await dene('çizim',async()=>{
      await nav('amp');await nav('modal');ok(dil+' hata veren sekmede önceki grafik kalmaz',await g.evaluate(()=>!document.getElementById('freq').plots.length&&document.getElementById('freq').clientHeight<160)&&/N/.test(await metin('fr')),await metin('fr'));
      await nav('band');const dolu=()=>g.evaluate(()=>{const c=document.getElementById('freq'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=3;i<d.length;i+=4)if(d[i]>200)n++;return n});ok(dil+' Band RMS çubuğu çizilir',await dolu()>5000,await dolu());
      await sec('fhi','99999');ok(dil+' hesaplanamayan bant nedeni yazar',/Nyquist/.test(await metin('fr')),await metin('fr'));await sec('fhi','500');
      for(const i of['amp','env','mturev','mdagilim','spec']){await nav(i);
        const r=await g.evaluate(async()=>{const c=document.getElementById('freq'),w=c.clientWidth,h=parseFloat(c.style.height),im=new Image();await new Promise((r,j)=>{im.onload=r;im.onerror=()=>j(Error('SVG açılmadı'));im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(aksiRapor.svgCiz('freq'))});
          const al=q=>{const o=document.createElement('canvas');o.width=w>>1;o.height=h>>1;const g=o.getContext('2d');g.fillStyle=getComputedStyle(document.body).backgroundColor;g.fillRect(0,0,o.width,o.height);g.imageSmoothingQuality='high';g.drawImage(q,0,0,o.width,o.height);return g.getImageData(0,0,o.width,o.height).data},A=al(c),B=al(im);let k=0;for(let i=0;i<A.length;i+=4)if(Math.abs(A[i]-B[i])+Math.abs(A[i+1]-B[i+1])+Math.abs(A[i+2]-B[i+2])>150)k++;return 400*k/A.length});
        ok(`${dil} SVG ekranla aynı: ${i}`,r<1.5,`%${r}`)}
    });
    await dene('proje',async()=>{
      await nav('psd');await sec('au','m/s²');const p=await g.evaluate(()=>aksiProje.topla());await sec('au','');await ac(veri);
      const n1=await g.evaluate(p=>aksiProje.uygula(p),p);await bekle();ok(dil+' aynı dosyada yanlış uyuşmazlık uyarısı yok',!n1.length,n1.join(' | '));
      ok(dil+' proje birimi ve sekmeyi geri yükler',await g.evaluate(()=>document.getElementById('au').value)==='m/s²'&&/A1 \[m\/s²\]/.test(await metin('st'))&&/PSD/.test(await metin('analysisName')),await metin('st'));
      const k=JSON.parse(JSON.stringify(p));k.ayarlar.file={v:'x'};k.sensor.pts={fan:[null,{x:.5,y:.5,l:{},ch:'abc'}]};k.grafik={psd:{not:{a:1},seri:5}};k.motor={cfg:{miller:5}};k.secim.sel=['a',null];
      const n2=await g.evaluate(p=>aksiProje.uygula(p).catch(e=>['İSTİSNA '+e.message]),k);await bekle();ok(dil+' bozuk proje istisna üretmez',!/İSTİSNA/.test(n2.join()),n2.join(' | '));
      await g.reload();await g.waitForTimeout(600);await ac(veri);await nav('psd');ok(dil+' bozuk projeden sonra sayfa çalışır',(await cizim()).length===1);
    });
    await dene('rapor',async()=>{
      const kotuAd='</text><script>window.PWN=1</script>"&\x01',h=F('x"><img src=x onerror=window.PWN=2>.csv','Time [s];'+kotuAd+' [g]\n'+t.slice(0,4096).map((x,i)=>`${x.toFixed(9)};${ivme[i].toFixed(6)}`).join('\n')+'\n');await ac(h);await nav('amp');
      await g.evaluate(()=>aksiGrafik.yukle({amp:{baslik:'<img src=x onerror=window.PWN=3>',lejant:'sagust',not:[{tur:'v',x:'64',y:'',metin:'</text><script>window.PWN=4</script>',panel:1}]}}));await nav('psd');await nav('amp');
      const r=await g.evaluate(()=>{const s=aksiRapor.svgCiz('freq'),d=new DOMParser().parseFromString(s,'image/svg+xml');return{html:aksiRapor.htmlRapor(),hata:d.querySelectorAll('parsererror').length,kod:d.querySelectorAll('script,img,foreignObject').length}});
      ok(dil+' SVG geçerli XML ve kodsuz',!r.hata&&!r.kod,JSON.stringify([r.hata,r.kod]));const q=await cx.newPage();await q.goto('file://'+F(dil+'-rapor.html',r.html));await q.waitForTimeout(200);
      ok(dil+' HTML raporda kod çalışmaz',await q.evaluate(()=>window.PWN===undefined&&!document.querySelector('script,[onerror]'))&&await g.evaluate(()=>window.PWN===undefined));await q.close();await g.evaluate(()=>aksiGrafik.yukle({}));
    });
    await dene('test verisi',async()=>{
      for(const f of[ms,birimsiz]){await g.setInputFiles('#tdvIn',f);await g.waitForTimeout(700)}
      let k=null;for(const f of g.frames())if(await f.evaluate(()=>!!globalThis.devirKaynagi))k=f;
      const al=i=>k.evaluate(i=>devirKaynagi.oku(i,['N1']).then(r=>r.t.join(),e=>'HATA:'+e.message),i);ok(dil+' ms zaman saniyeye çevrilir',await al(0)==='0,0.5,1',await al(0));ok(dil+' birimsiz zaman saniye varsayılmaz',/^HATA:.*\[ms\]/.test(await al(1)),await al(1));
    });
    await dene('arka plan işi',async()=>{
      await g.click('#appKar');await g.waitForTimeout(500);let k=null;for(const f of g.frames())if(f!==g.mainFrame()&&await f.evaluate(()=>!!document.getElementById('refFile')))k=f;
      await k.setInputFiles('#refFile',[kars('r1.csv',0),kars('r2.csv',1)]);await k.waitForTimeout(600);await k.setInputFiles('#invFile',kars('i.csv',3));await k.waitForTimeout(600);
      const kur=o=>k.evaluate(o=>{for(const[i,v]of Object.entries(o)){const e=document.getElementById(i);e.value=v;e.dispatchEvent(new Event('change'))}},o),sus=async()=>{await k.waitForTimeout(250);await k.waitForFunction(()=>!document.getElementById('yuk').children.length,null,{timeout:60000});await k.waitForTimeout(150)},sek=async s=>{await k.evaluate(s=>document.querySelector(`#sekmeler [data-s=${s}]`).click(),s);await sus()};
      await kur({mode:'time',speed:'N1',crit:'z'});await k.click('#calistir');await k.waitForFunction(()=>!document.getElementById('calistir').disabled&&!document.getElementById('sonuc').hidden,null,{timeout:60000});await sek('anom');
      await kur({anT0:'10',anT1:'100',anTaban:'pencere'});await sus();await kur({anYontem:'cp',anBlok:'0.02'});await kur({anYontem:'spc'});await sus();
      const not=await k.locator('#anNot').textContent();ok(dil+' yerini yeni hesap alan iş "iptal edildi" yazmaz',!/iptal edildi|cancelled|canceled/i.test(not)&&not.length>20,not);
      await sek('ilis');await k.evaluate(()=>{const e=document.getElementById('ilOlcu');e.value='mi';e.dispatchEvent(new Event('change'));return new Promise(r=>{const z=setInterval(()=>{const b=document.querySelector('#yuk button');if(b){clearInterval(z);b.click();setTimeout(r,200)}},1);setTimeout(()=>{clearInterval(z);r()},5000)})});
      ok(dil+' iptalden sonra eski matris kalmaz',await k.evaluate(()=>!document.querySelector('#mInv tr'))&&/iptal|cancel/i.test(await k.locator('#ilNot').textContent()),await k.locator('#ilNot').textContent());
      await kur({ilOlcu:'pearson'});await sus();ok(dil+' iptalden sonra yeniden hesaplanır',await k.evaluate(()=>document.querySelectorAll('#mInv tr').length)>2);
    });
    ok(dil+' sayfa hatası yok',!hata.length,hata.join(' | '));ok(dil+' ağ isteği yok',!ag.length,ag.join());await cx.close();
  }
  await b.close();fs.rmSync(dir,{recursive:true,force:true});console.log(`${iyi} denetim geçti, ${kotu} hata`);process.exit(kotu?1:0);
})();
