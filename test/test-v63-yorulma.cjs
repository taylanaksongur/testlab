// Rainflow (ASTM E1049-85 yayımlanmış örneği), Miner, ortalama gerilme düzeltmesi, DEL: elle hesaplanmış değerler.
const fs=require('fs'),vm=require('vm'),assert=require('assert');
const ctx={console,Math,Array,Float64Array,Number};vm.createContext(ctx);
vm.runInContext('const fail=m=>{throw Error(m)};\n'+fs.readFileSync(__dirname+'/../kaynak/moduller/_yorulma.js','utf8'),ctx);
const Y=ctx.aksiYorulma;let say=0;
const yakin=(a,b,e=1e-9,m='')=>{say++;assert.ok(Math.abs(a-b)<=e*Math.max(1,Math.abs(b)),`${m} beklenen ${b}, çıkan ${a}`)};
const tablo=C=>{const t={};for(const c of C)t[c.aralik]=(t[c.aralik]||0)+c.sayi;return t};
const AS=[-2,1,-3,5,-1,3,-4,4,-2];
// ASTM E1049-85 Fig. 6 / Tablo: aralık 3:0,5  4:1,5  6:0,5  8:1,0  9:0,5
const bek={3:.5,4:1.5,6:.5,8:1,9:.5};
{const d=Y.donum(AS);assert.deepStrictEqual([...d.v],AS);say++;assert.deepStrictEqual({...tablo(Y.rainflow(d.v,d.k))},bek);say++}
// aynı yük, ara örneklerle (sürekli sinyal gibi): sonuç değişmez
{const x=[];for(let i=0;i+1<AS.length;i++)for(let k=0;k<10;k++)x.push(AS[i]+(AS[i+1]-AS[i])*k/10);x.push(AS.at(-1));const d=Y.donum(x);assert.deepStrictEqual({...tablo(Y.rainflow(d.v,d.k))},bek);say++;
  // küçük gürültü eşik ile elenir
  const g=x.map((v,i)=>v+(i%2?.01:-.01)),e=Y.donum(g,.1),t=Y.rainflow(e.v,e.k).map(c=>Math.round(c.aralik)).sort();assert.deepStrictEqual([...t],[3,4,4,6,8,8,9]);say++}
assert.strictEqual(Y.rainflow(...Object.values(Y.donum([1,1,1]))).length,0);say++;
// sabit genlikli sinüs: N periyot -> N çevrim (±1), aralık 2A
{const x=Array.from({length:100*64},(_,i)=>10*Math.sin(2*Math.PI*i/64)),d=Y.donum(x),C=Y.rainflow(d.v,d.k),buyuk=C.filter(c=>Math.abs(c.aralik-20)<.01).reduce((a,c)=>a+c.sayi,0);yakin(buyuk,100,.011,'sinüs çevrim')}
// ortalama gerilme
yakin(Y.duzelt(100,200,'goodman',600),150);yakin(Y.duzelt(100,200,'gerber',600),100/(1-1/9));yakin(Y.duzelt(100,100,'soderberg',600,400),100/.75);yakin(Y.duzelt(100,300,'swt'),200);
yakin(Y.duzelt(100,-50,'goodman',600),100);yakin(Y.duzelt(100,-150,'swt'),0);yakin(Y.duzelt(100,200,'yok'),100);
assert.throws(()=>Y.duzelt(10,700,'goodman',600));assert.throws(()=>Y.duzelt(10,0,'gerber',NaN));say+=2;
// S-N ve Miner: N = 1e6 (100/sa)^5
const e={Nref:1e6,Sref:100,k:5,sinir:0};
yakin(Y.omur(100,e),1e6);yakin(Y.omur(200,e),31250);assert.strictEqual(Y.omur(50,{...e,sinir:80}),Infinity);say++;
yakin(Y.omur(50,{...e,sinir:100,alt:'haibach'}),1e6*2**9);yakin(Y.omur(50,{...e,sinir:100,alt:'uzat'}),32e6);
{const C=[{aralik:200,ort:0,sayi:1000,an:2},{aralik:400,ort:0,sayi:100,an:1}],r=Y.miner(C,e,'yok');yakin(r.D,1000/1e6+100/31250);yakin(r.birikim[0],100/31250);yakin(r.birikim[1],r.D)}
assert.throws(()=>Y.miner([],{Nref:1e6,Sref:NaN,k:5,sinir:0},'yok'));say++;
// DEL: tek seviyede n=Nref ise aralığın kendisi; iki seviye elle
yakin(Y.del([{aralik:50,sayi:1000}],4,1000),50);yakin(Y.del([{aralik:10,sayi:100},{aralik:20,sayi:10}],4,100),((100*1e4+10*16e4)/100)**.25);
yakin(Y.del([],4,100),0);assert.throws(()=>Y.del([],0,100));say++;
console.log('test-v63-yorulma:',say,'denetim geçti');
