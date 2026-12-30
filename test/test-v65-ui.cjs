// Ek girdi biçimleri derlenmiş sayfada (Playwright, TR ve EN) ve Test verisi sekmesinde sayısal "Time [s]" sütunu.
// Önce: python3 birlestir.py. Ekran görüntüleri: $SHOTS
const fs=require('fs'),os=require('os'),path=require('path'),cp=require('child_process');
let pw;try{pw=require('playwright')}catch{pw=require(path.join(cp.execSync('npm root -g').toString().trim(),'playwright'))}
const R=path.join(__dirname,'..'),out=process.env.SHOTS||fs.mkdtempSync(path.join(os.tmpdir(),'v65ui-'));fs.mkdirSync(out,{recursive:true});
const F=(ad,icerik)=>{const p=path.join(out,ad);fs.writeFileSync(p,icerik);return p};
const n=8192,fsr=2048,t=Array.from({length:n},(_,i)=>i/fsr),a=t.map(x=>2*Math.sin(2*Math.PI*64*x));
const csv=F('tam.csv','Time [s],ACC 1 [g]\n'+t.map((x,i)=>`${x.toFixed(9)},${a[i]}`).join('\n')+'\n');
const eksik=F('eksik.csv','ivme,ikinci\n'+a.map(v=>`${v},${v/2}`).join('\n')+'\n');
const wav=(()=>{const b=Buffer.alloc(44+2*n);b.write('RIFF',0);b.writeUInt32LE(36+2*n,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(fsr,24);b.writeUInt32LE(2*fsr,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(2*n,40);a.forEach((v,i)=>b.writeInt16LE(Math.round(v*8000),44+2*i));return F('ses.wav',b)})();
const kotu=F('kotu.h5',Buffer.from('\x89HDF\r\n\x1a\n0000','latin1'));
const td=F('sure.csv','Time [s],N1 [rpm]\n'+Array.from({length:50},(_,i)=>`${i*0.5},${1000+i}`).join('\n')+'\n');
const tdms=F('sure_ms.txt','Time [ms]\tT1 [degC]\n'+Array.from({length:20},(_,i)=>`${i*500}\t${20+i}`).join('\n')+'\n');
(async()=>{
  const b=await pw.chromium.launch();let bad=0;const ok=(ad,c,info='')=>{console.log((c?'ok   ':'HATA ')+ad+(c?'':'  '+info));if(!c)bad++};
  for(const dil of['tr','en']){
    const g=await b.newPage({viewport:{width:1400,height:950}}),err=[],net=[];
    g.on('pageerror',e=>err.push(e.message));g.on('console',m=>m.type()==='error'&&err.push(m.text()));g.on('request',r=>/^(https?|wss?):/.test(r.url())&&net.push(r.url()));
    await g.goto('file://'+path.join(R,'ldsf-goruntuleyici.html'));await g.waitForTimeout(800);
    if(dil==='en'){await g.click('#dilEn');await g.waitForTimeout(500)}
    const txt=s=>g.locator(s).textContent(),ac=async p=>{await g.setInputFiles('#file',p);await g.waitForTimeout(1200)},dlg=g.locator('#girdiDlg');
    await ac(csv);
    ok(dil+' tam CSV sorusuz açılır',!await dlg.count()&&(await txt('#projectTitle'))==='tam.csv'&&/CSV/.test(await txt('#projectMeta')),await txt('#msg'));
    ok(dil+' okuma notu hız kaynağını yazar',/2048/.test(await txt('#notes'))&&(dil==='en'?/Sample rate from column/:/sütunundan/).test(await txt('#notes')),await txt('#notes'));
    await g.screenshot({path:path.join(out,dil+'-csv.png')});
    await ac(eksik);
    ok(dil+' eksik bilgili CSV sorar',await dlg.count()===1);
    await g.screenshot({path:path.join(out,dil+'-sor.png')});
    await g.click('#girdiAc');ok(dil+' hızsız açılmaz',await dlg.count()===1&&/Hz/.test(await txt('#girdiHata')),await txt('#girdiHata'));
    await g.fill('#girdiFs','2048');await g.locator('#girdiDlg .gBirim').first().fill('g');await g.click('#girdiAc');await g.waitForTimeout(1200);
    ok(dil+' girilen hızla açılır',!await dlg.count()&&(await txt('#projectTitle'))==='eksik.csv',await txt('#msg'));
    await ac(wav);ok(dil+' WAV sorar',await dlg.count()===1&&await g.locator('#girdiDlg .gOlcek').count()===1&&!await g.locator('#girdiFs').count());
    await g.click('#girdiVazgec');await g.waitForTimeout(600);
    ok(dil+' vazgeçince önceki dosya kalır',(await txt('#projectTitle'))==='eksik.csv'&&(dil==='en'?/cancelled/:/iptal/).test(await txt('#msg')),await txt('#msg'));
    await ac(wav);await g.locator('#girdiDlg .gBirim').fill('g');await g.locator('#girdiDlg .gOlcek').fill('4');await g.click('#girdiAc');await g.waitForTimeout(1200);
    ok(dil+' WAV açılır',(await txt('#projectTitle'))==='ses.wav',await txt('#msg'));
    await g.screenshot({path:path.join(out,dil+'-wav.png')});
    await ac(kotu);ok(dil+' HDF5 nedeniyle reddedilir',/HDF5/.test(await txt('#msg'))&&(dil==='en'?/not read/:/okunmuyor/).test(await txt('#msg')),await txt('#msg'));
    // içe alınan kanaldan küçük dosya yazılır ve yeniden açılır
    await ac(csv);await g.evaluate(()=>{delete window.showSaveFilePicker});await g.click('#smallBtn');
    const[dl]=await Promise.all([g.waitForEvent('download',{timeout:8000}).catch(()=>null),g.click('#smSave')]);
    if(dl){const p=path.join(out,dil+'-kucuk.aksi');await dl.saveAs(p);await g.evaluate(()=>document.getElementById('smallDlg').close());await ac(p);ok(dil+' küçük dosya gidiş-dönüş',(await txt('#projectTitle')).endsWith('.aksi')&&(await txt('#kpis')).includes('2 g'),(await txt('#msg'))+(await txt('#kpis')))}
    else ok(dil+' küçük dosya indirildi',false,await txt('#smInfo'));
    // karşılaştırma dosyası olarak da açılır
    await ac(csv);await g.evaluate(()=>document.querySelector('[data-nav="compare"]').click());await g.waitForTimeout(500);
    await g.setInputFiles('#compareFile',eksik);await g.waitForTimeout(800);await g.fill('#girdiFs','2048');await g.locator('#girdiDlg .gBirim').first().fill('g');await g.click('#girdiAc');await g.waitForTimeout(1500);
    ok(dil+' karşılaştırma dosyası CSV',(await g.locator('#compareCh option').allTextContents()).includes('ivme'),await txt('#msg'));
    // Test verisi sekmesi
    await g.click('#appTd');await g.waitForTimeout(1200);const f=g.frameLocator('#tdFrame');
    for(const[p,ad,son]of[[td,'Duration (Time)',24.5],[tdms,'Duration (Time)',9.5]]){
      await f.locator('#file').setInputFiles(p);await g.waitForTimeout(1500);
      const fr=g.frames().find(x=>x.parentFrame()&&x.url().startsWith('about:srcdoc'));
      const q=await fr.evaluate(async()=>{const k=globalThis.devirKaynagi,i=k.dosyalar().length-1,c=k.dosyalar()[i].cols[0][0],r=await k.oku(i,[c]);return{x:[...document.getElementById('xsel').options].map(o=>o.value),n:r.t.length,son:r.t.at(-1)}});
      ok(`${dil} Test verisi ${path.basename(p)}: süre okunur (s)`,q.x.includes(ad)&&q.son===son,JSON.stringify(q));
    }
    await g.screenshot({path:path.join(out,dil+'-td.png')});
    ok(dil+' hata ve ağ isteği yok',!err.length&&!net.length,JSON.stringify([err,net]));await g.close();
  }
  await b.close();console.log('ekran görüntüleri: '+out);console.log(bad?bad+' HATA':'tümü geçti');process.exit(bad?1:0);
})();
