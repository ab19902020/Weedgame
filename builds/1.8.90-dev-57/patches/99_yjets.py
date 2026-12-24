# Five airlines to fly, parked at every island airport
import json as _j
A='app.js'
_f=_j.loads(src('fleet58.json'))
_m=src('jets58.js').replace('/*FLEET*/{}',_j.dumps(_f,separators=(',',':')))
before(A,'var _P=class{constructor(t){this.G=t,this.active=false,this.state=null,this.mode="solo"',_m+'\n')
rep(A,'P.airports=new CityAirports56(P);','P.airports=new CityAirports56(P);P.fleet58=new Fleet58(P);')
# getting out by the front steps, not under the wing; the wheels come down in good time
rep(A,'l=this.type==="jet"?3.8:this.type==="heli"?2.6:2.2,c=s.p.x-Math.sin(r)*l,h=s.p.z+Math.cos(r)*l;','l=s.spec.step?-s.spec.step:this.type==="jet"?3.8:this.type==="heli"?2.6:2.2,d58=s.spec.door||0,c=s.p.x-Math.sin(r)*l+Math.cos(r)*d58,h=s.p.z+Math.cos(r)*l+Math.sin(r)*d58;')
rep(A,'this.gearAuto?f=d<45&&(u<95||s.v.y<-1)?1:d>12?0:f','this.gearAuto?f=d<(s.spec.gearH?s.v.y<-.5?s.spec.gearH:20:45)&&(u<95||s.v.y<-1)?1:d>12?0:f')
rep(A,'s.audio?.flight?.({kind:this.type,on:true,','s.audio?.flight?.({kind:n.air58?"airliner":this.type,on:true,')
rep(A,'t.audio?.flight?.({kind:this.type,on:false,','t.audio?.flight?.({kind:af[this.type]?.air58?"airliner":this.type,on:false,')
rep(A,'s.hud?.toast?.(c?(t==="heli"?','s.hud?.toast?.(l.tip58?l.tip58+(c?". L3 the gear, touchpad the camera":". Camera button for the flight deck"):c?(t==="heli"?')
# big fans: a deep hum and a rush of air, not a fighter's scream
rep(A,'}else{let c=Math.max(0,Math.min(1,t.ab||0));i.w1.o.frequency','}else if(t.kind==="airliner"){i.w1.o.frequency.setTargetAtTime(260+520*n+260*a,s,.6),i.w1.g.gain.setTargetAtTime(.05*n*(.35+a),s,.4),i.w2.o.frequency.setTargetAtTime(1150+950*n,s,.7),i.w2.g.gain.setTargetAtTime(.010*n,s,.4),i.w3.o.frequency.setTargetAtTime(88+70*a*n,s,.6),i.w3.g.gain.setTargetAtTime(.10*n*(.3+a),s,.4),i.roar.g.gain.setTargetAtTime(.16+.62*a*n,s,.4),i.roar.f.frequency.setTargetAtTime(170+900*a*n,s,.4),i.ab.g.gain.setTargetAtTime(.34*a*n,s,.4),i.crack.g.gain.setTargetAtTime(0,s,.05)}else{let c=Math.max(0,Math.min(1,t.ab||0));i.w1.o.frequency')
# the hourly service over Woodley flies in one of the five liveries
rep(A,'load(t){if(this.loading[t]||(this.G.time||0)<(this.retryAt[t]||0))return;this.loading[t]=true,','load(t){if(this.loading[t]||(this.G.time||0)<(this.retryAt[t]||0))return;if(t==="airliner"){this.loading[t]=true;this.models.airliner=this.G.fleet58.flyover();return}this.loading[t]=true,')
rep(A,'this.service.s=i*R1.airliner.speed/30,','n.next(s),this.service.s=i*R1.airliner.speed/30,')
rep(A,'"aircraft jet kestrel fly free afterburner")])','"aircraft jet kestrel fly free afterburner"),...K58.map(k=>d(line58[k].full,nt(k),"fly-"+k,"aircraft airliner plane jet airline "+k))])')
rep(A,'t.racing?.race||t.shipment?.active||t.parachute?.state||t.drone?.active||t.heist?.active?"Finish','t.racing?.race||t.shipment?.active||t.parachute?.state||t.drone?.active||t.flight?.active||t.heist?.active?"Finish')
F['hud.css']+=src('jets58.css')
rep(A,'f=r.back?.05:r.pitch;(u||f)&&','f=r.back?.05:r.pitch+(n.tilt||0);(u||f)&&')
rep(A,'!e.onGround&&e.v.y<-4&&h/-e.v.y<','!e.onGround&&e.v.y<(s.air58?-6.5:-4)&&h/-e.v.y<')
rep(A,'ground:(i,n,a)=>t.ground(i,n,a+1)??t.terrain(i,n)??this._lastG??0','ground:(i,n,a)=>t.ground(i,n,a+1)??t.terrain(i,n)??this.G.fleet58?.hard(i,n)??this._lastG??0')
