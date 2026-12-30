// v6.0 son denetimde bulunan hataların gerileme sınamaları. Birleşik dosya (ldsf-goruntuleyici.html) sahte DOM'da çalıştırılır.
const fs=require('fs'),assert=require('assert'),path=require('path');
const kaynak=fs.readFileSync(path.join(__dirname,'test-ui-simulated.cjs'),'utf8'),govde=kaynak.slice(0,kaynak.indexOf('(async()=>'));
const {ctx,elems}=new Function('require','__dirname','console',govde+';return{ctx,elems}')(require,__dirname,{...console,log(){}});
const ok=t=>console.log('ok',t);
(async()=>{
  const u=ctx.testUI;while(u.S.busy)await new Promise(r=>setTimeout(r,20));await u.analyse();
  // 1) Band RMS "Hız mm/s RMS" hız alt frekansına uyar
  const c=u.S.on.find(q=>q.acc),df=()=>1/(c.N*c.dt);
  const beklenen=(lo,hi)=>{let s=0;for(let k=1;k<c.p.length;k++){const f=k*df(),w=Math.max(0,Math.min(hi,f+df()/2)-Math.max(lo,f-df()/2))/df();if(w)s+=w*c.p[k]/(c.N/2)**2/1.5/c.fac**2*(1000/(2*Math.PI*f))**2}return Math.sqrt(s)};
  const bant=async(q,vlo)=>{u.tab('band');elems.flo.value='1';elems.fhi.value='500';elems.vlo.value=String(vlo);elems.quantity.value=q;await elems.quantity.onchange();await u.analyse();return u.S.table.rows[0]};
  for(const vlo of[10,200]){const r=await bant('vel',vlo),L=Math.max(vlo,3*df());assert.strictEqual(r[1],L,'gösterilen alt sınır');assert.ok(Math.abs(r[3]/beklenen(L,500)-1)<1e-9,`hız ${r[3]} beklenen ${beklenen(L,500)}`)}
  assert.ok((await bant('vel',10))[3]>(await bant('vel',200))[3]);assert.strictEqual((await bant('disp',200))[1],200);assert.strictEqual((await bant('native',200))[1],1);
  ok('Band RMS hız ve yer değiştirme, hız alt frekansını uygular ve kullandığı sınırı yazar');
  await bant('vel',10);assert.strictEqual(elems.vl.hidden,false);await bant('native',10);assert.strictEqual(elems.vl.hidden,true);ok('Band RMS: hız alt frekansı kutusu yalnız hız / yer değiştirmede görünür');
  // 2) Overall hız spektrumu, analiz edilen zaman aralığını yazar
  const g=elems.freq.getContext('2d'),yazi=[],P=new Proxy(g,{get:(o,k)=>k==='fillText'?t=>yazi.push(t):o[k],set:(o,k,v)=>(o[k]=v,true)});elems.freq.getContext=()=>P;elems.quantity.value='native';
  elems.lv.value='f';u.S.sel=[2,5];u.tab('lvl');await u.analyse();assert.match(yazi.join(' '),/Analiz aralığı 2–5 s; kaydın tamamı değil/);
  yazi.length=0;u.S.sel=[...u.S.all];await u.analyse();assert.match(yazi.join(' '),/kaydın tamamı\./);ok('Overall: seçili aralık ve kaydın tamamı olup olmadığı yazılır');
  // 3) MPa ve MW dönüşümü
  const h=fs.readFileSync(path.join(__dirname,'..','karsilastirma.html'),'utf8'),K=new Function(h.slice(h.indexOf('// ==SAF-BASLA=='),h.indexOf('// ==SAF-BITIR=='))+';return{birimCevir}')();
  for(const[a,b,k]of[['MPa','bar',10],['bar','MPa',.1],['kPa','MPa',.001],['MW','kW',1000],['kW','MW',.001],['MPa(a)','bar(a)',10],['MPA','psi',145.037737730]]){const q=K.birimCevir(a,b);assert.ok(q&&Math.abs(q.a/k-1)<1e-9&&q.b===0,`${a} -> ${b}`)}
  for(const[a,b]of[['mPa','MPa'],['mW','MW'],['MPa(g)','bar(a)'],['MPa(g)','bar']])assert.strictEqual(K.birimCevir(a,b),null,`${a} -> ${b}`);ok('MPa ve MW çevrilir; m/M karışmaz, bağıl/mutlak karışmaz');
  // 4) az değerlendirilen kanal "sapma yok" listesinde oranıyla yazılır, zaman ekseni notu yön denetimi yapılmadığını söyler
  assert.match(h,/yalnız %\$\{fmt\(\+y\.toPrecision\(3\)\)\} değerlendirildi/);assert.match(h,/Devrin artıp azaldığına bakılmaz/);ok('kapsam ve hizalama uyarıları yerinde');
  // 5) dil değişince hesapla birlikte saklanan notlar ve nedenler de çevrilir
  assert.match(h,/dilYenile=tx=>\{[^\n]*sonuc\.notlar=sonuc\.notlar\.map\(n=>typeof n==='function'\?n:tx\(n\)\)[^\n]*c\.neden=tx\(c\.neden\)/);ok('karşılaştırma notları dil değişince çevrilir');
  console.log('PASS');process.exit(0);
})().catch(e=>{console.error(e);process.exit(1)});
