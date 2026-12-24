# The plane drop, rebuilt: new opponents with real guns
A='app.js'
_s=F[A];_i=_s.index('loadSoldier(){');_j=_s.rfind('class{',0,_i);_k=_s.rfind('var ',0,_j)
F[A]=_s[:_k]+src('para58.js')+'\n'+_s[_k:]
rep(A,'this.loader.load("characters/soldier.glb",','this.loader.load("characters/para.glb",')
rep(A,'''  makeBody(t,e){
    let s=this.tpl,i=im(s.scene),n=this._mats||={},''','''  makeBody(t,e,k58){
    let s=this.tpl,i=im(s.scene),L58=para58.dress(i,k58||"para",e??Po[t].tint),n=this._mats||={},''')
rep(A,'if(!p.isMesh||r(p))return;\n      let m=p.material.uuid','if(!p.isMesh||p.isSkinnedMesh||r(p))return;\n      let m=p.material.uuid')
rep(A,'root:i,mixer:l,acts:c,rifle:h,spine:d,tag:f,cur:null,gunHome:u','root:i,mixer:l,acts:c,rifle:h,spine:d,tag:f,cur:null,gunHome:u,lod58:L58')
rep(A,'  anim(t,e,s){\n    let i=s?','  anim(t,e,s){\n    para58.lod(t.body,this.G.camera.position);let i=s?')
rep(A,'  loadSoldier(){\n    return','  loadSoldier(){\n    this.para58=para58;return')

# the plane drop itself
before(A,'var _P=class{constructor(t){this.G=t,this.active=false,this.state=null,this.mode="solo"',src('drop58.js')+'\n')
rep(A,'P.royale=new _P(P);','P.royale=drop58(new _P(P));')
rep(A,'if(!r.ally&&n&&this.t>=r.jumpAt)r.airState="skydive",r.x=n.x+(Math.random()-.5)*6,r.z=n.z+(Math.random()-.5)*6,r.y=n.y-4,r.heading=Math.atan2(r.dropZ-r.z,r.dropX-r.x);else continue;','if(!r.ally&&n&&this.d58.leave(r));else continue;')
_s=F[A];_i=_s.index('if(Math.hypot(r.x-a.x,r.z-a.z)<950){let m=this.chutes.get(r.id)');_e=_s.index('else this.removeChute(r)}',_i)
F[A]=_s[:_i]+'this.d58.flier(r,t,Math.hypot(r.x-a.x,r.z-a.z)<950)}'+_s[_e+len('else this.removeChute(r)}'):]
# thrown clear of the aeroplane first, then their own way
rep(A,'h=r.airState==="chute"?r.glideV:r.glideV*1.25;r.y-=c*t;','h=r.airState==="chute"?r.glideV:r.glideV*1.25;if(r.ally&&r.followDrop&&s&&e.parachute?.state){const k58=r.airState==="chute"?1:2;h=Math.min(k58*19,h+Math.max(0,Math.hypot(s.x-r.x,s.z-r.z)-14)*.6);c=Math.max(2,Math.min(70,-e.parachute.v.y+(r.y-s.y+4)*(k58>1?.55:.25)));if(e.parachute.state==="canopy"&&r.airState==="skydive")r.airState="chute"}r.y-=c*t;')
rep(A,'r.y-=c*t;let d=r.dropX-r.x,u=r.dropZ-r.z,f=Math.hypot(d,u);','r.y-=c*t*(r.vx58?Math.min(1,.15+1-Math.hypot(r.vx58,r.vz58)/46):1);if(r.vx58){r.x+=r.vx58*t;r.z+=r.vz58*t;const q58=Math.exp(-t*1.1);r.vx58*=q58;r.vz58*=q58;if(Math.abs(r.vx58)+Math.abs(r.vz58)<1.5)r.vx58=r.vz58=0}let d=r.dropX-r.x,u=r.dropZ-r.z,f=Math.hypot(d,u);')
rep(A,'let r=t.body?.rifle,l;r?(r.updateWorldMatrix(true,false),l=mbt.set(0,0,.345).applyMatrix4(r.matrixWorld)):l=mbt.set(t.x,t.y+1.4,t.z);','let r=t.body?.rifle,l=t.body&&para58.muzzle(t.body,mbt);l||(r?(r.updateWorldMatrix(true,false),l=mbt.set(0,0,.345).applyMatrix4(r.matrixWorld)):l=mbt.set(t.x,t.y+1.4,t.z));')
rep(A,'i.hud?.toast?.(`${l?"Roadkill! You ran over ":s?"Headshot! You eliminated ":"You eliminated "}${t.name}`,2)','this.d58.killed(t,e,s,l)')
F['hud.css']+=src('drop58.css')

rep(A,'a+=` \\xB7 OUTSIDE THE RING ${Math.round(c)} m`','a+=""')
