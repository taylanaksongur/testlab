// Ek girdi biçimleri: dosyalar bağımsız yazıcılarla (numpy/scipy.io, pyuff, python wave, h5py) üretilir, program okuyucularıyla karşılaştırılır.
// Okuyucular kaynak/moduller/_girdi.js'ten olduğu gibi alınır. Gerekli: python3 + numpy, scipy, pyuff, h5py
const fs=require('fs'),os=require('os'),path=require('path'),vm=require('vm'),cp=require('child_process');
const R=path.join(__dirname,'..'),dir=fs.mkdtempSync(path.join(os.tmpdir(),'v65-'));
const PY=String.raw`
import sys,json,wave,struct,numpy as np,scipy.io as sio,pyuff,h5py
from scipy.io import wavfile
d=sys.argv[1]+'/';fs=2048;n=4000
t=np.arange(n)/fs;rng=np.random.default_rng(5)
a=3*np.sin(2*np.pi*50*t)+0.1*rng.standard_normal(n);b=np.cos(2*np.pi*120*t)*7
np.savez(d+'ref.npz',a=a,b=b,t=t)
json.dump({'fs':fs,'n':n,'a':a.tolist(),'b':b.tolist()},open(d+'ref.json','w'))
# CSV
open(d+'t_s.csv','w').write('Time [s],ACC 1 [g],Speed [rpm]\n'+''.join(f'{x:.9f},{y:.17g},{z:.17g}\n' for x,y,z in zip(t,a,b)))
open(d+'tr.csv','w',encoding='cp1254').write('Zaman [ms];İvme [m/s²]\n'+''.join(f'{x*1000:.6f};{y:.12g}\n'.replace('.',',') for x,y in zip(t,a)))
np.savetxt(d+'bare.txt',np.c_[a,b],delimiter='\t',fmt='%.17g')
open(d+'units.csv','w').write('# yorum\nt,x\n[s],[mm/s]\n'+''.join(f'{x:.9f},{y:.6g}\n' for x,y in zip(t,a)))
open(d+'gap.csv','w').write('time [s],x [g]\n'+''.join(f'{x:.9f},{y}\n' for i,(x,y) in enumerate(zip(t,a)) if i!=100))
open(d+'mixed.csv','w').write('a;b\n1,5;2.5\n1,0;2.0\n')
open(d+'ragged.csv','w').write('a,b\n1,2\n1,2,3\n')
open(d+'text.csv','w').write('a,b\n1,2\n1,x\n')
# WAV
ints={}
for w,name in [(1,'p8'),(2,'p16'),(3,'p24'),(4,'p32')]:
    lim=2**(8*w-1)
    q=np.clip(np.round(np.c_[a/8,b/8]*lim),-lim,lim-1).astype(np.int64)
    raw=b''.join(bytes([int(v)+128]) if w==1 else int(v).to_bytes(w,'little',signed=True) for v in q.ravel())
    f=wave.open(d+name+'.wav','wb');f.setnchannels(2);f.setsampwidth(w);f.setframerate(fs);f.writeframes(raw);f.close()
    ints[name]=(q/lim).T.tolist()
json.dump(ints,open(d+'wav.json','w'))
wavfile.write(d+'f32.wav',fs,np.c_[a,b].astype(np.float32));wavfile.write(d+'f64.wav',fs,a)
raw=open(d+'p16.wav','rb').read();open(d+'cut.wav','wb').write(raw[:-101])
open(d+'alaw.wav','wb').write(raw[:20]+struct.pack('<H',6)+raw[22:])
# UFF (pyuff)
def ds(y,name,unit,binary,ordtype=4,**k):
    r=pyuff.prepare_58(func_type=1,rsp_node=1,rsp_dir=3,ref_dir=1,ref_node=1,data=y,x=t,id1=name,rsp_ent_name=name,ref_ent_name='NONE',
      abscissa_spacing=1,abscissa_spec_data_type=17,ordinate_spec_data_type=12,abscissa_axis_units_lab='s',ordinate_axis_units_lab=unit,
      orddenom_spec_data_type=0,abscissa_min=0.0,abscissa_inc=1/fs,num_pts=len(y))
    r['binary']=1 if binary else 0;r.update(k);return r
def yaz(fn,l):
    u=pyuff.UFF(d+fn);u.write_sets(l,'overwrite')
yaz('asc.uff',[ds(a,'ACC 1','g',False),ds(b,'ACC 2','m/s^2',False)])
yaz('asc32.uff',[ds(a.astype(np.float32),'ACC 1','g',False),ds(b.astype(np.float32),'ACC 2','NONE',False)])
yaz('bin.unv',[ds(a,'ACC 1','g',True),ds(b,'ACC 2','NONE',True)])
yaz('bin32.unv',[ds(a.astype(np.float32),'ACC 1','g',True)])
yaz('uneven.uff',[ds(a,'U','g',False,abscissa_spacing=0)])
yaz('frf.uff',[ds(a+1j*b,'H1','g/N',False,func_type=4,abscissa_spec_data_type=18)])
np.savez(d+'uff.npz',**{f'{fn[:-4]}_{i}':s['data'] for fn in ['asc.uff','asc32.uff','bin.unv','bin32.unv'] for i,s in enumerate(np.atleast_1d(pyuff.UFF(d+fn).read_sets()))})
z=np.load(d+'uff.npz');json.dump({k:z[k].tolist() for k in z.files},open(d+'uff.json','w'))
# MAT
m={'fs':float(fs),'acc':a,'M':np.c_[a,b],'i16':np.round(b*100).astype(np.int16),'sg':a.astype(np.float32),'s':{'x':a[:100],'dt':0.5},'z':a+1j*b,'txt':'abc','c':np.array([1,'a'],dtype=object),'flag':a>0}
sio.savemat(d+'v5.mat',m);sio.savemat(d+'v7.mat',m,do_compression=True)
sio.savemat(d+'v4.mat',{'acc':a},format='4')
with h5py.File(d+'v73.mat','w',userblock_size=512) as h: h['acc']=a
with open(d+'v73.mat','r+b') as h: h.write(b'MATLAB 7.3 MAT-file'.ljust(116,b' ')+bytes(8)+b'\x00\x02IM')
with h5py.File(d+'x.h5','w') as h: h['acc']=a
# büyük uçlu (big-endian) MAT: biçim tanımına göre elle yazılır, scipy ile doğrulanır
def el(t,raw): return struct.pack('>II',t,len(raw))+raw+bytes(-len(raw)%8)
body=el(6,struct.pack('>II',6,0))+el(5,struct.pack('>ii',5,1))+el(1,b'be')+el(9,a[:5].astype('>f8').tobytes())
open(d+'be.mat','wb').write(b'MATLAB 5.0 MAT-file'.ljust(116,b' ')+bytes(8)+b'\x01\x00MI'+el(14,body))
assert np.allclose(sio.loadmat(d+'be.mat')['be'].ravel(),a[:5])
# JSON
json.dump({'sampleRate':fs,'channels':[{'name':'ACC','unit':'g','data':a.tolist()},{'name':'B','data':b.tolist()}]},open(d+'ch.json','w'))
json.dump({'time':t.tolist(),'acc':a.tolist(),'fs':fs},open(d+'flat.json','w'))
json.dump({'config':{'a':1}},open(d+'cfg.json','w'))
`;
fs.writeFileSync(path.join(dir,'uret.py'),PY);const data=path.join(dir,'d');fs.mkdirSync(data);
cp.execFileSync('python3',[path.join(dir,'uret.py'),data],{stdio:['ignore','inherit','inherit']});

const ctx={console,TextDecoder,Uint8Array,Int8Array,Int16Array,Uint16Array,Int32Array,Uint32Array,Float32Array,Float64Array,BigInt64Array,DataView,Blob,Response,DecompressionStream,fail:m=>{throw new Error(m)}};
ctx.globalThis=ctx;vm.createContext(ctx);vm.runInContext(fs.readFileSync(path.join(R,'kaynak/moduller/_girdi.js'),'utf8'),ctx);
const G=ctx.aksiGirdi,J=f=>JSON.parse(fs.readFileSync(path.join(data,f))),ref=J('ref.json'),FS=ref.fs;
const file=name=>{const b=fs.readFileSync(path.join(data,name)),x=new Blob([b]);x.name=name;return x};
let fails=0;const ok=(name,c,info='')=>{console.log((c?'ok   ':'HATA ')+name+(info&&!c?'  '+info:''));if(!c)fails++};
const same=(y,r,tol=0)=>{if(!y||y.length!==r.length)return false;let m=1e-300;for(const v of r)m=Math.max(m,Math.abs(v));return r.every((v,i)=>Math.abs(y[i]-v)<=tol*m)};
const oku=async name=>{const f=file(name),p=await G.tanir(f);if(!p)throw Error('tanınmadı');return p(f)};
const red=async(name,re)=>{try{await oku(name);ok('ret '+name,false,'açıldı')}catch(e){ok('ret '+name+': '+e.message.slice(0,90),re.test(e.message),e.message)}};
const S=(r,ad)=>r.seriler.find(s=>s.ad===ad);
(async()=>{
  let r=await oku('t_s.csv');
  ok('CSV zaman [s]: fs, birim, değer',Math.abs(1/r.seriler[0].dt-FS)<1e-3&&!r.sor&&r.seriler.length===2&&S(r,'ACC 1').birim==='g'&&same(S(r,'ACC 1').y,ref.a)&&same(S(r,'Speed').y,ref.b));
  let k=G.kanallar(r,'t');ok('kanal: g ivme, rpm devir',k.channels[0].acc&&k.channels[0].orig[0]==='g'&&k.channels[1].spd===1&&same(await k.channels[0].make(),ref.a));
  r=await oku('tr.csv');ok('CSV ; ondalık virgül, cp1254, ms',Math.abs(1/r.seriler[0].dt-FS)<1e-2&&r.seriler[0].ad==='İvme'&&r.seriler[0].birim==='m/s²'&&same(r.seriler[0].y,ref.a,1e-11));
  r=await oku('bare.txt');ok('başlıksız metin: hız ve birim sorulur',r.sor&&r.seriler.length===2&&!r.seriler[0].dt&&r.seriler[0].birim===null&&same(r.seriler[1].y,ref.b));
  let q=G.uygula(r,{zaman:'fs',fs:1000,secili:[{ad:'A',birim:'g'},{ad:'B',birim:''}]});ok('kullanıcı hızı uygulanır',q.seriler[0].dt===.001&&q.seriler[1].birim===null);
  try{G.uygula(r,{zaman:'fs',fs:NaN,secili:[{},{}]});ok('hızsız açılmaz',false)}catch{ok('hızsız açılmaz',true)}
  r=await oku('units.csv');ok('[birim] satırı ve # yorum',S(r,'x').birim==='mm/s'&&Math.abs(1/S(r,'x').dt-FS)<1e-3);
  await red('gap.csv',/sabit değil/);await red('mixed.csv',/hem/);await red('ragged.csv',/alan var/);await red('text.csv',/sayı değil/);

  const w=J('wav.json');
  for(const n of['p8','p16','p24','p32']){r=await oku(n+'.wav');ok('WAV '+n,r.seriler.length===2&&r.seriler[0].dt===1/FS&&r.sor&&r.seriler[0].birim===null&&same(r.seriler[0].y,w[n][0])&&same(r.seriler[1].y,w[n][1]))}
  r=await oku('f32.wav');ok('WAV float32',same(r.seriler[0].y,ref.a.map(Math.fround))&&same(r.seriler[1].y,ref.b.map(Math.fround)));
  r=await oku('f64.wav');ok('WAV float64',r.seriler.length===1&&same(r.seriler[0].y,ref.a));
  q=G.uygula(r,{secili:[{ad:'x',birim:'g',olcek:50}]});ok('WAV ölçek',same(q.seriler[0].y,ref.a.map(v=>v*50)));
  await red('cut.wav',/yarım/);await red('alaw.wav',/kodlaması/);

  const u=J('uff.json');
  for(const[fn,n,unit2,tol]of[['asc.uff','asc',"m/s^2",1e-11],['asc32.uff','asc32',null,1e-6],['bin.unv','bin',null,0],['bin32.unv','bin32',undefined,0]]){
    r=await oku(fn);const m=unit2===undefined?1:2;
    ok('UFF '+fn+' (pyuff okumasıyla aynı)',r.seriler.length===m&&r.seriler[0].ad==='ACC 1'&&r.seriler[0].birim==='g'&&Math.abs(r.seriler[0].dt*FS-1)<1e-5&&same(r.seriler[0].y,u[n+'_0'],tol)&&(m<2||r.seriler[1].birim===unit2&&same(r.seriler[1].y,u[n+'_1'],tol)),JSON.stringify([r.seriler.length,r.seriler[0].birim,r.seriler[1]?.birim,r.seriler[0].dt]));
    ok('UFF '+fn+' kaynak değere yakın',same(r.seriler[0].y,ref.a,1e-6));
  }
  r=await oku('uneven.uff');ok('UFF ASCII eşit aralıklı olmayan yazım (x,y çiftleri)',Math.abs(r.seriler[0].dt*FS-1)<1e-3&&same(r.seriler[0].y,ref.a,1e-11),r.seriler[0].dt);
  await red('frf.uff',/karmaşık/);

  for(const fn of['v5.mat','v7.mat']){
    r=await oku(fn);
    ok(fn+' vektörler',same(S(r,'acc').y,ref.a)&&same(S(r,'sg').y,ref.a.map(Math.fround))&&same(S(r,'i16').y,ref.b.map(v=>{const x=v*100,f=Math.floor(x);return x-f===.5?f+f%2:Math.round(x)}))&&same(S(r,'s.x').y,ref.a.slice(0,100)));
    ok(fn+' fs adayı, matris, atlananlar',r.fsAday.fs===FS&&r.matrisler.length===1&&['z: karmaşık','c: cell','flag: mantıksal'].every(t=>r.notlar.join().includes(t)),r.notlar.join());
    const c=G.matrisBol(r.matrisler[0],false);ok(fn+' matris sütunları',c.length===2&&same(c[0].y,ref.a)&&same(c[1].y,ref.b));
  }
  r=await oku('be.mat');ok('büyük uçlu MAT',same(r.seriler[0].y,ref.a.slice(0,5)));
  await red('v4.mat',/tanınmadı/);await red('v73.mat',/HDF5/);await red('x.h5',/HDF5/);

  r=await oku('ch.json');ok('JSON channels',r.seriler[0].dt===1/FS&&r.seriler[0].birim==='g'&&r.seriler[1].birim===null&&r.sor&&same(r.seriler[1].y,ref.b));
  r=await oku('flat.json');ok('JSON düz nesne: fs ve zaman adayı',r.fsAday.fs===FS&&r.seriler[0].zamanAdayi&&!r.seriler[0].dt&&same(r.seriler[1].y,ref.a));
  q=G.uygula(r,{zaman:'sutun',sutun:0,zamanBirim:'s',secili:[{},{ad:'acc',birim:'g'}]});ok('zaman sütunundan hız',q.seriler.length===1&&Math.abs(q.seriler[0].dt*FS-1)<1e-9);
  await red('cfg.json',/Beklenen JSON/);

  fs.rmSync(dir,{recursive:true,force:true});
  console.log(fails?`${fails} HATA`:'tümü geçti');process.exit(fails?1:0);
})().catch(e=>{console.log('HATA',e.stack);process.exit(1)});
