# buildings that break into their own walls, floors, roof and timbers (src/crumble58.js), in place of a hole cut by the shader and a heap of boxes
A='app.js'
_c=src('crumble58.js').replace('T=T58,','T=ae,').replace('T58.ShapeUtils','Nr').replace('T58.DynamicDrawUsage','ve').replace('T58.','ae.')
for a,b in (('N58.positionWorld','de'),('N58.attribute','Te'),('N58.uv','re'),('N58.fract','Dt'),('N58.sin','kt'),('N58.smoothstep','K')): _c=_c.replace(a,b)
before(A,'var Cet=(o14,t,e)=>',_c)
rep(A,'P.breakables.debris.phys=P.physics;','P.breakables.debris.phys=P.physics;P.crumble=new Crumble58(P);')
rep(A,'P.wreckage.update(o14),','P.wreckage.update(o14),P.crumble.update(o14),')
# holes: the lumps go before the bricks fly, and the old cut-out and its room are left out
rep(A,'this.blowOut(C,t,e,s,c.top,!!v),this.build(C)','n.crumble?.blast(C,t,e,s,i),this.blowOut(C,t,e,s,c.top,!!v),this.build(C)')
rep(A,'let c=t.by+(t.y0||0)+t.hh/2,h=Math.min(90,Math.round(t.hw*t.hh*12+20));','let c=t.by+(t.y0||0)+t.hh/2,h=Math.min(t.c58?44:90,Math.round(t.hw*t.hh*12+20));')
rep(A,'return this.burst(rt,t,i,ft,Y,O,st),this.build(rt)','return this.G.crumble?.breach(rt,t,i),this.burst(rt,t,i,ft,Y,O,st),this.build(rt)')
rep(A,'this.burst(b,e,s,{glass:Math.random()<.6?30:0,frame:2},0,f,b.hh),this.build(b)','this.G.crumble?.breach(b,e,s),this.burst(b,e,s,{glass:Math.random()<.6?30:0,frame:2},0,f,b.hh),this.build(b)')
rep(A,'build(t){if(t.blast)return this.buildBlast(t);let e=new f3','build(t){if(t.c58&&!t.c58.dead)return;if(t.blast)return this.buildBlast(t);let e=new f3')
rep(A,'e=t?[...this.list].sort((i,n)=>Math.hypot(i.cx-t.x,i.cz-t.z)-Math.hypot(n.cx-t.x,n.cz-t.z)):this.list,s=Math.min(Amt,e.length)','e=(t?[...this.list].sort((i,n)=>Math.hypot(i.cx-t.x,i.cz-t.z)-Math.hypot(n.cx-t.x,n.cz-t.z)):this.list).filter(i=>!i.c58||i.c58.dead),s=Math.min(Amt,e.length)')
# the whole building down
rep(A,'raze(t,e){let s=this.G,i=s.tiles,n=t.f,','raze(t,e,at58){let s=this.G,i=s.tiles,n=t.f,')
rep(A,'let c={P:t.P,s:t.s,extra:l,f:n,base:t.base,top:t.top,pile:this.pile(n,t.base,a),t:0};','let r58=s.crumble?.raze(t,l,at58);r58&&r58.parts.forEach(q=>s.crumble.show(q));let c={P:t.P,s:t.s,extra:l,f:n,base:t.base,top:t.top,pile:r58?null:this.pile(n,t.base,a),crumble:r58,t:0};')
rep(A,'let h=s.breakables?.debris;for(let d=0;d<14;d++){let u=mi(-n.hx,n.hx)','let h=r58?null:s.breakables?.debris;for(let d=0;d<(r58?0:14);d++){let u=mi(-n.hx,n.hx)')
rep(A,'clear(t){let e=this.G.tiles,s=t.parts||[];','clear(t){t.crumble&&(this.G.crumble.drop(t.crumble,false),t.crumble=null);let e=this.G.tiles,s=t.parts||[];')
rep(A,'(this.raze(c,n),"flattened")','(this.raze(c,n,{x:t,y:e,z:s}),"flattened")')
rep(A,'let m=i.wreckage.raze(a,1.2);','let m=i.wreckage.raze(a,1.2,t);')
rep(A,'let p=d?s>=350?1:3:','let p=d?s>=350?2:4:')
# smoke: no hard edge on a big puff, and a warm grey for the dust of brick and plaster
rep(A,'O.opacityNode=dt.a.mul(1.45).min(1).mul(K(0,.1,J))','O.opacityNode=dt.a.mul(1.45).min(1).mul(K(1,.66,fe(re().sub(.5)).mul(2))).mul(K(0,.1,J))')
rep(A,'nt=Q(H(.045,.041,.038),H(.62,.62,.64),ot)','nt=Q(H(.045,.041,.038),Q(H(.62,.62,.64),H(.66,.585,.49),K(.7,.74,ot).mul(z(1).sub(K(.82,.86,ot)))),ot)')
# (a puff with no glow at all came out as a hard-edged orange block: its glow, kept as a fraction, rounded over to full)
rep(A,'this.sd[m]=Math.min(.99,Math.max(0,h)),this.sg[m]=d,','this.sd[m]=Math.min(.97,Math.max(.03,h)),this.sg[m]=.04+.92*Math.min(1,Math.max(0,d)),')
rep(A,'ot=Dt(j.z),ht=Dt(j.w),ct=le(j.w).div(10)','ot=Dt(j.z),ht=Dt(j.w).sub(.04).div(.92).clamp(0,1),ct=le(j.w).div(10)')
# smoke thins out as it spreads, and every puff goes its own way instead of hanging as one ball
rep(A,'.mul(K(0,.1,J)).mul(K(1,.38,J)).mul(ct).mul(tt)','.mul(K(0,.1,J)).mul(K(1,.16,J)).mul(ct).mul(tt)')
rep(A,'this.sv[f+1]=Math.max(.2,this.sv[f+1]*Math.exp(-.25*t)),this.sp[f]+=this.sv[f]*t,this.sp[f+1]+=this.sv[f+1]*t,this.sp[f+2]+=this.sv[f+2]*t','this.sv[f+1]=Math.max(.2,this.sv[f+1]*Math.exp(-.25*t)),this.sp[f]+=(this.sv[f]+Math.sin(d*2.4)*m*.55)*t,this.sp[f+1]+=(this.sv[f+1]+Math.sin(d*5.1)*m*.25)*t,this.sp[f+2]+=(this.sv[f+2]+Math.cos(d*2.4)*m*.55)*t')
# a fire over a whole building asked for a thousand puffs a second and wiped out all the smoke before it had risen
rep(A,'let i=Math.cos(t.heading||0),n=Math.sin(t.heading||0),a=t.hx||.4,r=t.hz||.4,l=t.h||1,c=Math.max(.3,a*r*4),','let i=Math.cos(t.heading||0),n=Math.sin(t.heading||0),a=t.hx||.4,r=t.hz||.4,l=t.h||1,c=Math.max(.3,a*r*4),c5=Math.min(c,9),c6=Math.min(c,26),')
rep(A,'(14+c*9)*(t.rate??1)','(14+c6*9)*(t.rate??1)')
rep(A,'(7+c*3)*(.5+.5*x)*(t.glow??1)','(7+c6*3)*(.5+.5*x)*(t.glow??1)')
rep(A,'(3.4+c*1.6)*(t.smokeRate??1)*x','(3.4+c5*1.6)*(t.smokeRate??1)*x')
rep(A,'let M=(.6+Math.random()*.5)*Math.max(.55,Math.sqrt(c)*.55),v=t.y+l*(s>.05?.85:.2);','let M=(.6+Math.random()*.5)*Math.max(.55,Math.min(4.6,Math.sqrt(c)*.55)),v=t.y+l*(s>.05?.85:.2);')
# and dust is not overwritten by smoke while it is still in the air
rep(A,'let m=this.si;this.si=(this.si+1)%cr,this.sp[m*3]=t,','let m=this.si;for(let q=0;q<60&&h<.5&&this.sd[m]>.55&&this.sa[m]<this.sl[m]*.75;q++)m=(m+1)%cr;this.si=(m+1)%cr,this.sp[m*3]=t,')

# a shop's sign comes down with the wall it was on
rep(A,'this.razed.some(n=>n.parts?.some(a=>a.key===e.key&&Un(a.points,0,a.n,s,i)))','this.razed.some(n=>n.parts?.some(a=>a.key===e.key&&Un(a.points,0,a.n,s,i)))||!!(q58!=null&&t.crumble?.lost(s,q58,i))')
rep(A,'t.tiles.removedFront=(e,s,i)=>','t.tiles.removedFront=(e,s,i,q58)=>')
rep(A,'this.removedFront?.(t,(p+A)*.5+t.data.ox,(m+g)*.5+t.data.oz)','this.removedFront?.(t,(p+A)*.5+t.data.ox,(m+g)*.5+t.data.oz,x+y*.5)')

# garden walls break into brickwork and fences into boards; and an explosion takes what stands round it
rep(A,'let p=f.boundingBox.clone(),m=p.getCenter(new G);if(u.fall==="rubble"){','if((t.kind===9||t.kind===8)&&this.G.crumble?.panel(t,f,e,s,i,n,a,r)){t.kind===9?(this.debris.burst("brick",5,a,t.y+t.h*.5,r,e*n*.5,1.4,s*n*.5,1.6),this.debris.burst("grit",16,a,t.y+t.h*.6,r,e*n*.3,1.2,s*n*.3,1.8,[.6,.57,.52]),this.G.crumble.dust(a,t.y+.4,r,.9,e*2,.4,s*2)):this.debris.burst("splinter",9,a,t.y+t.h*.5,r,e*i*.3,1.4,s*i*.3,2);return}let p=f.boundingBox.clone(),m=p.getCenter(new G);if(u.fall==="rubble"){')
rep(A,'i.breakables?.debris?.burst?.("drop",18,t.x,t.y+.3,t.z,0,5.5,0,6.5,[.22,.18,.15])','i.crumble?.props(t,e*.9),i.breakables?.debris?.burst?.("drop",18,t.x,t.y+.3,t.z,0,5.5,0,6.5,[.22,.18,.15])')
