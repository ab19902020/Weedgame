from gen import d
from pathlib import Path
import json,zipfile,subprocess,numpy as np,concurrent.futures
base=zipfile.ZipFile('Run-the-County-1.8.42-dev-9.apk')
www='assets/www/'
def load(k):return json.loads(base.read(www+k))
cal=load('data/vo/cal.json');index=load('audio/cal/index.json');lip=load('audio/cal/lipsync.json')
def qc(key):
 p=Path('audio/'+key+'.mp3')
 data=subprocess.check_output(['ffmpeg','-nostdin','-loglevel','error','-xerror','-i',str(p),'-ar','16000','-ac','1','-f','s16le','-'])
 a=np.frombuffer(data,dtype='<i2').astype(float)
 env=np.sqrt(np.mean(a[:len(a)//640*640].reshape(-1,640)**2,axis=1))
 peak=env.max();active=np.where(env>max(80,peak*.04))[0]
 assert peak>250 and len(active)>3 and len(a)<16000*10,(key,peak,len(active))
 return ''.join(str(round(min(9,x*12/peak))) for x in env),len(a)/16000,active[0]/25,(len(env)-active[-1]-1)/25
bank={};out={}
with concurrent.futures.ThreadPoolExecutor(4) as pool:
 for key,(env,dur,pre,post) in zip(d,pool.map(qc,d)):
  if max(pre,post)>.55 or dur>5.5:print('Check',key,dur,pre,post)
  cat,num=key.rsplit('_gc',1)
  if cat.startswith('CAL_'):
   index.append(key);lip[key]=env
   cal['lines'].append(dict(id=key,voice='CAL',cat=cat[4:],text=d[key]))
   dest='cal'
  else:
   if cat=='name':cat+=num
   bank.setdefault(cat,[]).append([key,d[key]])
   dest='gantry'
  out[www+'audio/'+dest+'/'+key+'.mp3']=Path('audio/'+key+'.mp3').read_bytes()
print(len(d),len(bank),sum(k.startswith('CAL_') for k in d))
for k,v in [('data/vo/cal.json',cal),('audio/cal/index.json',index),('audio/cal/lipsync.json',lip)]:out[www+k]=json.dumps(v).encode()
s=base.read(www+'app.js').decode()
def rep(a,b):
 global s
 assert s.count(a)==1,(a[:70],s.count(a))
 s=s.replace(a,b)
rep('this.voice=true,this.until=0;', 'this.voice=true,this.until=0;this.seq43=0;this.mix43=o14;this.memo43=new Map;this.repeat43={};this.pick43={};this.bank43='+json.dumps(bank)+';')
rep('  speak(o14){\n    if(window.GCNative?.stadium)',Path('gantry.js').read_text()+'  speak(o14){\n    if(window.GCNative?.stadium)')
rep(s[s.index('    const scorerName=e&&t?.scorer'):s.index('},tOt=[["Courtois"')],'''    this.describe43(o14,t)
  }
  close(){this.stop43();this.crowd?.stop();this.memo43.clear()}
''')
rep('this.audio.voice||this.audio.speak("")','this.audio.voice||this.audio.stop43()')
rep('this.paused=!this.paused;\n      const tk','this.paused=!this.paused;if(this.paused)this.audio.stop43();\n      const tk')
rep('e.tick(1/60,i),this.acc-=1/60;', 'e.tick(1/60,i),this.acc-=1/60;this.audio.minute43(e);')
rep('var eie={chase_start:', 'var eie={hello:48,chase_start:')
rep('t.mouth!=null&&(t.mouth=0)},c.t0=d.currentTime','''t.mouth!=null&&(t.mouth=0);
const player=this.G.brothers?.me;
if(e==="greet"&&player&&!player.vehicle&&!player.inside&&!player.swimming&&!this.G.wanted?.level&&!this.G.phone?.open&&!t.dead&&!t.fallT&&t.reactPose!=="flee"&&Math.hypot(t.x-player.x,t.z-player.z)<6)this.G.calVoice?.say("hello",{delay:.26})
},c.t0=d.currentTime''')
rep('let r=aie(this.lines,t,this.recent,Math.random,this.ctx(),n);','''const fresh=this.lines.filter(x=>x.cat===t&&x.id.includes("_gc")&&!this.recent.includes(x.id));
let r=(fresh.length&&Math.random()<.55&&aie(fresh,t,this.recent,Math.random,this.ctx(),n))||aie(this.lines,t,this.recent,Math.random,this.ctx(),n);''')
s=s.replace('1.8.42','1.8.43')
Path('game.mjs').write_text(s);out[www+'app.js']=s.encode()
m=base.read('AndroidManifest.xml');assert m.count((10849).to_bytes(4,'little'))==1
out['AndroidManifest.xml']=m.replace((10849).to_bytes(4,'little'),(10850).to_bytes(4,'little')).replace('1.8.42'.encode('utf-16le'),'1.8.43'.encode('utf-16le'))
with zipfile.ZipFile('unsigned.apk','w') as z:
 for entry in base.infolist():
  k=entry.filename
  if k.startswith('META-INF/'):continue
  z.writestr(entry,out.pop(k) if k in out else base.read(k))
 for k,v in out.items():z.writestr(k,v)
