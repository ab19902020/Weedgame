import re
# (dev-67) buildings that people can walk through (a path crosses them) get a ceiling and inner walls: inside you used to see the sky
before(W,'function _r(t,e,n,o,s,a,r){let i=new Wo(4)','''function hall88(i,rings,tt,gt,hc,open,x,st,cols,g){
 const flat=[],holes=[];rings.forEach((r,k)=>{k&&holes.push(flat.length/2);for(const[p,q]of r)flat.push(p,q)});
 const T=Yo(flat,holes.length?holes:null),P=k=>[flat[k*2],hc,flat[k*2+1]],inn=(a,b)=>V0(rings[0],a,b)&&!rings.some((r,k)=>k&&V0(r,a,b));
 for(let k=0;k<T.length;k+=3){const z=[P(T[k]),P(T[k+1]),P(T[k+2])];X0(i,z[0],z[1],z[2],[0,-1,0],z.map(e=>[e[0]+1000,e[2]]),[...x,7+st])}
 for(const r of rings)for(let k=0;k<r.length;k++){
  const[a,b]=r[k],[c,d]=r[(k+1)%r.length],L=Math.hypot(c-a,d-b);if(L<.05)continue;
  let nx=-(d-b)/L,nz=(c-a)/L;if(!inn((a+c)/2+nx*.25,(b+d)/2+nz*.25)){nx=-nx;nz=-nz}
  const N=Math.max(1,Math.ceil(L/1.5)),fy=u=>{const h=g(a+(c-a)*u+nx*.3,b+(d-b)*u+nz*.3);return h>tt-12&&h<hc?h+.12:tt},q=(u,v)=>It(i,[a+(c-a)*u,gt,b+(d-b)*u],[a+(c-a)*v,gt,b+(d-b)*v],[a+(c-a)*v,hc,b+(d-b)*v],[a+(c-a)*u,hc,b+(d-b)*u],[nx,0,nz],[[1000+L*u,gt-fy(u)],[1000+L*v,gt-fy(v)],[1000+L*v,hc-fy(v)],[1000+L*u,hc-fy(u)]],[...x,19+st]);
  let s=-1;for(let j=0;j<N;j++){const u=(j+.5)/N,sh=open(a+(c-a)*u,b+(d-b)*u);if(!sh&&s<0)s=j/N;if(sh&&s>=0||s>=0&&(j/N-s)*L>13){q(s,j/N);s=sh?-1:j/N}}s>=0&&q(s,1)}
 // round columns, clear of the way through and of the walls
 const X=rings[0].map(p=>p[0]),Z=rings[0].map(p=>p[1]),S=12.6,R=.46,far=(a,b)=>[[3,0],[-3,0],[0,3],[0,-3]].every(d=>inn(a+d[0],b+d[1])&&!open(a+d[0]*.8,b+d[1]*.8))&&!open(a,b);
 for(let a=Math.ceil(Math.min(...X)/S)*S;a<Math.max(...X);a+=S)for(let b=Math.ceil(Math.min(...Z)/S)*S;b<Math.max(...Z);b+=S){if(a<1||b<1||a>255||b>255||!far(a,b))continue;const y=(g(a,b)??tt)-.4;if(!(y>tt-9&&y<hc-2.2))continue;cols.push(a,b,hc,y);
  for(let k=0;k<8;k++){const u=k*Math.PI/4,v=u+Math.PI/4,A=[a+Math.cos(u)*R,b+Math.sin(u)*R],B=[a+Math.cos(v)*R,b+Math.sin(v)*R];It(i,[A[0],y,A[1]],[B[0],y,B[1]],[B[0],hc,B[1]],[A[0],hc,A[1]],[Math.cos(u+.3927),0,Math.sin(u+.3927)],[[2000+k*.36,-.4],[2000.36+k*.36,-.4],[2000.36+k*.36,hc-y-.4],[2000+k*.36,hc-y-.4]],[...x,19+st])}}
}
''')
rep(W,'S.push(pt/4*3,i.p.length);let wo=tt+Mt+(Dt?At:0)+up58;if(m.push(C.length/2,qt.length,nt(qt,tt,wo)?ct(qt,wo,tt):wo,tt),','''let wo=tt+Mt+(Dt?At:0)+up58;const pass88=nt(qt,tt,wo);if(pass88&&!n&&ho-tt>2.6&&Math.abs(qt.reduce((A,p,k)=>{const q=qt[(k+1)%qt.length];return A+p[0]*q[1]-q[0]*p[1]},0))>360){const hc88=Math.min(ho-.3,tt+Math.max(5.4,S0*2-.35));hall88(i,no,tt,gt,hc88,(p,q)=>at(p,q,tt,hc88),[S0,z0,m0],J0.code*32,cols88,o)}S.push(pt/4*3,i.p.length);if(m.push(C.length/2,qt.length,pass88?ct(qt,wo,tt):wo,tt),''')

rep(W,'for(let et=0;et<Ft.length;et+=3){let ft=Ft[et],pt=Ft[et+1],tt=Ft[et+2];','for(let et=0;et<cols88.length;et+=4){const[A8,B8,T8,Y8]=cols88.slice(et,et+4);for(const[c8,s8]of[[.5,0],[0,.5]]){m.push(C.length/2,2,T8,Y8);C.push(A8-c8+s,B8-s8+a,A8+c8+s,B8+s8+a)}}for(let et=0;et<Ft.length;et+=3){let ft=Ft[et],pt=Ft[et+1],tt=Ft[et+2];')
rep(W,',Ft=[],at=(et,ft,pt,tp=pt)=>',',Ft=[],cols88=[],at=(et,ft,pt,tp=pt)=>')
# the look inside: ceiling tiles with light panels, shop fronts along the walls
F[A]=re.sub(r'(Px\.mulAssign\(rv62\);?\s*return Px\.mul\(Sa\(k\)\);?)',lambda m:'''_s(u5.x.greaterThan(900),()=>{const on=(d,w,p)=>Gs(w.sub(d).div(p).add(.5),0,1),up=V(N62.y,-.5),g=k.xz,w2=yt(px5,py5);
_s(up.greaterThan(.5),()=>{const c=Dt(g.div(1.2)).sub(.5).abs().mul(1.2),ln=yt(on(z(.6).sub(c.x),z(.012),w2),on(z(.6).sub(c.y),z(.012),w2)).mul(z(1).sub(K(.05,.25,w2))),q=le(g.div(1.2)),li=V(q.x.sub(le(q.x.div(4)).mul(4)),.5).mul(V(q.y.sub(le(q.y.div(3)).mul(3)),.5)),pa=li.mul(on(yt(c.x,c.y),z(.5),w2)),n=Js(g,1/7).g;
Px.assign(H(.66,.65,.62).mul(n.mul(.16).add(.86)).mul(z(1).sub(ln.mul(.45))));glow.assign(H(1,.95,.86).mul(pa.mul(1.25).add(.10)))});
_s(up.lessThan(.5),()=>{const x=u5.x.sub(1000),y=u5.y,b=le(x.div(6.6)),f=x.sub(b.mul(6.6)).sub(3.3).toVar(),r=Ki(b.add(a.mul(.37))).toVar(),r2=Ki(b.mul(1.7).add(a)).toVar(),co=V(1900,u5.x),sh=z(1).sub(co).toVar(),gl=on(Rt(f),z(2.75),px5).mul(on(Rt(y.sub(1.55)),z(1.45),py5)).mul(sh).toVar(),fr=yt(on(Rt(Rt(f).sub(.95)),z(.035),px5),yt(on(Rt(Rt(f).sub(2.72)),z(.05),px5),yt(on(Rt(y.sub(2.45)),z(.03),py5),on(Rt(y.sub(.2)),z(.12),py5)))).mul(gl).toVar(),si=on(Rt(f),z(3.0),px5).mul(on(Rt(y.sub(3.45)),z(.36),py5)).mul(sh).toVar(),shut=V(r,.22).toVar(),
 tint=ge(r2.lessThan(.2),H(.10,.022,.022),ge(r2.lessThan(.4),H(.022,.035,.075),ge(r2.lessThan(.58),H(.025,.055,.040),ge(r2.lessThan(.76),H(.05,.05,.055),H(.5,.46,.38))))),v=k.sub(qe),dp=z(2.4).div(yt(Rt($t(Ie(v),N62)),.18)),ix=f.add($t(Ie(v),H(N62.z.negate(),0,N62.x)).mul(dp).mul(sg5)).toVar(),iy=y.add(Ie(v).y.mul(dp)).toVar(),ce=le(It(ix.div(.31),iy.div(.28))),go=Ki(ce.x.add(ce.y.mul(17.3)).add(b.mul(5.1))),shelf=on(Rt(Dt(iy.div(.56)).sub(.06)),z(.05),z(.03)),goods=Q(H(.55,.5,.44),Q(H(.30,.17,.13),Q(H(.15,.19,.25),H(.42,.39,.30),V(.6,go)),V(.25,go)).mul(go.mul(.5).add(.6)),V(iy,2.1).mul(V(.3,iy)).mul(.55)).mul(z(1).sub(shelf.mul(.5))),room=goods.mul(K(-.4,2.6,iy).mul(.55).add(.4)),slat=Dt(y.div(.11)).sub(.5).abs().mul(.5).add(.72);
Px.assign(Q(H(.6,.585,.55),H(.17,.165,.16),on(y,z(.16),py5)).mul(Js(It(x,y),1/5).g.mul(.16).add(.86)));
Px.assign(Q(Px,tint,si));Px.assign(Q(Px,Q(H(.02,.022,.024),H(.33,.335,.34).mul(slat),shut),gl));Px.assign(Q(Px,H(.045,.047,.05),fr.mul(z(1).sub(shut))));
glow.assign(room.mul(gl).mul(z(1).sub(fr)).mul(z(1).sub(shut)).mul(.62).add(tint.mul(si).mul(.5)).add(Px.mul(.16)));glow.addAssign(H(1,.93,.8).mul(on(Rt(y.sub(3.06)),z(.025),py5)).mul(on(Rt(f),z(2.9),px5)).mul(sh).mul(z(1).sub(shut)).mul(.8))})});'''+m.group(1),F[A],count=1)
assert 'u5.x.greaterThan(900)' in F[A]
