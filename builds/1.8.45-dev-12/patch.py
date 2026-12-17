from pathlib import Path
import json,zipfile
base=zipfile.ZipFile('Run-the-County-1.8.44-dev-11.apk')
s=base.read('assets/www/app.js').decode()
def rep(a,b):
 global s
 assert s.count(a)==1,(a,s.count(a))
 s=s.replace(a,b)
rep('function flight44(',Path('drive45.js').read_text()+'\nfunction flight44(')
rep('integrate(t,e,s,i,n){let a=Math.cos(t.heading)', '''integrate(t,e,s,i,n){
 if(t.player&&n?.handbrake){
  const x=t.x,z=t.z,yaw=t.heading;
  if(spin45(t,e,s,i,n)){
   if(this.G.tiles.vehicleGround&&!this.G.tiles.tileAt(t.x,t.z)){
    t.x=x;t.z=z;t.heading=yaw;e.vx=e.vz=e.w=e.spin45=0
   }
   return
  }
 }else e.spin45=0;
 let a=Math.cos(t.heading)''')
rep('if(t.player&&n.jump30?.air||t.model==="dirtbike"&&t._mx?.air){','if(t.player&&n.jump30?.air||t.model==="dirtbike"&&t._mx?.air){n.spin45=0;')
rep('t.spin=((t.spin||0)+(e.hb?0:F)*i/s.wr)%(Math.PI*2)', 't.spin=((t.spin||0)+(e.hb&&!e.spin45?0:F)*i/s.wr)%(Math.PI*2),t.rear45=e.spin45?((t.rear45??t.spin)+i*e.spin45*e.thr*22/s.wr)%(2*Math.PI):null')
rep('Jt[h*4+2]=qt,','Jt[h*4+2]=Fs?qt:(B.rear45??qt),')
rep('this._w.makeRotationZ(-(B.spin||0))','this._w.makeRotationZ(-(Fs?qt:(B.rear45??qt)))')
rep('if(!(n>.28&&(x<m||g||n>.7)))','''if(s.spin45&&x<m&&n>.37&&!s.soft&&this.time>=(s.puff45||0)){
 this.puff(w,t.y+.2,M,s.vx*.12,s.vz*.12,i,t.custom?.smoke);
 if(x===m-1)s.puff45=this.time+.075
}
if(!(n>.28&&(x<m||!s.spin45&&(g||n>.7))))''')
rep('x<m&&n>(e.kart?.85:.45)','x<m&&!s.spin45&&n>(e.kart?.85:.45)')
rep('S*.55*M*v*Math.min(1,g/5)','S*.55*M*v*Math.max((p.spin45||0)*.67,Math.min(1,g/5))')
rep('this.guard("car",()=>{if(this.ev)', 'this.guard("car",()=>{const low=low45(l);if(this.ev)')
rep('p?Math.min(.32,.04+m/60+(l.ph?.thr||0)*.08):0','p?low*Math.min(.32,.04+m/60+(l.ph?.thr||0)*.08):0')
rep('h?.38+.4*(l.ph?.thr||0):0','h?low*(.38+.4*(l.ph?.thr||0)):0')
rep('u?.42:0,s,.13','u?.42*low:0,s,.13')
rep('if(l&&l.engineK!=null&&(f*=l.engineK)','f*=low;if(l&&l.engineK!=null&&(f*=l.engineK)')
rep('!l||p.v!==l||m>.12||A>1.2?this.cutStart()', '!l||p.v!==l||m>.035||A>.32?this.cutStart(.012)')
rep('engineStart(t,e){if(!this.on||M3(t.model)||XL(t.model))return;', '''engineStart(t,e){if(!this.on||M3(t.model)||XL(t.model))return;
 if(t.def?.wheels!==2&&t.model!=="kart"){
  this.cutStart(.012);
  const r=C7(t.model);
  if(r)this.loadEngine(r).catch(()=>{});
  if(Math.abs(t.sp||0)>.32)return;
  const now=this.ctx?.currentTime||0;
  const shot=this.packShot("ignition",t.x,t.y+.6,t.z,.22);
  if(shot?.volume){
   const end=now+Math.min(.36,shot.len||.36);
   shot.volume.gain.cancelScheduledValues(now);
   shot.volume.gain.setTargetAtTime(0,Math.max(now,end-.075),.019);
   shot.source.stop(end);
   this.starting={v:t,t0:now,shots:[shot],timer:0,until:end}
  }
  return
 }
''')
rep('A>.85&&x.lastThr<.3&&g<2','(_||l.model==="kart")&&A>.85&&x.lastThr<.3&&g<2')
rep('if(this.native43){this.native43=false;this.speak("")}','')
rep(s[s.index('  speak(o14){\n    if(window.GCNative'):s.index('  whistle(a,blasts=1')],'')
rep('const fallback=()=>{if(current()&&rank>=3){this.native43=true;this.speak(line)}};', 'const fallback=()=>{if(current())this.until=0};')
rep('this.bank43={','this.bank43={'+''.join(json.dumps('analysis_'+k)+':'+json.dumps([['analyst_'+k,line]])+',' for k,line in (r.strip().split('|') for r in open('analysis45'))))
rep('if(follow&&bank[follow]){this.until=0;this.call43(follow,4)}','''if(follow&&bank[follow]){this.until=0;this.call43(follow,4)}
        else if(bank["analysis_"+key]&&(performance.now()>(this.nextAnalyst45||0)||["win","loss","draw"].includes(key))){
         this.nextAnalyst45=performance.now()+32000;
         this.until=0;this.call43("analysis_"+key,1)
        }''')
titles={int(k):v for k,v in (r.strip().split('|') for r in open('shows') if r[0].isdigit())}
rep(']},ept=-14,Z1t=-16',']'+''.join(',"blc/ep%d.mp3":'%i+json.dumps([f'Ep. {i} – {title}',-16]) for i,title in titles.items())+'},ept=-14,Z1t=-16')
rep('"blc/ep5.mp3"].map','"blc/ep5.mp3","blc/ep6.mp3","blc/ep7.mp3","blc/ep8.mp3"].map')
s=s.replace('1.8.44','1.8.45')
Path('updated.mjs').write_text(s)
m=base.read('AndroidManifest.xml')
assert m.count((10851).to_bytes(4,'little'))==1
out={'AndroidManifest.xml':m.replace((10851).to_bytes(4,'little'),(10852).to_bytes(4,'little')).replace('1.8.44'.encode('utf-16le'),'1.8.45'.encode('utf-16le')),'assets/www/app.js':s.encode()}
for i in range(1,9):out[f'assets/www/radio/blc/ep{i}.mp3']=Path(f'ep{i}.mp3').read_bytes()
for k in Path('audio').glob('analyst_*.mp3'):out['assets/www/audio/gantry/'+k.name]=k.read_bytes()
assert len(out)==22
with zipfile.ZipFile('unsigned.apk','w') as z:
 for entry in base.infolist():
  k=entry.filename
  if k.startswith('META-INF/'):continue
  z.writestr(entry,out.pop(k) if k in out else base.read(k))
 for k,v in out.items():z.writestr(k,v)
