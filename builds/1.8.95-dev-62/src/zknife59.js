// The knife in the zombie modes (dev-59): one press, one blow, and the gun is back in the hands. Those on the floor still get the boot.
var KN59={knife:[125,["stab","slash","stab","back"],1.8],rambo:[430,["over","stab","chop","slash"],2.05]};
{const P9=Works58.prototype,boot9=P9.boot8,walk9=P9.walk,gun9=P9.gun,guns9=P9.guns0;Object.assign(P9,{
 guns0(){guns9.call(this);this.knOk=new Set;this.knLoad("knife")},
 knLoad(k){return this.c.model(k).then(t=>{t&&this.knOk.add(k)}).catch(()=>{})},
 // who is in front of the blade
 prey9(R){const p=this.p,fx=-Math.sin(p.yaw),fz=-Math.cos(p.yaw);let b=null,bs=1e9;for(const q of this.live){if(q.dead||q.st==="dig"||q.st==="in"&&q.wait||Math.abs(q.y-p.y)>1.4)continue;const dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz)||.01,c=(dx*fx+dz*fz)/d;if(d>R+q.foe.r||c<(d<1?.2:.72))continue;const s=d-c*1.2;if(s<bs){bs=s;b=q;q.kd=d}}return b},
 boot8(){const p=this.p,c=this.c,k0=this.kn9;if(p.kick>0||this.gone||k0&&k0.t<k0.dur*.78)return;const q=this.prey9(2.7),K=this.knife9||"knife",A=c.fpArms;
  if(q&&(q.st==="down"||q.crawl||q.foe.low)||!this.knOk?.has(K)||A?.state!==2){if(!k0)boot9.call(this);return}
  const L=KN59[K][1],n=L[this.knN=((this.knN??-1)+1)%L.length],[at,dur]=KT59[n],s=c.s[0],was=k0?k0.was:this.B.weapon;if(s.reloadT>0){s.reloadT=0;s.cues=[];this.was=null}
  this.kn9={t:0,at:at*.9,dur:dur*.94,n,q,was,K};p.run=false;p.runX=dur;A.quick59=[n,dur*.94];if(this.B.weapon!==K)c.select(K);else if(A.live(0)){A.quick59=null;A.rig.play(n,dur*.94)}
  this.snd.play("whoosh",null,0,0,.5,1.2);if(q){const d=q.kd,go=Math.max(0,d-(.9+q.foe.r*.6)),v=Math.min(13,go*9.8);p.bx=(p.bx||0)+(q.x-p.x)/d*v;p.bz=(p.bz||0)+(q.z-p.z)/d*v}},
 walk(dt,o){const r=walk9.call(this,dt,o),k=this.kn9,q=k?.q;if(q&&!q.dead&&k.t<k.at+.12){const p=this.p,y=wa58(Math.atan2(-(q.x-p.x),-(q.z-p.z))-p.yaw),d=Math.max(.7,Math.hypot(q.x-p.x,q.z-p.z)),t=Math.atan2(q.y+1.3*q.k-p.y-p.eye,d)-p.pitch,f=Math.min(1,dt*17);p.yaw+=y*f;p.pitch+=t*f*.7;const J=this.Z.joint(q,k.n==="over"||k.n==="chop"?"Neck":"Chest");this.c.fpArms.near59=(J[0]-p.x)*-Math.sin(p.yaw)-(J[2]-p.z)*Math.cos(p.yaw)-.15*q.k}else if(q&&k.t<k.dur*.6)this.c.fpArms.near59=this.c.fpArms.rq59?.[1];return r},
 gun(dt,o){const k=this.kn9;if(k){k.t+=dt;for(const x of["reload","slot","next","prev","fire"])o.tap[x]=0;o.fire=o.aim=false;if(!k.hit&&k.t>=k.at){k.hit=1;this.stick9(k)}if(k.t>=k.dur||this.gone){this.kn9=null;this.c.select(k.was);this.c.s[0].reloadT=0;this.fr0=true}}gun9.call(this,dt,o)},
 stick9(k){const p=this.p,S=this.S,fx=-Math.sin(p.yaw),fz=-Math.cos(p.yaw),W=KN59[k.K],s=this.c.s[0];p.bx=p.bz=0;let q=k.q;if(!q||q.dead||Math.hypot(q.x-p.x,q.z-p.z)>W[2]+q.foe.r+.35)q=this.prey9(W[2]);
  if(!q){const h=S.hit({x:p.x,y:p.y+p.eye-.25,z:p.z},{x:fx,y:0,z:fz},1.2);if(h.any){const a=[p.x+fx*h.t,p.y+p.eye-.25,p.z+fz*h.t];S.fx.sparks(a,h.n,5);S.fx.dustUp(a,h.n,.5);this.snd.play("clunk",...a,.55,1.7);this.shake=Math.min(1,this.shake+.15)}return}
  const top=k.n==="over"||k.n==="chop"||k.n==="slash"&&Math.random()<.5,side=k.n==="back"?1:-1,P8=this.Z.joint(q,top?"Neck":"Chest"),D=W[0]*(this.pwr?.one&&q.kind!=="boss"?100:1);S.fx.spray(P8,[fx*-.35+Math.cos(p.yaw)*side*.8,.35,fz*-.35-Math.sin(p.yaw)*side*.8],1.5);this.snd.play("flesh",...P8,1.1);
  const dead=this.hurtFoe(q,D,top?"head":"chest",{x:P8[0],y:P8[1],z:P8[2]},{x:fx,y:.02,z:fz},1.1,"knife");
  if(dead){if(q.kind!=="boss"&&!q.foe.burst&&Math.random()<(k.K==="rambo"?.6:.16)){const c=top||k.K!=="rambo"?"head":Math.random()<.5?"armR":"armL";if(this.Z.cut(q,c,c==="head"?null:[Math.cos(p.yaw)*side,.6,-Math.sin(p.yaw)*side],4)){S.fx.burst(P8,.8);this.snd.play("pop",...P8,.8)}}}
  else{q.flinch=.6;q.kx+=fx*1.7/q.foe.mass;q.kz+=fz*1.7/q.foe.mass;this.Z.shove(q,fx,fz,.8,.4);this.mark();this.earn?.(10)}
  this.c.fpArms?.cut59?.(s,1.1);this.slow=Math.min(this.slow,dead?.4:.55);this.shake=Math.min(1,this.shake+.22);this.g.haptics?.rumble?.(.5,.5,90)}})}
