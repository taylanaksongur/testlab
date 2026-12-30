// Tek testte anomali taraması: arızası bilinen yapay kanallar; kaynaktaki işlevlerin kendisi çalışır.
const assert=require('assert'),fs=require('fs'),path=require('path');
const s=fs.readFileSync(path.join(__dirname,'../test-data-grafik.html'),'utf8'),k=s.slice(s.indexOf('// ---- anomali taraması'),s.indexOf('// ---- /anomali\n'));
const X=new Function(k+';return{anKanal,anEtken}')();
let seed=7;const rnd=()=>(seed=(seed*1664525+1013904223)>>>0)/2**32,gn=()=>Math.sqrt(-2*Math.log(rnd()+1e-12))*Math.cos(2*Math.PI*rnd());
const n=3600,W=36,L=[[0,15000],[400,22000],[900,30000],[1500,36000],[2300,30000],[2800,22000],[3300,15000]],N=new Float64Array(n);
{let v=15000;for(let i=0;i<n;i++){const h=L.filter(l=>l[0]<=i).at(-1)[1];v+=Math.max(-300,Math.min(300,h-v));N[i]=v+10*gn()}}
const E=X.anEtken([N],1,1),ayar={W,k:6,enAz:1};
function sensor(tau,gec,g,ar=0,tau2=0){let a=null,b=null,e=0;return Float64Array.from({length:n},(_,i)=>{const y=300+500*(N[Math.max(0,i-gec)]/36000)**2.2;a=a===null?y:a+(y-a)*(tau?1-Math.exp(-1/tau):1);b=b===null?y:b+(y-b)*(tau2?1-Math.exp(-1/tau2):1);e=ar*e+Math.sqrt(1-ar*ar)*gn();return(tau2?.75*a+.25*b:a)+g*e})}
const tara=y=>X.anKanal(y,E,ayar);
// 1) arızasız kanallar: hızlı, yavaş, gecikmeli, iki zaman sabitli ve ilişkili gürültülü; hiçbir olay çıkmamalı
for(let q=0;q<40;q++){const r=tara(sensor([0,5,20,60,120][q%5],q%7,1+q%3,[0,.5,.9,.97][q%4],q%3?0:300));assert.strictEqual(r.olay.length,0,'yanlış alarm '+q+' '+JSON.stringify(r.olay))}
// 2) tepki süresi ve gecikme geri bulunur
{const r=tara(sensor(60,10,1.5,.5));assert(Math.abs(r.tau-60)<4&&Math.abs(r.gec-10)<=1,`tau ${r.tau} gec ${r.gec}`)}
// 3) devir sabitken ani değişim: zaman ±2 dilim, büyüklük ±%15
for(const[t,d,t2]of[[0,0,0],[20,0,0],[60,10,0],[15,3,250]]){const y=sensor(t,d,1.5,.5,t2);for(let i=1900;i<n;i++)y[i]+=12;const r=tara(y);assert.strictEqual(r.olay.length,1,JSON.stringify(r.olay));const o=r.olay[0];assert(Math.abs(o.i-1900)<=2&&Math.abs(o.A-12)<1.8&&o.tur===0,JSON.stringify(o));if(t<60)assert(o.sabit)}
// 4) yavaş gelişen değişim
{const y=sensor(20,0,1.5,.5);for(let i=1900;i<n;i++)y[i]+=15*(1-Math.exp(-(i-1900)/40));const o=tara(y).olay;assert(o.length===1&&o[0].tur===1&&o[0].i>=1895&&o[0].i<1925&&Math.abs(o[0].A-15)<2.5,JSON.stringify(o))}
// 5) kısa sıçrama, donmuş değer, hep sabit kanal
{const y=sensor(20,0,1.5,.5);for(let i=1100;i<1105;i++)y[i]-=60;const o=tara(y).olay;assert(o.length===1&&o[0].tur===2&&o[0].i===1100&&Math.abs(o[0].A+60)<5,JSON.stringify(o))}
{const y=sensor(20,0,1.5,.5);for(let i=1750;i<1950;i++)y[i]=y[1750];const r=X.anKanal(y,E,{...ayar,lo:y,hi:y});assert(r.olay.some(o=>o.tur===3&&Math.abs(o.i-1750)<=1&&Math.abs(o.i1-1949)<=1),JSON.stringify(r.olay))}
assert.strictEqual(tara(new Float64Array(n).fill(3)).neden,2);assert.strictEqual(tara(new Float64Array(n).fill(NaN)).neden,1);
// 6) devir hiç değişmiyorsa model kurulmaz ama değişim yine bulunur
{const E2=X.anEtken([Float64Array.from({length:n},()=>30000+10*gn())],1,1),y=Float64Array.from({length:n},(_,i)=>500+1.5*gn()+(i>=1000?8:0)),r=X.anKanal(y,E2,ayar);assert(Number.isNaN(r.tau)&&r.olay.length===1&&Math.abs(r.olay[0].i-1000)<=2&&Math.abs(r.olay[0].A-8)<1,JSON.stringify(r.olay))}
console.log('tek testte anomali testi geçti');
