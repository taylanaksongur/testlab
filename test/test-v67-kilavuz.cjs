// Uygulama içi kullanım kılavuzu: menü adları uygulamayla birebir (iki yönlü), düğme/ileti adları gerçek, TR/EN, arama, yazdırma.
const fs=require('fs'),os=require('os'),path=require('path'),assert=require('assert');
let pw;try{pw=require('playwright')}catch{pw=require(require('child_process').execSync('npm root -g').toString().trim()+'/playwright')}
const R=path.join(__dirname,'..'),html=fs.readFileSync(path.join(R,'ldsf-goruntuleyici.html'),'utf8');
const oku=f=>fs.readFileSync(path.join(R,'kaynak/kilavuz',f),'utf8'),md={tr:oku('kilavuz.tr.md'),en:oku('kilavuz.en.md')};
const hepsi=(s,re)=>[...s.matchAll(re)].map(m=>m[1]);
// uygulama kaynağı: kılavuzun kendisi çıkarılır (yoksa her ad kendini doğrular)
const govde=html.slice(0,html.indexOf('<script type="application/json" id="kilavuzSrc">'));
const uygulama=[govde.replace(/<script type="application\/json"[\s\S]*?<\/script>/g,''),...['tdSrc','karSrc','perfSrc'].map(id=>JSON.parse(govde.match(new RegExp(`id="${id}">(.*?)</script>`))[1]))].join('\n');
let n=0;const t=async(ad,f)=>{await f();n++;console.log('ok',ad)};
(async()=>{
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'kl-'));
  const b=await pw.chromium.launch(),p=await b.newPage({viewport:{width:1400,height:900}}),hata=[],ag=[],gorulen=new Set();
  p.on('pageerror',e=>hata.push(e.message));p.on('request',r=>{if(!/^(file|data|blob|about):/.test(r.url()))ag.push(r.url())});
  await p.goto('file://'+path.join(R,'ldsf-goruntuleyici.html'));
  const topla=async f=>{for(const x of await f.evaluate(()=>[...document.querySelectorAll('button,summary,h1,h2,h3,h4,label,label>span,option,legend,th,a,.module-title,b')].filter(e=>!e.closest('#kilavuz')).flatMap(e=>[e.textContent,e.firstChild?.textContent||''])))gorulen.add(x.replace(/\s+/g,' ').trim())};
  const cerceve=async id=>(await p.$(id)).contentFrame();
  const sekme={'#appLdsf':null,'#appTd':'#tdFrame','#appKar':'#karFrame','#appPerf':'#perfFrame'};
  const dil=async k=>{await p.click(k==='en'?'#dilEn':'#dilTr');await p.waitForTimeout(400)};
  const ac=()=>p.click('#kilavuzBtn'),kapat=()=>p.click('#kl-kapat');

  await t('TR ve EN metinleri aynı yapıda',()=>{
    const k=s=>hepsi(s,/^#{2,4} .*\{#([\w-]+)\}$/gm);
    assert.deepStrictEqual(k(md.en),k(md.tr));assert.strictEqual(new Set(k(md.tr)).size,k(md.tr).length,'yinelenen kimlik');
    for(const l of['tr','en']){const id=new Set(k(md[l]));for(const h of hepsi(md[l],/\]\(#([\w-]+)\)/g))assert.ok(id.has(h),l+' kopuk bağlantı '+h)}
    assert.strictEqual(hepsi(md.en,/\[\[(.+?)\]\]/g).length,hepsi(md.tr,/\[\[(.+?)\]\]/g).length,'düğme adı sayısı');
  });
  await t('düğme dört sekmede de görünür, kılavuzu açar ve Esc ile kapanır (TR/EN)',async()=>{
    for(const l of['en','tr']){await dil(l);
      for(const s of Object.keys(sekme)){await p.click(s);await p.waitForTimeout(300);
        assert.strictEqual((await p.textContent('#kilavuzBtn')).trim(),l==='en'?'User guide':'Kullanım kılavuzu');
        assert.ok(await p.isVisible('#kilavuzBtn'),s);await ac();
        const g=await p.evaluate(()=>{const e=document.querySelector('#kilavuz'),r=e.getBoundingClientRect();return{h:r.height,ust:e.contains(document.elementFromPoint(700,450)),baslik:e.querySelector('h1').textContent,h2:e.querySelector('h2').textContent}});
        assert.ok(g.h>800&&g.ust,s+' kılavuz görünmüyor');assert.strictEqual(g.baslik,l==='en'?'User guide':'Kullanım kılavuzu');assert.strictEqual(g.h2,l==='en'?'Quick start':'Hızlı başlangıç');
        await p.keyboard.press('Escape');assert.ok(!await p.isVisible('#kilavuz'))}}
  });
  await p.click('#appLdsf');await p.click('#demoBtn');await p.waitForTimeout(2500);
  for(const l of['tr','en']){
    await dil(l);
    await t(`${l}: menüdeki her analiz kılavuzda, kılavuzdaki her analiz menüde, adlar birebir`,async()=>{
      const menu=await p.$$eval('[data-nav]',a=>a.map(e=>[e.dataset.nav,e.textContent.replace(/\s+/g,' ').trim()]));
      const grup=await p.$$eval('.nav-group>summary',a=>a.map(e=>e.textContent.replace(/\s+/g,' ').trim()));
      await ac();
      const kl=await p.$$eval('#kilavuz h4',a=>a.filter(e=>e.id.startsWith('kl-m-')).map(e=>[e.id.slice(5),e.textContent.trim()]));
      const klGrup=await p.$$eval('#kilavuz h3',a=>a.filter(e=>/^kl-g\d+$/.test(e.id)).map(e=>e.textContent.trim()));
      await kapat();
      assert.ok(menu.length>=50);assert.deepStrictEqual(kl,menu);assert.deepStrictEqual(klGrup.map(x=>x.toLocaleUpperCase(l)),grup.map(x=>x.toLocaleUpperCase(l)));
    });
  }
  // her bölümde denetimler toplanır: veri yüklenmiş halde
  const dosya=(ad,k)=>{let s='Duration [s]\tN1 [rpm]\tT1 [degC]\tVib [mm/s]\n';for(let i=0;i<600;i++)s+=[i*.1,1000+i,15+k+Math.sin(i),2+Math.sin(i*3)*.1+k].map(v=>v.toFixed(4)).join('\t')+'\n';const f=path.join(tmp,ad);fs.writeFileSync(f,s);return f};
  for(const l of['tr','en']){
    await dil(l);await p.click('#appLdsf');await topla(p);
    for(const id of await p.$$eval('[data-nav]',a=>a.map(e=>e.dataset.nav))){
      await p.$eval(`[data-nav="${id}"]`,e=>{e.closest('details')?.setAttribute('open','');e.click()});await p.waitForTimeout(250);await topla(p)}
    await p.click('#appTd');let f=await cerceve('#tdFrame');await f.click('#demo');await p.waitForTimeout(1200);await topla(f);
    await p.click('#appKar');f=await cerceve('#karFrame');
    if(l==='tr'){await f.setInputFiles('#refFile',[dosya('r1.txt',0),dosya('r2.txt',.05),dosya('r3.txt',-.05)]);await p.waitForTimeout(800);await f.setInputFiles('#invFile',dosya('x.txt',1));await p.waitForTimeout(800);await f.click('#calistir');await p.waitForTimeout(2500)}
    await topla(f);
    await p.click('#appPerf');f=await cerceve('#perfFrame');if(l==='tr'){await f.setInputFiles('#dosya',dosya('p.txt',0));await p.waitForTimeout(1200)}await topla(f);
  }
  await t('kılavuzda adı geçen her düğme/alan uygulamada var',()=>{
    const kacir=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),yok=[];
    for(const l of['tr','en'])for(const ad of new Set(hepsi(md[l],/\[\[(.+?)\]\](?!\])/g))){
      const a=ad.startsWith('ODS (')||ad.startsWith('FRF (')?ad:ad.replace(/\]+$/,'');
      if(!gorulen.has(a)&&!new RegExp(`[>'"\`]\\s*${kacir(a)}\\s*(?:[<'"\`]| \\()`).test(uygulama))yok.push(l+': '+a)}
    assert.deepStrictEqual(yok,[]);
  });
  await t('kılavuzda alıntılanan her ileti uygulama kaynağında var',()=>{
    const yok=[],duz=uygulama.replace(/\\"/g,'"').replace(/\\'/g,"'");
    for(const l of['tr','en'])for(const m of hepsi(md[l],/«([^»]+)»/g))if(!duz.includes(m))yok.push(l+': '+m);
    assert.deepStrictEqual(yok,[]);
  });
  await t('dil değişince kılavuz yeniden kurulur; İngilizce metinde Türkçe kalmaz',async()=>{
    await p.click('#appLdsf');await dil('en');await ac();
    const en=await p.textContent('#kilavuz');await kapat();
    // metin dosyasında tanınan Türkçe zaman sütunu adları İngilizce metinde de aynen yazılır
    assert.deepStrictEqual(en.replace(/zaman|süre/g,'').match(/\S*[çğışöüİ]\S*/g),null);
    await dil('tr');await ac();assert.match(await p.textContent('#kilavuz'),/Neler doğrulanmadı/);await kapat();
  });
  await t('içindekiler ve arama',async()=>{
    await ac();
    const say=()=>p.$$eval('#kilavuz section',a=>a.filter(e=>!e.hidden).length),tum=await say();
    assert.strictEqual(await p.$$eval('#kilavuz nav a',a=>a.length),tum);
    await p.fill('#kl-ara','rainflow');const az=await say();assert.ok(az>0&&az<10,String(az));assert.ok(await p.isVisible('#kl-m-yrf'));assert.ok(!await p.isVisible('#kl-m-amp'));
    await p.fill('#kl-ara','qqqzzz');assert.strictEqual(await say(),0);assert.match(await p.textContent('#kilavuz .kl-durum'),/Sonuç yok/);
    await p.fill('#kl-ara','');assert.strictEqual(await say(),tum);
    await p.click('#kilavuz nav a[data-git="dogrulanmadi"]');await p.waitForTimeout(200);
    assert.ok(await p.$eval('#kl-dogrulanmadi',e=>{const r=e.getBoundingClientRect();return r.top>=0&&r.top<innerHeight}));
    await kapat();
  });
  await t('yazdırma: yalnız kılavuz çıkar, tamamı sayfalanır (dört sekmeden)',async()=>{
    for(const s of['#appLdsf','#appKar']){await p.click(s);await p.waitForTimeout(300);await ac();await p.fill('#kl-ara','rainflow');
      await p.evaluate(()=>window.print=()=>{window.basildi=1});await p.click('#kl-yazdir');assert.strictEqual(await p.evaluate(()=>window.basildi),1);
      assert.strictEqual(await p.$$eval('#kilavuz section[hidden]',a=>a.length),0,'arama süzgeci yazdırmadan önce kalkmalı');
      await p.emulateMedia({media:'print'});await p.setViewportSize({width:720,height:900});
      assert.strictEqual(await p.$$eval('#kilavuz table',a=>a.filter(t=>t.getBoundingClientRect().right>innerWidth+1).length),0,'tablo sayfadan taşıyor');
      const g=await p.evaluate(()=>({k:document.querySelector('#kilavuz').scrollHeight,s:document.documentElement.scrollHeight,diger:[...document.body.children].filter(e=>e.id!=='kilavuz'&&e.offsetParent!==null).map(e=>e.id||e.tagName)}));
      assert.deepStrictEqual(g.diger,[]);assert.ok(g.k>5000&&g.s>=g.k,JSON.stringify(g));
      const pdf=await p.pdf({format:'A4'});assert.ok((pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)||[]).length>=5,'sayfa sayısı');
      await p.emulateMedia({media:'screen'});await p.setViewportSize({width:1400,height:900});await kapat()}
  });
  await t('dar ekranda dil düğmeleri ve kılavuz düğmesi ekranda kalır',async()=>{
    await p.click('#appLdsf');await p.setViewportSize({width:420,height:800});
    for(const s of['#kilavuzBtn','#dilTr','#dilEn']){const r=await p.locator(s).boundingBox();assert.ok(r.x>=0&&r.x+r.width<=420,s+' '+JSON.stringify(r))}
    await p.setViewportSize({width:1400,height:900});
  });
  await t('docs/KULLANIM-KILAVUZU.md Türkçe kaynakla eş',()=>{
    const d=fs.readFileSync(path.join(R,'docs/KULLANIM-KILAVUZU.md'),'utf8');
    for(const [,h] of md.tr.matchAll(/^#{2,4} (.+?) \{#[\w-]+\}$/gm))assert.ok(d.includes(h.replace(/\[\[(.+?)\]\](?!\])/g,'**$1**')),h);
    assert.ok(!d.includes('[[')&&!d.includes('{#'));
  });
  await t('sayfa hatası yok, ağ isteği yok, yasak ad yok',()=>{assert.deepStrictEqual(hata,[]);assert.deepStrictEqual(ag,[]);assert.ok(!html.includes('Aksi Turbine Lab'))});
  await b.close();fs.rmSync(tmp,{recursive:true,force:true});console.log(n,'test geçti');
})().catch(e=>{console.error(e);process.exit(1)});
