// Performans bölümünün saf hesap işlevleri, elle hesaplanmış örneklerle sınanır; sözlüğün eksiksizliği de denetlenir.
const fs=require('fs'),assert=require('assert'),path=require('path'),R=path.join(__dirname,'..');
const html=fs.readFileSync(path.join(R,'performans.html'),'utf8');
const src=html.slice(html.indexOf('// ==SAF-BASLA=='),html.indexOf('// ==SAF-BITIR=='));
const P=new Function(src+';return{BIRIM,MB,birimTani,siYap,siGeri,CIKTI,engel,degiskenler,standartU,korelasyonGecerli,birlesikU,hesapDizi,yayilim,egim,ozet,ayristir,degerlendir,uygunBirimler,haritaOku}')();
let n=0;const t=(ad,f)=>{f();n++;console.log('ok',ad)};
const yakin=(a,b,e=1e-6,m='')=>assert.ok(Math.abs(a-b)<=e*Math.max(1,Math.abs(b)),`${m} beklenen ${b}, çıkan ${a}`);
const F=a=>Float64Array.from(a),O=Object.fromEntries(P.CIKTI.map(o=>[o.id,o]));
const BASINC=['P1','P2','P4','P5'];
const c0=(ek={})=>({Tref:288.15,Pref:101325,gc:1.4,gt:1.333,k:2,gucKaynak:'tq',basinc:BASINC,secili:{},ag:{P1:'a',P2:'a',P4:'a',P5:'a'},tp:{P1:'t',P2:'t',P4:'t',P5:'t',T1:'t',T2:'t',T4:'t',T5:'t'},...ek});
const hesap=(id,x,ek,U,kor=[])=>{const c=c0(ek),o=O[id],S={},Ud=U&&{};for(const k in x){S[k]=F([x[k]]);if(U&&U[k]!==undefined)Ud[k]=F([U[k]])}return P.hesapDizi(o,c,S,1,Ud,kor,c.k)};

t('birimler ve tanıma',()=>{
  yakin(P.siYap('°C',15),288.15);yakin(P.siYap('°F',59),288.15);yakin(P.siGeri('°F',288.15),59);
  yakin(P.siYap('psi',14.695948775),101325,1e-8);yakin(P.siYap('lb/h',3600),0.45359237);yakin(P.BIRIM.hp.a,745.69987,1e-7);
  assert.deepStrictEqual(P.birimTani('barg'),{birim:'bar',ag:'g'});assert.deepStrictEqual(P.birimTani('kPa (a)'),{birim:'kPa',ag:'a'});
  assert.deepStrictEqual(P.birimTani('bar'),{birim:'bar',ag:''});
  for(const u of['mpa','mw','C','F','derece','','psi_x','constructor'])assert.strictEqual(P.birimTani(u).birim,'',u);
});
t('güç, tork, düzeltilmiş devir ve debi (elle hesap)',()=>{
  // 2π·30000·200/60000 = 628.3185 kW
  yakin(hesap('P',{n:30000*Math.PI/30,Q:200}).y[0],628318.5307);
  yakin(hesap('Q',{n:1000*Math.PI/30,P:104719.755},{}).y[0],1000,1e-6);
  assert.ok(Number.isNaN(hesap('Q',{n:0,P:100}).y[0]));
  // θ = 300/288.15 = 1.041124 ; √θ = 1.020355
  yakin(hesap('Nc',{n:1000,T1:300}).y[0],1000/Math.sqrt(300/288.15));
  yakin(hesap('mc',{ma:10,T1:300,P1:90000}).y[0],10*1.0203551/(90000/101325),1e-6);
  // gösterge: −2 kPa + 101.325 kPa
  yakin(hesap('mc',{ma:10,T1:288.15,P1:-2000,pa:101325},{ag:{P1:'g'}}).y[0],10*101325/99325);
});
t('kompresör ve türbin verimi, basınç oranı',()=>{
  // PR=4, T1=288.15, η=0.85 -> T2 = T1(1+(4^(2/7)−1)/0.85); 4^(2/7)=1.485994
  const T2=288.15*(1+(1.4859942891-1)/0.85);
  yakin(hesap('PRc',{P1:1e5,P2:4e5}).y[0],4);
  yakin(hesap('etaC',{P1:1e5,P2:4e5,T1:288.15,T2}).y[0],0.85,1e-8);
  // T4=1200 K, ER=3, η=0.9, γ=1.333
  const T5=1200*(1-0.9*(1-Math.pow(1/3,0.333/1.333)));
  yakin(hesap('etaT',{P4:3e5,P5:1e5,T4:1200,T5}).y[0],0.9,1e-9);
  yakin(hesap('ERt',{P4:3e5,P5:1e5}).y[0],3);
});
t('fiziksel olmayan sonuç kırpılmaz, işaretlenir',()=>{
  const r=hesap('etaC',{P1:1e5,P2:4e5,T1:288.15,T2:320});assert.ok(r.y[0]>1);assert.strictEqual(r.bayrak[0],'verimUst');
  const d=hesap('etaC',{P1:1e5,P2:4e5,T1:288.15,T2:280});assert.ok(d.y[0]<0);assert.strictEqual(d.bayrak[0],'yon');
  assert.strictEqual(hesap('PRc',{P1:2e5,P2:1e5}).bayrak[0],'oran');
  assert.strictEqual(hesap('etaC',{P1:1e5,P2:4e5,T1:300,T2:300}).say.tanimsiz,1);
  assert.strictEqual(hesap('PRc',{P1:NaN,P2:1e5}).say.eksik,1);
});
t('SFC, TSFC, hava/yakıt',()=>{
  // 100 kg/h, 200 kW -> 500 g/kWh
  yakin(hesap('SFC',{mf:100/3600,P:200000},{gucKaynak:'P'}).y[0]*3.6e9,500);
  yakin(hesap('TSFC',{mf:0.1,F:4000}).y[0],2.5e-5);
  assert.strictEqual(hesap('TSFC',{mf:0.1,F:0}).say.tanimsiz,1);
  yakin(hesap('AFR',{ma:5,mf:0.1}).y[0],50);assert.strictEqual(hesap('SFC',{mf:0.1,n:100,Q:-10}).bayrak[0],'negatif');
});
t('eksik kanal / mutlak-gösterge / toplam-statik: hesap yapılmaz',()=>{
  const c=c0({secili:{P1:true,P2:true},tp:{P1:'t',P2:'s'}});
  assert.deepStrictEqual(P.engel(O.PRc,c),[{kod:'kStatik',rol:'P2'}]);
  assert.strictEqual(P.engel(O.PRc,c0({secili:{P1:true}}))[0].kod,'kanal');
  assert.strictEqual(P.engel(O.PRc,c0({secili:{P1:true,P2:true},ag:{P1:'',P2:'a'}}))[0].kod,'ag');
  assert.strictEqual(P.engel(O.PRc,c0({secili:{P1:true,P2:true},ag:{P1:'g',P2:'a'}}))[0].kod,'ortam');
  assert.strictEqual(P.engel(O.PRc,c0({secili:{P1:true,P2:true,pa:true},ag:{P1:'g',P2:'a'}})).length,0);
  assert.strictEqual(P.engel(O.PRc,c0({secili:{P1:true,P2:true},tp:{P1:'',P2:'t'}}))[0].kod,'tp');
});
t('standart ve birleşik belirsizlik, korelasyon, kapsam katsayısı',()=>{
  const b={cal:'2',k:'2',acc:'3',res:'0.12',rep:'0.5',yuzde:false};
  yakin(P.standartU(b,100,1),Math.hypot(1,3/Math.sqrt(3),0.12/Math.sqrt(12),0.5));
  yakin(P.standartU({...b,cal:'',acc:'1',res:'',rep:'',yuzde:true},200,1000),2/Math.sqrt(3)*1000);
  assert.strictEqual(P.standartU({cal:'',acc:'',res:'',rep:'',k:'2'},1,1),null,'boş belirsizlik 0 sayılmaz');
  assert.strictEqual(P.standartU({...b,k:''},1,1),null);
  // P=Tω: u² = (ω uT)² + (T uω)²
  const r=hesap('P',{n:1000,Q:50},{},{n:2,Q:0.5});yakin(r.U[0],2*Math.hypot(1000*0.5,50*2),1e-6);
  const q=hesap('P',{n:1000,Q:50},{},{n:2,Q:0.5},[{a:'n',b:'Q',r:1}]);yakin(q.U[0],2*(500+100),1e-6);
  // tam ilişkili eşit bağıl belirsizlikli basınçlar oranda birbirini götürür
  yakin(hesap('PRc',{P1:1e5,P2:4e5},{},{P1:1000,P2:4000},[{a:'P1',b:'P2',r:1}]).U[0],0,1e-6);
  yakin(hesap('PRc',{P1:1e5,P2:4e5},{},{P1:1000,P2:4000}).U[0],2*4*Math.hypot(0.01,0.01),1e-4);
  assert.strictEqual(hesap('P',{n:1000,Q:50},{},{n:2}).U,null);
  assert.ok(P.korelasyonGecerli(['a','b'],[{a:'a',b:'b',r:1}]));
  assert.ok(!P.korelasyonGecerli(['a','b'],[{a:'a',b:'b',r:1.2}]));
  assert.ok(!P.korelasyonGecerli(['a','b','c'],[{a:'a',b:'b',r:.9},{a:'b',b:'c',r:.9},{a:'a',b:'c',r:-.9}]));
});
t('EGT yayılımı ve sıcaklık hızı',()=>{
  const r=P.yayilim([F([900,NaN]),F([915,900]),F([890,900])]);yakin(r.spread[0],25);yakin(r.ort[0],901.6666667);assert.ok(Number.isNaN(r.spread[1]));
  const tt=F([0,1,2,3,4]),e=P.egim(tt,F([10,13,16,19,22]),2);yakin(e[2],3);assert.ok(Number.isNaN(e[0]),'2 nokta yetmez');
});
const calis=(ifade,ortam={},N=5,tt=F([0,1,2,3,4]))=>P.degerlendir(P.ayristir(ifade).agac,ortam,N,tt);
const kan=(birim,v)=>{const u=P.MB[birim];return{y:F(v).map(x=>u.a*x+u.b),d:u.d,w:u.w}};
t('matematiksel kanal: ayrıştırıcı ve güvenlik',()=>{
  yakin(calis('2+3*4^2').y[0],50);yakin(calis('-2^2').y[0],-4);yakin(calis('(1<2) ? 7 : 9').y[0],7);yakin(calis('if(0,7,9)').y[0],9);
  for(const s of['alert(1)','constructor','a.b','1;2','__proto__','toString(1)','x=1','`1`','[1]','1 +','min(1)','3[xyz]','3[constructor]'])assert.throws(()=>calis(s),undefined,s);
  assert.throws(()=>calis('{yok}'));assert.throws(()=>calis('{__proto__}'));
  assert.ok(!/eval\(|new Function|\bFunction\(/.test(src.replace(/\/\/.*$/gm,'')),'eval/Function yok');
});
t('matematiksel kanal: boyut, birim, mutlak/fark',()=>{
  const o={E1:kan('°C',[600,610,620,630,640]),E2:kan('°C',[590,590,590,590,590]),Pa:kan('bar g',[1,1,1,1,1]),Po:kan('kPa a',[400,400,400,400,400]),N:kan('rpm',[60,60,60,60,60]),T:kan('Nm',[10,10,10,10,10])};
  let r=calis('max({E1},{E2})-min({E1},{E2})',o);yakin(r.y[0],10);assert.strictEqual(r.w,0);assert.ok(P.uygunBirimler(r.d,r.w).includes('Δ°C')&&!P.uygunBirimler(r.d,r.w).includes('°C'));
  r=calis('({E1}+{E2})/2',o);yakin(r.y[0],868.15);assert.strictEqual(r.w,1);
  r=calis('{Pa}+101.325[kPa a]',o);yakin(r.y[0],201325);assert.strictEqual(r.w,1);
  r=calis('{Po}/({Pa}+101.325[kPa a])',o);assert.strictEqual(r.uyari.length,0);
  assert.strictEqual(calis('{Po}/{Pa}',o).uyari.length,1);
  yakin(calis('{T}*{N}',o).y[0],20*Math.PI);
  assert.throws(()=>calis('{E1}+{Po}',o),/uyumsuz/);assert.throws(()=>calis('{E1}+5',o),/uyumsuz/);assert.throws(()=>calis('ln({Po})',o));
  yakin(calis('sqrt({X}^2+{Y}^2+{Z}^2)',{X:kan('g',[1,0,0,0,0]),Y:kan('g',[2,0,0,0,0]),Z:kan('g',[2,0,0,0,0])}).y[0],3*9.80665);
  yakin(calis('-5[°C]').y[0],268.15);
});
t('matematiksel kanal: türev, integral, RMS, kaydırma',()=>{
  const o={x:kan('-',[0,2,4,6,8])};
  yakin(calis('deriv({x})',o).y[2],2);yakin(calis('integ({x})',o).y[4],16);assert.deepStrictEqual(calis('integ({x})',o).d,[0,0,1,0,0]);
  yakin(calis('rms({x})',o).y[0],Math.sqrt(24));yakin(calis('mean({x})',o).y[0],4);yakin(calis('std({x})',o).y[0],Math.sqrt(10));
  yakin(calis('movmean({x},2)',o).y[2],4);yakin(calis('movrms({x},2)',o).y[2],Math.sqrt(56/3));
  const s=calis('shift({x},1)',o).y;assert.ok(Number.isNaN(s[0]));yakin(s[3],4);yakin(calis('shift({x},0.5)',o).y[1],1);
  assert.throws(()=>calis('deriv({x})',o,5,null),/zaman/);
});
t('harita dosyası',()=>{
  const m=P.haritaOku('# Tref_K=288.15\ntype;nc_rpm;wc_kg_s;pr;eta_pct\nspeed;1000;1,5;2;80\nspeed;1000;1,6;1,9;78\nsurge;;1;2;\nbad;1;1;1;1\n');
  assert.strictEqual(m.egri.length,2);assert.strictEqual(m.atilan,1);yakin(m.egri[0].p[0].wc,1.5);assert.strictEqual(m.meta.Tref_K,288.15);
  assert.throws(()=>P.haritaOku('a;b\n1;2'));
});
t('sözlük: sayfadaki her Türkçe metnin İngilizcesi var',()=>{
  const acorn=require(path.join(R,'araclar/node_modules/acorn')),D=JSON.parse(fs.readFileSync(path.join(R,'kaynak/dil-performans.json'),'utf8'));
  const js=html.slice(html.lastIndexOf('<script>')+8,html.lastIndexOf('</script>')),L=new Set();
  const gez=q=>{if(!q||typeof q.type!=='string')return;if(q.type==='Literal'&&typeof q.value==='string')L.add(q.value);
    if(q.type==='TemplateLiteral')L.add(q.quasis.map((a,i)=>a.value.cooked+(i<q.expressions.length?'${'+i+'}':'')).join(''));
    for(const k in q){const v=q[k];if(Array.isArray(v))v.forEach(gez);else if(v&&typeof v.type==='string')gez(v)}};
  gez(acorn.parse(js,{ecmaVersion:'latest'}));
  const g=html.slice(0,html.lastIndexOf('<script>')).replace(/<style[\s\S]*?<\/style>/g,'');
  for(const m of g.matchAll(/>([^<]+)(?=<)/g))L.add(m[1].trim());for(const m of g.matchAll(/\s(?:title|placeholder|aria-label|alt)="([^"]*)"/g))L.add(m[1]);
  const eksik=[...L].filter(s=>/[çğıöşüÇĞİÖŞÜ]/.test(s)&&s.length<4000&&!Object.hasOwn(D,s));assert.deepStrictEqual(eksik,[]);
});
console.log(`${n} test geçti`);
