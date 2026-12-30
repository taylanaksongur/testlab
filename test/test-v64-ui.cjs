// v6.4: ortak grafik düzenleyici, proje kaydet/yükle, rapor, mm/s ve menü sırası (derlenmiş sayfa, Playwright, TR ve EN).
// Önce: python3 birlestir.py. Ekran görüntüleri: $SHOTS
const fs=require('fs'),os=require('os'),path=require('path'),cp=require('child_process');
let pw;try{pw=require('playwright')}catch{pw=require(path.join(cp.execSync('npm root -g').toString().trim(),'playwright'))}
const R=path.join(__dirname,'..'),out=process.env.SHOTS||fs.mkdtempSync(path.join(os.tmpdir(),'v64-'));fs.mkdirSync(out,{recursive:true});
let html=fs.readFileSync(path.join(R,'ldsf-goruntuleyici.html'),'utf8');const YER='// ---- örnek veri';if(!html.includes(YER))throw Error('işaret yok');
html=html.replace(YER,()=>'globalThis.__start=r=>start(r,"sentetik");\n'+YER);const sayfa=path.join(out,'_sinama.html');fs.writeFileSync(sayfa,html);
// ACC 1: 100 Hz, 1 g; ACC 2: 2000 Hz taşıyıcı, 37 Hz %50 genlik modülasyonu; Tach: 25 Hz darbe; Gerilme: ivme olmayan kanal
const YUKLE=`(()=>{const fs=8192,n=1<<17,f32=g=>Float32Array.from({length:n},(_,i)=>g(i/fs)),T=2*Math.PI;
const ch=(name,unit,d)=>({name,unit,acc:unit==='g',spd:0,fac:unit==='g'?1/9.80665:1,orig:[unit,unit==='g'?1/9.80665:1],n,t0:0,dt:1/fs,group:'sentetik',make(){return d.slice()}});
__start({notes:['SENTETIK'],channels:[ch('ACC 1','g',f32(t=>Math.sin(T*100*t))),ch('ACC 2','g',f32(t=>(1+.5*Math.sin(T*37*t))*Math.sin(T*2000*t))),
ch('Tach','V',f32(t=>(t*25)%1<.1?5:0)),ch('Gerilme','MPa',f32(t=>60*Math.sin(T*13*t)))]})})()`;
const VPK=9.80665/(2*Math.PI*100)*1000,VRMS=VPK/Math.SQRT2; // v = a/(2πf)
(async()=>{
  const b=await pw.chromium.launch();let bad=0;const ok=(ad,c,info='')=>{console.log((c?'ok   ':'HATA ')+ad+(c?(info?'  ['+info+']':''):'  '+info));if(!c)bad++};
  for(const dil of['tr','en']){
    const g=await b.newPage({viewport:{width:1400,height:950},acceptDownloads:true}),err=[],net=[];
    g.on('pageerror',e=>err.push(e.message));g.on('console',m=>m.type()==='error'&&err.push(m.text()));g.on('request',r=>/^(https?|wss?):/.test(r.url())&&net.push(r.url()));
    await g.goto('file://'+sayfa);await g.waitForTimeout(800);
    if(dil==='en'){await g.click('#dilEn');await g.waitForTimeout(500)}
    const bekle=async()=>{await g.waitForTimeout(300);await g.waitForFunction(()=>!/Hesaplanıyor|Calculating|Computing|yükleniyor|Loading/i.test(document.getElementById('fr').textContent),null,{timeout:120000});await g.waitForTimeout(300)};
    const nav=async id=>{await g.evaluate(id=>document.querySelector(`[data-nav="${id}"]`).click(),id);await bekle()};
    const sec=async(id,v)=>{await g.evaluate(([id,v])=>{const e=document.getElementById(id);if(e.tagName==='SELECT'){const o=[...e.options].find(o=>o.value===v||o.text===v);e.value=o.value}else e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}))},[id,v]);await bekle()};
    const txt=id=>g.evaluate(id=>document.getElementById(id)?.textContent||'',id);
    const tik=async s=>{await g.evaluate(s=>document.querySelector(s).click(),s);await g.waitForTimeout(500)};
    const indir=async s=>{const[d]=await Promise.all([g.waitForEvent('download',{timeout:30000}),tik(s)]);const p=path.join(out,dil+'-'+d.suggestedFilename());await d.saveAs(p);return p};
    const tablo=async()=>{const t=fs.readFileSync(await indir('#gc'),'utf8').trim().split(/\r?\n/).map(r=>r.split(/[,;\t]/).map(c=>c.replace(/^"|"$/g,''))),b=t.findIndex(r=>r.some(h=>/^(order|eo|zaman s|time[ _]s)/i.test(h)));return t.slice(Math.max(0,b))};
    const shot=n=>g.screenshot({path:path.join(out,dil+'-'+n+'.png')});
    await g.evaluate(YUKLE);await g.waitForTimeout(2000);
    for(const ad of['ACC 1','ACC 2','Gerilme']){const l=g.locator('label',{hasText:ad}).locator('input[type=checkbox]').first();if(await l.count()&&!await l.isChecked()){await l.check();await g.waitForTimeout(600)}}
    // 1) menü sırası
    const grup=await g.evaluate(()=>[...document.querySelectorAll('#analysisNav *')].filter(e=>!e.children.length&&/^\s*\d\d\b/.test(e.textContent)).map(e=>+e.textContent.match(/\d\d/)[0]));
    ok(dil+' menü grupları sayısal sırada',grup.length>3&&grup.every((v,i)=>!i||v>grup[i-1]),grup.join(','));
    // 2) mm/s: istatistik tablosu
    await nav('amp');await sec('sq','vel');await sec('sqf','10');
    const st=await g.evaluate(()=>[...document.querySelectorAll('#st tr')].map(r=>[...r.children].map(c=>c.textContent)));
    const s1=st.find(r=>r[0].startsWith('ACC 1')),sg=st.find(r=>r[0].startsWith('Gerilme'));
    const sayi=s=>parseFloat(String(s).replace(',','.'));
    ok(dil+' istatistik ACC 1 hız RMS = a/(2πf)',s1&&/mm\/s/.test(s1.join(' '))&&Math.abs(sayi(s1[1])/VRMS-1)<.02,JSON.stringify(s1)+' beklenen '+VRMS);
    ok(dil+' ivme olmayan kanal mm/s sayılmaz',sg&&!/mm\/s/.test(sg.join(' ')),JSON.stringify(sg)+' | '+await txt('statNot2'));
    console.log('     statNot2:',await txt('statNot2'));await shot('istatistik');await sec('sq','');
    // kokpit mm/s ve Ayrı pencere çizimi
    await sec('sq','vel');await tik('#overview');await bekle();await g.waitForTimeout(1000);
    const kok=await g.evaluate(()=>document.querySelector('main').innerText);ok(dil+' kokpitte mm/s',/mm\/s/.test(kok)&&/15[.,]6|11[.,]0/.test(kok),(kok.match(/.{0,40}mm\/s.{0,40}/g)||[]).slice(0,6).join(' | '));await shot('kokpit');
    await sec('sq','');await nav('amp');
        // 3) order tracking mm/s
    await g.evaluate(()=>{document.getElementById('n1').value='1500'});
    await nav('ang');await sec('angSpeed','c');await sec('extraCh','ACC 1');await sec('angQ','vel');
    let t=await tablo(),m=t.slice(1).map(r=>[+r[0],+r[1]]).filter(r=>r[1]>0).sort((a,b)=>b[1]-a[1])[0];
    ok(dil+' order tracking mm/s tepe EO 4',/mm\/s/.test(t[0]?.join())&&m&&Math.abs(m[0]-4)<.1&&Math.abs(m[1]/VPK-1)<.05,JSON.stringify([t[0],m,await txt('fr')]));await shot('order');
    await sec('extraCh','Gerilme');ok(dil+' order tracking ivme dışı kanalda gerekçe',!await g.locator('#gc').isEnabled(),await txt('fr'));console.log('     ',await txt('fr'));
    await sec('angQ','');
    // 4) tach senkron ve Bode mm/s
    for(const tab of['sync','bode']){
      await nav(tab);await sec('advancedCh','ACC 1');await sec('tach','Tach');await sec('syncOrder','4');await sec('advQ','vel');
      t=await tablo();const i=tab==='sync'?1:t[0]?.findIndex(h=>/mm\/s/.test(h)),v=t.slice(1).filter(r=>tab!=='sync'||r[0]==='4').map(r=>+r[i]).filter(Number.isFinite),ort=v.reduce((a,b)=>a+b,0)/v.length;
      if(tab==='sync')ok(dil+' senkron tablo başlığında birim',/mm\/s/.test(t[0].join()),t[0].join());
      ok(dil+' '+tab+' mm/s genlik',i>=0&&v.length&&Math.abs(ort/VPK-1)<.05,JSON.stringify([t[0],t[1],await txt('fr')]));await shot(tab);await sec('advQ','');
    }
    // 5) envelope mm/s
    await nav('env');await sec('advancedCh','ACC 2');await sec('envLo','1500');await sec('envHi','2500');await sec('advQ','vel');
    console.log('     env notu:',(await txt('extraNote')).slice(0,300));
    const ec=fs.readFileSync(await indir('#gc'),'utf8').trim().split(/\r?\n/).map(r=>r.split(/[,;\t]/)),bas=ec.findIndex(r=>r.some(h=>/mm\/s/.test(h))),ei=ec[bas]?.findIndex(h=>/mm\/s/.test(h)),et=ec.slice(bas+1).map(r=>[+r[0],+r[ei]]).filter(r=>r[0]>1&&r[0]<200).sort((a,b)=>b[1]-a[1])[0],bek=.5*9.80665/(2*Math.PI*2000)*1000;
    ok(dil+' envelope mm/s 37 Hz',ei>=0&&et&&Math.abs(et[0]-37)<1&&Math.abs(et[1]/bek-1)<.1,JSON.stringify([ec.slice(0,4),et,bek]));await shot('envelope');await sec('advQ','');
    // 6) grafik düzenleyici
    await nav('amp');await tik('#grf_freq');
    const gf=async(k,v)=>g.locator(`#grfDlg [data-g="${k}"]`).first().evaluate((e,v)=>{if(e.type==='checkbox')e.checked=v;else e.value=v;e.dispatchEvent(new Event('input'));e.dispatchEvent(new Event('change'))},v);
    await gf('baslik','Deneme başlığı');await gf('xl','Eksen X özel');await gf('yl','Eksen Y özel');await gf('xmin','10');await gf('xmax','1000');await gf('xlog',true);await gf('kalin','3');
    await tik('#grfNot');for(const[k,v]of[['x','100'],['y','0.5'],['metin','NOT-100']])await g.locator(`#grfDlg [data-n="${k}"]`).evaluate((e,v)=>{e.value=v;e.dispatchEvent(new Event('change'))},v);
    await shot('duzenle');const renkler=await g.locator('#grfDlg input[type=color]').evaluateAll(l=>l.map(e=>e.value));ok(dil+' renk seçiciler çizgi renklerini gösterir',renkler.length>=2&&new Set(renkler).size>1,renkler.join());await tik('#grfUygula');await bekle();
    const eks=await g.evaluate(()=>{const p=document.getElementById('freq').plots?.[0];return p&&{x:p.x,xlog:p.xlog}});
    ok(dil+' düzenleyici: log x ve sınırlar',eks&&eks.xlog&&Math.abs(eks.x[0]-1)<1e-6&&Math.abs(eks.x[1]-3)<1e-6,JSON.stringify(eks));
    ok(dil+' düzenleyici: başlık',await txt('freqBaslik')==='Deneme başlığı');await g.locator('#freq').screenshot({path:path.join(out,dil+'-grafik.png')});
    await tik('#grf_time');await gf('baslik','Zaman başlığı');await tik('#grfUygula');ok(dil+' zaman grafiği başlığı',await txt('timeBaslik')==='Zaman başlığı');
    const[pen]=await Promise.all([g.waitForEvent('popup'),g.evaluate(()=>[...document.querySelectorAll('button')].find(b=>/^(Ayrı pencere|New window)$/.test(b.textContent.trim())&&b.offsetParent).click())]);await pen.waitForTimeout(1500);pen.on('pageerror',e=>err.push(e.message));
    await pen.screenshot({path:path.join(out,dil+'-pencere.png')});await pen.close();
    // 7) rapor
    await tik('#railReport');await shot('rapor');
    const rh=fs.readFileSync(await indir('#rprHtml'),'utf8'),svg=fs.readFileSync(await indir('#rprSvg'),'utf8'),png=fs.readFileSync(await indir('#rprPng'));
    ok(dil+' HTML rapor: dosya, başlık, SVG, sınırlama',/sentetik/.test(rh)&&rh.includes('Deneme başlığı')&&rh.includes('<svg')&&(dil==='en'?/Limitations/:/Sınırlamalar/).test(rh)&&!/NaN|undefined/.test(rh.replace(/<image[^>]*>|data:[^"']*/g,'')),(rh.match(/.{40}(NaN|undefined).{40}/)||[''])[0]);
    ok(dil+' SVG vektör',svg.startsWith('<')&&/<(path|line|polyline)/.test(svg)&&svg.includes('NOT-100')&&svg.includes('Eksen X özel'),svg.slice(0,100));
    ok(dil+' PNG',png.slice(1,4).toString()==='PNG'&&png.length>5000,png.length);
    await g.evaluate(()=>window.__yaz=0);await tik('#rprYazdir');await g.waitForTimeout(800);ok(dil+' yazdırma çerçevesi',await g.locator('#rprCerceve').count()===1,await txt('rprDurum'));
    const r2=await b.newPage();await r2.setContent(rh);await r2.screenshot({path:path.join(out,dil+'-rapor-html.png'),fullPage:true});await r2.close();
    await tik('#rprKapat');
    // 8) proje
    await tik('#railProje');const pj=await indir('#prjKaydet'),ptxt=fs.readFileSync(pj,'utf8'),p=JSON.parse(ptxt);
    ok(dil+' proje: ham veri yok',ptxt.length<30000&&!/"data"|"make"/.test(ptxt)&&p.dosya.kanallar.length===4&&p.grafik.amp?.baslik==='Deneme başlığı',ptxt.length);
    await g.locator('#prjDlg').evaluate(d=>d.close());
    await tik('#grf_freq');await tik('#grfSifirla');await g.evaluate(()=>document.getElementById('grfDlg')?.close());await bekle();await sec('sqf','25');await nav('psd');
    await tik('#railProje');await g.setInputFiles('#prjDosya',pj);await g.waitForTimeout(2500);await bekle();
    const son=await g.evaluate(()=>({sqf:document.getElementById('sqf').value,b:document.getElementById('freqBaslik')?.textContent,nav:document.querySelector('[data-nav].active')?.dataset.nav}));
    ok(dil+' boş seçimler uyarı üretmez',!/compareCh|forceCh/.test(await txt('prjSonuc')));ok(dil+' proje geri yüklendi',son.sqf==='10'&&son.b==='Deneme başlığı'&&son.nav==='amp',JSON.stringify(son)+' '+await txt('prjSonuc'));console.log('     ',await txt('prjSonuc'));await shot('proje');
    p.dosya.ad='baska.ldsf';p.dosya.kanallar[0].n=5;p.dosya.kanallar.push({ad:'YOK',birim:'g',n:1,dt:1});const p2=path.join(out,dil+'-uyumsuz.json');fs.writeFileSync(p2,JSON.stringify(p));
    await g.setInputFiles('#prjDosya',p2);await g.waitForTimeout(2500);const u=await txt('prjSonuc');ok(dil+' uyuşmazlık bildirilir',/baska\.ldsf/.test(u)&&/YOK/.test(u)&&/ACC 1/.test(u),u);
    fs.writeFileSync(p2,'{"x":1}');await g.setInputFiles('#prjDosya',p2);await g.waitForTimeout(800);console.log('      kötü dosya:',await txt('prjSonuc'));await shot('proje-hata');
    if(dil==='en'){const tr=await g.evaluate(()=>['prjDlg','rprDlg','grfDlg'].map(i=>document.getElementById(i)?.innerText||'').join('\n').split('\n').filter(s=>/[çğışÇĞİŞ]/.test(s.replace(/Deneme başlığı|Zaman başlığı/g,''))));ok('en pencerelerde Türkçe kalmadı',!tr.length,tr.join(' | '))}
    ok(dil+' sayfa hatası / ağ yok',!err.length&&!net.length,JSON.stringify([err,net]));
    await g.evaluate(()=>localStorage.clear());await g.close();
  }
  // 9) Karşılaştırma: ağır hesaplar arka plan işçisinde, ilerleme ve iptal (büyük seçim)
  {const ADS=['N1 [rpm]',...Array.from({length:40},(_,i)=>`T${i+1} [degC]`)];
  const dosya=(ad,n,tohum)=>{let s=tohum;const r=()=>(s=(s*16807)%2147483647)/2147483647;const p=path.join(out,ad);
    fs.writeFileSync(p,['Time [s]',...ADS].join('\t')+'\n'+Array.from({length:n},(_,i)=>{const t=i/10,N=5000+4000*Math.sin(t/120);return[t.toFixed(1),N.toFixed(1),...Array.from({length:40},(_,k)=>(20+k+N*(1+k%5)/1000+r()).toFixed(3))].join('\t')}).join('\n')+'\n');return p};
  const refs=[1,2,3].map(i=>dosya(`ref${i}.txt`,30000,100+i)),inv=dosya('inv.txt',30000,999);
  for(const dil of['tr','en']){
    const g=await b.newPage({viewport:{width:1400,height:950}}),err=[],net=[];
    g.on('pageerror',e=>err.push(e.message));g.on('console',m=>m.type()==='error'&&err.push(m.text()));g.on('request',r=>/^(https?|wss?):/.test(r.url())&&net.push(r.url()));
    await g.goto('file://'+path.join(R,'ldsf-goruntuleyici.html'));await g.waitForTimeout(800);
    if(dil==='en'){await g.click('#dilEn');await g.waitForTimeout(800)}
    await g.getByRole('tab',{name:dil==='en'?'Comparison':'Karşılaştırma'}).or(g.getByRole('button',{name:dil==='en'?'Comparison':'Karşılaştırma',exact:true})).first().click();await g.waitForTimeout(1500);
    const f=await(await g.$('#karFrame')).contentFrame();
    await f.setInputFiles('#refFile',refs);await f.waitForTimeout(1500);await f.setInputFiles('#invFile',inv);await f.waitForTimeout(1500);
    const bos=()=>f.waitForFunction(()=>!document.querySelector('#yuk')?.children.length,null,{timeout:240000});
    await bos();await f.click('#tumu');await f.click('#calistir');await f.waitForTimeout(1500);await bos();await g.screenshot({path:path.join(out,dil+'-kar-ilk.png')});console.log('      msg:',await f.evaluate(()=>[document.getElementById('msg')?.textContent,document.getElementById('sonuc').hidden,document.getElementById('esBolum').hidden]));
    // arayüz donması: ana iş parçacığında 100 ms'lik sayaç, en uzun aralık
    const olc=()=>f.evaluate(()=>{let son=performance.now();window.__enUzun=0;window.__isci=new Set;clearInterval(window.__s);window.__s=setInterval(()=>{const t=performance.now();window.__enUzun=Math.max(window.__enUzun,t-son);son=t;const y=document.querySelector('#yuk');if(y?.textContent)window.__isci.add(y.textContent.slice(0,200))},100)});
    for(const s of['stat','anom','cok','ilis']){
      await olc();await f.click(`[data-s="${s}"]`);await f.waitForTimeout(700);await bos();await f.waitForTimeout(500);
      const r=await f.evaluate(s=>{const t=document.getElementById('tb-'+s);return{d:window.__enUzun,i:[...window.__isci],satir:t.querySelectorAll('tr').length,metin:t.innerText.slice(0,300)}},s);
      ok(`${dil} karşılaştırma ${s}: sonuç var, işçi yedeğe düşmedi`,(r.satir>1||r.metin.length>80)&&!r.i.some(x=>/açılamadı|could not|not be started/i.test(x))&&!/dilSabit|not defined|ReferenceError/.test(r.metin),JSON.stringify(r));
      console.log(`      ${s}: en uzun ana iş parçacığı aralığı ${Math.round(r.d)} ms; yükleme çubuğu: ${(r.i[0]||'(görülmedi)').slice(0,110)}`);
      if(dil==='en')ok('en '+s+' Türkçe metin yok',!/[çğışÇĞİŞ]/.test(await f.evaluate(s=>document.getElementById('tb-'+s).innerText,s)),(await f.evaluate(s=>document.getElementById('tb-'+s).innerText.split('\n').filter(x=>/[çğışÇĞİŞ]/.test(x)).slice(0,5).join(' | '),s)));
      await g.screenshot({path:path.join(out,dil+'-kar-'+s+'.png')});
    }
    // iptal: ayarı değiştirip yeniden hesaplatırken İptal'e bas
    const iptal=await f.evaluate(async()=>{const bekle=ms=>new Promise(r=>setTimeout(r,ms));const calistir=document.getElementById('calistir');document.querySelector('[data-s="kar"]').click();calistir.click();
      for(let i=0;i<600;i++){const d=document.querySelector('#yuk button.iptal');if(d){const m=d.parentElement.textContent;d.click();await bekle(300);return{basildi:true,m,kaldi:!!d.isConnected}}
        const s=[...document.querySelectorAll('#sekmeler button')];if(i%20===5){s.find(b=>b.dataset.s===(i%40===5?'ilis':'cok')).click()}await bekle(10)}return{basildi:false}});
    ok(dil+' İptal düğmesi işi durdurur',iptal.basildi&&!iptal.kaldi,JSON.stringify(iptal));console.log('      iptal:',JSON.stringify(iptal).slice(0,200));
    ok(dil+' karşılaştırma sayfa hatası / ağ yok',!err.length&&!net.length,JSON.stringify([err,net]));
    await g.evaluate(()=>localStorage.clear());await g.close();
  }}
  await b.close();fs.unlinkSync(sayfa);
  console.log('ekran görüntüleri:',out);if(bad){console.log(bad+' HATA');process.exit(1)}console.log('test-v64-ui geçti');
})().catch(e=>{console.error(e);process.exit(1)});
