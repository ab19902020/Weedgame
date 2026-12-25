# 1.8.94: people, the infected, riders and bikes hit by a car become loose bodies that meet the car's real shape (rag61.js)
before(A,'var sD=class{',src('rag61.js')+'\n')
rep(A,'P.crumble.update(o14),','P.crumble.update(o14),step61(P,o14),')
rep(A,'P.cashVans.sync(o14),','(MK61&&MK61.frame(),P.cashVans.sync(o14)),')
rep(A,'if(t.flight65)tumble65(this.G,t,e);','if((t.rag61||t.rise61)&&hold61(this,t,e))return;if(t.flight65)tumble65(this.G,t,e);')
rep(A,'d.hero&&this.outfits?.apply(u)}','d.hero&&this.outfits?.apply(u);if(l.rag61||l.rise61)rigrag61(u,l);else if(u.last61)rigup61(u,l,s)}')
# the car's sweep: the living come loose, the dead and the fallen are no longer driven through
rep(A,'a.dead||a.gone||a.carried||a.mode==="inCar"||a.vehicle||a.flight65||a.fallT>0||a.cool64>0','a.gone||a.carried||a.mode==="inCar"||a.vehicle||a.rag61||a.flight65||a.dead&&(a.infected||!a.impact||a.lostLimbs||a.headLost||a.split64)||a.fallT>0&&!(a.rise61||a.dead||a.fall>.5&&!a.infected)||a.cool64>0')
rep(A,'yaw=Math.atan2(dz,dx)+side*Math.sign(F||1)*.51;','yaw=Math.atan2(dz,dx)+side*Math.sign(F||1)*.51;if(a.dead||a.fall>.5&&!a.infected&&!a.rise61){const down=crash61(sys.G);if(down&&speed>1.2){a.cool64=.3;a.impact||={elapsed:0,duration:3,knockdown:true,vx:0,vz:0};down.start(a,{v:[0,0,0],hit:v,lie:6})}continue}')
rep(A,'  if(a.infected){\n','  if(a.infected&&speed>=5&&sys.G.horde58)a.car61=v;else if(!a.infected&&!a.lostLimbs)carhit61(sys,a,v,speed,side,yaw);\n  if(a.infected){\n')
rep(A,'if(!a.split64){','if(!a.split64&&!a.rag61&&!a.car61){')
# bikes: the rider keeps the bike's speed, the bike goes down on its own
rep(A,'if(M===t||M.dead)continue;','if(M===t||M.dead||M.fall61)continue;')
rep(A,'shootRider(t,e,s,i,n){let a=this.G,r=Math.abs(t.v||t.sp||0),l=this.eject(t,e,r,{noHurt:true});','shootRider(t,e,s,i,n){let a=this.G,r=Math.abs(t.v||t.sp||0),l=this.eject(t,e,r,{noHurt:true,rag61:true});')
rep(A,'n.peds.hurt(p,e,"down",i.dmg??15,{push:Math.min(3.5,s/1.6)})),p}shootRider','n.peds.hurt(p,e,"down",i.dmg??15,{push:Math.min(3.5,s/1.6)})),i.rag61&&rider61(n,p,t,bikeV61(n,t),{lie:i.kill?9:2+Math.random()*3}),p}shootRider')
rep(A,'{kill:h,by:a.player?"player":null,','{rag61:true,kill:h,by:a.player?"player":null,')
rep(A,'knockDown(t,e,s){let i=this.G;i.carDyn','knockDown(t,e,s){let i=this.G,V61=bikeV61(i,t);i.carDyn')
rep(A,'let n=Math.sin(e-t.heading)>=0?1:-1;this.fallen.push(','let n=Math.sin(e-t.heading)>=0?1:-1;bike61(i,t,[V61[0]+Math.cos(e)*s*.12,.3,V61[2]+Math.sin(e)*s*.12],n)||this.fallen.push(')
# less of a red cloud, and none for a slow knock
rep(A,'const count=Math.min(38,Math.round(6+f*1.4));','const count=speed<8&&!a.infected?0:Math.min(46,Math.round(f*1.8));')
rep(A,'vz*forward+vx*across,.011+Math.random()*.026,a.y,null)','vz*forward+vx*across,.005+Math.random()**2*.013,a.y,null)')
# who needs an ambulance depends on how hard they were hit; the others get up by themselves
rep(A,'t.awaitingMedic||!i&&s<4.5||','t.awaitingMedic||!i&&(s<4.5||Math.random()>(s-4.5)/6.5)||')
# a hard crash throws you off any bike or scooter, not only the dirt bike
rep(A,'if(s.model==="dirtbike"&&s._mx?.crash>3.55&&!i.racing?.race?.V?.mx){let y=s._mx.thr,w=y?.h??s.heading,M=Math.max(3,y?.sp??d),v=s._mx.side||1;','const pre61=Math.max(3,Math.min(32,this._sweepE?.v===s?this._sweepE.speed:0)),off61=s.def.wheels===2&&s.model!=="dirtbike"&&!i.racing?.race&&d>(s.def.mass>60?6.5:4.5);if(off61||s.model==="dirtbike"&&s._mx?.crash>3.55&&!i.racing?.race?.V?.mx){let y=off61?null:s._mx.thr,w=y?.h??s.heading,M=Math.max(3,y?.sp??d),v=(off61?0:s._mx.side)||(Math.random()<.5?-1:1);off61&&(this.cam.shake=Math.max(this.cam.shake||0,Math.min(1,d/12)),i.haptics?.rumble?.(.9,.7,260));')
rep(A,'i.wanted?.knock(.45,s.x-Math.cos(w),s.z-Math.sin(w),"bike",Math.max(.8,Math.min(2.6,M*.2)))','off61&&hero61(i,{veh:s,v:[Math.cos(w)*pre61,.9+Math.min(2.4,pre61*.13),Math.sin(w)*pre61]})?i.wanted?.hurt?.(Math.min(38,(d-4)*2.6),s.x+Math.cos(w),s.z+Math.sin(w),null):i.wanted?.knock(.45,s.x-Math.cos(w),s.z-Math.sin(w),"bike",Math.max(.8,Math.min(2.6,M*.2)))')
# the fall system: while the body is loose the physics leads
rep(A,'if(l.vehicle)return false;let h=J$[t]||J$.heavy;','if(l.vehicle)return false;if(this.cur?.r61)return true;let h=J$[t]||J$.heavy;')

rep(A,'t?.act?.owner==="falls"&&(t.act=null),t&&(t.down=0),this.cur=null}update(t){let e=this.cur;if(!e)return false;','t?.act?.owner==="falls"&&(t.act=null),t&&(t.down=0),this.cur?.r61&&(this.cur.a.rag61=null,this.cur.a.rise61=null,this.cur.a.down=0),this.cur=null}update(t){let e=this.cur;if(!e)return false;if(e.r61)return heroStep61(this,e,t);')
# knocked down in first person: the view stays in the head; from any other fall the body is shown again
rep(A,'h.pose=d.kind==="surrender"?"hands":"idle",this.followCam(t,i.x,i.y+1.55-(h.down||0)*1.15,i.z,4.8,null,1,.45))','h.pose=d.kind==="surrender"?"hands":"idle",this.cam.foot===1&&s.falls?.cur?.r61?fphold61(this,s,h,t):(show61(s,h,true),this.followCam(t,i.x,i.y+1.55-(h.down||0)*1.15,i.z,4.8,null,1,.45)))')
