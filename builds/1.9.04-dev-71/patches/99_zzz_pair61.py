# 1.8.94: car against car and car against wall - crush instead of bounce
before(A,'var sD=class{',src('pair61.js')+'\n')
rep(A,'if(!E)continue;let[T,k,S,_,C]=E,R=IZ(M),B=this.ph(M),D=this.loose.has(M)','if(!E)continue;if(v.wheels!==2&&s.d.wheels!==2&&!(this.G.racing?.race&&(t.racer||t.player||M.racer||M.player))){m=Math.max(m,pair61(this,t,e,s,i,M,E));continue}let[T,k,S,_,C]=E,R=IZ(M),B=this.ph(M),D=this.loose.has(M)')
rep(A,'kick(t,e,s,i,n,a,r){let l=t._kick||(t._kick=[0,0]);','kick(t,e,s,i,n,a,r){let l=t._kick||(t._kick=[0,0]);knock61(t,e*i+s*n,e*a+s*r);')
# a dented car stands as close to a wall as its dents allow
rep(A,'let v=rqt[M]*h,E=lqt[M]*d;A[M*2]=','let v=rqt[M]*h,E=lqt[M]*d;if(t.dmg&&!this.G.racing?.race){v-=v>0?rqt[M]*t.dmg[0]*CRD61[0]*.8:rqt[M]*t.dmg[1]*CRD61[1]*.8;E-=E>0?lqt[M]*t.dmg[3]*CRD61[2]:lqt[M]*t.dmg[2]*CRD61[2]}A[M*2]=')
rep(A,'N?0:n?Tht(F,W):.12,','N?0:this.G.racing?.race?n?Tht(F,W):.12:n?.03+.4*(Tht(F,W)-.12):.04,')
rep(A,'v=M.y,E=t.y,T=Math.hypot(e.vx,e.vz),k=.03+.35*T*i','v=M.y+tip61(t,e,s,i),E=t.y,T=Math.hypot(e.vx,e.vz),k=.03+.35*T*i')
rep(A,'D=h?0:Math.max(-.28,Math.min(.28,M.roll));if(!e.jump30?.air){','D=h?0:Math.max(-.28,Math.min(.28,M.roll));if(e.tip61){B+=e.tip61.p;D+=e.tip61.r}if(!e.jump30?.air){')
rep(A,'i.p=Math.max(-.14,Math.min(.14,i.p)),i.r=Math.max(-.16,Math.min(.16,i.r))','i.p=Math.max(-.17,Math.min(.17,i.p)),i.r=Math.max(-.2,Math.min(.2,i.r))')
rep(A,'t.player&&s.special?.focusDrive&&(e.surf*=1.45)}gather(','t.player&&s.special?.focusDrive&&(e.surf*=1.45),e.skid61>0&&(e.surf*=1-.5*e.skid61)}gather(')
# the bodywork folds as deep as the crush, more on the corner that was hit
rep(A,'mo=c.y.mul(ll.mul(ll)).mul(.3).sub(c.x.mul(gr.mul(gr)).mul(.34)).mul(tx),cl=c.z.mul(gf).mul(.13).sub(c.w.mul(a2).mul(.13)).mul(tx),hl=c.x.mul(gr).add(c.y.mul(ll)).mul(Ti.sub(.35)).mul(.07).mul(T)','co61=z(1).add(c.w.sub(c.z).mul(Hs.z.div(N)).clamp(-1,1).mul(.45)),mo=c.y.mul(ll.mul(ll)).mul(.4).sub(c.x.mul(gr.mul(gr)).mul(.46)).mul(tx).mul(co61),cl=c.z.mul(gf).mul(.17).sub(c.w.mul(a2).mul(.17)).mul(tx),hl=c.x.mul(gr).add(c.y.mul(ll)).mul(Ti.sub(.3)).mul(.11).mul(T)')
before(A,'function VWt(',src('dents61.js')+'\n')
_i=F[A].index('function VWt(');_j=F[A].index('function QWt(',_i);_b=F[A][_i:_j];assert _b.rstrip().endswith(',r}'),_b[-60:];_k=_b.rindex(',r}');F[A]=F[A][:_i]+_b[:_k]+',dents61(r,s)}'+_b[_k+3:]+F[A][_j:]
# the number plate folds in with the bumper, then comes off (the loose plate is thrown by shed())
rep(A,'co61=z(1).add(','pl61=V(9.5,n).mul(V(n,11.5)).mul(V(.45,c.x.mul(gr).add(c.y.mul(ll)))),co61=z(1).add(')
rep(A,'mul(.46)).mul(tx).mul(co61)','mul(.46)).mul(tx).mul(co61).mul(pl61.mul(1.6).add(1))')
rep(A,'d.x.mul(u.mul(u)).mul(-.06).add(d.y.mul(f.mul(f)).mul(.055))','d.x.mul(u.mul(u)).mul(-.085).add(d.y.mul(f.mul(f)).mul(.075))')
# plates, mirrors and wipers belong to their car model too, so they move with its dents
rep(A,"p.setUsage(ve),d.setAttribute(\"iState\",p);","p.setUsage(ve),d.setAttribute(\"iState\",p);{const q=d.attributes.vdat;if(q){let w9=0;for(let i=0;i<q.count;i++)w9=Math.max(w9,q.getW(i));for(let i=0;i<q.count;i++)q.getW(i)||q.setW(i,w9)}}")
# the Range Rover: broad folds in place of a melted look, and hardly any speckles
rep(A,'.mul(.075))).mul(z(.6).add(x.mul(.8))))','.mul(.075))).mul(z(.86).add(x.mul(.28))))')
rep(A,'tt=V(.9,g).mul(K(.15,.5,A))','tt=V(.94,g).mul(K(.2,.8,A)).mul(.3)')
