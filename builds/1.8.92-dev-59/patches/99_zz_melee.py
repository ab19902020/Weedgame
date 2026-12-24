# dev-59: fists, kicks and knives that work and are seen in first person, better knife work in both views, and four more knives
A='app.js'
before(A,'function ZK(o14){',src('melee59.js'))
rep(A,'["thorn","Thorn Bowie","knife","combat_knife",0,116,72,0,"ca865b","long"]','["thorn","Thorn Bowie","knife","combat_knife",0,116,72,0,"ca865b","long"],\n ["rambo","Rambo knife","knife","combat_knife",0,128,84,0,"4a5230","long"],\n ["machete","Machete","knife","combat_knife",0,94,98,0,"6b4a2b","long"],\n ["kukri","Kukri","knife","combat_knife",0,106,90,0,"c9a14a","long"],\n ["claw","Karambit","knife","combat_knife",0,212,50,0,"a33038","light"]')
rep(A,'w.reach=mode==="long"?2.02:1.56' if 'w.reach=mode==="long"?2.02:1.56' in F[A] else "w.reach=mode==='long'?2.02:1.56","w.reach=key==='machete'?2.35:key==='kukri'?2.15:mode==='long'?2.02:1.56")
# one swing routine for both views
i=F[A].index('slash(t){let e=this.G');j=F[A].index('meleeTick(t,e=.016){',i)
F[A]=F[A][:i]+'slash(t){slash59(this,t)}'+F[A][j:]
i=F[A].index('let l=a.slash;if(l&&!l.landed');j=F[A].index('lockUpper(t,e,s){',i)
F[A]=F[A][:i]+'blade59(this,t,e)}'+F[A][j:]
i=F[A].index('poseKnife(t,e,s,i,n){');j=F[A].index('poseFists(t,e,s,i,n,a){',i)
F[A]=F[A][:i]+'poseKnife(t,e,s,i,n){knife59(this,0,s,i,n)}'+F[A][j:]
rep(A,'s.slash&&(s.slash.t+=e,s.slash.t>.42&&(s.slash=null))','s.slash&&(s.slash.t+=e,s.slash.t>(s.slash.dur||.42)&&(s.slash=null))')
rep(A,'a.owner==="combat"&&!s.move','a.owner==="combat"&&!s.move&&!s.slash')
# first person: blows land, hands and the kicking leg are drawn
rep(A,'if(i?.firstPerson||i?.scopeActive){t?.root&&(t.root.visible=false);return}','if(i?.firstPerson||i?.scopeActive){leg59(this,t,e,s);return}t.leg59&&leg59(this,t,e,s);')
rep(A,'if(!a){this.ensureGun(t,null),n.posed=false,this.fpArms?.hide();return}this.fpArms??=new Fp58(this)','if(n.move||n.slash)this.meleeTick(t,Math.min(e||.016,.05));if(!a){this.ensureGun(t,null);n.posed=false;(this.fpArms??=new Fp58(this)).fists(t,e);return}this.fpArms??=new Fp58(this)')
rep(A,'Kxt[Math.floor(Math.random()*Kxt.length)]','(s.firstPerson?KF59:Kxt)[Math.floor(Math.random()*(s.firstPerson?KF59:Kxt).length)]')
rep(A,'i.me.vehicle||i.firstPerson)return;let r=Jxt','i.me.vehicle||i.firstPerson&&(this.fpArms&&(this.fpArms.hit59={t:0,y:(Math.random()<.5?-1:1)*(2+Math.random()*3),p:-1-Math.random()*3,r:(Math.random()<.5?-1:1)*(2+Math.random()*3)}),true))return;let r=Jxt')
rep(A,'this.fpArms?.drops?.(t),c.shake>.002','this.fpArms?.drops?.(t),redtick59(this,t),c.shake>.002')
# a knife in the hand: the other hand comes up when there is trouble, and the head moves with the blow
rep(A,'const f=R.act?R.f:null,want=f&&(R.act.rel||R.act.a.idle)?1:0;','if(D.kind==="knife"&&this.C.targeting){this.guard59(t59(this),s,dt);lean59(this,G0.camera,R.f?.c,dt)}const f=R.act?R.f:null,want=f&&(R.act.rel||R.act.a.idle)?1:0;')
before(A,'var FM59={','function t59(A){return A.G.brothers.active}\n')
# drops of blood right in front of your eyes are drops, not grapes
rep(A,'let d=this.dS[i];d*=Math.min(1,(1.55-this.dA[i])*4);','let d=this.dS[i];d*=Math.min(1,(1.55-this.dA[i])*4);{const q=e.camera?.position;if(q)d*=Math.min(1,.14+.135*Math.hypot(this.dP[n]-q.x,this.dP[n+1]-q.y,this.dP[n+2]-q.z))}')
# in first person a knee would fill the whole view: he throws an overhand or an elbow when he is that close
rep(A,'?Math.random()<.5?"knee":"elbow":(s.firstPerson','?Math.random()<.5?s.firstPerson?"overhand":"knee":"elbow":(s.firstPerson')
# no comic-book star and ring in your face: in first person a blow shows in the other fellow, with a short stop
rep(A,'a.s.visible=true;let r=Math.round(6+10*s);','a.s.visible=!n.brothers?.firstPerson;n.brothers?.firstPerson&&(n.hitstop=Math.max(n.hitstop||0,.03+.045*s));let r=Math.round(6+10*s);')
rep(A,'if(s>=.8||i.ring){let h=this.rings','if((s>=.8||i.ring)&&!n.brothers?.firstPerson){let h=this.rings')
