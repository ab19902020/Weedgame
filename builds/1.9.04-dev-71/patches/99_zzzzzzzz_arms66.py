# 1.8.97: everybody who shoots holds a real gun, the bullet leaves its muzzle, magazines run out and are changed (arms66.js)
A='app.js'
before(A,'var sD=class{',src('arms66.js')+'\n')
# --- drawing: the same hold for the crowd and for the detailed characters
rep(A,'let c=this.rigs.update(t,e,i),','begin66();let c=this.rigs.update(t,e,i),')
rep(A,'c58&&c58.end();let w=0;','c58&&c58.end();end66();let w=0;')
rep(A,'s.fidgets&&!e.armed&&','s.fidgets&&!e.armed&&!e.arm66&&')
rep(A,'if(l.rag61||l.rise61)rigrag61(u,l);else if(u.last61)rigup61(u,l,s)}','if(l.rag61||l.rise61)rigrag61(u,l);else if(u.last61)rigup61(u,l,s);if(l.arm66)carry66(u,l);else if(u.shut66)open66(u)}')
rep(A,'s.prop=a.armed||a.weaponOut||a.carrying||a.carried?"x":null;','s.prop=a.armed||a.weaponOut||a.carrying||a.carried||a.arm66?"x":null;')
# --- every frame of the game
rep(A,'step61(P,o14),P.outbreak.active?','step61(P,o14),tick66(P,o14),P.outbreak.active?')
# --- the police
rep(A,'if(t.pose="aim",t.speedNow=0,t.heading=Math.atan2(c-t.z,l-t.x),a.time<r.next)return;r.next=a.time+(Math.random()<.35?.28:.75+Math.random()*.7);',
 'const y66=i?i.y+.95:s.y+1.22;arm66(t,r.gun66||=/-0$/.test(t.id)?"carbine":"pistol");tac66(t,{x:l,y:y66,z:c},e,{near:i?9:7,far:i?34:20,cover:true,sp:1.35});if(!aim66(t,l,y66,c)||a.time<r.next)return;r.next=a.time+(t.arm66.long?Math.random()<.5?.16:.8+Math.random()*.8:Math.random()<.35?.28:.75+Math.random()*.7);')
rep(A,'this.hold?.kind==="stun"&&(d=0),om(t,"pulse",a.time,.09),this.shoot(t.x+Math.cos(t.heading)*.55,t.y+1.42,t.z+Math.sin(t.heading)*.55,s,i,Math.random()<d,8+Math.random()*6)}',
 'this.hold?.kind==="stun"&&(d=0),this.shoot(t.x+Math.cos(t.heading)*.55,t.y+1.42,t.z+Math.sin(t.heading)*.55,s,i,Math.random()<d,8+Math.random()*6,t)}')
rep(A,'shoot(t,e,s,i,n,a,r){let l=this.G,c=l.combat;if(!c)return;','shoot(t,e,s,i,n,a,r,q66){let l=this.G,c=l.combat;if(!c)return;if(q66?.arm66){const m=shot66(q66);if(!m)return;t=m.x;e=m.y;s=m.z}')
rep(A,'c.sample("pistol",t,e,s,.8,.96+Math.random()*.08),a)c.fx.tracer','bang66(q66,c,t,e,s),a)c.fx.tracer')
# armed officers have it in their hands from the moment they are out of the car
rep(A,'let g=this.level>=5,x=this.hold?.kind;if(x==="stun"','let g=this.level>=5,x=this.hold?.kind;if(g&&!t.arm66)arm66(t,r.gun66||=/-0$/.test(t.id)?"carbine":"pistol");if(x==="stun"')
# the taser comes up first, then it fires; it stays in the hand
rep(A,'&&Math.abs(h-t.y)<3){this.taser(t,i,f);return}','&&Math.abs(h-t.y)<3){arm66(t,"taser");const o66=aim66(t,l,h+1.12,c);r.up66=(r.up66||0)+e;if(!o66&&r.up66<1.4){t.pose="aim";t.heading=Math.atan2(u,d);t.speedNow=0;return}r.up66=0;this.taser(t,i,f);return}')
rep(A,'if(r.aimT>0){r.aimT-=e,t.pose="aim"','if(r.aimT>0){t.arm66&&aim66(t,l,h+1.12,c),r.aimT-=e,t.pose="aim"')
rep(A,'n=e.people?.rigs?.active?.get?.(s.id),a=n?.body?.getObjectByName("RightHand")','n=e.people?.rigs?.active?.get?.(s.id);if(s.arm66?.key==="taser"){t.gun&&(t.gun.visible=false);return muz66(s,M1())}let a=n?.body?.getObjectByName("RightHand")')
# --- the gang in a house: guns out when they know, stepping from side to side, loading
rep(A,'l.pose="aim",l.speedNow=0,l.heading=Math.atan2(i.z-l.z,i.x-l.x),(l.nextShot??=s.time+.6)<=s.time){','arm66(l,"pistol"),tac66(l,i,e,{near:3.4,far:9,sp:1.05,step:room66(this.I,t)}),aim66(l,i.x,i.y+1.22,i.z)&&(l.nextShot??=s.time+.6)<=s.time){')
rep(A,'l.y+1.4,l.z+Math.sin(l.heading)*.5,i,null,Math.random()<p,_m.dmg[0]+Math.random()*(_m.dmg[1]-_m.dmg[0]))','l.y+1.4,l.z+Math.sin(l.heading)*.5,i,null,Math.random()<p,_m.dmg[0]+Math.random()*(_m.dmg[1]-_m.dmg[0]),l)')
rep(A,'l.alert=true,this.say(l,l.weapon==="pistol"?"shoot":"crew")','l.alert=true,l.weapon==="pistol"&&arm66(l,"pistol"),this.say(l,l.weapon==="pistol"?"shoot":"crew")')
# --- the guard in a bank: hands up means the gun goes on the floor, and it is still there afterwards
rep(A,"if(g.cowedT>0){g.cowedT=Math.max(0,g.cowedT-dt);g.pose='hands';g.speedNow=0;return}","if(g.cowedT>0){g.arm66&&drop66(g);g.cowedT=Math.max(0,g.cowedT-dt);g.pose='hands';g.speedNow=0;return}")
rep(A,'g.hostile48=true;g.pose="aim";g.speedNow=0;','g.hostile48=true;if(!g.arm66){const d=near66(g,3);d?take66(g,d):arm66(g,"pistol")}tac66(g,me,dt,{near:4,far:11,sp:1.05,step:room66(this.I(),b)});const o66=aim66(g,me.x,me.y+1.22,me.z);')
rep(A,'if(canSee&&dist<18&&G10.time>=g.nextShot){','if(canSee&&o66&&dist<18&&G10.time>=g.nextShot){')
rep(A,'g.z+Math.sin(g.heading)*.5,me,null,hit,7+Math.random()*5);','g.z+Math.sin(g.heading)*.5,me,null,hit,7+Math.random()*5,g);')
# --- the soldiers of the plane drop: magazines, side steps, the barrel on the target
rep(A,'for(let r of this.bots)r.body&&this.botStep(r,t)}','for(let r of this.bots)if(r.body){pre66(r);this.botStep(r,t);if(r.body)sol66(r,t,sol66.t(r,this))}}')
rep(A,'if(h){let d=t.sd,u=_g[t.tier];','if(h){let d=t.sd,u=_g[t.tier],m66;')
rep(A,'(t.fireT-=e)<=0&&(t.burst<=0&&(t.burst=u.burst','(t.fireT-=e)<=0&&ok66(t)&&(t.burst<=0&&(t.burst=u.burst')
rep(A,'t.crouch=d>25&&t.id%3===0,d>u.range*.85&&(r=h.x,l=h.z,c=true,t.crouch=false)}','d>u.range*.85?(r=h.x,l=h.z,c=true,t.crouch=false):(m66=move66(t,t.x,t.z,h.x,h.z,d,u.range)).a!=null&&(r=t.x+Math.cos(m66.a)*3,l=t.z+Math.sin(m66.a)*3)}')
rep(A,'let d=Z3(i.acc*(1.15-h/i.range)','fire66(t);let d=Z3(i.acc*(1.15-h/i.range)')
rep(A,'n&&$3t[i]&&(n.timeScale=Og(e/$3t[i],.7,1.55))','n&&$3t[i]&&(n.timeScale=Og(e/$3t[i],.7,1.55)*(t.s66?.back?-1:1))')
# --- the shipment
rep(A,'for(let l of this.bots)if(l.body.root.visible)l.body.mixer.update(t);','for(let l of this.bots)if(l.body.root.visible){l.body.rifle&&para58.gun(l.body,l.weap==="smg"?"smg":l.team===0?"carbine":"ak",e);pre66(l);l.body.mixer.update(t)}')
rep(A,'Math.abs(l.aimPitch)>.01&&c.rotateX(-l.aimPitch)\n    }','Math.abs(l.aimPitch)>.01&&c.rotateX(-l.aimPitch);sol66(l,t,sol66.s(l,this))\n    }')
rep(A,'a?(a.updateWorldMatrix(true,false),r=Z3t.set(0,0,.345).applyMatrix4(a.matrixWorld)):r=Z3t.set(t.x,this.gy+1.4,t.z);','a?(a.updateWorldMatrix(true,false),r=para58.muzzle(t.body,Z3t)||Z3t.set(0,0,.345).applyMatrix4(a.matrixWorld)):r=Z3t.set(t.x,this.gy+1.4,t.z);fire66(t);')
rep(A,'Math.abs(c6(n-o14.heading))<.35&&(','Math.abs(c6(n-o14.heading))<.35&&ok66(o14)&&(')
# --- the guards of the yards
rep(A,'for(let a of this.guards)this.guardStep(a,t,i);','for(let a of this.guards){a.body.rifle&&para58.gun(a.body,"ak",this.G);pre66(a);this.guardStep(a,t,i);sol66(a,t,sol66.g(a,i,this.me))}')
rep(A,'(t.crouch=t.sd>14&&t.id%2===0,(t.fireT-=e)<=0&&(','((t.fireT-=e)<=0&&ok66(t)&&(')
rep(A,'t.sd>22&&(this.goTo(t,s.u,s.v,2.4,e),r=t.speed,t.crouch=false,this.face(t,s.u,s.v,e,8))','t.sd>22?(this.goTo(t,s.u,s.v,2.4,e),r=t.speed,t.crouch=false,this.face(t,s.u,s.v,e,8)):r=yard66(t,s,e,n.grid)')
rep(A,'l=nyt.set(0,0,.345).applyMatrix4(r.matrixWorld)):l=nyt.set(t.x,n.gy+1.4,t.z);','l=para58.muzzle(t.body,nyt)||nyt.set(0,0,.345).applyMatrix4(r.matrixWorld)):l=nyt.set(t.x,n.gy+1.4,t.z);fire66(t);')
# --- officers take cover behind their own cars now: their rounds must not set those alight (and other parked cars less quickly)
rep(A,'let n=(s?.damage??30)/30;if(t.burning){t.fire&&!t.fire.exploded','if(i==="police"&&t.kind==="police")return;let n=(s?.damage??30)/30*(i==="police"&&!t.player?.4:1);if(t.burning){t.fire&&!t.fire.exploded')
