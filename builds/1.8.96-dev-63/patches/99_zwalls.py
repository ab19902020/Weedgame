# (dev-58) Better walls, roofs, glass and paving on every building, and plant on the big flat roofs of the cities.
A='app.js';W='worker.js'
before(A,'function qdt(){',src('walls58.js')+'\n')
rep(A,'T.shadowMap.type=R2','T.shadowMap.type=R2,globalThis.lite58=w==="low"')
# bricks: less contrast the further away
rep(A,'.level(12).rgb,mt,1.075).max(0)','.level(12).rgb,mt,Q(z(.98),z(.66),K(.008,.06,ka(T.y)))).max(0)')
rep(A,'const stone67=Ct;','Ct=front58(Ct,T,a,{w31,P58,lx:lx5,ly:ly5,hw:hw5,h:h5,lo:lo5,n,W:W5,px:px5,py:py5,far:far5});Ct=weather58(Ct,T,a,{B,lt,brick:is,w31,lx:lx5,ly:ly5,hw:hw5,h:h5,n,near:near5});const stone67=Ct;')
# far windows stay visible until they are smaller than a pixel
rep(A,'far5=K(.3,1,yt(px5','far5=K(.55,1.5,yt(px5')
# every pane its own reflection
rep(A,'H(.018,.039,.058),H(.13,.226,.277),K(.12,2.38,Re.mul(ii))).add(Bn.mul(.105)),po)','H(.012,.017,.021),H(.05,.072,.084),K(.12,2.38,Re.mul(ii))).mul(Ki(xi.mul(51.7)).mul(1.1).add(.5)).add(Bn.mul(Ki(xi.mul(17.9)).mul(.3).add(.24))),po)')
rep(A,'Xe=Q(Xe,H(.84,.83,.78),m(30))','Xe=Q(Xe,H(.74,.73,.685),m(30))')
# roofs
rep(A,'.add(Hyt.mul(et))','.add(flat58(Hyt,k,a,ka(k.x).max(ka(k.z)),et).mul(et))')
rep(A,'Xe=Xe.add(Gyt.mul(D)','Xe=Xe.add(slate58(Gyt,T,a,D).mul(D)')
rep(A,'Byt=Q(H(.033,.044,.067),H(.087,.102,.116),_)','Byt=Q(H(.062,.07,.088),H(.135,.142,.15),_)')
rep(A,'Q(Q(H(1.06,1,.9),H(.93,.965,1),V(e.z,-12864)),Q(H(1.03,1,.95),H(1.02,.955,.94),V(-7936,e.z)),V(e.x,-8704))','Q(Q(H(1.03,1,.945),H(1,.99,.97),V(e.z,-12864)),Q(H(1.035,1,.95),H(1.03,.985,.95),V(-7936,e.z)),V(e.x,-8704))')
# plant on the flat top of a mansard as well
rep(W,"X0(m,g[0],g[1],g[2],[0,1,0],g.map(e=>[e[0],e[2]]),inf(3))}}}","X0(m,g[0],g[1],g[2],[0,1,0],g.map(e=>[e[0],e[2]]),inf(3))}if(!far&&A>420){let e=null;for(let i=0;i<b.length;i++){const q=b[(i+1)%b.length],L=Math.hypot(q[0]-b[i][0],q[1]-b[i][1]);if(!e||L>e.L)e={L,x:(q[0]-b[i][0])/L,z:(q[1]-b[i][1])/L}}plant58(m,b,top,e.x,e.z,inf,seed,A)}}}")
# paving, and asphalt that is grey, not black
rep(A,'m=H(.825,.844,.857).mul(','m=H(1.16,1.14,1.1).mul(')
rep(A,'let D=ID(e),F=z(1).sub(D),N=Z.wet.mul(F)','const n9=Js(e.xz,1/9).toVar(),n2=Js(e.xz,1/2.7).toVar();g=pave58(g,e,R.max(r).max(n).min(1),n9,n2);let D=ID(e),F=z(1).sub(D),N=Z.wet.mul(F)')
rep(A,'I=Js(e.xz,1/9).a.mul(.6).add(Js(e.xz,1/2.7).g.mul(.4))','I=n9.a.mul(.6).add(n2.g.mul(.4))')
# car parks are tarmac and yards are stone chippings, not soil
rep(A,'H(.92,.88,.82),ge(l.greaterThan(.5),H(.86,.78,.72)','H(.94,.935,.92),ge(l.greaterThan(.5),H(.84,.815,.78)')
# bridges and retaining walls in cast concrete
rep(A,'w=Q(g,b.mul(y),x),M=Z.wet','w=cast58(Q(g,b.mul(y),x),h,s,e,t),M=Z.wet')
rep(A,'Q(Q(z(.9),z(.35),i.mul(z(1).sub(n))),z(1.6),k)','Q(Q(Q(z(.9),z(.2),V(t,.5)),z(.35),i.mul(z(1).sub(n))),z(1.6),k)')
# plant on the big flat roofs
rep(W,'else if(A>260&&!up){const n=1+seed%3;','else if(A>260&&!up){if(A>420)plant58(m,r,y,dx,dz,inf,seed,A);const n=1+seed%3;')
rep(W,'A=Math.abs(A/2);if(A<45||A>4200)return 0;','A=Math.abs(A/2);if(A>4200&&!far){let e=null;for(let i=0;i<r.length;i++){const q=r[(i+1)%r.length],L=Math.hypot(q[0]-r[i][0],q[1]-r[i][1]);if(!e||L>e.L)e={L,x:(q[0]-r[i][0])/L,z:(q[1]-r[i][1])/L}}plant58(m,r,y,e.x,e.z,p=>[...info.slice(0,3),p],seed,A)}if(A<45||A>4200)return 0;')
before(W,'// a slate mansard behind the parapet with lead dormers','''// air conditioning, rooflights, vents, ducts and a cable tray, well inside the edge
function plant58(m,r,y,dx,dz,inf,seed,A){let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const c of r){const u=c[0]*dx+c[1]*dz,v=-c[0]*dz+c[1]*dx;x0=Math.min(x0,u);x1=Math.max(x1,u);z0=Math.min(z0,v);z1=Math.max(z1,v)}
 const at=(u,v)=>[u*dx-v*dz,u*dz+v*dx],ok=(u,v,a,b)=>{for(const[s,t]of[[-a,-b],[a,-b],[a,b],[-a,b],[0,0],[-a,0],[a,0]]){const q=at(u+s,v+t);if(!V0(r,q[0],q[1]))return false}return true},
 box=(u,v,a,b,h0,h1,p,top)=>{const c=[[-a,-b],[a,-b],[a,b],[-a,b]].map(([s,t])=>at(u+s,v+t)),C=at(u,v);for(let i=0;i<4;i++){const e=c[i],f=c[(i+1)%4],L=Math.hypot(f[0]-e[0],f[1]-e[1]);It(m,[e[0],h0,e[1]],[f[0],h0,f[1]],[f[0],h1,f[1]],[e[0],h1,e[1]],[(e[0]+f[0])/2-C[0],0,(e[1]+f[1])/2-C[1]],[[0,0],[L,0],[L,h1-h0],[0,h1-h0]],inf(p))}It(m,[c[0][0],h1,c[0][1]],[c[1][0],h1,c[1][1]],[c[2][0],h1,c[2][1]],[c[3][0],h1,c[3][1]],[0,1,0],null,inf(top))};
 let s=(seed*9301+49297)%233280;const R=()=>(s=(s*9301+49297)%233280)/233280,step=A>4200?9.5:6.4;let left=Math.min(38,Math.max(3,Math.round(A/140)));const lights=R()<.55,row=R()*3|0;
 for(let v=z0+3;v<z1-2&&left>0;v+=step)for(let u=x0+3;u<x1-2&&left>0;u+=step){const q=R(),j=R();if(q>.52)continue;const U=u+(j-.5)*1.6,k=lights&&((v-z0)/step|0)%3===row?1:q<.2?0:q<.3?2:q<.4?3:4;
  if(k===0){if(!ok(U,v,1.7,1.5))continue;const n=1+(j*2.4|0);for(let i=0;i<n;i++)box(U+(i-(n-1)/2)*1.25,v,.5,.42,y+.12,y+1.02,7,8);box(U,v,n*.62,.5,y-.05,y+.13,8,8)}
  else if(k===1){if(!ok(U,v,1.5,1.9))continue;box(U,v,.75,1.15,y-.05,y+.34,7,26)}
  else if(k===2){if(!ok(U,v,.6,.6))continue;const c=at(U,v);f0(m,[c[0],y,c[1]],[c[0],y+1.1+j*.9,c[1]],.17,.17,inf(8),[1,0,0]);f0(m,[c[0],y+1.1+j*.9,c[1]],[c[0],y+1.28+j*.9,c[1]],.29,.2,inf(8),[1,0,0])}
  else if(k===3){const l=2.2+j*1.6;if(!ok(U,v,l+.6,.8))continue;box(U,v,l,.28,y+.28,y+.72,7,7);for(const t of[-.8,0,.8])box(U+t*l,v,.05,.24,y-.02,y+.29,8,8)}
  else{if(!ok(U,v,1.4,1.2))continue;box(U,v,.95,.7,y-.05,y+1.5+j*.5,7,8);box(U+1.12,v,.2,.3,y+.2,y+.9,8,8)}left--}}
''')

# the distant city: brick that has faded into the haze, not red blocks
rep(A,'B=R(n),D=R(a),F=Dt(x.div(3))','B=Q(H($t(R(n),H(.3,.59,.11))).mul(H(1.05,1,.94)),R(n),.5),D=Q(H($t(R(a),H(.3,.59,.11))),R(a),.6),F=Dt(x.div(3))')

# no trees among the seats of the four grounds
before(W,'function plant58(','const arena58=(x,z)=>Math.hypot(x-800,z+15978)<104||Math.hypot(x+12557,z+12660)<78||Math.hypot(x+9765,z+13318)<78||Math.hypot(x+5246,z+13762)<92;\n')
rep(W,'y(R,I,.9)||F(R,I,.9)||((Math.imul(','y(R,I,.9)||F(R,I,.9)||arena58(R+o,I+s)||((Math.imul(')

rep(W,'y(E,D,.9)||F(E,D,.9)||((Math.imul(','y(E,D,.9)||F(E,D,.9)||arena58(E+o,D+s)||((Math.imul(')
rep(W,'(D,R,I)=>y(D,R,I)||F(D,R,I))','(D,R,I)=>y(D,R,I)||F(D,R,I)||arena58(D+o,R+s))')

# woods: a mossy floor close by, the look of the tree tops beyond the distance trees are drawn to
rep(A,'X=Q(j.mul(J),bt,ht.mul(.77)),nt=','wd58=V(4.5,B).mul(V(B,5.5)),sc58=V(14.5,B).mul(V(B,15.5)),fl58=H(zD(j)).mul(Q(H(1,.88,.56),H(.47,.74,.34),K(.3,.62,ct.mul(.5).add(Y.mul(.5)).add(sc58.mul(.12))))),cn58=Q(H(.04,.078,.024),H(.15,.235,.07),K(.3,.72,ct.mul(.7).add(Y.mul(.3)))),X=Q(Q(j.mul(J),bt,ht.mul(.77)),Q(fl58,cn58,wd58.mul(K(Ib.mul(.7),Ib,fe(qe.xz.sub(e.xz))))),wd58.max(sc58).mul(.9)),nt=')

# the sea at night: moonlight, the glow of the sky and the lights of the city broken up by the waves
rep(A,'fogF=Gs(z(1).sub(Cs(camD.mul(Z.fogDensity.add(14e-5)).negate())),0,.9);return o14.colorNode=ke(Q(lit,Z.horizon,fogF),O),o14}','fogF=Gs(z(1).sub(Cs(camD.mul(Z.fogDensity.add(14e-5)).negate())),0,.9),gz58=Le(z(1).sub(NoV),3),wv58=c.mul(.6).add(fNoise.mul(.4)),nt58=H(.0035,.0055,.0095).add(H(.016,.021,.031).mul(gz58).mul(K(.3,.7,wv58).mul(.8).add(.2))).add(H(.13,.085,.04).mul(gz58).mul(K(.5,.8,wv58)).mul(K(.42,.66,c)).mul(inCity57(t).mul(.75).add(.25))).mul(Z.night);return o14.colorNode=ke(Q(lit,Z.horizon,fogF).add(nt58.mul(z(1).sub(fogF.mul(.5)))),O),o14}')
# far blocks as dark as the near ones after sunset, so that their windows show
rep(A,'return e.colorNode=Q(Q(B,B.mul(.72),N.mul(.6)),D,C),','return e.colorNode=Q(Q(B,B.mul(.72),N.mul(.6)),D,C).mul(Q(H(1),H(.3,.34,.44),Z.night)),')

rep(A,'e.colorNode=ke(Zs,Q(js,z(.98),Ii).mul(shFeather))','const gz58=Le(z(1).sub(yt($t(nt,tt),0)),3),wv58=wt.mul(.5).add(Ht.mul(.5)),nt58=H(.0035,.0055,.0095).add(H(.016,.021,.031).mul(gz58).mul(K(.3,.7,wv58).mul(.8).add(.2))).add(H(.13,.085,.04).mul(gz58).mul(K(.5,.8,wv58)).mul(K(.42,.66,pe(dd,s.xz.mul(1/53).add(It(i.mul(.006),0))).g)).mul(inCity57(s).mul(.75).add(.25))).mul(Z.night).mul(z(1).sub(Gs(ti,0,.9).mul(.5)));e.colorNode=ke(Zs.add(nt58),Q(js,z(.98),Ii).mul(shFeather))')
