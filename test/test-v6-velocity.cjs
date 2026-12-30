// mm/s hesapları analitik sinyallere karşı: fonksiyonlar kaynak/titresim.html'den olduğu gibi alınır (yeniden yazılmaz).
const fs=require('fs'),vm=require('vm'),src=fs.readFileSync(__dirname+'/../kaynak/titresim.html','utf8');
const cut=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i+a.length);if(i<0||j<0)throw Error('kaynakta yok: '+a);return src.slice(i,j)};
const line=a=>cut(a,'\n');
const code=[
  line('const KEEP=4e6,PIECE'),line('const fail=m=>'),
  cut('async function read(c,a,b){','// ---- bant sınırlı yeniden örnekleme'),     // fft, blocks, welch
  cut('// İvme gücünden hız gücüne','// Seçilen overlap ile bütün blokları'),     // velGain, velSpec, velTime, velSeries
  cut('async function frames(','// EO çevresindeki bandın'),
  line('const velOn=c=>'),line('function bandPower('),line('function spectrumValues('),line('function peakRows('),
  cut('const isOvs=()=>','// ---- devire bağlı grafikler'),                         // drawOverall
  line('const arr=c=>'),
].join('\n');
// drawOverall için ekran yerine boş çizim
const el={},$=id=>el[id]??={value:'',checked:false,disabled:false,clientWidth:900};
const nop=new Proxy({},{get:(t,k)=>k==='measureText'?()=>({width:40}):()=>{},set:()=>true});
const S={},ctx={console,Math,Array,Float32Array,Float64Array,Set,Map,Date,Promise,$,S,L:66,R:12,LG:'tr',tgt:null,quiet:false,TAG:{},
  f4:v=>String(+v.toPrecision(5)),css:()=>'',color:()=>'',atName:()=>'0-tepe',cv:()=>({clientWidth:900}),canvas:()=>[nop,900],register:()=>{},plotH:d=>d,axisLimits:(a,auto)=>auto,
  frame:()=>[x=>x,y=>y],trace:()=>{},idx:(c,[a,b])=>[Math.max(0,Math.round((a-c.t0)/c.dt)),Math.min(c.n,Math.round((b-c.t0)/c.dt))],vib:()=>S.on};
vm.createContext(ctx);
vm.runInContext(code+'\nglobalThis.T={fft,welch,velGain,velSpec,velTime,velSeries,frames,bandPower,spectrumValues,peakRows,drawOverall,velLo,setOver:v=>OVER=v};',ctx);
const T=ctx.T,G=9.80665,W=2*Math.PI;
let fails=0;const ok=(name,cond,info='')=>{console.log((cond?'ok   ':'HATA ')+name+(info?'  '+info:''));if(!cond)fails++};
const near=(name,got,exp,tol)=>ok(name,Math.abs(got-exp)<=tol*Math.abs(exp),`beklenen ${exp.toPrecision(6)}, hesaplanan ${got.toPrecision(6)}`);
const chan=(fsr,n,fn,unit='m/s²')=>{const fac=unit==='g'?1/G:1;return{name:'K',unit,acc:true,fac,n,t0:0,dt:1/fsr,seg:{a:0,b:n,y:Float64Array.from({length:n},(_,i)=>fn(i/fsr)*fac)}}};
const vpk=(a,f)=>a*1000/(W*f);
const always=async()=>true;
async function spec(c,N){const w=await T.welch(c,0,c.n,N,always);c.p=w.p;c.mx=w.mx;c.N=N;return w}

(async()=>{
  console.log('--- hız spektrumu (tek frekans, çok frekans)');
  for(const unit of['m/s²','g']){
    const c=chan(4096,4096*4,t=>2*Math.sin(W*128*t),unit);await spec(c,4096);
    near(`sinüs 2 m/s², 128 Hz (${unit}) 0-tepe`,T.velSpec(c,c.p,1,10)[128],vpk(2,128),1e-6);
  }
  const m=chan(4096,4096*4,t=>3+2*Math.sin(W*50*t)+.5*Math.sin(W*333*t+1)+4*Math.cos(W*1000*t));await spec(m,4096);
  const y=T.velSpec(m,m.p,1,10);
  for(const[f,a]of[[50,2],[333,.5],[1000,4]])near(`çok tonlu ${f} Hz`,y[f],vpk(a,f),1e-6);
  near('RMS genlik türü',T.velSpec(m,m.p,Math.SQRT1_2,10)[50],vpk(2,50)/Math.SQRT2,1e-6);
  near('tepe-tepe genlik türü',T.velSpec(m,m.p,2,10)[50],2*vpk(2,50),1e-6);
  ok('0 Hz ve alt frekans altı NaN',Number.isNaN(y[0])&&Number.isNaN(y[9])&&Number.isFinite(y[10])&&Number.isNaN(T.velSpec(m,m.p,1,0)[0]));
  ok('FFT sekmesiyle aynı ölçek (spectrumValues/(2πf))',[50,333,1000].every(f=>Math.abs(y[f]-T.spectrumValues(m)[f]*1000/(W*f))<1e-9*y[f]));

  console.log('--- frekans çizgileri arasındaki (off-bin) hata');
  let worst=0;for(let d=0;d<=.5001;d+=.05){const c=chan(4096,4096*4,t=>Math.sin(W*(200+d)*t));await spec(c,4096);
    const v=T.velSpec(c,c.p,1,10);let k=195;for(let i=195;i<=206;i++)if(v[i]>v[k])k=i;worst=Math.max(worst,1-v[k]/vpk(1,200+d))}
  ok('okunan tepe en çok %15,1 düşük (Hann, yarım çizgi)',worst<=.1516&&worst>.14,`en büyük düşük okuma %${(100*worst).toFixed(2)}`);

  console.log('--- zamanla değişen genlik: tepe tutma ve ortalama (gerçek drawOverall)');
  Object.assign(el,{});$('lv').value='f';$('at').value='1';$('vlo').value='10';$('fm').value='';$('ovm').value='mx';S.tab='lvl';S.cock=false;S.all=[0,1];T.setOver(0);
  const fs1=4096,N=4096,table=async(c,mode)=>{$('ovm').value=mode;S.on=[c];S.sel=[0,c.n*c.dt];S.table=null;await T.drawOverall(always,[]);return S.table};
  const am=chan(fs1,N*8,t=>(t>=3&&t<4?3:1)*Math.sin(W*100*t));await spec(am,N);
  near('tepe tutma = en büyük blok (3 m/s²)',(await table(am,'mx')).rows.find(r=>r[0]===100)[1],vpk(3,100),1e-6);
  near('ortalama (RMS) = sqrt((7·1²+3²)/8)',(await table(am,'p')).rows.find(r=>r[0]===100)[1],vpk(Math.sqrt(2),100),1e-6);
  ok('CSV 10 Hz altını içermez',S.table.rows[0][0]===10);
  const tail=chan(fs1,N*4+N/2,t=>(t>=4?5:1)*Math.sin(W*100*t));await spec(tail,N);
  const tv=(await table(tail,'mx')).rows.find(r=>r[0]===100)[1];ok('son tam bloktan sonraki olay tepe tutmaya girer',tv>.45*vpk(5,100),`hesaplanan ${tv.toFixed(3)} mm/s, yalnız tam bloklarla ${vpk(1,100).toFixed(3)}`);
  const no={...am,acc:false,unit:'V'};S.table=null;await table(no,'mx');ok('ivme olmayan kanalda değer yok, nedeni yazılı',S.table===null&&/ivme kanalı değil/.test($('fr').textContent),$('fr').textContent);
  T.setOver(null);

  console.log('--- zaman sinyali: FFT alanında integral (velTime/velSeries)');
  const run=async(c,a,b,fc)=>T.velSeries(c,a,b,fc,async(x,z)=>c.seg.y.subarray(x,z),null);
  const err=(c,v,exact)=>{let e=0,n=0;for(let i=v.lead;i<v.b-v.a-v.tail;i++){const d=Math.abs(v.y[i]-exact((v.a+i)*c.dt));if(!(d<=e))e=d;n++}return[e,n]};
  const vel=(a,f,ph=0)=>t=>-vpk(a,f)*Math.cos(W*f*t+ph),acc=(a,f,ph=0)=>t=>a*Math.sin(W*f*t+ph),sum=(...g)=>t=>g.reduce((s,h)=>s+h(t),0);
  for(const[f,tol]of[[15,7e-3],[16,2e-3],[23.37,5e-4],[100.3,5e-4],[997.7,5e-4]]){
    const c=chan(8192,8192*20,acc(5,f,.4)),v=await run(c,0,c.n,10),[e]=err(c,v,vel(5,f,.4));
    ok(`sinüs ${f} Hz, fc=10: genlik ve faz`,e<tol*vpk(5,f),`en büyük hata ${(100*e/vpk(5,f)).toExponential(2)} %`);
  }
  {const c=chan(8192,8192*20,sum(acc(5,40),acc(2,333.3,1),acc(8,1500,2)),'g'),v=await run(c,0,c.n,10),[e]=err(c,v,sum(vel(5,40),vel(2,333.3,1),vel(8,1500,2)));
    ok('çok tonlu (g birimli kanal)',e<5e-4*vpk(5,40),`en büyük hata ${e.toExponential(2)} mm/s (en büyük bileşen ${vpk(5,40).toFixed(2)})`);
    ok('kayıt başı ve sonu 10/fc s boş',v.lead===8192&&v.tail===8192&&Number.isNaN(v.y[8191])&&Number.isFinite(v.y[8192]));
    const inner=await run(c,8192*5,8192*7,10),[e2]=err(c,inner,sum(vel(5,40),vel(2,333.3,1),vel(8,1500,2)));ok('kayıt içi görünümde boşluk yok',inner.lead===0&&inner.tail===0&&e2<5e-4*vpk(5,40),`hata ${e2.toExponential(2)} mm/s`)}
  {const c=chan(8192,8192*20,sum(t=>9.81+.3*t,acc(3,4),acc(1,100))),v=await run(c,0,c.n,10),[e]=err(c,v,vel(1,100));
    ok('DC + doğrusal kayma + 4 Hz (kesim altı) atılır',e<3e-3*vpk(1,100),`kalan hata ${(100*e/vpk(1,100)).toFixed(4)} % (atılmasaydı 4 Hz tek başına ${vpk(3,4).toFixed(0)} mm/s)`)}
  {const c=chan(8192,8192*20,acc(5,12.5)),v=await run(c,0,c.n,10);let p=0;for(let i=v.lead;i<c.n-v.tail;i++)p=Math.max(p,Math.abs(v.y[i]));near('geçiş bandı ortasında (1,25 fc) kazanç 0,5',p,vpk(5,12.5)/2,2e-3)}
  {const am2=sum(acc(4,100),t=>2*Math.cos(W*99*t),t=>-2*Math.cos(W*101*t)); // 4(1+sin 2πt)·sin 2π100t
    const c=chan(8192,8192*20,am2),[e]=err(c,await run(c,0,c.n,10),sum(vel(4,100),t=>2*1000/(W*99)*Math.sin(W*99*t),t=>-2*1000/(W*101)*Math.sin(W*101*t)));
    ok('zamanla değişen genlik (AM)',e<5e-4*vpk(8,100),`en büyük hata ${e.toExponential(2)} mm/s`)}
  {const c=chan(8192,2**21+5000,acc(5,77.7)),v=await run(c,0,c.n,10),[e,n]=err(c,v,vel(5,77.7));ok('parça parça hesap (3 parça) ek yerleri',e<5e-4*vpk(5,77.7)&&n>2**21-20000,`${n} örnek, en büyük hata ${(100*e/vpk(5,77.7)).toExponential(2)} %`)}
  {const c=chan(8192,8192,acc(1,100));ok('kısa kayıt / geçersiz kesim: değer yok, neden var',(await run(c,0,c.n,10)).err==='kisa'&&(await run(c,0,c.n,0)).err==='fc'&&(await run(c,0,c.n,3000)).err==='fc')}

  console.log('--- Trend / Kesit, Limit, Peak');
  const s=chan(4096,4096*8,t=>2*Math.sin(W*128*t)+1*Math.sin(W*512*t));await spec(s,4096);
  const F=await T.frames(s,0,s.n,4096,800,null,1,1000,true,always,10);let rms=0;const q=F.P[3];for(let k=1;k<q.length;k++)rms+=q[k]/1.5;
  near('Trend: band hız RMS (blok)',Math.sqrt(rms),Math.hypot(vpk(2,128),vpk(1,512))/Math.SQRT2,1e-4); // yan çizgiler kendi f'ine bölünür: 128. çizgide ~3e-5
  {const c=chan(4096,4096*4,t=>Math.sin(W*10*t));await spec(c,4096);const G1=await T.frames(c,0,c.n,4096,800,null,1,1000,true,always,3);let z=0;for(let k=1;k<G1.P[0].length;k++)z+=G1.P[0][k]/1.5;const e=Math.sqrt(z)/(vpk(1,10)/Math.SQRT2)-1;ok('10. FFT çizgisinde bant RMS sapması +%0,5 (belgelenen sınır)',e>0&&e<.0055,`+%${(100*e).toFixed(2)}`)}
  near('Limit: bandPower hız RMS 100-200 Hz',T.bandPower(s,100,200,'vel'),vpk(2,128)/Math.SQRT2,2e-4);
  el.mq={value:'vel'};near('hız alt frekansı: max(giriş, 3 FFT çizgisi)',T.velLo({dt:1/4096},256),48,1e-9);
  const pv=T.velSpec(s,s.p,1,10),rows=T.peakRows(s,10,1000,[],pv,T.spectrumValues(s));
  near('Peak: en büyük hız tepesi',rows[0][2],vpk(2,128),1e-6);near('Peak: frekansı',rows[0][1],128,1e-6);near('Peak: ikinci tepe',rows[1][2],vpk(1,512),1e-6);

  console.log(fails?`${fails} HATA`:'PASS');process.exitCode=fails?1:0;
})().catch(e=>{console.error(e);process.exitCode=1});
