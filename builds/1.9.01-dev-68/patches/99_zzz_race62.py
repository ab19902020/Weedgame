# 1.8.95: racing (race62.js)
before(A,'var BN=class{',src('race62.js'))
# new races, after the older ones
rep(A,'e.net&&this.ready&&!this._evDone&&this.genEvents(),','e.net&&this.ready&&(this._evDone?this.city62!==99&&!this.race&&cityRaces62(this):this.genEvents()),')
# the trackside
rep(A,'!h&&!l&&!d&&this.dress.build(t),','!h&&!l&&!d&&(this.dress.build(t),this.dr62?.clear(),this.dr62=new Dress62(e,t)),')
rep(A,'this.dress.clear(),this.crowd=null,this.restoreStreets()','this.dress.clear(),this.dr62?.clear(),this.dr62=null,this.crowd=null,this.restoreStreets()')
rep(A,'if(s.t+=t,this.fx.update(t,s),','if(s.t+=t,this.fx.update(t,s),this.dr62?.update(t,s),')
rep(A,'if(P.racing?.crowd){let p=P.racing.race;','if(P.racing?.dr62)for(const m of P.racing.dr62.people)c.push(m);if(P.racing?.crowd){let p=P.racing.race;')
rep(A,'s.karting?.gather(t,n,i),s.motocross?.gather(t,n,i),','s.karting?.gather(t,n,i),s.racing?.dr62?.gather(t,n,i),s.motocross?.gather(t,n,i),')
rep(A,'Xw(n,a,f.x,f.z,1.2))','Xw(n,a,f.x,f.z,n.rm62?3.4:1.2))')
# the camera before the lights go out
rep(A,'if(!cab9?.aim9)this.cameraFx(t,x,g);pitCam83(this,s)','if(!cab9?.aim9)this.cameraFx(t,x,g);grid62(this,s);pitCam83(this,s)')
# speed drawn in the picture
rep(A,'deK:zu54(0),foK:zu54(0),','deK:zu54(0),foK:zu54(0),rush62:zu54(0),nit62:zu54(0),edge62:zu54(new G(0,0,0)),')
rep(A,'_s(Z.deK.greaterThan(.01),()=>{let W=','''_s(Z.rush62.greaterThan(.004),()=>{const k=K(.2,.68,U).mul(Z.rush62).toVar();_s(k.greaterThan(.015),()=>{const j=Dt(kt($t(ld,It(1297.1,877.7))).mul(4375.85)).mul(.24).toVar(),D8=L.mul(k.mul(.062)).toVar(),W=I.toVar();for(let Y=1;Y<=4;Y++)W.addAssign(h.sample(ld.sub(D8.mul(j.add(Y*.25)))).level(0).rgb);W.mulAssign(.2);const an=y0(L.y,L.x.mul(1.25)).mul(1.1),n=pe(dd,It(an,U.mul(.16).sub(Z.t.mul(.5)))).level(0).r;I.assign(Q(I,W,K(0,.35,k)).add(Q(H(.75,.85,1),H(.35,.75,2.2),Z.nit62).mul(K(.7,.97,n).mul(K(.34,.72,U)).mul(Z.nit62.mul(.5).add(Z.rush62.mul(.1))))))})}),_s(Z.deK.greaterThan(.01),()=>{let W=''')
rep(A,'S=S.add(Z.spKick.mul(Z.spKick).mul(','S=S.add(Z.edge62.mul(K(.34,.82,I))),S=S.add(Z.spKick.mul(Z.spKick).mul(')
rep(A,'lines(t,e,s){let i=this.speed;if(!i)return;','lines(t,e,s){let i=this.speed;if(!i)return;if(this.G.post){this._nk=s>.05&&!(this._bw>.05)?1:Math.max(0,(this._nk||0)-t*2.5),this._bw=s;rush62(this,e,s,this._nk*this._nk,t);return}')
rep(A,'XA(this.cpFlash,y*y*.9)','this.G.post||XA(this.cpFlash,y*y*.9)')
rep(A,'this.lines(0,0,0,0,null),this.tow&&XA(this.tow,0)','this.lines(0,0,0,0,null),rushOff62(),this.tow&&XA(this.tow,0)')
rep(A,'this.tow&&XA(this.tow,gm((b-.4)*.15,0,.06))','this.tw62=gm((b-.4)*.15,0,.06),this.G.post||this.tow&&XA(this.tow,this.tw62)')
rep(A,'b.length&&(e.scrape=Math.max(e.scrape,Math.min(1,Math.hypot(e.vx,e.vz)/8)));','b.length&&(e.scrape=Math.max(e.scrape,Math.min(1,Math.hypot(e.vx,e.vz)/8)),wall62(this,t,e,b,i));')
rep(A,'t.stuckT>1.4&&(t.stuckT=0,t.revT=1.1,','t.stuckT>1.1&&(t.stuckT=0,t.revT=1.1+.45*Math.min(3,t.unstuck||0),')
# the cars of the race before are not left standing on the grid
rep(A,'!b.player&&!b.persistent&&!b.owner&&!b.free&&b.kind!=="police"','!b.player&&(!b.persistent||b.racer&&e.traffic.retiring?.has(b))&&!b.owner&&!b.free&&b.kind!=="police"')
# on a bridge a car goes onto the bridge, not onto the bank below it
rep(A,'this.placeCar(i,y[0],y[1],y[2],h?t.Y[y[3]]:null)','this.placeCar(i,y[0],y[1],y[2],h||t.town?t.Y[y[3]]:null)')
rep(A,'this.placeCar(v,y[0],y[1],y[2],h?t.Y[y[3]]:null)','this.placeCar(v,y[0],y[1],y[2],h||t.town?t.Y[y[3]]:null)')
rep(A,'m.X[k]-m.X[T]),s.kart?m.Y[T]:null)','m.X[k]-m.X[T]),s.kart||m.town?m.Y[T]:null)')
# room behind the finish; whoever is home does not stand in the way
rep(A,'!h&&!l&&!d&&(this.dress.build(t),this.dr62?.clear()','!h&&!l&&!d&&(fin62(t),this.dress.build(t),this.dr62?.clear()')
rep(A,':e.i>=t.n-2&&(e.done=i.t)',':e.i>=(t.fin62??t.n-2)&&(e.done=i.t)')
rep(A,'lapCheck(t,e,s){let i=this.race;','lapCheck(t,e,s){let i=this.race;if(e.done!=null)return;')
rep(A,'if(p.done!=null){e.carDyn.drive(A,t,{throttle:0,brake:.6,','if(p.done!=null&&(!i.loop||i.gp||i.mx||s.kart)){if(home62(this,p,m,t))continue;e.carDyn.drive(A,t,{throttle:0,brake:.6,')
rep(A,'Fht(this.prog(y)-g):1))*w,','Fht(this.prog(y)-g):1))*w*(p.done!=null?.6:1),')
