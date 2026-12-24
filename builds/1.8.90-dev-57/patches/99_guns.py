# new gun models with moving parts, gloved hands that hold them properly in first person, and a real animation for every draw, shot, reload, throw and swing
A='app.js'
import re
before(A,'var E3=countyVariants([','var G58D='+src('guns58.json').strip()+';')
rep(A,'/* placeholder */','',0)
_y=re.search(r'new (\w+)\(new Float32Array\([^()]*\),3\)',F[A]).group(1)
before(A,'function ZK(o14){',src('fprig58.js')+src('guns58.js').replace('Ye58',_y))
i=F[A].index('function arsenal49(items)')
rep(A,'let all63=arsenal49(items)','let all63=guns58(arsenal49(items))')
# (file names are given out after that line, so the measurements go on at the end)
rep(A,'return all63}','return guns58(all63)}')
rep(A,'if(w.key==="hush")w.muzzle=[0,.017,.16]\n','')
# sights: an optic only where the gun has a rail for it, iron sights lined up on the others
rep(A,'function JM(o14){let t=Pmt[o14?.base49||o14?.key];if(!t)return null;','function JM(o14){let D=o14?.d58;if(D?.iron)return{kind:"iron",axisY:D.iron.y*D.scale,lensZ:D.iron.z*D.scale,er:D.iron.er,mag:1};let t=D?D.opt:Pmt[o14?.base49||o14?.key];if(!t)return null;')
rep(A,'let i=Pmt[o14.base49||o14.key];if(!i||!s)return null;','let i=o14.d58?o14.d58.opt:Pmt[o14.base49||o14.key];if(!i||!s)return null;')
rep(A,'let r=new Gt;return Umt(e,a,r,n),r.add(a),','dress58(a);let r=new Gt;return Umt(e,a,r,n),r.add(a),slide58(r,e),')
# reloads follow the gun: longer when it ran dry, one shell at a time for a tube
rep(A,'s.reloadT=e.reload,s.cues=ZK(e).map(([i,n])=>({name:i,at:n,done:false}))','s.rl58=plan58(e,s.mag[e.key]??0),s.relId58=(s.relId58||0)+1,s.reloadT=s.rl58?.d||e.reload,s.cues=(s.rl58?.cues||ZK(e)).map(([i,n])=>({name:i,at:n,done:false}))')
rep(A,'!r.done&&(i?.reload||2)-s.reloadT>=r.at','!r.done&&(s.rl58?.d||i?.reload||2)-s.reloadT>=r.at')
rep(A,'k=a.reloadT>0?countyMotion(1-a.reloadT/(r.reload||1.5)):0;if(r.launcher)','k=a.reloadT>0?countyMotion(1-a.reloadT/(a.rl58?.d||r.reload||1.5)):0;if(r.launcher)')
# shots, cases, throws and swings
rep(A,'if(e.throwable||e.launcher){this.fireProjectile(t,e);return}','if(e.throwable||e.launcher){this.fpArms?.toss?.(t,e)||this.fireProjectile(t,e);return}')
rep(A,'this.fx.casing(wg,Ha.multiplyScalar(2.2).add(','eject58(e,a,wg,Ha),this.fx.casing(wg,Ha.multiplyScalar(2.2).add(')
rep(A,'e.pump&&a.gun&&(Ha.set(-1,.4,0).applyQuaternion(a.gunQ),this.fx.casing(a.gun.position.clone(),Ha.multiplyScalar(2),1))','(e.pump||e.bolt)&&a.gun&&(Ha.set(-1,.4,0).applyQuaternion(a.gunQ),wg.copy(a.gun.position),eject58(e,a,wg,Ha),this.fx.casing(wg.clone(),Ha.multiplyScalar(2),e.pump?1:0))')
rep(A,'let g=d?.4:1;a.shotAt=s.time,','let g=d?.4:1;a.shotAt=s.time,this.fpArms?.shot?.(e,a,t),')
rep(A,'i.slash&&i.slash.t<.3||(i.slash={','i.slash&&i.slash.t<.3||(this.fpArms?.slash?.(t),i.slash={')
rep(A,'this.updateProjectiles(t),c.shake>.002','this.updateProjectiles(t),this.fpArms?.drops?.(t),c.shake>.002')
# a thrown grenade is the grenade that was in the hand
rep(A,'let d=new at(new Be(.055,8,8),new vt({color:3886379,roughness:.6,metalness:.25})),u=','let m58=this.templates.get(e.key)?.clone(true),d=m58||new at(new Be(.055,8,8),new vt({color:3886379,roughness:.6,metalness:.25}));if(m58)for(const n of["g_pin","g_lever"]){const o=m58.getObjectByName(n);o&&(o.visible=false)}let u=')
# the pose itself
rep(A,'n.posed=false,this.fpArms?.hide();return}if(this.ensureGun(t,a.key),!n.gun)','n.posed=false,this.fpArms?.hide();return}this.fpArms??=new Fp58(this);if(this.ensureGun(t,a.key),!n.gun)')
rep(A,'E,T,k;y?(E=0,T=-y.axisY,k=y.lensZ-y.er):(','E,T,k;a.d58&&([w,M,v]=HP58[a.d58.kind]);y?(E=0,T=-y.axisY,k=y.lensZ-y.er):a.melee?(E=.11,T=-.13,k=-.37):(')
rep(A,'r.draw=Math.min(1,r.draw+e/.42);let nt=Math.pow(1-r.draw,2.2);','r.draw=Math.min(1,r.draw+e/.42);let fp58=this.fpArms.before(a,n,e,c,W,f),nt=fp58?0:Math.pow(1-r.draw,2.2);')
rep(A,'X+=nt*.35,n.reloadT>0&&a.reload){','X+=nt*.35,!fp58&&n.reloadT>0&&a.reload){')
rep(A,'if(n.pump>0&&(a.bolt||a.pump)){let ft=Math.sin','if(!fp58&&n.pump>0&&(a.bolt||a.pump)){let ft=Math.sin')
rep(A,'let tt=w+(E-w)*c+j,it=M+(T-M)*c+J,st=v+(k-v)*c+ct,rt=','if(fp58){let q=fp58.g,D=Math.PI/180;c*=fp58.free;j+=q[0];J+=q[1];ct+=q[2];dt+=q[3]*D;bt+=q[4]*D;X+=q[5]*D}let tt=w+(E-w)*c+j,it=M+(T-M)*c+J,st=v+(k-v)*c+ct,rt=')
rep(A,'n.gunQ.copy(h.quaternion).multiply(z8).multiply(dJt),n.gun.position.copy(rt),n.gun.quaternion.copy(n.gunQ),n.gun.updateMatrixWorld(true);','n.gunQ.copy(h.quaternion).multiply(z8).multiply(dJt);if(fp58){let q=this.fpArms.after(h,new G(tt,it,st),z8.clone().multiply(dJt));rt.copy(q.p).applyMatrix4(h.matrixWorld);n.gunQ.copy(h.quaternion).multiply(q.q)}n.gun.position.copy(rt),n.gun.quaternion.copy(n.gunQ),n.gun.updateMatrixWorld(true);fp58&&this.fpArms.events(n);')
rep(A,',(s.countyCab?.acting||(s.qaFpArms??=/[?&]fparms=1/.test(globalThis.location?.search||"")))&&(this.fpArms??=new VN(s)).pose(a,n,c)}fpKick(t,e){','}fpKick(t,e){')
rep(A,'state.gun.position.x+=dx*adjust;state.gun.position.z+=dz*adjust;','state.gun.position.x+=dx*adjust;state.gun.position.z+=dz*adjust;const r58=g.combat.fpArms?.root;if(r58){r58.position.x+=dx*adjust;r58.position.z+=dz*adjust}')
rep(A,'let d=new Set(r.animations.map(u=>u.name));this.templates.set(t,{scene:r.scene,','gloves58(t,r.scene);let d=new Set(r.animations.map(u=>u.name));this.templates.set(t,{scene:r.scene,')
