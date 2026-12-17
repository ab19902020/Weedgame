from pathlib import Path
import zipfile
base=zipfile.ZipFile('Run-the-County-1.8.43-dev-10.apk')
s=base.read('assets/www/app.js').decode()
def rep(a,b):
 global s
 assert s.count(a)==1,(a,s.count(a))
 s=s.replace(a,b)
rep('function flight30(',Path('ride.js').read_text()+'\nfunction flight30(')
rep('flight30(t,e,s,M,T,i,h,n)','flight44(t,e,s,M,T,i,h,n)')
rep('wt(B.y-(B.collapse34||0)-ft-Math.abs(tt.r)','wt(B.y+(B.ph?.jump30?.body||0)-(B.collapse34||0)-ft-Math.abs(tt.r)')
rep('this.followCam(t,s.x+w.lax,m+v+T*1.1,s.z+w.laz,p*E*(1+Math.min(.18,x/260))*(1+T*.32),_,S?40:g===2?3:3.6+Math.min(2,x/20),k)', '''(()=>{
 if(g===0&&s.def.wheels!==2&&!f){
  w.aspect44=i.camera.aspect;
  const view=chase44(s,w,t,x,S);
  if(w.close44!==s){w.close44=s;w.dist=Math.max(w.dist,view.distance*.94)}
  this.followCam(t,s.x,view.height,s.z,view.distance,_,S?40:4.8+Math.min(2,x/20),view.pitch)
 }else{
  w.close44=null;
  this.followCam(t,s.x+w.lax,m+v+T*1.1,s.z+w.laz,p*E*(1+Math.min(.18,x/260))*(1+T*.32),_,S?40:g===2?3:3.6+Math.min(2,x/20),k)
 }
})()''')
rep('let p=n.shake*.22,m=i.time*37','let p=n.shake*(s===0?.11:.22),m=i.time*37')
s=s.replace('1.8.43','1.8.44')
Path('game.mjs').write_text(s)
m=base.read('AndroidManifest.xml');assert m.count((10850).to_bytes(4,'little'))==1
out={'AndroidManifest.xml':m.replace((10850).to_bytes(4,'little'),(10851).to_bytes(4,'little')).replace('1.8.43'.encode('utf-16le'),'1.8.44'.encode('utf-16le')),'assets/www/app.js':s.encode()}
with zipfile.ZipFile('unsigned.apk','w') as z:
 for entry in base.infolist():
  k=entry.filename
  if k.startswith('META-INF/'):continue
  z.writestr(entry,out[k] if k in out else base.read(k))
