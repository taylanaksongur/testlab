// Derlenmiş sayfayı Playwright ile sürer (TR ve EN). Geçici bir kopyaya yalnız sınama için kanal yükleyen kanca eklenir.
// Önce: python3 birlestir.py. Ekran görüntüleri: $SHOTS (varsayılan: geçici klasör)
const fs=require('fs'),os=require('os'),path=require('path'),cp=require('child_process');
let pw;try{pw=require('playwright')}catch{pw=require(path.join(cp.execSync('npm root -g').toString().trim(),'playwright'))}
const R=path.join(__dirname,'..'),out=process.env.SHOTS||fs.mkdtempSync(path.join(os.tmpdir(),'v63-'));fs.mkdirSync(out,{recursive:true});
let html=fs.readFileSync(path.join(R,'ldsf-goruntuleyici.html'),'utf8');const YER='// ---- örnek veri';if(!html.includes(YER))throw Error('işaret yok');
html=html.replace(YER,()=>'globalThis.__start=r=>start(r,"sentetik");\n'+YER);const sayfa=path.join(out,'_sinama.html');fs.writeFileSync(sayfa,html);
// sayfa içinde: bilinen modlu 3 serbestlik dereceli sistem + kuvvet, darbe sönümü ve gerilme kanalı
const YUKLE=`(()=>{const fs=1024,n=1<<17;let s=4242;const rnd=()=>(s=(s*16807)%2147483647)/2147483647,g=()=>Math.sqrt(-2*Math.log(rnd()))*Math.cos(6.283185307*rnd());
const M=[[20,.02,[.5,.707,.5]],[55,.01,[.707,0,-.707]],[120,.015,[.5,-.707,.5]]],F=Float32Array.from({length:n},g),y=[0,1,2].map(()=>new Float32Array(n));
for(const[f,z,p]of M){const w=2*Math.PI*f,r=Math.exp(-z*w/fs),th=w*Math.sqrt(1-z*z)/fs,a1=2*r*Math.cos(th),a2=-r*r,q=new Float64Array(n);for(let i=2;i<n;i++)q[i]=a1*q[i-1]+a2*q[i-2]+p[0]*F[i-1]*100;
for(let k=0;k<3;k++)for(let i=1;i<n-1;i++)y[k][i]+=p[k]*(q[i+1]-2*q[i]+q[i-1])}
const ch=(name,unit,d)=>({name,unit,acc:unit==='g',spd:0,fac:1/9.80665,orig:['g',1/9.80665],n,t0:0,dt:1/fs,group:'sentetik',make(){return d.slice()}});
__start({notes:['SENTETIK'],channels:[ch('Kuvvet','N',F),ch('ACC 1','g',y[0]),ch('ACC 2','g',y[1]),ch('ACC 3','g',y[2]),
ch('Darbe','g',Float32Array.from({length:n},(_,i)=>{const t=i/fs;return Math.exp(-.02*2*Math.PI*37*t)*Math.sin(2*Math.PI*37*t)})),
ch('Gerilme','MPa',Float32Array.from({length:n},(_,i)=>60*Math.sin(2*Math.PI*13*i/fs)+25*Math.sin(2*Math.PI*71*i/fs)+40))]})})()`;
(async()=>{
  const b=await pw.chromium.launch(),g=await b.newPage({viewport:{width:1400,height:950}}),err=[],net=[];
  g.on('pageerror',e=>err.push(e.message));g.on('console',m=>m.type()==='error'&&err.push(m.text()));g.on('request',r=>/^(https?|wss?):/.test(r.url())&&net.push(r.url()));
  await g.goto('file://'+sayfa);await g.waitForTimeout(800);
  const sonuc=[];let kotu=0;
  const bekle=async()=>{await g.waitForTimeout(250);await g.waitForFunction(()=>!/Hesaplanıyor|Calculating|Computing|yükleniyor|Loading/i.test(document.getElementById('fr').textContent),null,{timeout:120000});await g.waitForTimeout(250)};
  const ac=async id=>{await g.evaluate(id=>document.querySelector(`[data-nav="${id}"]`).click(),id);await bekle()};
  const ayar=async(k,v)=>{const e=g.locator(`#modulBar [data-mk="${k}"]`);const t=await e.evaluate(x=>x.tagName+x.type);if(t.startsWith('SELECT')){const val=await e.evaluate((x,v)=>[...x.options].find(o=>o.value===v||o.text===v)?.value,v);await e.selectOption(val)}else if(t.endsWith('checkbox'))await e.setChecked(v);else{await e.fill(v);await e.dispatchEvent('change')}await bekle()};
  const kayit=async(ad,beklenen)=>{const durum=(await g.locator('#fr').textContent()).trim(),csv=await g.locator('#gc').isEnabled(),tbl=await g.evaluate(()=>{const t=document.getElementById('extraTable');return t.hidden?'':[...t.querySelectorAll('tr')].slice(0,6).map(r=>[...r.children].map(c=>c.textContent).join(' ; ')).join(' | ')});
    const ok=beklenen==='hata'?!csv:csv;if(!ok)kotu++;sonuc.push(`${ok?'ok ':'KÖTÜ'} ${ad}: ${durum.slice(0,160)}${tbl?'\n      tablo: '+tbl.slice(0,400):''}`);
    await g.locator('#an').screenshot({path:path.join(out,ad+'.png')})};
  const tur=async dil=>{
    await g.evaluate(YUKLE);await g.waitForTimeout(1500);
    // bütün kanalları işaretle
    const kutular=g.locator('#channels input[type=checkbox], #list input[type=checkbox]');
    for(const ad of['ACC 1','ACC 2','ACC 3']){const l=g.locator('label',{hasText:ad}).locator('input[type=checkbox]').first();if(await l.count()&&!await l.isChecked()){await l.check();await g.waitForTimeout(400)}}
    for(const ad of['Kuvvet','Darbe','Gerilme']){const l=g.locator('label',{hasText:ad}).locator('input[type=checkbox]').first();if(await l.count()&&await l.isChecked()){await l.uncheck();await g.waitForTimeout(400)}}
    const n=async(ad,bek)=>kayit(`${dil}-${ad}`,bek);
    await ac('mfrf');await ayar('f','Kuvvet');await ayar('y','ACC 1');await n('frf');
    await ayar('f','ACC 2');await n('frf-kuvvetsiz','hata');await ayar('f','Kuvvet');
    await ac('mcsd');await ayar('x','ACC 1');await ayar('y','ACC 2');await n('cpsd');
    await ac('mtepe');await ayar('f','Kuvvet');await ayar('y','ACC 1');await ayar('N','16384');await n('tepe');
    await ac('msonum');await ayar('k','Darbe');await n('sonum');
    await ac('mfdd');await ayar('N','4096');await n('fdd');
    await ac('mssi');await ayar('fmax','200');await ayar('i','40');await n('ssi');
    await ac('mmac');await ayar('N','4096');await n('mac-auto');await ayar('kar','ssi');await n('mac-ssi');
    await ac('mods');await n('ods-geometrisiz','hata');
    await ac('yrf');await ayar('k','ACC 1');await n('rainflow-ivme','hata');await ayar('k','Gerilme');await n('rainflow');
    await ac('ysn');await ayar('k','Gerilme');await ayar('Sr','100');await ayar('us','5');await ayar('md','goodman');await ayar('Rm','600');await n('sn-miner');
    await ac('yfds');await ayar('k','ACC 1');await ayar('tk','');await n('fds-katsayisiz','hata');await ayar('tk','10');await ayar('Sr','100');await ayar('us','5');await ayar('f2','100');await n('fds');
    await ac('ydel');await ayar('k','Gerilme');await n('del');
  };
  await tur('tr');
  // ikincil seçenekler (TR)
  const ek=async()=>{const n=(ad,bek)=>kayit('ek-'+ad,bek);
    await g.evaluate(YUKLE);await g.waitForTimeout(1500);
    for(const ad of['ACC 1','ACC 2','ACC 3']){const l=g.locator('label',{hasText:ad}).locator('input[type=checkbox]').first();if(!await l.isChecked()){await l.check();await g.waitForTimeout(400)}}
    for(const ad of['Kuvvet','Darbe','Gerilme']){const l=g.locator('label',{hasText:ad}).locator('input[type=checkbox]').first();if(await l.count()&&await l.isChecked()){await l.uncheck();await g.waitForTimeout(400)}}
    await ac('mfrf');await ayar('f','Kuvvet');await ayar('y','ACC 1');await ayar('t','Hv');await ayar('q','d');await ayar('pn','rect');await n('frf-receptance-hv');
    await ac('mtepe');await ayar('kay','psd');await ayar('y','ACC 1');await n('tepe-psd');
    await ac('msonum');await ayar('k','Darbe');await ayar('bp',true);await ayar('f0','37');await ayar('bw','30');await n('sonum-bant');await ayar('bw','4');await n('sonum-dar-bant','hata');await ayar('bp',false);
    await ac('mssi');await ayar('fmax','80');await ayar('i','30');await n('ssi-seyreltme');
    await ac('mmac');await ayar('kar','aralik');await ayar('t0','0');await ayar('t1','64');await n('mac-aralik');await ayar('kar','ref');await n('mac-referanssiz','hata');
    await ac('ysn');await ayar('k','Gerilme');await ayar('Sr','100');await ayar('us','5');await ayar('md','swt');await ayar('sn','30');await ayar('alt','haibach');await n('sn-swt');
    await ac('ydel');await ayar('k','ACC 1');await ayar('tk','');await n('del-ivme','hata');await ayar('tk','10');await n('del-transfer');
  };
  // ODS: örnek veride motor üzerinde sensör noktaları vardır
  const ods=async dil=>{await g.evaluate(()=>[...document.querySelectorAll('button')].find(b=>/demo|örnek/i.test(b.textContent+b.id))?.click());await g.waitForTimeout(2000);await ac('mods');await ayar('f0','400');await g.waitForTimeout(600);await kayit(dil+'-ods');
    const c=g.locator('#odsAnim'),a=await c.screenshot();await g.waitForTimeout(500);const bb=await c.screenshot({path:path.join(out,dil+'-ods-anim.png')});sonuc.push((a.equals(bb)?'KÖTÜ':'ok ')+' '+dil+' ODS animasyonu kareler farklı');if(a.equals(bb))kotu++};
  await ods('tr');
  // örnek veride (devir süpürmesi) bütün yeni sekmeler sayfa hatası vermeden sonuç veya gerekçe göstermeli
  for(const id of['mfrf','mcsd','mtepe','msonum','mfdd','mssi','mmac','yrf','ysn','yfds','ydel']){await ac(id);sonuc.push('ok  ornek '+id+': '+(await g.locator('#fr').textContent()).slice(0,150))}
  await g.click('#dilEn');await g.waitForTimeout(1500);
  await tur('en');await ods('en');
  await g.click('#dilTr');await g.waitForTimeout(1500);await ek();await g.click('#dilEn');await g.waitForTimeout(1500);
  const trKalan=await g.evaluate(()=>[...document.querySelectorAll('#analysisNav button')].map(b=>b.textContent).filter(t=>/[çğışÇĞİŞ]/.test(t)));
  await b.close();fs.unlinkSync(sayfa);
  console.log(sonuc.join('\n'));console.log('ekran görüntüleri:',out);console.log('sayfa hataları:',err,'ağ isteği:',net,'EN menüde Türkçe:',trKalan);
  if(kotu||err.length||net.length)process.exit(1);console.log('test-v63-ui geçti');
})().catch(e=>{console.error(e);process.exit(1)});
