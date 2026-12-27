const fs=require('fs');const vm=require('vm');const s=fs.readFileSync(__dirname+'/../ldsf-goruntuleyici.html','utf8');const parts=[...s.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]);parts.forEach(x=>new Function(x));
const ext=parts[1].slice(parts[1].indexOf('function bandPower'),parts[1].indexOf('async function drawExtra'));const context={console,TextDecoder,Float32Array,Float64Array,Uint8Array,DataView,Blob,setTimeout,Math,Array,Map,Set};vm.createContext(context);
const coreTest=`
(async()=>{
const fs=4096,N=4096,n=fs*4,dt=1/fs;
const c={n,dt,t0:0,unit:'g',acc:true,fac:1/9.80665,seg:{a:0,b:n,y:Float64Array.from({length:n},(_,i)=>2*Math.sin(2*Math.PI*128*i/fs)+.5*Math.sin(2*Math.PI*512*i/fs))}};
const d={...c,seg:{a:0,b:n,y:Float64Array.from({length:n},(_,i)=>4*Math.sin(2*Math.PI*128*i/fs+Math.PI/4)+Math.sin(2*Math.PI*512*i/fs+Math.PI/4))}};
const w=await welch(c,0,n,N,async()=>true);c.p=w.p;c.N=N;const rms=Math.sqrt((4+.25)/2);
const close=(a,b,t=1e-6)=>{if(Math.abs(a-b)>t||!Number.isFinite(a))throw Error(a+' != '+b)};
close(w.s.rms,rms);close(spectrumValues(c)[128],2);close(bandPower(c,1,2048),rms);close(bandPower(c,120,136),Math.SQRT2);
const v=bandPower(c,120,136,'vel'),expected=Math.SQRT2*9.80665*1000/(2*Math.PI*128);close(v,expected,.001);
const q=await crossCalc(c,d,0,n,0,N,async()=>true);close(q.coh[128],1);close(q.phase[128],45);close(q.gain[128],2);
const a=await angular(c,7680,0,n,128,16,async()=>true);close(a.amp[16],2,.01);
const F=await frames(c,0,n,N,100,7680,1,1000,true,async()=>true);const cuts=orderCut(F,1,.2);close(cuts[0],2);
if(parseEO('0.5, 1, 2, 3').join()!=='0.5,1,2,3')throw Error('EO parse');
console.log('PASS',JSON.stringify({rms:w.s.rms,band:bandPower(c,120,136),velocity:v,coherence:q.coh[128],phase:q.phase[128],gain:q.gain[128],order1:a.amp[16],eo:cuts[0]}))
})()`;
vm.runInContext(parts[0]+'\n'+ext+'\n'+coreTest,context).catch(e=>{console.error(e);process.exitCode=1});
