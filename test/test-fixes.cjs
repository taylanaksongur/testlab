// v4.3 düzeltmeleri: sonucu bilinen sinyallerle sınama
const fs=require('fs'),p=[...fs.readFileSync(__dirname+'/../ldsf-goruntuleyici.html','utf8').matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(x=>x[1]);
const cut=(a,b)=>p[1].slice(p[1].indexOf(a),p[1].indexOf(b));
new Function('near','ok',p[0]+cut('function bandPower','async function drawExtra')+cut('function bearingFreq','function updateCompare')+`
return(async()=>{const go=async()=>true,fs=51200,ch=(fn,n=fs*4,f=fs)=>({name:'x',n,t0:0,dt:1/f,seg:{a:0,b:n,y:Float64Array.from({length:n},(_,i)=>fn(i/f))},ready:1,spd:1}),cos=(f,a=1)=>t=>a*Math.cos(2*Math.PI*f*t);
// aliasing: EO1=0.1, EO100=1 -> yalnız EO1 görünmeli
let c=ch(t=>cos(100,.1)(t)+cos(10000)(t)),q=await angular(c,6000,0,c.n,128,16,go);near(q.amp[16],.1,.0005,'order tracking EO1');let ghost=0;q.amp.forEach((v,i)=>{if(Math.abs(q.order[i]-1)>.3)ghost=Math.max(ghost,v)});near(ghost,0,.0005,'sahte EO tepesi');
q=await angular(c,6000,0,c.n,512,16,go);near(q.amp[1600],1,.002,'EO100, 512 örnek/devir');
for(const o of[5,8,10]){const d=ch(cos(o*50),40960,2048);q=await angular(d,3000,0,d.n,128,16,go);near(q.amp[o*16],1,.002,'genlik kaybı f/fs='+(o*50/2048).toFixed(2))}
// hızlanma, yavaş ve hızlı devir kanalı, kaydın tamamı
for(const f of[10,51200]){const d=ch(t=>2*Math.cos(2*Math.PI*(50*t+10*t*t))),sp=ch(t=>3000+1200*t,4*f,f);q=await angular(d,sp,0,d.n,128,16,go);near(Math.max(...q.amp),2,.02,'run-up, devir kanalı '+f+' Hz')}
// tach
const n=fs*4,y=Float64Array.from({length:n},(_,i)=>cos(100,.1)((i+.5)/fs)+cos(12700)((i+.5)/fs)),k=Float64Array.from({length:n},(_,i)=>i%512<100?5:0),e=tachEdges(k,0,1/fs,2.5,.5);
near(synchronousCalc(y,0,1/fs,e,1,4,128).rows[3].amp,.1,.001,'Bode EO1 + 127X');near(tachSpectrum(y,0,1/fs,e,16,4).rows[0][1],.1,.001,'tach sync EO1 + 127X');
for(const f of[5,10,20,50]){const sp=ch(t=>3000+200*t,20*f,f),d=ch(cos(100),fs*20),F=await frames(d,0,d.n,4096,200,sp,1,2000,false,go);ok(F.rpm.every(isFinite),'yavaş devir '+f+' Hz geçerli');near(Math.max(...F.rpm.map((v,i)=>Math.abs(v-3000-200*F.t[i]))),0,3,'yavaş devir '+f+' Hz hata rpm')}
ok(parseEO('0,5').join()==='0.5'&&parseEO('0,5, 1-3').join()==='0.5,1,2,3'&&parseEO('1,2,3').join()==='1,2,3','EO yazımı');
const x={p:new Float64Array(3),fac:1,acc:true,orig:['m/s²',1]};setAcc(x,'g');ok(true,'istatistiksiz kanalda birim değişimi');
// elle girilen devir
ok(manualRpm('')===null&&manualRpm('9.600')[0][1]===9600&&manualRpm('9600,5')[0][1]===9600.5,'elle sabit devir yazımı');
for(const bad of['abc','0;100\\n0;200','1;2;3\\n2;3','%85'])try{manualRpm(bad);throw 0}catch(e){ok(e!==0,'hatalı devir reddi: '+bad.replace(/\\s+/g,' / '))}
{const m=manualChannel('N1',manualRpm('0,0 ; 3000\\n2\\t5.400\\n4 7800'),[0,4]),d=ch(t=>2*Math.cos(2*Math.PI*(50*t+10*t*t)));q=await angular(d,m,0,d.n-1024,128,16,go);near(Math.max(...q.amp),2,.01,'elle değişken devir, EO1');const k=manualChannel('N1',manualRpm('6000'),[0,4]);const F=await frames(ch(cos(100)),0,fs*4,4096,100,k,1,2000,false,go);ok(F.rpm.every(v=>v===6000),'elle sabit devir')}
// titreşim hızı: 100 Hz'de 1 g (0-tepe) = 15,608 mm/s; 3 Hz'deki sürüklenme 10 Hz altı olduğu için dışarıda
for(const[u,fac]of[['g',1/9.80665],['mm/s²',1000]]){const g=fac*9.80665,d={...ch(t=>g*(cos(100)(t)+cos(3,.2)(t)),fs*4),fac},F=await frames(d,0,d.n,16384,200,6000,1,2000,true,go,10),v=9806.65/(2*Math.PI*100);near(Math.sqrt(F.tot[2]),v/Math.SQRT2,.01,'hız overall RMS mm/s, kanal '+u);near(orderCut(F,1,.5)[2],v,.01,'hız EO1 0-tepe mm/s, kanal '+u);ok(isNaN(orderCut(F,.1,.5)[2]),'alt frekans dışı EO gizli')}
{const g2=v=>v,d={...ch(t=>cos(100)(t)+.5*cos(400)(t),fs*4),fac:1/9.80665,acc:true},w=await welch(d,0,d.n,16384,go);d.p=w.p;d.N=16384;const F=await frames(d,0,d.n,16384,200,null,1,2000,false,go,10);near(Math.sqrt(F.tot[1]),bandPower(d,10,2000,'vel'),.02,'hız overall = Band RMS hız')}
const amp=new Float64Array(5000);amp[1818]=.3;const np=nearPeak(amp,.2,360,.02);near(np[0],363.6,1e-9,'rulman tepe Hz');near(np[1],.3,0,'rulman tepe genlik');
})()`)((a,b,t,m)=>{if(!(Math.abs(a-b)<=t))throw Error(m+': '+a+' beklenen '+b);console.log('ok',m,+a.toPrecision(5))},(v,m)=>{if(!v)throw Error(m);console.log('ok',m)}).then(()=>console.log('PASS'),e=>{console.error('HATA',e);process.exitCode=1});
