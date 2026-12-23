# Old streets with period fronts: tall sash windows with stone or painted surrounds, string courses, stuccoed ground
# floors; Bristol's terraces in their paint colours; mansard roofs, dormers and chimney stacks. One set of codes:
# 9 vivid painted render, 10 white stucco, 11 Portland stone, 12 London stock brick, 13 red brick dressed in stone,
# 14 dark brick, 16 Bath stone. They travel in the wall-finish bits the shader already reads, so nothing is added per building.
A='app.js'
rep(A,'i54=ge(p.equal(1),_e(Ke.brick_red),','P58=V(8.5,p),p58=ge(p.lessThan(8.5),p,ge(p.lessThan(11.5),z(3),ge(p.equal(12),z(5),ge(p.equal(13),z(1),ge(p.equal(14),z(2),z(3)))))),ash58=ge(p.equal(11),z(1),ge(p.equal(16),z(1),z(0))),stu58=ge(p.equal(10),z(1),z(0)),viv58=ge(p.equal(9),z(1),z(0)),i54=ge(p58.equal(1),_e(Ke.brick_red),')
for n,l in((2,'brick_dark'),(3,'render'),(4,'pebbledash'),(5,'brick_buff'),(6,'stone'),(7,'concrete_wall'),(8,'cladding')):
    rep(A,'ge(p.equal(%d),_e(Ke.%s),'%(n,l),'ge(p58.equal(%d),_e(Ke.%s),'%(n,l))
rep(A,'.mul(ht).mul(V(Ki(a.add(97.3)),.45))','.mul(ht).mul(V(Ki(a.add(97.3)),.45)).mul(z(1).sub(P58))')
# the chimney stacks take the house's own brick
rep(A,'ge(ot.greaterThan(.5),_e(Ke.brick_red),rt)','ge(ot.greaterThan(.5),ge(P58.greaterThan(.5),it,_e(Ke.brick_red)),rt)')
# paint: eight colours that sit together, one a house
rep(A,'Ht=Q(H(.84,.89,.94),H(.54,.65,.8),_)','n58=le(_.mul(7.99)),c58=ge(n58.lessThan(1),H(1.5,.72,.55),ge(n58.lessThan(2),H(1.55,1.14,.42),ge(n58.lessThan(3),H(.5,.93,1.34),ge(n58.lessThan(4),H(.78,1.28,.98),ge(n58.lessThan(5),H(1.12,.86,1.36),ge(n58.lessThan(6),H(1.52,.96,1.0),ge(n58.lessThan(7),H(.36,.86,.9),H(1.62,1.52,1.3)))))))),Ht=Q(H(.84,.89,.94),H(.54,.65,.8),_)')
rep(A,'mul(Q(H(1),wt,lt)).mul(Q(H(1),pt,xt))','mul(Q(H(1),Q(wt,Q(Q(c58,H(1.66,1.63,1.55),stu58),Q(H(1.5,1.29,.96),H(1.5,1.44,1.32),V(p,13)),ash58),P58),lt)).mul(Q(H(1),pt,xt))')
# stone joints, channelled or stuccoed ground floors, in the wall's own colour (what the wall parts are painted with)
rep(A,'const stone67=Ct;','{const fh58=yt(n,2.4),gf58=V(T.y,fh58).mul(B).mul(P58),stc58=gf58.mul(ge(p.equal(12),V(Ki(a.add(51.3)),.62),ge(p.equal(13),V(Ki(a.add(51.3)),.2),z(0))));Ct=Q(Ct,H(.86,.84,.78),stc58);const ch58=gf58.mul(stc58.add(ash58).add(stu58).min(1)),j58=Dt(T.y.div(.42)),l58=qt.div(.42);Ct=Ct.mul(z(1).sub(ch58.mul(z(1).sub(K(.02,l58.add(.1),Ve(j58,z(1).sub(j58))))).mul(.42).mul(z(1).sub(K(.1,.45,l58)))));const k58=T.y.div(.36),o58=Dt(T.x.div(.82).add(le(k58).mul(.5))),r58=Dt(k58);Ct=Ct.mul(z(1).sub(ash58.mul(B).mul(z(1).sub(ch58)).mul(z(1).sub(K(0,.055,Ve(Ve(r58,z(1).sub(r58)),Ve(o58,z(1).sub(o58)).mul(2.3))))).mul(.2).mul(z(1).sub(K(.04,.15,qt)))))}const stone67=Ct;')
# part 30: painted stucco dressings
rep(A,'Xe=Q(Xe,H(.53,.492,.41),m(23))','Xe=Q(Xe,Q(H(.53,.492,.41),H(.66,.63,.55),P58),m(23)) \n Xe=Q(Xe,H(.84,.83,.78),m(30))')

W='worker.js'
rep(W,'let J0=Hn({cls:Rt,','const isl58=n?isle57(t.ix,t.iz):isle57(t.ix,t.iz);let J0=Hn({cls:Rt,')
rep(W,'tagged:e.bStyle?.[et]||0}),','tagged:era58(e.bStyle?.[et]||0,isl58,Rt,Ut,Mt,t.ix,t.iz)}),')
before(W,'function _r(t,e,n,o,s,a,r){',r'''
function era58(tag,isl,cls,seed,h,ix,iz){
 if(!isl)return tag;const w=tag&31,rf=tag&224;
 // Canary Wharf and the tall middle of the City are glass, metal and pale stone
 if(w<7&&isl==='london'&&(h>11&&ix>7&&ix<15&&iz>-39&&iz<-32||h>23&&ix>-9&&ix<-3&&iz>-43&&iz<-38)){const q=(seed*41+5)%100;return q<64?8:q<74?7:q<92?11:3}
if(h>(cls<6||cls===9?31:42)&&w<7&&(w||cls<6)){const q=(seed*41+5)%100;return(q<46?8:q<76?7:q<88?11:3)|(rf?32:0)}if(cls===8||cls===13||h>34||!w||w>8)return tag;const k=(seed*37+11)%100,old=cls===6||cls===7||cls===3?k<78:k<94;if(!old)return tag;
 const c={london:{3:10,5:12,6:11,1:13,2:14},bristol:{3:k%5?9:10,6:16,1:13,2:14,5:16,4:9},liverpool:{3:10,5:12,6:11,1:13,2:14},manchester:{1:13,2:14,5:13,6:16,3:10}}[isl]?.[w];return c?c|rf:tag}
function inset58(r,d){const n=r.length;let A=0;for(let i=0;i<n;i++){const p=r[i],q=r[(i+1)%n];A+=p[0]*q[1]-q[0]*p[1]}const s=A>0?1:-1,o=[];for(let i=0;i<n;i++){const a=r[(i+n-1)%n],b=r[i],c=r[(i+1)%n];let ux=b[0]-a[0],uz=b[1]-a[1],vx=c[0]-b[0],vz=c[1]-b[1];const lu=Math.hypot(ux,uz),lv=Math.hypot(vx,vz);if(lu<.05||lv<.05)return null;ux/=lu;uz/=lu;vx/=lv;vz/=lv;const n1x=-uz*s,n1z=ux*s,n2x=-vz*s,n2z=vx*s,q=1+n1x*n2x+n1z*n2z;if(q<.25)return null;o.push([b[0]+(n1x+n2x)*d/q,b[1]+(n1z+n2z)*d/q])}
 let B=0;for(let i=0;i<n;i++){const p=o[i],q=o[(i+1)%n],a=r[i],b=r[(i+1)%n];B+=p[0]*q[1]-q[0]*p[1];if((q[0]-p[0])*(b[0]-a[0])+(q[1]-p[1])*(b[1]-a[1])<.12)return null}return B*s>Math.abs(A)*.3?o:null}
function tidy58(r){let o=r.filter((p,i)=>{const q=r[(i+1)%r.length];return Math.hypot(q[0]-p[0],q[1]-p[1])>.35});o=o.filter((p,i)=>{const a=o[(i+o.length-1)%o.length],b=o[(i+1)%o.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);return l<.1||Math.abs((b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]))/l>.12});return o.length>2?o:null}
// a slate mansard behind the parapet with lead dormers, stacks and pots on the party walls; answers how high it stands
function roof58(m,ring,y,info,isl,cls,seed,h,far,front){
 if(!isl||h<6.5||h>30||ring.length>26||cls===8)return 0;const r=tidy58(ring);if(!r)return 0;let A=0;for(let i=0;i<r.length;i++){const p=r[i],q=r[(i+1)%r.length];A+=p[0]*q[1]-q[0]*p[1]}A=Math.abs(A/2);if(A<45||A>4200)return 0;
 const k=(seed*53+7)%100,want=isl==='london'?72:isl==='bristol'?46:isl==='liverpool'?52:44;let up=0,top=y;const inf=p=>[...info.slice(0,3),p];
 if(k<want){const H=A<90?2.1:2.7,a=inset58(r,.55),b=a&&inset58(r,1.55);if(a&&b){up=H;top=y+H;for(let i=0;i<r.length;i++){const j=(i+1)%r.length,p=a[i],q=a[j],u=b[j],v=b[i],L=Math.hypot(q[0]-p[0],q[1]-p[1]),nx=(p[0]-v[0]+q[0]-u[0])/2,nz=(p[1]-v[1]+q[1]-u[1])/2;It(m,[p[0],y,p[1]],[q[0],y,q[1]],[u[0],top,u[1]],[v[0],top,v[1]],[nx,.4,nz],[[0,0],[L,0],[L,H+.3],[0,H+.3]],inf(2));
   if(!far&&L>3.4&&i%2===0|| !far&&L>7){const N=Math.min(9,Math.max(1,Math.round(L/3.1))),dx=(q[0]-p[0])/L,dz=(q[1]-p[1])/L;let ox=dz,oz=-dx;if(ox*nx+oz*nz<0){ox=-ox;oz=-oz}for(let t=0;t<N;t++){const c=(t+.5)*L/N,X=p[0]+dx*c-ox*.12,Z=p[1]+dz*c-oz*.12,w=.55,y0=y+.45,y1=y+H*.86,D=1.0,P=(s,b,yy)=>[X+dx*s-ox*b,yy,Z+dz*s-oz*b];It(m,P(-w,0,y0),P(w,0,y0),P(w,0,y1),P(-w,0,y1),[ox,0,oz],[[0,.5],[1,.5],[1,2.2],[0,2.2]],inf(12));for(const s of[-1,1])It(m,P(s*w,0,y0),P(s*w,D,y0),P(s*w,D,y1),P(s*w,0,y1),[dx*s,0,dz*s],null,inf(7));It(m,P(-w-.1,-.1,y1),P(w+.1,-.1,y1),P(w+.1,D+.1,y1+.06),P(-w-.1,D+.1,y1+.06),[0,1,0],null,inf(8));It(m,P(-w-.1,-.1,y1-.12),P(w+.1,-.1,y1-.12),P(w+.1,-.1,y1),P(-w-.1,-.1,y1),[ox,0,oz],null,inf(7))}}}
   const f=[];for(const p of b)f.push(p[0],p[1]);const T=Yo(f,null);for(let i=0;i<T.length;i+=3){const g=[T[i],T[i+1],T[i+2]].map(e=>[f[e*2],top,f[e*2+1]]);X0(m,g[0],g[1],g[2],[0,1,0],g.map(e=>[e[0],e[2]]),inf(3))}}}
 // chimney stacks at the ends, or the plant room and tanks on the bigger flat roofs
 if(!far){const st=(x,z,dx,dz,w,d,y0,y1,p)=>{const c=[[-w,-d],[w,-d],[w,d],[-w,d]].map(([u,v])=>[x+dx*u-dz*v,z+dz*u+dx*v]);for(let i=0;i<4;i++){const a=c[i],b=c[(i+1)%4],L=Math.hypot(b[0]-a[0],b[1]-a[1]);It(m,[a[0],y0,a[1]],[b[0],y0,b[1]],[b[0],y1,b[1]],[a[0],y1,a[1]],[(a[0]+b[0])/2-x,0,(a[1]+b[1])/2-z],[[0,0],[L,0],[L,y1-y0],[0,y1-y0]],inf(p))}It(m,[c[0][0],y1,c[0][1]],[c[1][0],y1,c[1][1]],[c[2][0],y1,c[2][1]],[c[3][0],y1,c[3][1]],[0,1,0],null,inf(p===5?7:p))};
  let e=null;for(let i=0;i<r.length;i++){const q=r[(i+1)%r.length],L=Math.hypot(q[0]-r[i][0],q[1]-r[i][1]);if(!e||L>e.L)e={L,i}}const p=r[e.i],q=r[(e.i+1)%r.length],dx=(q[0]-p[0])/e.L,dz=(q[1]-p[1])/e.L;
  if(A<900&&k<88&&h<24){const n=Math.min(4,Math.max(1,Math.round(e.L/9)));for(let i=0;i<=n;i++){const c=Math.min(e.L-.8,Math.max(.8,i*e.L/n));for(const s of[2.4,-2.4]){const X=p[0]+dx*c-dz*s,Z=p[1]+dz*c+dx*s;if(!V0(r,X,Z)||!V0(r,X-dz*Math.sign(s)*.9,Z+dx*Math.sign(s)*.9))continue;const y1=top+1.5;st(X,Z,-dz,dx,.85,.3,y-.2,y1,5);for(let g=-1;g<2;g++)f0(m,[X-dz*g*.5,y1,Z+dx*g*.5],[X-dz*g*.5,y1+.5,Z+dx*g*.5],.24,.24,inf(10),[1,0,0]);break}}}
  else if(A>260&&!up){const n=1+seed%3;for(let i=0;i<n;i++){let x=0,z=0;for(const c of r){x+=c[0];z+=c[1]}x/=r.length;z/=r.length;const s=(i-(n-1)/2)*Math.min(9,e.L*.24);x+=dx*s;z+=dz*s;if(!V0(r,x,z)||!V0(r,x+dx*3,z+dz*3)||!V0(r,x-dx*3,z-dz*3)||!V0(r,x-dz*2.4,z+dx*2.4)||!V0(r,x+dz*2.4,z-dx*2.4))continue;st(x,z,dx,dz,i?1.3:2.6,i?1:1.9,y-.1,y+(i?1.4:2.6),i?8:7)}}}
 return up}
''')
rep(W,'if(fo){let zt=Xt*$0/2,Zt=Math.cos(Ot),Ht=Math.sin(Ot),_t=[-1,1]','const up58=!fo&&!nd5&&!cut5&&!dt?roof58(i,qt,ho,[S0,z0,m0],isl58,Rt,Ut,Mt,!!n,x0):0;if(fo){let zt=Xt*$0/2,Zt=Math.cos(Ot),Ht=Math.sin(Ot),_t=[-1,1]')
rep(W,'let wo=tt+Mt+(Dt?At:0);if(m.push(','let wo=tt+Mt+(Dt?At:0)+up58;if(m.push(')

# the windows of an old front: sashes, tall on the first floor and shorter above, with sills, surrounds and string courses
rep(W,' let floors=Math.max(1,Math.min(48,Math.floor((height+.28)/floor)))',' const fin58=style%32,era58_=fin58>8&&!bay&&cls%32!==8,wh58=fin58===9||fin58===10||fin58===12||fin58===14&&seed%2?30:23\n let floors=Math.max(1,Math.min(48,Math.floor((height+.28)/floor)))')
rep(W,'Math.round(len/(lod?4.8:show?3.1:commercial?3.8:2.95))','Math.round(len/(lod?(era58_?3.6:4.8):show?3.1:era58_?2.35+seed%5*.12:commercial?3.8:2.95))')
rep(W,'bay?(b-a)*.475:Math.min(commercial?2.1:.84,(b-a)*(show?.46:.32))','bay?(b-a)*.475:era58_&&!show?Math.min(.62,(b-a)*.27):Math.min(commercial?2.1:.84,(b-a)*(show?.46:.32))')
rep(W,'hi=Math.min(end-.18,j*floor+(entry?2.14:show?2.2:Math.min(2.37,floor-.26)))','hi=Math.min(end-.18,j*floor+(entry?2.14:show?2.2:Math.min(2.37,floor-.26)))\n   if(era58_&&!show&&!entry){const top=j===floors-1&&j>1;lo=j*floor+(j===1?.42:j===0?.8:.62);hi=Math.min(end-.34,lo+(j===1?2.25:top?1.35:1.85))}')
rep(W,'if(!entry&&hw>.44){','if(!entry&&era58_&&!show&&hw>.3){const mh=(lo+hi)/2;rect(l+trim,r-trim,mh-.028,mh+.028,21,depth+.04);if(seed%3)rect(mid-.016,mid+.016,lo+trim,hi-trim,21,depth+.034);else for(const u of[-1,1])rect(mid+u*hw*.33-.014,mid+u*hw*.33+.014,lo+trim,hi-trim,21,depth+.034)\n     if(j<3&&b-a>hw*2+.4){rect(l-.13,l,lo,hi,wh58,.032);rect(r,r+.13,lo,hi,wh58,.032);rect(l-.2,r+.2,hi,hi+.19,wh58,.055);if(j===1)face(point(l-.24,hi+.19,.16),point(r+.24,hi+.19,.16),point(r+.24,hi+.26,.16),point(l-.24,hi+.26,.16),wh58,null)}}else if(!entry&&hw>.44){')
rep(W,'  first=end\n }\n}','  if(era58_&&!lod&&len>1.6){if(j===0&&floors>1)rect(0,len,end-.17,end+.05,wh58,.045);if(j===floors-1&&height>5.5&&end-first>=0){const y=height;rect(0,len,y-.42,y-.12,wh58,.06);const e=[point(0,y-.12,.26),point(len,y-.12,.26)];face(e[0],e[1],point(len,y+.03,.26),point(0,y+.03,.26),wh58,null);emit(point(0,y+.03,.26),point(len,y+.03,.26),point(len,y+.03,0),point(0,y+.03,0),[0,1,0],null,[floor,seed,cls,style*32+wh58])}}\n  first=end\n }\n}')
# painted woodwork, dressed stone and doors carry no brick bumps
rep(A,'t.normalNode=Nb(gi,cit,Q(z(1),z(.7),lt).mul(z(1).sub(P4t))','t.normalNode=Nb(gi,cit,Q(z(1),z(.7),lt).mul(z(1).sub(m(30).add(m(23).mul(.8)).add(m(7)).add(m(8)).add(m(21)).add(m(22).mul(.9)).min(1))).mul(z(1).sub(P4t))')
