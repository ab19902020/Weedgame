# (dev-67) sculpted animals: shapes from animals/animals.bin, real joints, fur, feathers (see tools87/animals)
before(A,'var s6=256,i6=16',src('anim87.js')+'\n'+src('coat87.js')+'\n')
rep(A,'this.R=new tH(t.scene,t.renderer.shadowMap.enabled)','this.R=new AN87R(t.scene,t.renderer.shadowMap.enabled,t)')
# young birds have a shape of their own
rep(A,'if(typeof t.coat=="string")s=Fg[t.coat][0];else{','if(typeof t.coat=="string")return["chick",Fg[t.coat][0],{mallard:2.3,swan:6,coot:1.6}[e]||4];else{')
rep(A,'w-=((x.o.leg||0)+(x.o.R||.1)*.75)*c.scale*g','w-=e.sink(m,x)*c.scale*g')
rep(A,'E.plain=c.plain,c.dead)','E.plain=c.plain,E.ref=c,c.dead)')
rep(A,'E.look=1.45*(c.roll??1),E.y=c.y','E.look=1.5*(c.roll??1),E.y=c.y')
rep(A,'h.pitch=0,h.plain=false,e.add(c.model,h)','h.pitch=0,h.plain=false,h.ref=null,e.add(c.model,h)')
rep(A,'d.pitch=0,d.plain=false,e.add(l.model,d)','d.pitch=0,d.plain=false,d.ref=null,e.add(l.model,d)')
# leads end at the collar
rep(A,'y=f.L*.85*p,w=c.x+','y=(f.col?.[0]??f.L*.85)*p,w=c.x+')
rep(A,'v=c.y+(f.leg+f.R*1.55)*p-(c.mode===2?c.drop*p:0)','v=c.y+(f.col?.[1]??f.leg+f.R*1.55)*p')
# steps as long as the animal really makes them, so feet do not slide
rep(A,'p=l.speed*t*Ln/Math.max(.05,f*2.6)','p=l.speed*t*Ln/(l._st||Math.max(.05,f*2.6))')
rep(A,'t.phase+=e*s*Ln/Math.max(.05,r*2.6),true','t.phase+=e*s*Ln/(t._st||Math.max(.05,r*2.6)),true')
rep(A,'t.phase+=e*s*Ln/(Ld.dog.leg*t.scale*2.6)','t.phase+=e*s*Ln/(t._st||Ld.dog.leg*t.scale*2.6)')
