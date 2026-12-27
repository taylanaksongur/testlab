const fs=require('fs'),vm=require('vm');const h=fs.readFileSync(__dirname+'/../ldsf-goruntuleyici.html','utf8'),p=[...h.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(x=>x[1]);p.forEach(x=>new Function(x));
const a=p[1].slice(p[1].indexOf('function oneFFT'),p[1].indexOf('async function crossCalc'));
const b=p[1].slice(p[1].indexOf('function bearingFreq'),p[1].indexOf('function updateCompare'));
const c=vm.createContext({console,TextDecoder,Float64Array,Float32Array,Uint8Array,DataView,Blob,Math,Array,Map,Set});
vm.runInContext(p[0]+'\n'+a+'\n'+b+`
const near=(x,y,t=1e-8)=>{if(!Number.isFinite(x)||Math.abs(x-y)>t)throw Error(x+' != '+y)};
const B=bearingFreq(6000,9,8,40,0);near(B[0].x,40);near(B[1].x,360);near(B[2].x,540);near(B[3].x,240);
const fs=8192,N=8192,dt=1/fs,y=Float64Array.from({length:N},(_,i)=>(1+.4*Math.cos(2*Math.PI*80*i/fs))*Math.cos(2*Math.PI*2000*i/fs));const env=envelopeCalc(y,fs,1500,2500);near(env.amp[80],.4,1e-6);
const zero=srsOne(new Float64Array(4096),dt,100,.05);near(zero.max,0);
// Newmark against an independent analytic damped step response, including free decay.
const zz=.05,f=80,w=2*Math.PI*f,wd=w*Math.sqrt(1-zz*zz),step=Float64Array.from({length:8192},()=>1),q=srsOne(step,dt,f,zz);
const exactMax=Math.max(...Array.from({length:8192},(_,i)=>{let t=i*dt;return 1-Math.exp(-zz*w*t)*(Math.cos(wd*t)-zz/Math.sqrt(1-zz*zz)*Math.sin(wd*t))}));near(q.primary,exactMax,.002);
const pulse=Float64Array.from({length:8192},(_,i)=>(i%128)<20?5:0),edges=tachEdges(pulse,0,dt,2.5,.5),v=Float64Array.from({length:8192},(_,i)=>2*Math.cos(2*Math.PI*(i+.5)/128+Math.PI/6)),sync=synchronousCalc(v,0,dt,edges,1,4,128);near(sync.rows[0].amp,2,.002);near(sync.rows[0].phase,30,.01);const spec=tachSpectrum(v,0,dt,edges,5,4);near(spec.rows[0][1],2,.002);near(spec.rows[0][3],30,.01);
const ff=Array.from({length:201},(_,i)=>50+i*.5),gain=ff.map(f=>1/Math.sqrt(1+((f-100)/5)**2)),coh=ff.map(()=>1),m=halfPower(ff,gain,coh,.9);near(m[0][0],100);near(m[0][2],5,.001);
if(limitRules('A;10;100;2;g').length!==1)throw Error('limit');
console.log(JSON.stringify({bearing:B,envelope:env.amp[80],SRS: q.primary,analyticSRS:exactMax,tachAmp:sync.rows[0].amp,tachPhase:sync.rows[0].phase,modalDamping:m[0][2]}));
`,c)
